import React, { useState } from 'react';
import { Package, Plus, X, Sparkles } from 'lucide-react';
import { PRODUCT_CATEGORIES, PRODUCT_STATUSES, SUGGESTED_FIELDS, PRODUCT_LIMITS as L } from '../config/products';
import { newId, upsertById } from '../utils/lists';
import { compactProduct, toPrice } from '../utils/products';
import { cleanText } from '../utils/productImport';
import { commitPhotoDraft, withPhotoId } from '../utils/photos';
import { PhotoPicker } from './Photo';
import { FormButtons, EditingBadge } from './RowActions';
import Tooltip from './Tooltip';
import InfoTip from './InfoTip';

const toForm = (p = {}) => ({
  name: p.name || '',
  brand: p.brand || '',
  model: p.model || '',
  category: p.category || 'Other',
  status: p.status || 'inUse',
  price: toPrice(p.price) ?? '',
  salePrice: toPrice(p.salePrice) ?? '',
  quantity: p.quantity ?? '',
  purchaseDate: p.purchaseDate || '',
  store: p.store || '',
  link: p.link || '',
  notes: p.notes || '',
  fields: Array.isArray(p.fields) ? p.fields.map((f) => ({ id: f.id || newId('pf'), label: f.label || '', value: f.value || '' })) : [],
});

