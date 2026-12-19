import React, { useMemo, useState } from 'react';
import { Check, Bot, ClipboardCopy, ClipboardPaste, ListChecks, Rows3, TestTubes, Gauge, NotebookPen, Lightbulb } from 'lucide-react';
import { WATER_PARAMETERS } from '../config/catalogs';
import { WATER_AI_METHODS, WATER_IMPORT_LIMITS, buildWaterPrompt } from '../config/waterAiPrompts';
import { parseWaterTestImport } from '../utils/waterTestImport';
import { getParamStatus, getTodayISO, formatDate } from '../utils/calculations';
import { AiDialogShell, ImportSteps, PromptCopy, PasteBox, ImportError, aiBtn as btn } from './AiImportParts';

const METHOD_ICONS = { Rows3, TestTubes, Gauge, NotebookPen };
const STEP_ICONS = [ListChecks, Bot, ClipboardCopy, ClipboardPaste];
const CHIP_CLS = {
  ok: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300',
  warn: 'bg-amber-50 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
  danger: 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300',
};

// "Water tests → Enter with AI": pick the testing method (each has its own prompt and photo tips), copy
// the prompt, paste the AI's JSON reply, review, then fill the form (one test) or add all (several).
// Parsing is done by utils/waterTestImport.js (hardened).
export default function WaterAiImportDialog({ tankType, formDate, existing, onClose, onUseSingle, onImportMany, t, lang }) {
  const [method, setMethod] = useState('strips');
  const [text, setText] = useState('');
  const [result, setResult] = useState(null);
  const [saving, setSaving] = useState(false);
  const prompt = useMemo(() => buildWaterPrompt(method, lang, tankType), [method, lang, tankType]);
  const params = WATER_PARAMETERS.filter((p) => p.types.includes(tankType));

  const read = () => setResult(parseWaterTestImport(text, { tankType, fallbackDate: formDate, today: getTodayISO(), existing }));

  const importAll = async () => {
    if (!result?.ok || saving) return;
    setSaving(true);
    const ok = await onImportMany(result.items.map((i) => i.test));
    setSaving(false);
    if (ok) onClose();
  };

  const items = result?.ok ? result.items : [];
  const w = result?.ok ? result.warnings : null;
  const methodText = t.waterAiMethods[method];

  return (
    <AiDialogShell title={t.waterAiTitle} infoTopic="waterAiImport" intro={t.waterAiIntro} onClose={onClose} t={t} lang={lang}>
      <ImportSteps steps={t.waterAiSteps} icons={STEP_ICONS} />

      {/* Step 1: the testing method → its prompt and photo tips */}
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium mb-2">{t.waterAiMethodLabel}</legend>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="radiogroup">
          {WATER_AI_METHODS.map((m) => {
            const Icon = METHOD_ICONS[m.icon];
            const on = m.id === method;
            return (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => { setMethod(m.id); setResult(null); }}
                className={`flex flex-col items-center gap-1 rounded-xl border p-2.5 text-xs transition-colors ${on ? 'border-violet-500 bg-violet-50 dark:bg-violet-950/40 text-violet-800 dark:text-violet-200 ring-2 ring-violet-400/40' : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
              >
                <Icon className="w-5 h-5" />
                <span className="font-semibold">{t.waterAiMethods[m.id].name}</span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 text-center leading-tight">{t.waterAiMethods[m.id].short}</span>
              </button>
            );
          })}
        </div>
        <div key={method} className="rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30 p-3 text-xs space-y-1 aq-fade-in">
          <div className="font-semibold flex items-center gap-1.5 text-amber-800 dark:text-amber-300">
            <Lightbulb className="w-4 h-4" /> {t.waterAiAttach}
          </div>
          <ul className="list-disc ps-5 space-y-0.5 text-slate-700 dark:text-slate-300">
            {methodText.tips.map((tip) => <li key={tip}>{tip}</li>)}
          </ul>
        </div>
      </fieldset>

      <PromptCopy prompt={prompt} t={t} />
      <PasteBox
        text={text}
        onChange={(v) => { setText(v); setResult(null); }}
        onRead={read}
        maxLength={WATER_IMPORT_LIMITS.textChars}
        placeholder={t.waterAiPlaceholder}
        t={t}
      />

      {result && !result.ok && (
        <ImportError>
          {result.error === 'aiProblem' ? <><strong>{t.waterAiProblem}</strong> <span dir="auto">{result.message}</span></> : t.waterAiErrors[result.error]}
        </ImportError>
      )}

      {result?.ok && (
        <div className="space-y-3 rounded-xl border border-teal-200 dark:border-teal-900 bg-teal-50/60 dark:bg-teal-950/30 p-3">
          <div className="text-sm font-semibold">{t.waterAiFound.replace('{n}', items.length)}</div>
          <ul className="max-h-64 overflow-y-auto divide-y divide-teal-100 dark:divide-teal-900 text-sm">
            {items.map(({ test, dated }) => (
              <li key={test.id} className="py-2 space-y-1">
                <div className="text-xs font-medium">
                  {formatDate(test.date)}
                  {!dated && <span className="text-slate-500 font-normal"> · {t.waterAiNoDate}</span>}
                </div>
                <div className="flex flex-wrap gap-1">
                  {params.filter((p) => test[p.key] !== undefined).map((p) => (
                    <span key={p.key} className={`rounded-md px-1.5 py-0.5 text-xs tabular-nums ${CHIP_CLS[getParamStatus(p, test[p.key], tankType)] || CHIP_CLS.ok}`}>
                      {p.label} {test[p.key]}{p.unit && <span className="opacity-70"> {p.unit}</span>}
                    </span>
                  ))}
                </div>
                {test.notes && <div className="text-xs text-slate-500 dark:text-slate-400" dir="auto">{test.notes}</div>}
              </li>
            ))}
          </ul>
          {(w.unknownKeys + w.invalidValues + w.skipped + w.badDate > 0) && <p className="text-xs text-amber-700 dark:text-amber-400">{t.waterAiWarnings}</p>}
          {w.otherType > 0 && <p className="text-xs text-amber-700 dark:text-amber-400">{t.waterAiOtherType}</p>}
          {w.duplicates > 0 && <p className="text-xs text-slate-600 dark:text-slate-300">{t.waterAiDuplicates.replace('{n}', w.duplicates)}</p>}
          {method === 'strips' && <p className="text-xs text-slate-600 dark:text-slate-300">{t.waterAiStripNote}</p>}
          <div className="flex flex-wrap gap-2">
            {items.length === 1 ? (
              <button type="button" onClick={() => { onUseSingle(items[0]); onClose(); }} className={`${btn} bg-teal-600 hover:bg-teal-700 text-white`}>
                <Check className="w-4 h-4" /> {t.aiFillForm}
              </button>
            ) : (
              <button type="button" onClick={importAll} disabled={saving} className={`${btn} bg-teal-600 hover:bg-teal-700 text-white`}>
                <Check className="w-4 h-4" /> {saving ? t.saving : t.waterAiAddAll.replace('{n}', items.length)}
              </button>
            )}
          </div>
          <p className="text-xs text-slate-500">{items.length === 1 ? t.waterAiSingleHint : t.waterAiManyHint}</p>
        </div>
      )}
    </AiDialogShell>
  );
}
