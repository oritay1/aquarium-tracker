import React, { useEffect, useState } from 'react';
import {
  Waves, Layers, LayoutDashboard, Activity, Droplets, Lightbulb, Fish, CalendarClock, Info, Settings2, HelpCircle, Sparkles,
  ChevronLeft, ChevronRight, X, Globe,
} from 'lucide-react';
import { TUTORIAL_STEPS } from '../config/tutorial';
import Tooltip from './Tooltip';

const ICONS = { Waves, Layers, LayoutDashboard, Activity, Droplets, Lightbulb, Fish, CalendarClock, Info, Settings2, HelpCircle, Sparkles };

// Step-by-step onboarding modal. Mounted only while open (see App.jsx).
// `onClose` is called for finish, skip, ×, backdrop click and Escape — all count as "seen".
export default function Tutorial({ lang, t, onClose, onToggleLang }) {
  const steps = TUTORIAL_STEPS[lang] || TUTORIAL_STEPS.en;
  const [index, setIndex] = useState(0);
  const step = steps[index];
  const isFirst = index === 0;
  const isLast = index === steps.length - 1;
  const Icon = ICONS[step.icon] || Info;
  const rtl = lang === 'he';

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      // Arrow keys follow reading direction (in RTL, ArrowLeft means "next").
      const forward = rtl ? 'ArrowLeft' : 'ArrowRight';
      const back = rtl ? 'ArrowRight' : 'ArrowLeft';
      if (e.key === forward) setIndex((i) => Math.min(i + 1, steps.length - 1));
      if (e.key === back) setIndex((i) => Math.max(i - 1, 0));
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, rtl, steps.length]);

  // Direction-aware chevrons: "next" points left in RTL.
  const NextIcon = rtl ? ChevronLeft : ChevronRight;
  const PrevIcon = rtl ? ChevronRight : ChevronLeft;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="tutorial-title"
        className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 shadow-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 pt-4">
          <span className="text-xs font-medium text-slate-500">{t.tutorialStep.replace('{n}', index + 1).replace('{total}', steps.length)}</span>
          <div className="flex items-center gap-2">
            {/* Switches the whole app language; the tutorial keeps the current step. */}
            <Tooltip label={t.tipSwitchLang}>
              <button
                type="button"
                onClick={onToggleLang}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label={t.switchLanguage}
              >
                <Globe className="w-3.5 h-3.5" /> {lang === 'he' ? 'English' : 'עברית'}
              </button>
            </Tooltip>
            <Tooltip label={t.tipCloseTutorial}>
              <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800" aria-label={t.dismiss}>
                <X className="w-5 h-5" />
              </button>
            </Tooltip>
          </div>
        </div>

        <div className="px-6 pb-2 pt-3 text-center">
          <div className="mx-auto mb-4 w-16 h-16 rounded-2xl bg-gradient-to-br from-teal-500 to-sky-600 text-white flex items-center justify-center shadow-lg">
            <Icon className="w-8 h-8" />
          </div>
          <h2 id="tutorial-title" className="text-xl font-bold mb-2">{step.title}</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{step.body}</p>
          {step.bullets.length > 0 && (
            <ul className="mt-4 space-y-1.5 text-sm text-start text-slate-700 dark:text-slate-200">
              {step.bullets.map((b) => (
                <li key={b} className="flex gap-2">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-teal-500 shrink-0" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Progress dots (clickable) */}
        <div className="flex justify-center gap-1.5 py-4" dir="ltr">
          {steps.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setIndex(i)}
              className={`h-2 rounded-full transition-all ${i === index ? 'w-6 bg-teal-600' : 'w-2 bg-slate-300 dark:bg-slate-600 hover:bg-slate-400'}`}
              aria-label={t.tutorialStep.replace('{n}', i + 1).replace('{total}', steps.length)}
              aria-current={i === index ? 'step' : undefined}
            />
          ))}
        </div>

        <div className="flex items-center justify-between gap-3 px-5 pb-5">
          {isLast ? (
            <span />
          ) : (
            <button type="button" onClick={onClose} className="text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-300">
              {t.tutorialSkip}
            </button>
          )}
          <div className="flex gap-2">
            {!isFirst && (
              <button type="button" onClick={() => setIndex(index - 1)} className="inline-flex items-center gap-1 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-sm hover:bg-slate-100 dark:hover:bg-slate-800">
                <PrevIcon className="w-4 h-4" /> {t.tutorialBack}
              </button>
            )}
            {isLast ? (
              <button type="button" onClick={onClose} className="px-5 py-2 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700">
                {t.tutorialFinish}
              </button>
            ) : (
              <button type="button" onClick={() => setIndex(index + 1)} className="inline-flex items-center gap-1 px-5 py-2 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700">
                {t.tutorialNext} <NextIcon className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
