import React from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ReferenceArea } from 'recharts';
import { getParamRange, formatDate } from '../utils/calculations';
import InfoTip from './InfoTip';

// Line chart of one water parameter with its target range shaded.
// `tests` must be sorted oldest -> newest.
export default function ParamChart({ param, tests, tankType, t, lang, heightCls = 'h-56', titleSuffix = '' }) {
  const range = getParamRange(param, tankType);
  const chartData = tests
    .filter((x) => x[param.key] !== undefined)
    .map((x) => ({ date: x.date, value: x[param.key] }));

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-800 p-5 shadow-sm border border-slate-200 dark:border-slate-700 h-full">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h4 className="font-bold text-sm flex items-center gap-1">
          {param.label} — {lang === 'he' ? param.nameHe : param.nameEn} {param.unit && `(${param.unit})`}{titleSuffix}
          <InfoTip param={param.key} tankType={tankType} lang={lang} t={t} />
        </h4>
        <span className="text-xs text-slate-500">
          {t.targetRange} <span dir="ltr">{range.min}–{range.max}</span>
        </span>
      </div>
      {chartData.length === 0 ? (
        <div className={`${heightCls} flex items-center justify-center text-sm text-slate-500`}>{t.noChartData}</div>
      ) : (
        <div className={heightCls} dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 5, right: 15, left: -10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.25} />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(d) => formatDate(d, { short: true })} />
              <YAxis tick={{ fontSize: 11 }} domain={['auto', 'auto']} />
              <Tooltip labelFormatter={(d) => formatDate(d)} />
              <ReferenceArea y1={range.min} y2={range.max} fill="#10b981" fillOpacity={0.12} />
              <Line type="monotone" dataKey="value" stroke={param.color} strokeWidth={2.5} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
