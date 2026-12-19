import React, { useRef, useState } from 'react';
import { CalendarClock, Check, SkipForward, CalendarPlus, Bell } from 'lucide-react';
import { LOG_CATEGORIES, TASK_INTERVAL_PRESETS } from '../config/catalogs';
import { getTodayISO, formatDate } from '../utils/calculations';
import { newId, upsertById, removeById } from '../utils/lists';
import { sortTasksByDue, taskStatus, googleCalendarUrl, intervalLabel, buildTaskCompletion, isDoneToday } from '../utils/schedule';
import RowActions, { FormButtons, EditingBadge } from './RowActions';
import InfoTip from './InfoTip';
import Tooltip from './Tooltip';
import WaterChangeDoneDialog from './WaterChangeDoneDialog';
import PushSetup from './PushSetup';
import { browserTimeZone, pushDeviceState } from '../utils/push';
import { PUSH_VAPID_KEY } from '../services/firebase';

const EMPTY_TASK = { title: '', category: 'WaterChange', interval: '7', customInterval: '', dueDate: '', time: '', notes: '', notify: false };
const DEFAULT_NOTIFY_TIME = '09:00';

export function StatusChip({ task, t }) {
  const s = taskStatus(task);
  const cls = {
    overdue: 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300',
    today: 'bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300',
    soon: 'bg-sky-100 dark:bg-sky-900/40 text-sky-700 dark:text-sky-300',
    later: 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300',
  }[s.kind];
  const label = s.kind === 'overdue' ? t.taskOverdue.replace('{n}', s.days)
    : s.kind === 'today' ? t.taskDueToday
    : s.days === 1 ? t.taskTomorrow
    : t.taskInDays.replace('{n}', s.days);
  return <span className={`text-xs font-medium px-2 py-0.5 rounded-full whitespace-nowrap ${cls}`}>{label}</span>;
}

// "Done" button: disabled while saving (prevents double clicks); shows a "done today" chip afterwards.
// Water-change tasks open a dialog that records the actual change (date, %, notes) in `waterChanges`.
export function TaskDoneButton({ task, profile, onMutateMany, t, lang, compact = false }) {
  const [busy, setBusy] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const isWaterChange = task.category === 'WaterChange';
  if (isDoneToday(task)) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 text-xs font-medium whitespace-nowrap">
        <Check className="w-3.5 h-3.5" /> {t.taskDoneToday}
      </span>
    );
  }
  const handleClick = async () => {
    if (busy) return;
    if (isWaterChange) {
      setDialogOpen(true);
      return;
    }
    setBusy(true);
    await onMutateMany(buildTaskCompletion(task, true));
    setBusy(false);
  };
  const hint = isWaterChange ? t.taskDoneWaterChangeHint : t.taskDoneHint;
  return (
    <>
      <Tooltip label={hint}>
        {compact ? (
          <button type="button" onClick={handleClick} disabled={busy} className="p-1 rounded text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 shrink-0 disabled:opacity-40" aria-label={t.taskDone}>
            <Check className="w-4 h-4" />
          </button>
        ) : (
          <button type="button" onClick={handleClick} disabled={busy} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700 disabled:opacity-60">
            <Check className="w-3.5 h-3.5" /> {busy ? t.saving : t.taskDone}
          </button>
        )}
      </Tooltip>
      {dialogOpen && (
        <WaterChangeDoneDialog task={task} profile={profile} onMutateMany={onMutateMany} onClose={() => setDialogOpen(false)} t={t} lang={lang} />
      )}
    </>
  );
}

