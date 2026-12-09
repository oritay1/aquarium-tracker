// Maintenance schedule helpers (pure). Tasks live in profile.maintenanceTasks:
// { id, title, category, intervalDays (0 = one-time), dueDate 'YYYY-MM-DD', time 'HH:MM' | '', notes, lastDone, createdAt }
import { parseLocalDate, toLocalISODate, getTodayISO } from './calculations';
import { LOG_CATEGORIES } from '../config/catalogs';
import { newId, upsertById, removeById, sortByDateDesc } from './lists';

const DAY_MS = 24 * 60 * 60 * 1000;

export function addDays(dateStr, days) {
  const d = parseLocalDate(dateStr) || new Date();
  d.setDate(d.getDate() + days);
  return toLocalISODate(d);
}

// Whole days from today until dateStr (negative = overdue). DST-safe via Math.round.
export function daysUntil(dateStr) {
  const due = parseLocalDate(dateStr);
  if (!due) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((due - today) / DAY_MS);
}

// 'overdue' | 'today' | 'soon' (within 3 days) | 'later'
export function taskStatus(task) {
  const d = daysUntil(task.dueDate);
  if (d === null) return { kind: 'later', days: null };
  if (d < 0) return { kind: 'overdue', days: -d };
  if (d === 0) return { kind: 'today', days: 0 };
  return { kind: d <= 3 ? 'soon' : 'later', days: d };
}

export function sortTasksByDue(tasks) {
  return [...tasks].sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || '') || (a.title || '').localeCompare(b.title || ''));
}

// Number of tasks due today or overdue (used for the tab badge and dashboard).
export function countDueTasks(tasks = []) {
  return tasks.filter((x) => {
    const k = taskStatus(x).kind;
    return k === 'overdue' || k === 'today';
  }).length;
}

// Returns the task rescheduled after completion/skip on `fromDate`, or null for a finished one-time task.
export function advanceTask(task, fromDate = getTodayISO(), markDone = true) {
  const interval = Number(task.intervalDays) || 0;
  if (interval <= 0) return null;
  // Skipping moves forward from the current due date; completing moves forward from the completion date.
  const base = markDone ? fromDate : task.dueDate || fromDate;
  let next = addDays(base, interval);
  while (next <= fromDate) next = addDays(next, interval); // never schedule into the past
  return { ...task, dueDate: next, ...(markDone ? { lastDone: fromDate } : {}) };
}

function compactDate(dateStr) {
  return dateStr.replace(/-/g, '');
}

function compactDateTime(dateStr, time) {
  const [h, m] = time.split(':');
  return `${compactDate(dateStr)}T${h.padStart(2, '0')}${(m || '00').padStart(2, '0')}00`;
}

// Recurrence rule for Google Calendar / iCalendar.
export function taskRRule(intervalDays) {
  const n = Number(intervalDays) || 0;
  if (n <= 0) return '';
  if (n % 7 === 0) return `RRULE:FREQ=WEEKLY;INTERVAL=${n / 7}`;
  return `RRULE:FREQ=DAILY;INTERVAL=${n}`;
}

// Pre-filled "create event" link for Google Calendar (opens in the user's own Google account).
export function googleCalendarUrl(task, { profileName, details, email } = {}) {
  const params = new URLSearchParams();
  params.set('action', 'TEMPLATE');
  params.set('text', profileName ? `${task.title} – ${profileName}` : task.title);
  if (task.time) {
    // Timed event of 30 minutes in the browser's local time zone.
    const [h, m] = task.time.split(':').map(Number);
    const endMinutes = h * 60 + (m || 0) + 30;
    const endDate = endMinutes >= 24 * 60 ? addDays(task.dueDate, 1) : task.dueDate;
    const endTime = `${String(Math.floor(endMinutes / 60) % 24).padStart(2, '0')}:${String(endMinutes % 60).padStart(2, '0')}`;
    params.set('dates', `${compactDateTime(task.dueDate, task.time)}/${compactDateTime(endDate, endTime)}`);
    params.set('ctz', Intl.DateTimeFormat().resolvedOptions().timeZone);
  } else {
    params.set('dates', `${compactDate(task.dueDate)}/${compactDate(addDays(task.dueDate, 1))}`);
  }
  if (details) params.set('details', details);
  const rrule = taskRRule(task.intervalDays);
  if (rrule) params.set('recur', rrule);
  if (email) params.set('authuser', email);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

// Human-readable repeat label (uses i18n strings from `t`).
export function intervalLabel(days, t) {
  const n = Number(days) || 0;
  if (n === 0) return t.repeatOnce;
  if (n === 1) return t.repeatDaily;
  if (n === 7) return t.repeatWeekly;
  return t.repeatEveryN.replace('{n}', n);
}

export function isDoneToday(task) {
  return task.lastDone === getTodayISO();
}

// Builds the atomic update for "done" (reschedule + record) or "skip" (reschedule only).
// Options (done only):
//   doneDate    - completion date (default today); the next due date is doneDate + interval
//   waterChange - { percentage, liters, notes } → recorded in `waterChanges` (instead of the log)
// Idempotent per task per completion date: a second "done" for the same task and date (double click,
// another screen or device) changes nothing, because every mutator checks the server copy.
export function buildTaskCompletion(task, markDone, { doneDate = getTodayISO(), waterChange = null } = {}) {
  const next = markDone ? advanceTask(task, doneDate, true) : advanceTask(task, getTodayISO(), false);
  const mutators = {
    maintenanceTasks: (list) => {
      const current = list.find((x) => x.id === task.id);
      if (!current) return list; // deleted on another device meanwhile
      if (markDone && current.lastDone === doneDate) return list; // already completed for this date
      return next ? upsertById(list, next) : removeById(list, task.id);
    },
  };
  if (!markDone) return mutators;

  const alreadyRecorded = (list) => list.some((x) => x.taskId === task.id && x.date === doneDate);
  if (waterChange) {
    const entry = {
      id: newId('wc'),
      date: doneDate,
      percentage: Number(waterChange.percentage),
      liters: waterChange.liters,
      notes: (waterChange.notes || '').trim(),
      taskId: task.id,
    };
    mutators.waterChanges = (list) => (alreadyRecorded(list) ? list : sortByDateDesc([entry, ...list]));
  } else {
    const logEntry = {
      id: newId('lg'),
      date: doneDate,
      category: LOG_CATEGORIES.includes(task.category) ? task.category : 'General',
      notes: `✓ ${task.title}${task.notes ? ` – ${task.notes}` : ''}`,
      taskId: task.id,
    };
    mutators.maintenanceLogs = (list) => (alreadyRecorded(list) ? list : sortByDateDesc([logEntry, ...list]));
  }
  return mutators;
}
