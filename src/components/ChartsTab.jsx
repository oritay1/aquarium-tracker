import React, { useState } from 'react';
import { WATER_PARAMETERS } from '../config/catalogs';
import { getISODateDaysAgo } from '../utils/calculations';
import ParamChart from './ParamChart';

export default function ChartsTab({ profile, t, lang }) {
  const [rangeDays, setRangeDays] = useState(0); // 0 = All
  const tankType = profile.type || 'freshwater';
  const params = WATER_PARAMETERS.filter((p) => p.types.includes(tankType));

  const cutoff = rangeDays > 0 ? getISODateDaysAgo(rangeDays) : '';
  const tests = [...(profile.waterTests || [])]
    .filter((x) => !cutoff || x.date >= cutoff)
    .sort((a, b) => a.date.localeCompare(b.date));

  const paramsWithData = params.filter((p) => tests.some((x) => x[p.key] !== undefined));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {[
          { d: 7, l: t.range7 },
          { d: 30, l: t.range30 },
          { d: 90, l: t.range90 },
          { d: 0, l: t.rangeAll },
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
          {t.noChartData}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {paramsWithData.map((p) => {
            return <ParamChart key={p.key} param={p} tests={tests} tankType={tankType} t={t} lang={lang} />;
          })}
        </div>
      )}
    </div>
  );
}
