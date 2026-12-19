import React, { useState } from 'react';
import { Copy, Check, Bot, ClipboardCopy, ClipboardPaste } from 'lucide-react';
import { AI_PROMPT } from '../config/aiPrompt';
import { PRODUCT_LIMITS } from '../config/products';
import { parseProductImport } from '../utils/productImport';
import { formatMoney, toPrice } from '../utils/products';
import { AiDialogShell, ImportSteps, PromptCopy, PasteBox, ImportError, aiBtn as btn } from './AiImportParts';

const STEP_ICONS = [Copy, Bot, ClipboardCopy, ClipboardPaste];

// "Import from AI": copy the fixed prompt, paste the AI's JSON reply, review, then fill the form
// (one product) or add all (several). Parsing is done by utils/productImport.js (hardened).
export default function AiImportDialog({ onClose, onUseSingle, onImportMany, remaining, t, lang }) {
  const prompt = AI_PROMPT[lang] || AI_PROMPT.en;
  const [text, setText] = useState('');
  const [result, setResult] = useState(null);
  const [saving, setSaving] = useState(false);

  const read = () => setResult(parseProductImport(text));

  const importAll = async () => {
    if (!result?.ok || saving) return;
    setSaving(true);
    const ok = await onImportMany(result.products);
    setSaving(false);
    if (ok) onClose();
  };

  const products = result?.ok ? result.products : [];
  const total = products.reduce((s, p) => s + (toPrice(p.price) ?? 0), 0);
  const tooMany = products.length > remaining;

  return (
    <AiDialogShell title={t.aiImportTitle} infoTopic="aiImport" intro={t.aiImportIntro} onClose={onClose} t={t} lang={lang}>
      <ImportSteps steps={t.aiSteps} icons={STEP_ICONS} />
      <PromptCopy prompt={prompt} t={t} />
      <PasteBox
        text={text}
        onChange={(v) => { setText(v); setResult(null); }}
        onRead={read}
        maxLength={PRODUCT_LIMITS.importTextChars}
        placeholder={t.aiPastePlaceholder}
        t={t}
      />

      {result && !result.ok && <ImportError>{t.aiImportErrors[result.error]}</ImportError>}

      {result?.ok && (
        <div className="space-y-3 rounded-xl border border-teal-200 dark:border-teal-900 bg-teal-50/60 dark:bg-teal-950/30 p-3">
          <div className="text-sm font-semibold">{t.aiFound.replace('{n}', products.length)}{total > 0 && ` · ${formatMoney(total, lang)}`}</div>
          <ul className="max-h-48 overflow-y-auto divide-y divide-teal-100 dark:divide-teal-900 text-sm">
            {products.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-2 py-1.5">
                <span className="min-w-0 truncate">{p.name}{p.brand && <span className="text-xs text-slate-500"> · {p.brand}</span>}</span>
                <span className="flex items-center gap-2 shrink-0 text-xs">
                  <span className="text-slate-500">{t.productCategories[p.category]}</span>
                  <span className="font-semibold tabular-nums">{toPrice(p.price) !== null ? formatMoney(p.price, lang) : t.productNoPrice}</span>
                </span>
              </li>
            ))}
          </ul>
          {(result.warnings.unknownKeys > 0 || result.warnings.skipped > 0 || result.warnings.truncatedFields) && (
            <p className="text-xs text-amber-700 dark:text-amber-400">{t.aiWarnings}</p>
          )}
          {tooMany && <p className="text-xs text-red-600 dark:text-red-400">{t.productsLimitReached}</p>}
          <div className="flex flex-wrap gap-2">
            {products.length === 1 ? (
              <button type="button" onClick={() => { onUseSingle(products[0]); onClose(); }} className={`${btn} bg-teal-600 hover:bg-teal-700 text-white`}>
                <Check className="w-4 h-4" /> {t.aiFillForm}
              </button>
            ) : (
              <button type="button" onClick={importAll} disabled={saving || tooMany} className={`${btn} bg-teal-600 hover:bg-teal-700 text-white`}>
                <Check className="w-4 h-4" /> {saving ? t.saving : t.aiAddAll.replace('{n}', products.length)}
              </button>
            )}
          </div>
          <p className="text-xs text-slate-500">{products.length === 1 ? t.aiSingleHint : t.aiManyHint}</p>
        </div>
      )}
    </AiDialogShell>
  );
}
