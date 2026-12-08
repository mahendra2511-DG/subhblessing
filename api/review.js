// Public: a client submits a review. It stays hidden until the admin approves it.
import crypto from 'node:crypto';
import { hasStore, writeJSON, list, body } from './_lib.js';
const clip = (s, n) => String(s ?? '').trim().slice(0, n);
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  if (!hasStore()) return res.status(503).json({ error: 'no_store' });
  const b = await body(req);
  if (b.website) return res.status(200).json({ ok: true }); // honeypot
  const r = { id: 'v' + Date.now().toString(36) + crypto.randomBytes(3).toString('hex'), created: Date.now(), name: clip(b.name, 60), city: clip(b.city, 60),
    rating: Math.min(5, Math.max(1, parseInt(b.rating, 10) || 5)), service: clip(b.service, 80), text: clip(b.text, 1200), consent: !!b.consent };
  if (!r.name || r.text.length < 5 || !r.consent) return res.status(400).json({ error: 'missing_fields' });
  const { blobs } = await list({ prefix: 'reviews-pending/', limit: 1000 });
  if (blobs.length >= 300) return res.status(429).json({ error: 'too_many' });
  await writeJSON(`reviews-pending/${r.id}.json`, r);
  res.status(200).json({ ok: true });
}
