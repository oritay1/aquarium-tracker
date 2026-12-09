import React, { useEffect, useRef, useState } from 'react';
import { Info } from 'lucide-react';
import { INFO_TEXTS } from '../config/infoTexts';
import { WATER_PARAMETERS } from '../config/catalogs';
import { getParamRange } from '../utils/calculations';
import Tooltip from './Tooltip';

// Small "i" button that opens an explanation popover.
// Use `topic` for a key in INFO_TEXTS, or `param` (a WATER_PARAMETERS key) for a water parameter;
// for parameters the app's target range for `tankType` is appended automatically.
export default function InfoTip({ topic, param, tankType = 'freshwater', lang, t }) {
  const [open, setOpen] = useState(false);
  const [alignEnd, setAlignEnd] = useState(false);
  const wrapRef = useRef(null);

  const texts = INFO_TEXTS[lang] || INFO_TEXTS.en;
  const key = param ? `param_${param}` : topic;
  const entry = texts[key];

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!entry) return null;

  let rangeLine = null;
  if (param) {
    const p = WATER_PARAMETERS.find((x) => x.key === param);
    if (p) {
      const r = getParamRange(p, tankType);
      rangeLine = `${t.infoTargetRange} ${r.min}–${r.max}${p.unit ? ` ${p.unit}` : ''}`;
    }
  }

  const toggle = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!open && wrapRef.current) {
      // Open toward the side with more room (physical left/right, independent of RTL).
      const rect = wrapRef.current.getBoundingClientRect();
      setAlignEnd(rect.left + rect.width / 2 > window.innerWidth / 2);
    }
    setOpen((v) => !v);
  };

  return (
    <span ref={wrapRef} className="relative inline-flex align-middle">
      {/* Tooltip is suppressed (empty label) while the popover itself is open. */}
      <Tooltip label={open ? '' : t.tipMoreInfo}>
        <button
          type="button"
          onClick={toggle}
          className="p-0.5 rounded-full text-slate-400 hover:text-teal-600 dark:text-slate-500 dark:hover:text-teal-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
          aria-label={`${t.moreInfo}: ${entry.title}`}
          aria-expanded={open}
        >
          <Info className="w-3.5 h-3.5" />
        </button>
      </Tooltip>
      {open && (
        <span
          role="dialog"
          style={alignEnd ? { right: 0 } : { left: 0 }}
          className="absolute top-full mt-1.5 z-50 w-72 max-w-[85vw] rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl p-3 text-start text-xs font-normal normal-case leading-relaxed text-slate-700 dark:text-slate-200 whitespace-normal"
        >
          <span className="block font-bold text-sm mb-1 text-slate-900 dark:text-slate-100">{entry.title}</span>
          <span className="block">{entry.body}</span>
          {rangeLine && <span className="block mt-2 font-semibold text-teal-700 dark:text-teal-400">{rangeLine}</span>}
        </span>
      )}
    </span>
  );
}
