# Plan: precise phone notifications with a scheduled Cloud Function

Status: **approved by the owner (2026-12-19), not started.**
To run it in a new session, the owner only needs to say: *"Execute docs/plans/scheduled-notifications.md"*.

## Instructions for the agent executing this plan

1. Follow `CLAUDE.md` (Hebrew replies to the owner, time estimate first, docs in the same commit, branch workflow).
2. **Guide the owner through every manual step** (section "Manual steps for the owner") **one step at a time, in Hebrew, with exact clicks, menu names, links and copy-paste commands for macOS on Apple Silicon.** Wait for the owner to confirm each step before the next one. Explain what each step does and why, briefly. Never ask the owner to paste secrets (keys, tokens, JSON key files) into the chat.
3. Do the code work yourself (section "Code changes"); the owner should not have to make any decision already made here.
4. Before starting, check what is already done (e.g. ask whether the project is already on Blaze; check whether `functions/` exists).

## Why

The current sender (`scripts/notify` + `.github/workflows/notify.yml`, decision D12) depends on GitHub Actions' `schedule`, which is best-effort: in testing, no scheduled run started for 45+ minutes after merge, and even when it runs, a 10-minute cron cannot notify on time. The owner wants notifications that arrive on time. The normal solution is a backend scheduled job; on Firebase that needs the **Blaze** (pay-as-you-go) plan. The owner approved Blaze on the condition that personal-use cost stays ~zero.

Phones and browsers cannot schedule a local notification for a future time (no such web API; iOS PWAs included), so a server push is required.

## Target design

- **Cloud Function (2nd gen), scheduled every minute** (`onSchedule`, Cloud Scheduler), region `europe-west1`, `retryCount: 0`, `timeoutSeconds: 60`, `maxInstances: 1`, `memory: 256MiB`.
- Each run reuses the existing logic from `scripts/notify/send-notifications.mjs`:
  - read `pushTokens`; if none → return;
  - read `profiles`, compute due tasks with `dueTasks(profile, now, LOOKBACK_MINUTES)` (`notify === true`, valid `time`, local wall-clock stamp in `notifyTz`);
  - `notificationLog/{profileId__taskId__dueStamp}` `create()` → exactly once; send data-only FCM multicast (`title`, `body`, `url`, `tag`, `lang`) with `webpush.headers` `Urgency: high`, `TTL: 43200`;
  - delete tokens reported invalid; on transient total failure delete the log entry so the next minute retries;
  - prune `notificationLog` older than 30 days (do it at most once per hour, e.g. only when `now.getUTCMinutes() === 7`).
- `LOOKBACK_MINUTES` = **60** (minute-level runs make 180 unnecessary; still covers short outages).
- Credentials: the function uses the default service account (`initializeApp()` with no arguments). **No service-account key anywhere.**
- Client side is unchanged (service worker, `PushSetup`, `notify`/`notifyTz` on tasks, `pushTokens`). Only update user-facing texts that mention "about every 10 minutes".
- Expected latency: due minute + < 60 s.

### Cost (for the owner, keep in the Hebrew explanation)

All within free tiers for personal use: ~43,200 invocations/month (free tier 2M); compute ≈ 43,200 × ~1 s × 256 MiB, well inside the free GB-seconds/vCPU-seconds; Cloud Scheduler: 3 jobs free per billing account (this uses 1); Firestore reads ≈ 43,200 × (profiles + tokens) per month, a few thousand per day, under the 50,000/day free quota; FCM is free. Possible cents for Artifact Registry image storage, minimized with a cleanup policy. A **$1 budget alert** is part of the setup.

## Code changes

1. **`functions/`** (new Firebase Functions codebase, ESM, Node 22 runtime):
   - `functions/package.json`: `"type": "module"`, `"engines": { "node": "22" }`, `"main": "index.js"`, deps `firebase-admin`, `firebase-functions` (latest).
   - `functions/notify.js`: move the pure logic (`localStamp`, `validTimeZone`, `dueTasks`, `buildMessage`, the send loop) from `scripts/notify/send-notifications.mjs`; export `sendDueNotifications({ db, messaging, now })`. Keep logs privacy-safe (ids and stamps only — no titles, notes or tank names).
   - `functions/index.js`: `onSchedule({ schedule: 'every 1 minutes', timeZone: 'Etc/UTC', region: 'europe-west1', retryCount: 0, timeoutSeconds: 60, maxInstances: 1, memory: '256MiB' }, () => sendDueNotifications(...))`. Initialize Admin once at module scope.
   - `functions/.gitignore`: `node_modules`.
