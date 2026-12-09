import React, { useState } from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ReferenceArea } from 'recharts';
import { WATER_PARAMETERS } from '../config/catalogs';

export default function ChartsTab({ profile, lang }) {
  const [rangeDays, setRangeDays] = useState(0); // 0 = All
  const params = WATER_PARAMETERS.filter((p) => p.types.includes(profile.type || 'freshwater'));

  const cutoff = rangeDays > 0 ? new Date(Date.now() - rangeDays * 86400000).toISOString().split('T')[0] : '';
  const tests = [...(profile.waterTests || [])]
    .filter((t) => !cutoff || t.date >= cutoff)
    .sort((a, b) => a.date.localeCompare(b.date));

  const paramsWithData = params.filter((p) => tests.some((t) => t[p.key] !== undefined));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {[
          { d: 7, l: lang === 'he' ? 'שבוע אחרון' : '7 Days' },
          { d: 30, l: lang === 'he' ? 'חודש אחרון' : '30 Days' },
          { d: 90, l: lang === 'he' ? '3 חודשים' : '90 Days' },
          { d: 0, l: lang === 'he' ? 'הכל' : 'All Time' },
        ].map((btn) => (
          <button
            key={btn.d}
            onClick={() => setRangeDays(btn.d)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
              rangeDays === btn.d
                ? 'bg-teal-600 text-white'
                : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700'
            }`}
          >
            {btn.l}
          </button>
        ))}
      </div>

      {paramsWithData.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-slate-800 p-8 text-center text-slate-500 border border-slate-200 dark:border-slate-700">
          {lang === 'he' ? 'אין עדיין מספיק מדידות להצגת גרפים.' : 'No water test data yet to display charts.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {paramsWithData.map((p) => {
            const chartData = tests
              .filter((t) => t[p.key] !== undefined)
              .map((t) => ({ date: t.date, value: t[p.key] }));

            return (
              <div key={p.key} className="rounded-2xl bg-white dark:bg-slate-800 p-5 shadow-sm border border-slate-200 dark:border-slate-700">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-bold text-sm">
                    {p.label} — {lang === 'he' ? p.nameHe : p.nameEn} {p.unit && `(${p.unit})`}
                  </h4>
                  <span className="text-xs text-slate-500">
                    {lang === 'he' ? 'טווח תקין:' : 'Target:'} {p.min}–{p.max}
                  </span>
                </div>
                <div className="h-56" dir="ltr">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 5, right: 15, left: -10, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.25} />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} domain={['auto', 'auto']} />
                      <Tooltip />
                      <ReferenceArea y1={p.min} y2={p.max} fill="#10b981" fillOpacity={0.12} />
                      <Line type="monotone" dataKey="value" stroke={p.color} strokeWidth={2.5} dot={{ r: 4 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
