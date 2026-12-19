import React, { useState } from 'react';
import { Settings2, ArrowUp, ArrowDown, X, Plus, RotateCcw, Check, Leaf, Fish } from 'lucide-react';
import { WATER_PARAMETERS } from '../config/catalogs';
import { DASHBOARD_WIDGETS, DEFAULT_DASHBOARD, CHART_WIDGET_PREFIX, widgetSize, isKnownWidget } from '../config/dashboard';
import { calculateTankVolumes, daysSince, calculateLightingMetrics, estimateCO2, getParamStatus, getISODateDaysAgo, formatDate } from '../utils/calculations';
import { sortTasksByDue } from '../utils/schedule';
import InfoTip from './InfoTip';
import ParamChart from './ParamChart';
import { StatusChip, TaskDoneButton } from './ScheduleTab';
import { PhotoThumb } from './Photo';
import Tooltip from './Tooltip';
import { summarizeExpenses, formatMoney } from '../utils/products';

const SIZE_CLS = {
  small: 'col-span-1',
  half: 'col-span-2',
  wide: 'col-span-2 lg:col-span-4',
};

const STATUS_CARD_CLS = {
  ok: 'border-emerald-300 bg-emerald-50 dark:bg-emerald-900/20 dark:border-emerald-800',
  warn: 'border-amber-300 bg-amber-50 dark:bg-amber-900/20 dark:border-amber-800',
  danger: 'border-red-300 bg-red-50 dark:bg-red-900/20 dark:border-red-800',
};

const CARD = 'rounded-2xl bg-white dark:bg-slate-800 p-4 border border-slate-200 dark:border-slate-700 h-full';

function Card({ title, info, children, action }) {
  return (
    <div className={CARD}>
      <div className="flex items-center justify-between gap-2 mb-1">
        <div className="text-xs text-slate-500 flex items-center gap-1">{title}{info}</div>
        {action}
      </div>
      {children}
    </div>
  );
}

function StatCard({ title, info, value, valueCls = '', sub }) {
  return (
    <Card title={title} info={info}>
      <div className={`text-2xl font-bold ${valueCls}`}>{value}</div>
      {sub && <div className="text-xs text-slate-500">{sub}</div>}
    </Card>
  );
}

function LinkButton({ onClick, children }) {
  return (
    <button type="button" onClick={onClick} className="text-xs text-teal-600 dark:text-teal-400 hover:underline whitespace-nowrap">
      {children}
    </button>
  );
}

// Latest value of each parameter (not only from the newest test), so rarely-measured params still show.
function latestValues(tests, params) {
  const out = [];
  for (const p of params) {
    const test = tests.find((x) => x[p.key] !== undefined);
    if (test) out.push({ param: p, value: test[p.key], date: test.date });
  }
  return out;
}

