import React, { useState } from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { PieChart as PieIcon, BarChart3 } from 'lucide-react';
import { formatMoney } from '../utils/products';
import InfoTip from './InfoTip';

const MONTHS_SHORT = {
  he: ['ינו', 'פבר', 'מרץ', 'אפר', 'מאי', 'יונ', 'יול', 'אוג', 'ספט', 'אוק', 'נוב', 'דצמ'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};

function monthLabel(ym, lang) {
  const [y, m] = ym.split('-').map(Number);
  return `${(MONTHS_SHORT[lang] || MONTHS_SHORT.en)[m - 1]} ${String(y).slice(2)}`;
}

// Spending breakdown: share per category (donut + ranked list) and purchases per month (bars).
export default function ProductCharts({ summary, t, lang }) {
  const [view, setView] = useState('category');
  const money = (v) => formatMoney(v, lang);
  const tabBtn = (id, Icon, label) => (
    <button
      type="button"
      onClick={() => setView(id)}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ${view === id ? 'bg-teal-600 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'}`}
      aria-pressed={view === id}
    >
      <Icon className="w-3.5 h-3.5" /> {label}
    </button>
  );

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-800 p-5 shadow-sm border border-slate-200 dark:border-slate-700 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold text-sm flex items-center gap-1">{t.productsSpendingBreakdown}<InfoTip topic="productsCharts" lang={lang} t={t} /></h3>
        <div className="flex gap-2">
          {tabBtn('category', PieIcon, t.productsByCategory)}
          {tabBtn('month', BarChart3, t.productsByMonth)}
        </div>
      </div>

      {view === 'category' && (
        summary.categories.length === 0 ? (
          <div className="h-40 flex items-center justify-center text-sm text-slate-500">{t.productsNoChartData}</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
            <div className="h-56" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={summary.categories} dataKey="value" nameKey="key" innerRadius="55%" outerRadius="90%" paddingAngle={1} stroke="none">
                    {summary.categories.map((c) => <Cell key={c.key} fill={c.color} />)}
                  </Pie>
                  <Tooltip formatter={(v, key) => [money(v), t.productCategories[key] || key]} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="space-y-1.5 text-sm">
              {summary.categories.map((c) => (
                <li key={c.key} className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: c.color }} />
                  <span className="flex-1 min-w-0 truncate">{t.productCategories[c.key] || c.key}</span>
                  <span className="text-xs text-slate-500 tabular-nums">{Math.round(c.share * 100)}%</span>
                  <span className="font-semibold tabular-nums w-24 text-end">{money(c.value)}</span>
                </li>
              ))}
            </ul>
          </div>
        )
      )}

      {view === 'month' && (
        summary.months.length === 0 ? (
          <div className="h-40 flex items-center justify-center text-sm text-slate-500">{t.productsNoMonthData}</div>
        ) : (
          <div className="h-56" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.months} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.25} vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} tickFormatter={(m) => monthLabel(m, lang)} />
                <YAxis tick={{ fontSize: 11 }} width={56} tickFormatter={(v) => money(v)} />
                <Tooltip labelFormatter={(m) => monthLabel(m, lang)} formatter={(v) => [money(v), t.productsPurchases]} />
                <Bar dataKey="value" fill="#0d9488" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )
      )}
    </div>
  );
}
