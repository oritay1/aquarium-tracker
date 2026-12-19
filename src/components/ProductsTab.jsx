import React, { useMemo, useRef, useState } from 'react';
import { Package, Plus, Sparkles, Search, AlertCircle, ExternalLink, Link2, ChevronDown } from 'lucide-react';
import { PRODUCT_CATEGORIES, PRODUCT_LIMITS } from '../config/products';
import { removeById } from '../utils/lists';
import { summarizeExpenses, sortProducts, hasPrice, productNetCost, formatMoney, toPrice } from '../utils/products';
import { formatDate } from '../utils/calculations';
import { deletePhoto } from '../services/firebase';
import RowActions from './RowActions';
import { PhotoThumb } from './Photo';
import InfoTip from './InfoTip';
import Tooltip from './Tooltip';
import ProductForm from './ProductForm';
import ProductCharts from './ProductCharts';
import AiImportDialog from './AiImportDialog';

const CATEGORY_COLOR = Object.fromEntries(PRODUCT_CATEGORIES.map((c) => [c.key, c.color]));
const STATUS_CLS = {
  inUse: 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300',
  notInUse: 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300',
  sold: 'bg-sky-100 dark:bg-sky-900/40 text-sky-700 dark:text-sky-300',
  discarded: 'bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300',
};
const GROUPS = [
  { id: 'inUse', statuses: ['inUse'] },
  { id: 'notInUse', statuses: ['notInUse'] },
  { id: 'gone', statuses: ['sold', 'discarded'] },
];
const groupOf = (p) => GROUPS.find((g) => g.statuses.includes(p.status))?.id || 'inUse';

