// Sends phone notifications for due maintenance tasks (Web Push via Firebase Cloud Messaging).
// Runs every ~10 minutes in GitHub Actions (.github/workflows/notify.yml). The Firebase Spark plan has
// no Cloud Functions/Scheduler, so this job is the "server" that decides when to notify.
//
// A task notifies when: task.notify === true, task.time is 'HH:MM', and its local due moment
// (dueDate + time, in task.notifyTz) is in the window (now − LOOKBACK_MINUTES, now].
// Each (profile, task, due moment) is sent at most once: notificationLog/{key} is created first
// (create() fails if it already exists), so overlapping or repeated runs never double-send.
//
// Env:
//   FIREBASE_SERVICE_ACCOUNT  service-account JSON (GitHub secret). Missing → exits quietly.
//   LOOKBACK_MINUTES          default 180 (covers delayed/skipped scheduled runs)
//   APP_URL                   default https://oritay1.github.io/aquarium-tracker/
//   DRY_RUN=1                 log what would be sent, write nothing
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';

const LOOKBACK_MINUTES = Number(process.env.LOOKBACK_MINUTES) || 180;
const APP_URL = process.env.APP_URL || 'https://oritay1.github.io/aquarium-tracker/';
const DRY_RUN = process.env.DRY_RUN === '1';
const LOG_RETENTION_DAYS = 30;
const INVALID_TOKEN_CODES = new Set([
  'messaging/registration-token-not-registered',
  'messaging/invalid-registration-token',
  'messaging/invalid-argument',
]);

// 'YYYY-MM-DDTHH:MM' of `date` as a wall clock in time zone `tz`. Lexicographic order = time order.
export function localStamp(date, tz) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(date)
      .map((p) => [p.type, p.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

export function validTimeZone(tz) {
  if (typeof tz !== 'string' || !tz) return null;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return tz;
  } catch {
    return null;
  }
}

// Due notifications for one profile at `now`: [{ task, dueStamp }].
export function dueTasks(profile, now, lookbackMinutes = LOOKBACK_MINUTES) {
  const out = [];
  for (const task of Array.isArray(profile.maintenanceTasks) ? profile.maintenanceTasks : []) {
    if (task?.notify !== true) continue;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(task.dueDate || '') || !/^\d{2}:\d{2}$/.test(task.time || '')) continue;
    const tz = validTimeZone(task.notifyTz) || 'UTC';
    const dueStamp = `${task.dueDate}T${task.time}`;
    const nowStamp = localStamp(now, tz);
    const fromStamp = localStamp(new Date(now.getTime() - lookbackMinutes * 60_000), tz);
    if (dueStamp <= nowStamp && dueStamp > fromStamp) out.push({ task, dueStamp });
  }
  return out;
}

function buildMessage(profile, task) {
  const title = `🐠 ${task.title || 'Aquarium'}`;
  const body = [profile.name, task.notes].filter(Boolean).join(' · ');
  return {
    title,
    body,
    url: `${APP_URL}?tab=schedule`,
    tag: `task-${task.id}`,
    lang: /[\u0590-\u05FF]/.test(`${task.title}${task.notes}${profile.name}`) ? 'he' : 'en',
  };
}

async function main() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) {
    console.log('FIREBASE_SERVICE_ACCOUNT is not set; notifications are not configured. Nothing to do.');
    return;
  }
  initializeApp({ credential: cert(JSON.parse(raw)) });
  const db = getFirestore();
  const messaging = getMessaging();

  const tokenSnap = await db.collection('pushTokens').get();
  const tokens = tokenSnap.docs.map((d) => ({ id: d.id, token: d.get('token') })).filter((x) => x.token);
  if (tokens.length === 0) {
    console.log('No registered devices.');
    return;
  }

  const now = new Date();
  const profiles = (await db.collection('profiles').get()).docs.map((d) => ({ id: d.id, ...d.data() }));
  const due = profiles.flatMap((p) => dueTasks(p, now).map((x) => ({ profile: p, ...x })));
  console.log(`${tokens.length} device(s), ${due.length} due notification(s) at ${now.toISOString()}.`);
  // Diagnostics without personal data (Actions logs of a public repo are public): ids and stamps only.
  for (const p of profiles) {
    for (const task of Array.isArray(p.maintenanceTasks) ? p.maintenanceTasks : []) {
      if (task?.notify !== true) continue;
      const tz = validTimeZone(task.notifyTz);
      const zone = tz || 'UTC';
      console.log(
        `notify task ${task.id}: due=${task.dueDate}T${task.time} tz=${tz ? 'ok' : `invalid(${typeof task.notifyTz})`}`
          + ` now=${localStamp(now, zone)} from=${localStamp(new Date(now.getTime() - LOOKBACK_MINUTES * 60_000), zone)}`,
      );
    }
  }

  const invalid = new Set();
  for (const { profile, task, dueStamp } of due) {
    const logRef = db.collection('notificationLog').doc(`${profile.id}__${task.id}__${dueStamp}`.replace(/\//g, '_'));
    const data = buildMessage(profile, task);
    if (DRY_RUN) {
      console.log(`[dry run] would send ${logRef.id}`);
      continue;
    }
    try {
      await logRef.create({ profileId: profile.id, taskId: task.id, due: dueStamp, sentAt: now.toISOString() });
    } catch (err) {
      if (err.code === 6) continue; // ALREADY_EXISTS: sent by an earlier run
      throw err;
    }
    const active = tokens.filter((x) => !invalid.has(x.id));
    const res = await messaging.sendEachForMulticast({
      tokens: active.map((x) => x.token),
      data,
      webpush: { headers: { Urgency: 'high', TTL: String(12 * 3600) } },
    });
    res.responses.forEach((r, i) => {
      if (!r.success) {
        console.warn(`Send failed for device ${active[i].id}: ${r.error?.code} ${r.error?.message}`);
        if (INVALID_TOKEN_CODES.has(r.error?.code)) invalid.add(active[i].id);
      }
    });
    console.log(`Sent ${logRef.id}: ${res.successCount}/${active.length} delivered.`);
    // Nothing delivered for a reason other than dead tokens → drop the log entry so the next run retries.
    const transient = res.responses.some((r) => !r.success && !INVALID_TOKEN_CODES.has(r.error?.code));
    if (res.successCount === 0 && transient) await logRef.delete();
  }

  if (!DRY_RUN) {
    for (const id of invalid) {
      await db.collection('pushTokens').doc(id).delete();
      console.log(`Removed expired device token ${id}.`);
    }
    const cutoff = new Date(now.getTime() - LOG_RETENTION_DAYS * 86_400_000).toISOString();
    const old = await db.collection('notificationLog').where('sentAt', '<', cutoff).limit(400).get();
    if (!old.empty) {
      const batch = db.batch();
      old.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
      console.log(`Pruned ${old.size} old log entr(ies).`);
    }
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