// Add/edit form for one product. `editing` = stored product being edited; `prefill` = unsaved data
// (e.g. from the AI import) to review before saving. Mounted fresh for each product (keyed by parent).
export default function ProductForm({ profile, editing, prefill, onMutate, onDone, t, lang }) {
  const [form, setForm] = useState(() => toForm(editing || prefill || {}));
  const [photo, setPhoto] = useState(undefined); // draft, see Photo.jsx
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const suggestions = (SUGGESTED_FIELDS[form.category]?.[lang] || []).filter((label) => !form.fields.some((f) => f.label === label));

  const setField = (id, patch) => set({ fields: form.fields.map((f) => (f.id === id ? { ...f, ...patch } : f)) });
  const addField = (label = '') => form.fields.length < L.fields && set({ fields: [...form.fields, { id: newId('pf'), label, value: '' }] });
  const removeField = (id) => set({ fields: form.fields.filter((f) => f.id !== id) });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const name = cleanText(form.name, L.name);
    if (!name || saving) return;
    const existing = profile.products || [];
    if (!editing && existing.length >= L.totalProducts) {
      setError(t.productsLimitReached);
      return;
    }
    const link = cleanText(form.link, L.link);
    const entry = compactProduct({
      id: editing?.id || newId('pr'),
      createdAt: editing?.createdAt || new Date().toISOString(),
      updatedAt: editing ? new Date().toISOString() : undefined,
      source: editing?.source,
      name,
      brand: cleanText(form.brand, L.short),
      model: cleanText(form.model, L.short),
      category: form.category,
      status: form.status,
      price: toPrice(form.price) ?? undefined,
      salePrice: form.status === 'sold' ? toPrice(form.salePrice) ?? undefined : undefined,
      quantity: Number(form.quantity) > 0 ? Math.round(Number(form.quantity)) : undefined,
      purchaseDate: form.purchaseDate,
      store: cleanText(form.store, L.short),
      link: /^https?:\/\//i.test(link) ? link : undefined,
      notes: cleanText(form.notes, L.notes, { multiline: true }),
      fields: form.fields
        .map((f) => ({ id: f.id, label: cleanText(f.label, L.fieldLabel), value: cleanText(f.value, L.fieldValue) }))
        .filter((f) => f.label && f.value),
    });
    setSaving(true);
    setError('');
    const ok = await commitPhotoDraft({
      profileId: profile.id,
      previousPhotoId: editing?.photoId,
      draft: photo,
      writeEntry: (photoId) => {
        const product = withPhotoId(entry, photoId);
        return onMutate('products', (list) => {
          if (!list.some((x) => x.id === product.id) && list.length >= L.totalProducts) return list;
          return upsertById(list, product);
        });
      },
    });
    setSaving(false);
    if (ok) onDone();
  };

  const inputCls = 'w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm';
  const labelCls = 'block text-xs text-slate-600 dark:text-slate-300 mb-1';

  return (
    <form onSubmit={handleSubmit} className={`rounded-2xl bg-white dark:bg-slate-800 p-5 shadow-sm border space-y-4 ${editing ? 'border-amber-400 dark:border-amber-600' : 'border-teal-300 dark:border-teal-700'}`}>
      <h3 className="font-bold flex flex-wrap items-center gap-2">
        <Package className="w-5 h-5 text-teal-600" /> {editing ? t.editProduct : t.addProduct}
        {editing && <EditingBadge t={t} />}
        {prefill && !editing && (
          <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-violet-100 dark:bg-violet-900/40 text-violet-700 dark:text-violet-300">
            <Sparkles className="w-3 h-3" /> {t.productFromAi}
          </span>
        )}
      </h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <div className="sm:col-span-2 lg:col-span-1">
          <label className={labelCls}>{t.productName} *</label>
          <input className={inputCls} value={form.name} maxLength={L.name} onChange={(e) => set({ name: e.target.value })} placeholder={t.productNamePlaceholder} required />
        </div>
        <div>
          <label className={labelCls}>{t.productCategory}</label>
          <select className={inputCls} value={form.category} onChange={(e) => set({ category: e.target.value })}>
            {PRODUCT_CATEGORIES.map((c) => <option key={c.key} value={c.key}>{t.productCategories[c.key]}</option>)}
          </select>
        </div>
        <div>
          <label className={labelCls}>{t.productStatus}</label>
          <select className={inputCls} value={form.status} onChange={(e) => set({ status: e.target.value })}>
            {PRODUCT_STATUSES.map((s) => <option key={s} value={s}>{t.productStatuses[s]}</option>)}
          </select>
        </div>
        <div>
          <label className={labelCls}>{t.productPrice}</label>
          <input type="number" min="0" step="0.01" max={L.maxPrice} className={inputCls} value={form.price} onChange={(e) => set({ price: e.target.value })} placeholder={t.productPricePlaceholder} />
        </div>
        {form.status === 'sold' && (
          <div>
            <label className={labelCls}>{t.productSalePrice}</label>
            <input type="number" min="0" step="0.01" max={L.maxPrice} className={inputCls} value={form.salePrice} onChange={(e) => set({ salePrice: e.target.value })} />
          </div>
        )}
        <div>
          <label className={labelCls}>{t.quantity}</label>
          <input type="number" min="1" step="1" max={L.maxQuantity} className={inputCls} value={form.quantity} onChange={(e) => set({ quantity: e.target.value })} />
        </div>
        <div>
          <label className={labelCls}>{t.productPurchaseDate}</label>
          <input type="date" className={inputCls} value={form.purchaseDate} onChange={(e) => set({ purchaseDate: e.target.value })} />
        </div>
        <div>
          <label className={labelCls}>{t.productStore}</label>
          <input className={inputCls} value={form.store} maxLength={L.short} onChange={(e) => set({ store: e.target.value })} />
        </div>
        <div>
          <label className={labelCls}>{t.productBrand}</label>
          <input className={inputCls} value={form.brand} maxLength={L.short} onChange={(e) => set({ brand: e.target.value })} />
        </div>
        <div>
          <label className={labelCls}>{t.productModel}</label>
          <input className={inputCls} value={form.model} maxLength={L.short} onChange={(e) => set({ model: e.target.value })} />
        </div>
        <div>
          <label className={labelCls}>{t.productLink}</label>
          <input type="url" dir="ltr" className={inputCls} value={form.link} maxLength={L.link} onChange={(e) => set({ link: e.target.value })} placeholder="https://" />
        </div>
        <div className="sm:col-span-2 lg:col-span-3">
          <label className={labelCls}>{t.notes}</label>
          <textarea rows={2} className={inputCls} value={form.notes} maxLength={L.notes} onChange={(e) => set({ notes: e.target.value })} />
        </div>
      </div>

      {/* Custom fields */}
      <div className="space-y-2 rounded-xl bg-slate-50 dark:bg-slate-900/50 p-3">
        <div className="text-sm font-semibold flex items-center gap-1">{t.productFields}<InfoTip topic="productFields" lang={lang} t={t} /></div>
        {form.fields.map((f) => (
          <div key={f.id} className="flex gap-2">
            <input className={`${inputCls} max-w-[40%]`} value={f.label} maxLength={L.fieldLabel} onChange={(e) => setField(f.id, { label: e.target.value })} placeholder={t.productFieldLabel} aria-label={t.productFieldLabel} />
            <input className={inputCls} value={f.value} maxLength={L.fieldValue} onChange={(e) => setField(f.id, { value: e.target.value })} placeholder={t.productFieldValue} aria-label={t.productFieldValue} />
            <Tooltip label={t.productRemoveField}>
              <button type="button" onClick={() => removeField(f.id)} className="p-2 text-slate-400 hover:text-red-600 shrink-0" aria-label={t.productRemoveField}>
                <X className="w-4 h-4" />
              </button>
            </Tooltip>
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => addField()} disabled={form.fields.length >= L.fields} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-slate-300 dark:border-slate-600 text-xs hover:bg-white dark:hover:bg-slate-800 disabled:opacity-40">
            <Plus className="w-3.5 h-3.5" /> {t.productAddField}
          </button>
          {suggestions.map((label) => (
            <button key={label} type="button" onClick={() => addField(label)} disabled={form.fields.length >= L.fields} className="px-2.5 py-1 rounded-full border border-dashed border-teal-400 dark:border-teal-700 text-xs text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-900/30 disabled:opacity-40">
              + {label}
            </button>
          ))}
        </div>
      </div>

      <PhotoPicker existingPhotoId={editing?.photoId} draft={photo} onChange={setPhoto} t={t} />
      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <FormButtons editing={!!editing} onCancel={onDone} busy={saving} t={t} colorCls="bg-teal-600 hover:bg-teal-700" />
        {!editing && (
          <button type="button" onClick={onDone} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-sm hover:bg-slate-100 dark:hover:bg-slate-700">
            {t.cancel}
          </button>
        )}
      </div>
    </form>
  );
}
