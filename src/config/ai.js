// AI assistant (Cloudflare Worker in /worker). The URL is not a secret: the Worker only answers
// the owner's verified Firebase ID token, and the Claude API key lives only in the Worker.
// Empty string = assistant not configured yet (the tab shows a setup notice).
export const AI_ENDPOINT = '';

// Quick prompts shown above the chat box (ids map to i18n keys aiQuick_<id>).
export const AI_QUICK_PROMPTS = ['status', 'week', 'params', 'lighting', 'plants'];
