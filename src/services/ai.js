// Client for the AI assistant Worker. Streams the answer as NDJSON lines (see worker/src/index.js).
import { AI_ENDPOINT } from '../config/ai';
import { getIdToken } from './firebase';

export class AssistantError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

// messages: [{ role: 'user' | 'assistant', content }], last one from the user.
// onText(chunk) is called for every piece of the answer. Resolves when the answer is complete.
export async function askAssistant({ messages, context, lang, onText, signal }) {
  if (!AI_ENDPOINT) throw new AssistantError('not_configured');
  const token = await getIdToken();
  let res;
  try {
    res = await fetch(`${AI_ENDPOINT.replace(/\/$/, '')}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ lang, context, messages }),
      signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new AssistantError('network');
  }
  if (res.status === 403) throw new AssistantError('forbidden');
  if (!res.ok || !res.body) throw new AssistantError(res.status === 400 ? 'too_long' : 'upstream');

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';
  let finished = false;
  const handle = (line) => {
    if (!line.trim()) return;
    const msg = JSON.parse(line);
    if (msg.type === 'text') onText(msg.text);
    else if (msg.type === 'error') throw new AssistantError(msg.code || 'upstream');
    else if (msg.type === 'done') finished = true;
  };
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += value;
    const lines = buffer.split('\n');
    buffer = lines.pop();
    lines.forEach(handle);
  }
  handle(buffer);
  if (!finished) throw new AssistantError('network'); // stream cut before the end marker
}
