import React, { useEffect, useRef, useState } from 'react';
import { X, Copy, Check, Bot, ClipboardCopy, ClipboardPaste, Sparkles, AlertTriangle, ChevronDown } from 'lucide-react';
import { AI_PROMPT } from '../config/aiPrompt';
import { PRODUCT_LIMITS } from '../config/products';
import { parseProductImport } from '../utils/productImport';
import { formatMoney, toPrice } from '../utils/products';
import Tooltip from './Tooltip';
import InfoTip from './InfoTip';

const STEP_ICONS = [Copy, Bot, ClipboardCopy, ClipboardPaste];
const STEP_MS = 3500;

const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Animated 4-step explainer (auto-advances; click a step to pause on it).
function ImportSteps({ t }) {
  const steps = t.aiSteps;
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(() => prefersReducedMotion());

  useEffect(() => {
    if (paused) return undefined;
    const id = setTimeout(() => setActive((a) => (a + 1) % steps.length), STEP_MS);
    return () => clearTimeout(id);
  }, [active, paused, steps.length]);

  const Icon = STEP_ICONS[active];
  return (
    <div className="rounded-xl bg-gradient-to-br from-violet-50 to-sky-50 dark:from-violet-950/40 dark:to-sky-950/40 border border-violet-200 dark:border-violet-900 p-4 space-y-3">
      <div className="grid grid-cols-4 gap-2">
        {steps.map((s, i) => {
          const StepIcon = STEP_ICONS[i];
          const on = i === active;
          return (
            <button
              key={s.title}
              type="button"
              onClick={() => { setActive(i); setPaused(true); }}
              className={`flex flex-col items-center gap-1 rounded-lg p-2 text-[11px] leading-tight transition-all duration-300 ${on ? 'bg-white dark:bg-slate-800 shadow-md scale-105 text-violet-700 dark:text-violet-300' : 'text-slate-500 dark:text-slate-400 opacity-70 hover:opacity-100'}`}
              aria-current={on ? 'step' : undefined}
            >
              <span className={`flex items-center justify-center w-8 h-8 rounded-full ${on ? 'bg-violet-600 text-white' : i < active ? 'bg-violet-200 dark:bg-violet-900 text-violet-700 dark:text-violet-300' : 'bg-slate-200 dark:bg-slate-700'}`}>
                {i < active ? <Check className="w-4 h-4" /> : <StepIcon className="w-4 h-4" />}
              </span>
              <span className="font-medium text-center">{i + 1}. {s.short}</span>
            </button>
          );
        })}
      </div>
      <div className="h-1 rounded-full bg-violet-100 dark:bg-violet-900/50 overflow-hidden" aria-hidden="true">
        <div
          key={`${active}-${paused}`}
          className={`h-full bg-violet-500 ${paused ? '' : 'aq-progress'}`}
          style={paused ? { width: `${((active + 1) / steps.length) * 100}%` } : { animationDuration: `${STEP_MS}ms` }}
        />
      </div>
      <div key={active} className="flex items-start gap-3 aq-fade-in" aria-live="polite">
        <Icon className={`w-7 h-7 text-violet-600 dark:text-violet-400 shrink-0 ${paused ? '' : 'motion-safe:animate-bounce'}`} />
        <div>
          <div className="font-semibold text-sm">{steps[active].title}</div>
          <div className="text-xs text-slate-600 dark:text-slate-300">{steps[active].body}</div>
        </div>
      </div>
    </div>
  );
}

// "Import from AI": copy the fixed prompt, paste the AI's JSON reply, review, then fill the form
// (one product) or add all (several). Parsing is done by utils/productImport.js (hardened).
export default function AiImportDialog({ onClose, onUseSingle, onImportMany, remaining, t, lang }) {
  const prompt = AI_PROMPT[lang] || AI_PROMPT.en;
  const [copied, setCopied] = useState(false);
  const [showPrompt, setShowPrompt] = useState(false);
  const [text, setText] = useState('');
  const [result, setResult] = useState(null);
  const [saving, setSaving] = useState(false);
  const promptRef = useRef(null);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard API blocked (e.g. inside the Google Sites iframe): show the text selected for manual copy.
      setShowPrompt(true);
      setTimeout(() => promptRef.current?.select(), 0);
    }
  };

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
  const btn = 'inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-60';

  return (
    <div className="fixed inset-0 z-[70] flex items-start sm:items-center justify-center bg-black/60 p-3 overflow-y-auto" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="ai-import-title" onClick={(e) => e.stopPropagation()} className="w-full max-w-2xl rounded-2xl bg-white dark:bg-slate-900 p-5 shadow-2xl space-y-4 text-start my-4">
        <div className="flex items-center justify-between gap-2">
          <h2 id="ai-import-title" className="font-bold text-lg flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-violet-500" /> {t.aiImportTitle}
            <InfoTip topic="aiImport" lang={lang} t={t} />
          </h2>
          <Tooltip label={t.tipCloseNoSave}>
            <button type="button" onClick={onClose} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800" aria-label={t.dismiss}>
              <X className="w-5 h-5" />
            </button>
          </Tooltip>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300">{t.aiImportIntro}</p>

        <ImportSteps t={t} />

        {/* Step 1: the fixed prompt */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={copyPrompt} className={`${btn} bg-violet-600 hover:bg-violet-700 text-white`}>
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} {copied ? t.aiPromptCopied : t.aiCopyPrompt}
            </button>
            <button type="button" onClick={() => setShowPrompt((v) => !v)} className="inline-flex items-center gap-1 text-xs text-slate-600 dark:text-slate-300 hover:underline" aria-expanded={showPrompt}>
              <ChevronDown className={`w-4 h-4 transition-transform ${showPrompt ? 'rotate-180' : ''}`} /> {showPrompt ? t.aiHidePrompt : t.aiShowPrompt}
            </button>
          </div>
          {showPrompt && (
            <textarea ref={promptRef} readOnly value={prompt} dir="auto" className="w-full h-40 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 p-2 text-xs font-mono" />
          )}
        </div>

        {/* Step 4: paste the reply */}
        <div className="space-y-2">
          <label htmlFor="ai-import-text" className="block text-sm font-medium">{t.aiPasteLabel}</label>
          <textarea
            id="ai-import-text"
            value={text}
            onChange={(e) => { setText(e.target.value); setResult(null); }}
            maxLength={PRODUCT_LIMITS.importTextChars}
            placeholder={t.aiPastePlaceholder}
            dir="ltr"
            spellCheck={false}
            className="w-full h-36 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 p-2 text-xs font-mono"
          />
          <button type="button" onClick={read} disabled={!text.trim()} className={`${btn} bg-teal-600 hover:bg-teal-700 text-white`}>
            <Sparkles className="w-4 h-4" /> {t.aiRead}
          </button>
        </div>

        {result && !result.ok && (
          <div className="flex items-start gap-2 rounded-lg bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 p-3 text-sm">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" /> {t.aiImportErrors[result.error]}
          </div>
        )}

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
      </div>
    </div>
  );
}
