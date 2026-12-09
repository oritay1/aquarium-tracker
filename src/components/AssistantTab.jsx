import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, Send, Square, RotateCcw, AlertTriangle } from 'lucide-react';
import { AI_ENDPOINT, AI_QUICK_PROMPTS } from '../config/ai';
import { askAssistant } from '../services/ai';
import { buildAquariumContext } from '../utils/aiContext';
import Tooltip from './Tooltip';

const MAX_INPUT = 2000;
const MAX_HISTORY = 30; // messages sent per request (the Worker accepts up to 40)

// Conversation is owned by App (per profile) so it survives switching tabs; it is not persisted.
// Message shape: { role: 'user' | 'assistant', content, error?: code, pending?: true }
export default function AssistantTab({ profile, lang, t, messages, setMessages }) {
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const abortRef = useRef(null);
  const endRef = useRef(null);

  useEffect(() => () => abortRef.current?.abort(), []); // stop generating when leaving the tab
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages]);

  const updateLast = (fn) => setMessages((list) => list.map((m, i) => (i === list.length - 1 ? fn(m) : m)));

  // base = the conversation to continue from (retry passes it without the failed turn).
  const send = async (text, base = messages) => {
    const question = text.trim();
    if (!question || busy) return;
    setInput('');
    // History for the model: successful turns only, then the new question.
    const history = [...base.filter((m) => !m.error && m.content), { role: 'user', content: question }].slice(-MAX_HISTORY);
    while (history.length && history[0].role !== 'user') history.shift();
    setMessages([...base, { role: 'user', content: question }, { role: 'assistant', content: '', pending: true }]);

    const controller = new AbortController();
    abortRef.current = controller;
    setBusy(true);
    try {
      await askAssistant({
        messages: history.map(({ role, content }) => ({ role, content })),
        context: buildAquariumContext(profile),
        lang,
        signal: controller.signal,
        onText: (chunk) => updateLast((m) => ({ ...m, content: m.content + chunk })),
      });
      updateLast((m) => ({ role: m.role, content: m.content }));
    } catch (err) {
      const code = err.name === 'AbortError' ? 'stopped' : err.code || 'upstream';
      if (code !== 'stopped') console.error('Assistant failed:', err);
      updateLast((m) => ({ role: m.role, content: m.content, error: code }));
    } finally {
      abortRef.current = null;
      setBusy(false);
    }
  };

  const retry = () => {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    if (!lastUser) return;
    send(lastUser.content, messages.slice(0, -2)); // resend without the failed question + answer
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send(input);
    }
  };

  const card = 'rounded-2xl bg-white dark:bg-slate-800 shadow-sm border border-slate-200 dark:border-slate-700';
  const last = messages[messages.length - 1];

  return (
    <div className={`${card} flex flex-col`}>
      <div className="flex items-start justify-between gap-3 p-4 border-b border-slate-200 dark:border-slate-700">
        <div>
          <h3 className="font-bold flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-violet-500" /> {t.assistant}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{t.aiSubtitle}</p>
        </div>
        {messages.length > 0 && (
          <Tooltip label={t.tipNewChat}>
            <button
              type="button"
              aria-label={t.tipNewChat}
              disabled={busy}
              onClick={() => setMessages([])}
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </Tooltip>
        )}
      </div>

      {!AI_ENDPOINT && (
        <div className="m-4 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 p-3 text-sm text-amber-800 dark:text-amber-200 flex gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" /> {t.aiNotConfigured}
        </div>
      )}

      <div className="flex-1 p-4 space-y-3 min-h-[12rem] max-h-[60vh] overflow-y-auto" aria-live="polite">
        {messages.length === 0 && (
          <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-6">{t.aiEmpty}</p>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              dir="auto"
              className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap break-words text-start ${
                m.role === 'user'
                  ? 'bg-teal-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-100'
              }`}
            >
              {m.content}
              {m.pending && !m.content && (
                <span className="inline-flex gap-1 items-center text-slate-500 dark:text-slate-300">
                  {t.aiThinking}
                  <span className="animate-pulse">…</span>
                </span>
              )}
              {m.error && (
                <div className={`flex flex-wrap items-center gap-2 text-xs ${m.content ? 'mt-2' : ''} ${m.error === 'stopped' ? 'text-slate-500 dark:text-slate-400' : 'text-red-600 dark:text-red-400'}`}>
                  <span>{t[`aiErr_${m.error}`] || t.aiErr_upstream}</span>
                  {m.error !== 'stopped' && i === messages.length - 1 && !busy && (
                    <button type="button" onClick={retry} className="underline font-semibold">{t.aiRetry}</button>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
        <div ref={endRef} />
      </div>

      <div className="p-4 border-t border-slate-200 dark:border-slate-700 space-y-3">
        {(messages.length === 0 || (last && !busy && !last.error)) && (
          <div className="flex flex-wrap gap-2">
            {AI_QUICK_PROMPTS.map((id) => (
              <button
                key={id}
                type="button"
                disabled={busy || !AI_ENDPOINT}
                onClick={() => send(t[`aiQuick_${id}`])}
                className="text-xs rounded-full border border-violet-200 dark:border-violet-800 bg-violet-50 dark:bg-violet-900/30 text-violet-700 dark:text-violet-200 px-3 py-1 hover:bg-violet-100 dark:hover:bg-violet-900/50 disabled:opacity-40"
              >
                {t[`aiQuick_${id}`]}
              </button>
            ))}
          </div>
        )}
        <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex items-end gap-2">
          <textarea
            dir="auto"
            rows={2}
            maxLength={MAX_INPUT}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={t.aiPlaceholder}
            disabled={!AI_ENDPOINT}
            className="flex-1 resize-none rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm disabled:opacity-50"
          />
          {busy ? (
            <Tooltip label={t.tipStop}>
              <button type="button" aria-label={t.tipStop} onClick={() => abortRef.current?.abort()} className="p-3 rounded-lg bg-slate-600 hover:bg-slate-700 text-white">
                <Square className="w-4 h-4" />
              </button>
            </Tooltip>
          ) : (
            <Tooltip label={t.tipSend}>
              <button type="submit" aria-label={t.tipSend} disabled={!input.trim() || !AI_ENDPOINT} className="p-3 rounded-lg bg-violet-600 hover:bg-violet-700 text-white disabled:opacity-40">
                <Send className="w-4 h-4 rtl:-scale-x-100" />
              </button>
            </Tooltip>
          )}
        </form>
        <p className="text-[11px] text-slate-400 dark:text-slate-500">{t.aiDisclaimer}</p>
      </div>
    </div>
  );
}