export default function ScheduleTab({ profile, onMutate, onMutateMany, t, lang, userEmail, uid }) {
  const [form, setForm] = useState(() => ({ ...EMPTY_TASK, dueDate: getTodayISO() }));
  const [editing, setEditing] = useState(null);
  const formRef = useRef(null);

  const tasks = sortTasksByDue(profile.maintenanceTasks || []);
  const isCustom = form.interval === 'custom';

  const resetForm = () => {
    setForm({ ...EMPTY_TASK, dueDate: getTodayISO() });
    setEditing(null);
  };

  const startEdit = (task) => {
    const n = Number(task.intervalDays) || 0;
    const preset = TASK_INTERVAL_PRESETS.includes(n);
    setForm({
      title: task.title || '',
      category: task.category || 'General',
      interval: preset ? String(n) : 'custom',
      customInterval: preset ? '' : String(n),
      dueDate: task.dueDate || getTodayISO(),
      time: task.time || '',
      notes: task.notes || '',
      notify: task.notify === true,
    });
    setEditing(task);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.dueDate) return;
    const intervalDays = isCustom ? Math.max(0, Math.round(Number(form.customInterval) || 0)) : Number(form.interval);
    const entry = {
      ...(editing || { id: newId('tk'), createdAt: new Date().toISOString() }),
      title: form.title.trim(),
      category: form.category,
      intervalDays,
      dueDate: form.dueDate,
      time: form.time || '',
      notes: form.notes.trim(),
    };
    // Phone notification: sent at dueDate + time in the time zone of the device that saved the task.
    if (form.notify && form.time) {
      entry.notify = true;
      entry.notifyTz = browserTimeZone();
    } else {
      delete entry.notify; // never write undefined; absent = no notification
      delete entry.notifyTz;
    }
    const ok = await onMutate('maintenanceTasks', (list) => upsertById(list, entry));
    if (ok) resetForm();
  };

  const handleDelete = async (id) => {
    const ok = await onMutate('maintenanceTasks', (list) => removeById(list, id));
    if (ok && editing?.id === id) resetForm();
  };

  const calendarDetails = (task) =>
    [
      `${t.taskCategory}: ${t.logCategories[task.category] || task.category}`,
      task.notes,
      `${t.appTitle}: ${window.location.origin}${window.location.pathname}`,
    ].filter(Boolean).join('\n');

  const inputCls = 'w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm';
  const labelCls = 'block text-xs text-slate-600 dark:text-slate-300 mb-1';
  const iconBtn = 'p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-700';

  return (
    <div className="space-y-6">
      <PushSetup uid={uid} t={t} lang={lang} />
      <form ref={formRef} onSubmit={handleSubmit} className={`rounded-2xl bg-white dark:bg-slate-800 p-5 shadow-sm border space-y-4 scroll-mt-20 ${editing ? 'border-amber-400 dark:border-amber-600' : 'border-slate-200 dark:border-slate-700'}`}>
        <h3 className="font-bold flex flex-wrap items-center gap-2">
          <CalendarClock className="w-5 h-5 text-violet-500" /> {editing ? t.editTask : t.addTask}
          <InfoTip topic="scheduleReminders" lang={lang} t={t} />
          {editing && <EditingBadge t={t} />}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div className="sm:col-span-2 lg:col-span-1">
            <label className={labelCls}>{t.taskTitle} *</label>
            <input className={inputCls} placeholder={t.taskTitlePlaceholder} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          </div>
          <div>
            <label className={labelCls}>{t.taskCategory}</label>
            <select className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {LOG_CATEGORIES.map((c) => <option key={c} value={c}>{t.logCategories[c]}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>{t.taskRepeat}</label>
            <div className="flex gap-2">
              <select className={inputCls} value={form.interval} onChange={(e) => setForm({ ...form, interval: e.target.value })}>
                {TASK_INTERVAL_PRESETS.map((n) => <option key={n} value={String(n)}>{intervalLabel(n, t)}</option>)}
                <option value="custom">{t.repeatCustom}</option>
              </select>
              {isCustom && (
                <input type="number" min="1" className={`${inputCls} max-w-[90px]`} placeholder={t.days} value={form.customInterval} onChange={(e) => setForm({ ...form, customInterval: e.target.value })} required />
              )}
            </div>
          </div>
          <div>
            <label className={labelCls}>{editing ? t.taskNextDue : t.taskFirstDue}</label>
            <input type="date" className={inputCls} value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} required />
          </div>
          <div>
            <label className={labelCls}>{t.taskTime}</label>
            <input type="time" className={inputCls} value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} required={form.notify} />
          </div>
          <div>
            <label className={labelCls}>{t.notes}</label>
            <input className={inputCls} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
        </div>
        <div className="space-y-1">
          <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              className="rounded"
              checked={form.notify}
              onChange={(e) => setForm({ ...form, notify: e.target.checked, time: e.target.checked && !form.time ? DEFAULT_NOTIFY_TIME : form.time })}
            />
            <Bell className="w-4 h-4 text-violet-500" /> {t.taskNotify}
          </label>
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.taskNotifyHint}</p>
          {form.notify && pushDeviceState(!!PUSH_VAPID_KEY) !== 'enabled' && (
            <p className="text-xs text-amber-700 dark:text-amber-400">{t.taskNotifyDeviceOff}</p>
          )}
        </div>
        <div className="flex flex-wrap gap-3">
          <FormButtons editing={!!editing} onCancel={resetForm} t={t} colorCls="bg-violet-600 hover:bg-violet-700" />
        </div>
      </form>

      {tasks.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-slate-800 p-8 text-center text-sm text-slate-500 border border-slate-200 dark:border-slate-700">{t.noTasks}</div>
      ) : (
        <div className="space-y-2">
          {tasks.map((task) => {
            const recurring = Number(task.intervalDays) > 0;
            return (
              <div key={task.id} className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-white dark:bg-slate-800 p-4 border ${editing?.id === task.id ? 'border-amber-400 dark:border-amber-600' : 'border-slate-200 dark:border-slate-700'}`}>
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm">{task.title}</span>
                    <StatusChip task={task} t={t} />
                    {task.notify === true && task.time && (
                      <Tooltip label={t.tipNotifyOn.replace('{time}', task.time)}>
                        <span role="img" className="inline-flex text-violet-500 dark:text-violet-400" aria-label={t.tipNotifyOn.replace('{time}', task.time)} tabIndex={0}>
                          <Bell className="w-3.5 h-3.5" />
                        </span>
                      </Tooltip>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <span>{t.logCategories[task.category] || task.category}</span>
                    <span>• {intervalLabel(task.intervalDays, t)}</span>
                    <span>• {formatDate(task.dueDate)}{task.time ? ` ${task.time}` : ''}</span>
                    {task.lastDone && <span>• {t.taskLastDone}: {formatDate(task.lastDone)}</span>}
                  </div>
                  {task.notes && <div className="text-xs text-slate-500">{task.notes}</div>}
                </div>
                <RowActions onEdit={() => startEdit(task)} onDelete={() => handleDelete(task.id)} t={t}>
                  <TaskDoneButton task={task} profile={profile} onMutateMany={onMutateMany} t={t} lang={lang} />
                  {recurring && (
                    <Tooltip label={t.taskSkip}>
                      <button type="button" onClick={() => onMutateMany(buildTaskCompletion(task, false))} className={`${iconBtn} text-slate-500 dark:text-slate-400`} aria-label={t.taskSkip}>
                        <SkipForward className="w-4 h-4 rtl:-scale-x-100" />
                      </button>
                    </Tooltip>
                  )}
                  <Tooltip label={t.tipAddToCalendar}>
                    <a
                      href={googleCalendarUrl(task, { profileName: profile.name, details: calendarDetails(task), email: userEmail })}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${iconBtn} text-violet-600 dark:text-violet-400`}
                      aria-label={t.addToCalendar}
                    >
                      <CalendarPlus className="w-4 h-4" />
                    </a>
                  </Tooltip>
                </RowActions>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
