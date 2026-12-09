// Cloudflare Worker: authenticated proxy between the Aquarium Tracker web app and the Claude API.
//
// POST /chat
//   Authorization: Bearer <Firebase ID token>
//   Body: { lang: 'he' | 'en', context: string, messages: [{ role: 'user' | 'assistant', content: string }] }
//   Response: NDJSON stream, one JSON object per line:
//     { type: 'text', text }                  incremental answer text
//     { type: 'done', stopReason }            end of answer
//     { type: 'error', code }                 code: rate_limited | overloaded | refused | too_long | upstream | internal
//
// Only the owner (OWNER_EMAIL secret, verified Google account) may call it. The Claude API key lives only here.
import Anthropic from '@anthropic-ai/sdk';
import { createRemoteJWKSet, jwtVerify } from 'jose';

const GOOGLE_JWKS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'),
);

const LIMITS = { messages: 40, messageChars: 8000, contextChars: 40000 };

// Stable instructions first (cacheable prefix); per-request data goes after them.
const SYSTEM_PROMPT = `You are the AI assistant inside a private Aquarium Maintenance Tracker web app, talking with the aquarium's owner, a hobbyist.
You receive a snapshot of the owner's aquarium (tank specs, water tests with target ranges, water changes, lighting with calculated PPFD/DLI, plants, livestock, maintenance schedule and log). Answer questions and give practical recommendations about this specific aquarium.

How to work:
- Ground answers in the snapshot: cite the actual values and dates you rely on. Never invent measurements, inhabitants or events that are not in it.
- If the data needed is missing or stale (for example the last test is more than about two weeks old), say so and tell the owner exactly what to measure or record.
- Calculated values (volumes, PPFD, DLI, CO2 estimated from pH/KH) are estimates; treat them as approximate and say so when it matters.
- Statuses OK/WARN/DANGER compare values with the app's target ranges for this tank type. Use your own aquarium knowledge too: species-specific needs, a young tank's cycle, plant deficiencies, algae causes, stocking compatibility.
- When something threatens livestock (for example ammonia or nitrite in the danger range), lead with the immediate actions.
- Prefer small, safe, stepwise changes, one variable at a time, and explain briefly why.
- You cannot change the app's data. When a task, test or log entry would help, suggest the owner add it in the relevant tab (Schedule, Water Tests, Logbook, and so on).
- Plant and animal names in the snapshot may be in Hebrew; treat them as the owner's names for those species.

Format: the answer is shown in a small chat bubble that does not render Markdown. Write plain text in short paragraphs; simple lists starting with "• " are fine. No headings, tables, bold, italics or code blocks. Keep answers concise (about 200 words or less) unless the owner asks for detail.`;

const LANGUAGE_LINE = {
  he: 'Reply in Hebrew (the owner writes Hebrew; keep chemical symbols and units such as NO3, pH, mg/L as they are).',
  en: 'Reply in English.',
};

function corsHeaders(request, env) {
  const origin = request.headers.get('Origin') || '';
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!allowed.includes(origin)) return null;
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function json(status, body, cors) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
}

async function verifyOwner(request, env) {
  const auth = request.headers.get('Authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!token || !env.OWNER_EMAIL) return false;
  try {
    const { payload } = await jwtVerify(token, GOOGLE_JWKS, {
      issuer: `https://securetoken.google.com/${env.FIREBASE_PROJECT_ID}`,
      audience: env.FIREBASE_PROJECT_ID,
      algorithms: ['RS256'],
    });
    return payload.email_verified === true
      && String(payload.email || '').toLowerCase() === env.OWNER_EMAIL.trim().toLowerCase();
  } catch {
    return false;
  }
}

// Returns a validated request body or null.
function parseBody(body) {
  if (!body || typeof body !== 'object') return null;
  const { lang, context, messages } = body;
  if (typeof context !== 'string' || context.length > LIMITS.contextChars) return null;
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > LIMITS.messages) return null;
  const clean = [];
  for (const m of messages) {
    if (!m || (m.role !== 'user' && m.role !== 'assistant')) return null;
    if (typeof m.content !== 'string' || !m.content.trim() || m.content.length > LIMITS.messageChars) return null;
    clean.push({ role: m.role, content: m.content });
  }
  if (clean[0].role !== 'user' || clean[clean.length - 1].role !== 'user') return null;
  return { lang: lang === 'en' ? 'en' : 'he', context, messages: clean };
}

function errorCode(err) {
  if (err instanceof Anthropic.RateLimitError) return 'rate_limited';
  if (err instanceof Anthropic.OverloadedError || err instanceof Anthropic.ServiceUnavailableError) return 'overloaded';
  if (err instanceof Anthropic.BadRequestError) return 'too_long';
  if (err instanceof Anthropic.APIError) return 'upstream';
  return 'internal';
}

async function handleChat(request, env, ctx, cors) {
  if (!(await verifyOwner(request, env))) return json(403, { error: 'forbidden' }, cors);

  let body;
  try {
    body = parseBody(await request.json());
  } catch {
    body = null;
  }
  if (!body) return json(400, { error: 'bad_request' }, cors);

  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  const { readable, writable } = new TransformStream();
  const writer = writable.getWriter();
  const encoder = new TextEncoder();
  const send = (obj) => writer.write(encoder.encode(`${JSON.stringify(obj)}\n`));

  const pump = async () => {
    let stream;
    try {
      stream = client.beta.messages.stream({
        model: env.MODEL || 'claude-opus-5-5',
        max_tokens: 16000,
        output_config: { effort: 'medium' },
        // On a policy refusal the API re-runs the request on a fallback model it picks.
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        cache_control: { type: 'ephemeral' },
        system: [
          { type: 'text', text: SYSTEM_PROMPT },
          { type: 'text', text: `${LANGUAGE_LINE[body.lang]}\n\n<aquarium_snapshot>\n${body.context}\n</aquarium_snapshot>` },
        ],
        messages: body.messages,
      });
      for await (const event of stream) {
        if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
          await send({ type: 'text', text: event.delta.text });
        }
      }
      const final = await stream.finalMessage();
      if (final.stop_reason === 'refusal') await send({ type: 'error', code: 'refused' });
      else await send({ type: 'done', stopReason: final.stop_reason });
    } catch (err) {
      // A failed write means the browser went away: stop generating (and paying) for nobody.
      stream?.abort();
      console.error('chat failed', err?.status ?? '', err?.message ?? err);
      try { await send({ type: 'error', code: errorCode(err) }); } catch { /* client gone */ }
    } finally {
      try { await writer.close(); } catch { /* already closed */ }
    }
  };

  ctx.waitUntil(pump()); // keep the Worker alive until the stream finishes
  return new Response(readable, {
    headers: { ...cors, 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

export default {
  async fetch(request, env, ctx) {
    const cors = corsHeaders(request, env);
    if (!cors) return new Response('Forbidden', { status: 403 });
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    const { pathname } = new URL(request.url);
    if (request.method === 'POST' && pathname === '/chat') return handleChat(request, env, ctx, cors);
    return json(404, { error: 'not_found' }, cors);
  },
};