function ProductRow({ p, editingId, onEdit, onDelete, t, lang }) {
  const [open, setOpen] = useState(false);
  const fields = p.fields || [];
  const money = (v) => formatMoney(v, lang);
  const price = toPrice(p.price);
  const sale = toPrice(p.salePrice);
  return (
    <div className={`rounded-xl bg-white dark:bg-slate-800 p-3 border ${editingId === p.id ? 'border-amber-400 dark:border-amber-600' : 'border-slate-200 dark:border-slate-700'}`}>
      <div className="flex items-start gap-3">
        <PhotoThumb photoId={p.photoId} alt={p.name} t={t} />
        <div className="flex-1 min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-semibold text-sm">{p.name}</span>
            {Number(p.quantity) > 1 && <span className="text-xs font-bold text-teal-600 dark:text-teal-400">×{p.quantity}</span>}
            <span className={`text-[11px] px-2 py-0.5 rounded-full ${STATUS_CLS[p.status] || STATUS_CLS.inUse}`}>{t.productStatuses[p.status] || p.status}</span>
            {p.source && (
              <Tooltip label={t.productLinkedFrom[p.source.type] || ''}>
                <span role="img" tabIndex={0} aria-label={t.productLinkedFrom[p.source.type] || ''} className="text-slate-400"><Link2 className="w-3.5 h-3.5" /></span>
              </Tooltip>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: CATEGORY_COLOR[p.category] || CATEGORY_COLOR.Other }} />
              {t.productCategories[p.category] || p.category}
            </span>
            {(p.brand || p.model) && <span>{[p.brand, p.model].filter(Boolean).join(' ')}</span>}
            {p.store && <span>{p.store}</span>}
            {p.purchaseDate && <span>{formatDate(p.purchaseDate)}</span>}
          </div>
          {p.notes && <div className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-line">{p.notes}</div>}
          {fields.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {(open ? fields : fields.slice(0, 3)).map((f) => (
                <span key={f.id || f.label} className="text-[11px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                  <span className="text-slate-500 dark:text-slate-400">{f.label}:</span> {f.value}
                </span>
              ))}
              {fields.length > 3 && (
                <button type="button" onClick={() => setOpen((v) => !v)} className="inline-flex items-center gap-0.5 text-[11px] text-teal-600 dark:text-teal-400 hover:underline" aria-expanded={open}>
                  <ChevronDown className={`w-3 h-3 transition-transform ${open ? 'rotate-180' : ''}`} />
                  {open ? t.showLess : t.productMoreFields.replace('{n}', fields.length - 3)}
                </button>
              )}
            </div>
          )}
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
          {price === null ? (
            <button type="button" onClick={onEdit} className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300 hover:underline">
              <AlertCircle className="w-3.5 h-3.5" /> {t.productAddPrice}
            </button>
          ) : (
            <span className="font-bold text-sm tabular-nums">{money(productNetCost(p))}</span>
          )}
          {p.status === 'sold' && price !== null && (
            <span className="text-[11px] text-slate-500 tabular-nums text-end">
              {t.productBoughtFor} {money(price)} · {t.productSoldFor} {sale !== null ? money(sale) : '—'}
            </span>
          )}
          <div className="flex items-center gap-1">
            {p.link && (
              <Tooltip label={t.productOpenLink}>
                <a href={p.link} target="_blank" rel="noopener noreferrer nofollow" className="p-1 text-slate-500 hover:text-teal-600" aria-label={t.productOpenLink}>
                  <ExternalLink className="w-4 h-4" />
                </a>
              </Tooltip>
            )}
            <RowActions onEdit={onEdit} onDelete={onDelete} t={t} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ProductsTab({ profile, onMutate, t, lang }) {
  const products = useMemo(() => profile.products || [], [profile.products]);
  const summary = useMemo(() => summarizeExpenses(products), [products]);
  const [formState, setFormState] = useState(null); // null | { editing?, prefill?, key }
  const [importOpen, setImportOpen] = useState(false);
  const [onlyMissing, setOnlyMissing] = useState(false);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const formRef = useRef(null);
  const money = (v) => formatMoney(v, lang);

  const openForm = (state) => {
    setFormState({ ...state, key: Date.now() });
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0);
  };

  const handleDelete = async (p) => {
    const ok = await onMutate('products', (list) => removeById(list, p.id));
    if (!ok) return;
    if (p.photoId) deletePhoto(p.photoId).catch((err) => console.warn('Photo cleanup failed:', err));
    if (formState?.editing?.id === p.id) setFormState(null);
  };

  const importMany = (items) => onMutate('products', (list) => (list.length + items.length > PRODUCT_LIMITS.totalProducts ? list : [...items, ...list]));

  const q = query.trim().toLowerCase();
  const visible = sortProducts(products).filter((p) =>
    (!onlyMissing || !hasPrice(p))
    && (category === 'all' || p.category === category)
    && (!q || [p.name, p.brand, p.model, p.store, p.notes, ...(p.fields || []).map((f) => `${f.label} ${f.value}`)].some((s) => (s || '').toLowerCase().includes(q))));

  const inputCls = 'rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm';
  const btn = 'inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium';

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="rounded-2xl bg-gradient-to-br from-teal-600 to-sky-700 text-white p-5 shadow-sm space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-sm opacity-90 flex items-center gap-1">{t.productsTotal}<span className="[&_button]:text-white/80"><InfoTip topic="productsTotal" lang={lang} t={t} /></span></div>
            <div className="text-3xl font-bold tabular-nums">{money(summary.total)}</div>
            <div className="text-xs opacity-90 flex flex-wrap gap-x-3">
              <span>{t.productsGross}: {money(summary.gross)}</span>
              {summary.recovered > 0 && <span>{t.productsRecovered}: {money(summary.recovered)}</span>}
              <span>{t.productsCount.replace('{n}', summary.count)}</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => openForm({})} className={`${btn} bg-white text-teal-700 hover:bg-teal-50`}>
              <Plus className="w-4 h-4" /> {t.addProduct}
            </button>
            <button type="button" onClick={() => setImportOpen(true)} className={`${btn} bg-violet-600 hover:bg-violet-500 text-white`}>
              <Sparkles className="w-4 h-4" /> {t.aiImportButton}
            </button>
          </div>
        </div>
        {summary.missingPrice.length > 0 && (
          <button type="button" onClick={() => setOnlyMissing((v) => !v)} className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full bg-amber-300 text-amber-950 hover:bg-amber-200 font-medium" aria-pressed={onlyMissing}>
            <AlertCircle className="w-3.5 h-3.5" />
            {onlyMissing ? t.productsShowAll : summary.missingPrice.length === 1 ? t.productsMissingPriceOne : t.productsMissingPrice.replace('{n}', summary.missingPrice.length)}
          </button>
        )}
      </div>

      {formState && (
        <div ref={formRef} className="scroll-mt-20">
          <ProductForm key={formState.key} profile={profile} editing={formState.editing} prefill={formState.prefill} onMutate={onMutate} onDone={() => setFormState(null)} t={t} lang={lang} />
        </div>
      )}

      {products.length > 0 && <ProductCharts summary={summary} t={t} lang={lang} />}

      {/* Filters */}
      {products.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3 text-slate-400" />
            <input className={`${inputCls} w-full ps-9`} value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.productsSearch} aria-label={t.productsSearch} />
          </div>
          <select className={inputCls} value={category} onChange={(e) => setCategory(e.target.value)} aria-label={t.productCategory}>
            <option value="all">{t.productsAllCategories}</option>
            {PRODUCT_CATEGORIES.map((c) => <option key={c.key} value={c.key}>{t.productCategories[c.key]}</option>)}
          </select>
        </div>
      )}

      {/* List, grouped by status */}
      {products.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-slate-800 p-8 text-center text-sm text-slate-500 border border-slate-200 dark:border-slate-700 space-y-2">
          <Package className="w-8 h-8 mx-auto text-slate-300" />
          <p>{t.productsEmpty}</p>
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-slate-800 p-6 text-center text-sm text-slate-500 border border-slate-200 dark:border-slate-700">{t.productsNoMatch}</div>
      ) : (
        GROUPS.map((g) => {
          const items = visible.filter((p) => groupOf(p) === g.id);
          if (!items.length) return null;
          const subtotal = items.reduce((s, p) => s + productNetCost(p), 0);
          return (
            <section key={g.id} className="space-y-2">
              <h3 className="text-sm font-bold flex items-center justify-between gap-2 text-slate-600 dark:text-slate-300">
                <span>{t.productGroups[g.id]} ({items.length})</span>
                <span className="tabular-nums">{money(subtotal)}</span>
              </h3>
              {items.map((p) => (
                <ProductRow key={p.id} p={p} editingId={formState?.editing?.id} onEdit={() => openForm({ editing: p })} onDelete={() => handleDelete(p)} t={t} lang={lang} />
              ))}
            </section>
          );
        })
      )}

      {importOpen && (
        <AiImportDialog
          onClose={() => setImportOpen(false)}
          onUseSingle={(p) => openForm({ prefill: p })}
          onImportMany={importMany}
          remaining={PRODUCT_LIMITS.totalProducts - products.length}
          t={t}
          lang={lang}
        />
      )}
    </div>
  );
}