2. **Repo root**: `firebase.json` (`{ "functions": [{ "source": "functions", "codebase": "default", "runtime": "nodejs22" }] }`) and `.firebaserc` (`{ "projects": { "default": "aquarium-tracker-5afbd" } }`). Make sure `npm run lint`/`build` of the app ignore `functions/` (oxlint may need an `ignorePatterns` entry if it complains about Node globals).
3. **Remove** `.github/workflows/notify.yml` and `scripts/notify/` (after the function is verified in production — keep them until step "Verify" passes, then delete in the same PR or a follow-up commit).
4. **Texts**: `src/config/infoTexts.js` `pushNotifications` (he + en) — replace "checks about every 10 minutes … a few minutes late" with "checks every minute; the notification arrives within about a minute of the set time". Check `features.md` / tutorial wording.
5. **Docs (same commit)**: `docs/decisions.md` new **D15** (D13/D14 are taken) (Blaze + scheduled function; supersedes the scheduling part of D12 — mark D12 as partially superseded); `architecture.md` (stack row, directory map: `functions/`, `firebase.json`, `.firebaserc`; remove `scripts/notify`); `operations.md` (replace the notifications setup/workflow sections: deploy command, logs, budget, troubleshooting; remove the GitHub-secret steps); `data-model.md` (`notificationLog` writer = Cloud Function); `development.md` (local test: `cd functions && npm install`, unit-check `dueTasks` with a quick script; deploy recipe); `CLAUDE.md` rule 5 (server-side code = `functions/`); `features.md`; `changelog.md`; set this plan's status to *done*.
6. **Deployment** is from the owner's Mac with the Firebase CLI (decided: simpler and needs no extra IAM permissions). Automatic deploy from GitHub Actions is out of scope.

## Manual steps for the owner

The agent guides each step in Hebrew (exact clicks/commands), waiting for confirmation between steps.

1. **Upgrade to Blaze** — Firebase Console → project `aquarium-tracker-5afbd` → ⚙ / "Spark plan" badge (bottom-left) → *Upgrade* → choose Blaze → create/select a Cloud Billing account and add a payment method.
2. **Budget alert** — during the upgrade (or Google Cloud Console → Billing → Budgets & alerts) set a budget of **$1** with email alerts at 50% / 90% / 100%.
3. **Install tools on the Mac** (Terminal):
   - Node.js if missing: `brew install node` (Homebrew from https://brew.sh if missing); check `node -v` (≥ 22).
   - Firebase CLI: `npm install -g firebase-tools`; then `firebase login` (browser sign-in with the owner's Google account).
4. **Get the code** — `git clone https://github.com/oritay1/aquarium-tracker.git` (or `git pull` in an existing clone), `git checkout <branch the agent names>`.
5. **Deploy** — from the repo root: `cd functions && npm install && cd .. && firebase deploy --only functions`. Accept prompts to enable APIs (Cloud Functions, Cloud Build, Artifact Registry, Cloud Scheduler, Eventarc, Cloud Run). When asked about an Artifact Registry cleanup policy, accept (e.g. 1 day); otherwise run `firebase functions:artifacts:setpolicy`.
6. **Verify** — on the phone, create a test task due in 2–3 minutes with "Phone notification"; it should arrive within ~1 minute of the set time. Logs: Firebase Console → Functions → the function → Logs (or `firebase functions:log`). Then delete the test task.
7. **Clean up the old mechanism** (after verification):
   - GitHub → repository Settings → Secrets and variables → Actions → delete `FIREBASE_SERVICE_ACCOUNT`.
   - Google Cloud Console → IAM & Admin → Service accounts → `firebase-adminsdk-…` → *Keys* → delete the key created for GitHub (do **not** delete the service account itself).
   - Delete old runs of "Task notifications" in GitHub → Actions (the first runs' logs contained a task title).
   - Delete the downloaded JSON key file from the Mac (Downloads, Trash).
8. **Merge** the branch to `main` when the owner asks (the app deploy is unaffected; functions are deployed only by step 5).

## Acceptance criteria

- A task due at HH:MM notifies enabled devices between HH:MM:00 and HH:MM+1:30, without any manual action.
- Exactly one notification per task due moment (no duplicates across runs).
- No secrets in the repo, in chat or in GitHub; no personal data (titles, notes, tank names) in logs.
- Lint and build pass; docs updated; the old GitHub workflow and secret are removed.
- Monthly cost ≈ $0 with a $1 budget alert in place.
