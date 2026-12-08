// Streams public media (photos and videos for the public site).
import { stream } from './_lib.js';
export default async function handler(req, res) {
  const p = String(req.query.p || '');
  if (!/^media\/[\w.\-]+$/.test(p)) return res.status(404).end();
  const r = await stream(p).catch(() => null);
  if (!r || r.statusCode !== 200 || !r.stream) return res.status(404).end();
  res.setHeader('Content-Type', r.blob.contentType || 'application/octet-stream');
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  const reader = r.stream.getReader();
  for (;;) { const { done, value } = await reader.read(); if (done) break; res.write(Buffer.from(value)); }
  res.end();
}
