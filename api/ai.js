// Vercel serverless function: forwards AI requests from the site to the Anthropic Messages API.
// Set ANTHROPIC_API_KEY in Vercel > Project > Settings > Environment Variables.
// Only the logged-in admin can use it. Optional: MODEL_QUICK / MODEL_DEFAULT / MODEL_COMPLEX.
import { isAdmin } from './_lib.js';
const MODELS = {
  quick: process.env.MODEL_QUICK || 'claude-haiku-5-5',
  default: process.env.MODEL_DEFAULT || 'claude-sonnet-5-5',
  complex: process.env.MODEL_COMPLEX || 'claude-opus-5-5',
};

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method_not_allowed' });
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return res.status(503).json({ error: 'missing_key', message: 'ANTHROPIC_API_KEY is not set on the server.' });
  if (!isAdmin(req)) return res.status(401).json({ error: 'login_required', message: 'Please log in as admin.' });

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const { messages, tier = 'default', tools, stream } = body;
  if (!Array.isArray(messages) || !messages.length) return res.status(400).json({ error: 'bad_request' });
  if (JSON.stringify(messages).length > 400000) return res.status(413).json({ error: 'too_large' });

  const payload = { model: MODELS[tier] || MODELS.default, max_tokens: tier === 'quick' ? 1024 : 4096, messages };
  if (Array.isArray(tools) && tools.length) payload.tools = tools;
  if (stream && !payload.tools) payload.stream = true;

  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify(payload),
  });

  if (!r.ok) {
    const t = await r.text();
    return res.status(r.status === 429 ? 429 : 502).json({ error: r.status === 429 ? 'rate_limited' : 'upstream', detail: t.slice(0, 500) });
  }

  if (!payload.stream) {
    const j = await r.json();
    return res.status(200).json({ content: j.content, stop_reason: j.stop_reason });
  }

  // Stream plain text to the browser.
  res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-cache' });
  const reader = r.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (!line.startsWith('data:')) continue;
      try {
        const ev = JSON.parse(line.slice(5));
        if (ev.type === 'content_block_delta' && ev.delta && ev.delta.type === 'text_delta') res.write(ev.delta.text);
      } catch {}
    }
  }
  res.end();
}