export default function Dashboard({ profile, t, lang, layout, onLayoutChange, onMutateMany, onNavigate }) {
  const [editMode, setEditMode] = useState(false);
  const tankType = profile.type || 'freshwater';
  const params = WATER_PARAMETERS.filter((p) => p.types.includes(tankType));
  const paramKeys = WATER_PARAMETERS.map((p) => p.key);
  const tests = profile.waterTests || []; // newest first
  const info = (topic) => <InfoTip topic={topic} lang={lang} t={t} />;

  // Unknown ids (e.g. from a newer app version) are ignored; charts for params not used by this tank type are hidden.
  const visible = layout.filter((id) => isKnownWidget(id, paramKeys));
  const shown = visible.filter((id) => !id.startsWith(CHART_WIDGET_PREFIX) || params.some((p) => `${CHART_WIDGET_PREFIX}${p.key}` === id));

  const move = (id, delta) => {
    const i = visible.indexOf(id);
    const j = i + delta;
    if (i < 0 || j < 0 || j >= visible.length) return;
    const next = [...visible];
    [next[i], next[j]] = [next[j], next[i]];
    onLayoutChange(next);
  };
  const remove = (id) => onLayoutChange(visible.filter((x) => x !== id));
  const add = (id) => onLayoutChange([...visible, id]);

  const widgetTitle = (id) => {
    if (id.startsWith(CHART_WIDGET_PREFIX)) {
      const p = WATER_PARAMETERS.find((x) => `${CHART_WIDGET_PREFIX}${x.key}` === id);
      return `${t.chartOf} ${p ? (lang === 'he' ? p.nameHe : p.nameEn) : id}`;
    }
    return t.widgets[id] || id;
  };

  // ---- Widget renderers -------------------------------------------------------------------------
  const vols = calculateTankVolumes(profile.length, profile.width, profile.height, profile.glassThickness);
  const lightMetrics = calculateLightingMetrics(profile);
  const lastWC = profile.waterChanges?.[0];
  const wcDays = lastWC ? daysSince(lastWC.date) : null;
  const daysAgoText = (n) => (n === null ? t.never : n === 0 ? t.today : t.daysAgo.replace('{n}', n));

  const renderWidget = (id) => {
    if (id.startsWith(CHART_WIDGET_PREFIX)) {
      const param = WATER_PARAMETERS.find((p) => `${CHART_WIDGET_PREFIX}${p.key}` === id);
      const cutoff = getISODateDaysAgo(90);
      const chartTests = [...tests].filter((x) => x.date >= cutoff).sort((a, b) => a.date.localeCompare(b.date));
      return <ParamChart param={param} tests={chartTests} tankType={tankType} t={t} lang={lang} heightCls="h-48" titleSuffix={` · ${t.range90}`} />;
    }

    switch (id) {
      case 'expenses': {
        const s = summarizeExpenses(profile.products || []);
        return (
          <Card title={t.widgets.expenses} info={info('productsTotal')} action={<LinkButton onClick={() => onNavigate('products')}>{t.viewAll}</LinkButton>}>
            <div className="text-2xl font-bold tabular-nums">{formatMoney(s.total, lang)}</div>
            <div className="text-xs text-slate-500">
              {t.productsCount.replace('{n}', s.count)}
              {s.missingPrice.length > 0 && <span className="text-amber-600 dark:text-amber-400"> · {t.productsMissingPriceShort.replace('{n}', s.missingPrice.length)}</span>}
            </div>
          </Card>
        );
      }
      case 'volume':
        return (
          <StatCard
            title={t.actualVolume}
            info={info('actualVolume')}
            value={`${profile.actualVolume || vols.net} L`}
            valueCls="text-teal-600 dark:text-teal-400"
            sub={`${tankType === 'saltwater' ? t.saltwater : t.freshwater} • ${profile.techLevel === 'highTech' ? t.highTech : t.lowTech}`}
          />
        );
      case 'tankAge': {
        const age = daysSince(profile.setupDate);
        return <StatCard title={t.tankAge} info={info('tankAge')} value={age !== null ? `${age} ${t.days}` : '—'} sub={formatDate(profile.setupDate)} />;
      }
      case 'lastWaterChange':
        return (
          <StatCard
            title={t.lastWaterChange}
            info={info('lastWaterChange')}
            value={daysAgoText(wcDays)}
            valueCls="text-sky-600 dark:text-sky-400"
            sub={lastWC ? `${lastWC.percentage}% (${formatDate(lastWC.date)})` : ''}
          />
        );
      case 'lastTest': {
        const last = tests[0];
        return <StatCard title={t.widgets.lastTest} info={info('lastTest')} value={daysAgoText(last ? daysSince(last.date) : null)} sub={formatDate(last?.date)} />;
      }
      case 'par':
        return (
          <StatCard
            title={t.estimatedPar}
            info={info('par')}
            value={lightMetrics.valid ? lightMetrics.ppfdSubstrate : t.notAvailable}
            valueCls="text-amber-600 dark:text-amber-400"
            sub={lightMetrics.valid ? `${t.lightLevels[lightMetrics.level] || lightMetrics.level} · µmol/m²/s` : '—'}
          />
        );
      case 'dli':
        return (
          <StatCard
            title={t.dliLabel}
            info={info('dli')}
            value={lightMetrics.valid ? lightMetrics.dli : t.notAvailable}
            valueCls="text-amber-600 dark:text-amber-400"
            sub={lightMetrics.valid ? `mol/m²/day (${lightMetrics.avgHours}h)` : '—'}
          />
        );
      case 'co2': {
        const test = tests.find((x) => x.ph !== undefined && x.kh !== undefined);
        const est = test ? estimateCO2(test.ph, test.kh) : null;
        return (
          <StatCard
            title={t.co2Estimate}
            info={info('co2Estimate')}
            value={est !== null ? `~${est}` : t.notAvailable}
            valueCls="text-teal-600 dark:text-teal-400"
            sub={est !== null ? `mg/L (${formatDate(test.date)})` : '—'}
          />
        );
      }
      case 'nextTask': {
        const next = sortTasksByDue(profile.maintenanceTasks || [])[0];
        return (
          <Card title={t.widgets.nextTask} info={info('nextTask')}>
            {next ? (
              <>
                <div className="font-bold text-base truncate">{next.title}</div>
                <div className="mt-1"><StatusChip task={next} t={t} /></div>
              </>
            ) : (
              <div className="text-sm text-slate-500 mt-1">{t.noTasks}</div>
            )}
          </Card>
        );
      }
      case 'waterParams': {
        const values = latestValues(tests, params);
        const newest = tests[0]?.date;
        return (
          <div className={`${CARD} p-5`}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-base">
                {t.waterTests} {newest && <span className="text-xs font-normal text-slate-500">({formatDate(newest)})</span>}
              </h3>
              <LinkButton onClick={() => onNavigate('tests')}>{t.addWaterTest}</LinkButton>
            </div>
            {values.length ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                {values.map(({ param: p, value, date }) => (
                  <div key={p.key} className={`rounded-xl border p-3 ${STATUS_CARD_CLS[getParamStatus(p, value, tankType)] || 'border-slate-200 dark:border-slate-700'}`}>
                    <div className="text-xs font-medium text-slate-600 dark:text-slate-300 flex items-center gap-1">
                      {p.label} <InfoTip param={p.key} tankType={tankType} lang={lang} t={t} />
                    </div>
                    <div className="text-xl font-bold mt-0.5">{value} <span className="text-xs font-normal">{p.unit}</span></div>
                    {date !== newest && <div className="text-[11px] text-slate-500">{formatDate(date)}</div>}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">{t.noWaterTests}</p>
            )}
          </div>
        );
      }
      case 'tasks': {
        const list = sortTasksByDue(profile.maintenanceTasks || []).slice(0, 5);
        return (
          <div className={`${CARD} p-5`}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-base">{t.widgets.tasks}</h3>
              <LinkButton onClick={() => onNavigate('schedule')}>{t.viewAll}</LinkButton>
            </div>
            {list.length ? (
              <ul className="space-y-2">
                {list.map((task) => (
                  <li key={task.id} className="flex items-center justify-between gap-2 text-sm">
                    <div className="min-w-0 flex items-center gap-2 flex-wrap">
                      <span className="font-medium truncate">{task.title}</span>
                      <StatusChip task={task} t={t} />
                    </div>
                    <TaskDoneButton task={task} profile={profile} onMutateMany={onMutateMany} t={t} lang={lang} compact />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-500">{t.noTasks}</p>
            )}
          </div>
        );
      }
      case 'recentLogs': {
        const logs = (profile.maintenanceLogs || []).slice(0, 5);
        return (
          <div className={`${CARD} p-5`}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-base">{t.widgets.recentLogs}</h3>
              <LinkButton onClick={() => onNavigate('logbook')}>{t.viewAll}</LinkButton>
            </div>
            {logs.length ? (
              <ul className="space-y-2">
                {logs.map((m) => (
                  <li key={m.id} className="text-sm">
                    <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">{formatDate(m.date)} • {t.logCategories[m.category] || m.category}</span>
                    <div className="truncate">{m.notes}</div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-500">{t.noLogs}</p>
            )}
          </div>
        );
      }
      case 'inhabitants': {
        const plants = profile.plants || [];
        const animals = profile.livestock || [];
        const animalCount = animals.reduce((sum, a) => sum + (Number(a.quantity) || 1), 0);
        const withPhotos = [...plants, ...animals].filter((x) => x.photoId).slice(0, 6);
        return (
          <div className={`${CARD} p-5`}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-base">{t.inhabitants}</h3>
              <LinkButton onClick={() => onNavigate('inhabitants')}>{t.viewAll}</LinkButton>
            </div>
            <div className="flex gap-6 text-sm">
              <span className="flex items-center gap-1.5"><Leaf className="w-4 h-4 text-emerald-600" /> {plants.length} {t.plants}</span>
              <span className="flex items-center gap-1.5"><Fish className="w-4 h-4 text-sky-600" /> {animalCount} {t.livestock}</span>
            </div>
            {withPhotos.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {withPhotos.map((x) => <PhotoThumb key={x.id} photoId={x.photoId} alt={x.name} t={t} size="w-14 h-14" />)}
              </div>
            )}
          </div>
        );
      }
      default:
        return null;
    }
  };

  // ---- Edit mode helpers -----------------------------------------------------------------------
  const hiddenWidgets = DASHBOARD_WIDGETS.map((w) => w.id).filter((id) => !visible.includes(id));
  const hiddenCharts = params.map((p) => `${CHART_WIDGET_PREFIX}${p.key}`).filter((id) => !visible.includes(id));
  const chipCls = 'inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-dashed border-slate-300 dark:border-slate-600 text-xs hover:bg-slate-100 dark:hover:bg-slate-700';
  const ctrlBtn = 'p-1 rounded bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-30';

  return (
    <div className="space-y-4">
      <div className="flex justify-end gap-2">
        {editMode && (
          <button type="button" onClick={() => onLayoutChange(DEFAULT_DASHBOARD)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs hover:bg-slate-100 dark:hover:bg-slate-800">
            <RotateCcw className="w-3.5 h-3.5" /> {t.resetDashboard}
          </button>
        )}
        <button
          type="button"
          onClick={() => setEditMode((v) => !v)}
          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium ${editMode ? 'bg-teal-600 text-white hover:bg-teal-700' : 'border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
        >
          {editMode ? <><Check className="w-3.5 h-3.5" /> {t.doneEditing}</> : <><Settings2 className="w-3.5 h-3.5" /> {t.editDashboard}</>}
        </button>
      </div>

      {editMode && (
        <div className="rounded-2xl border-2 border-dashed border-teal-300 dark:border-teal-800 bg-teal-50/50 dark:bg-teal-950/20 p-4 space-y-3">
          <p className="text-xs text-slate-600 dark:text-slate-300">{t.editDashboardHint}</p>
          {hiddenWidgets.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {hiddenWidgets.map((id) => (
                <button key={id} type="button" onClick={() => add(id)} className={chipCls}><Plus className="w-3 h-3" /> {widgetTitle(id)}</button>
              ))}
            </div>
          )}
          {hiddenCharts.length > 0 && (
            <div>
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">{t.addChartWidget}</div>
              <div className="flex flex-wrap gap-2">
                {hiddenCharts.map((id) => (
                  <button key={id} type="button" onClick={() => add(id)} className={chipCls}><Plus className="w-3 h-3" /> {widgetTitle(id)}</button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {shown.length === 0 && !editMode ? (
        <div className="rounded-2xl bg-white dark:bg-slate-800 p-8 text-center text-sm text-slate-500 border border-slate-200 dark:border-slate-700">{t.emptyDashboard}</div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {shown.map((id) => (
            <div key={id} className={`relative ${SIZE_CLS[widgetSize(id)]} ${editMode ? 'ring-2 ring-teal-400/60 rounded-2xl' : ''}`}>
              {renderWidget(id)}
              {editMode && (
                <div className="absolute top-1.5 end-1.5 flex gap-1 z-10">
                  <Tooltip label={t.moveEarlier}>
                    <button type="button" onClick={() => move(id, -1)} disabled={visible.indexOf(id) === 0} className={ctrlBtn} aria-label={t.moveEarlier}>
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                  </Tooltip>
                  <Tooltip label={t.moveLater}>
                    <button type="button" onClick={() => move(id, 1)} disabled={visible.indexOf(id) === visible.length - 1} className={ctrlBtn} aria-label={t.moveLater}>
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </Tooltip>
                  <Tooltip label={t.removeWidget}>
                    <button type="button" onClick={() => remove(id)} className={`${ctrlBtn} text-red-600`} aria-label={t.removeWidget}>
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </Tooltip>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
