// Public booking requests from the website. Stored privately for the admin to accept or decline.
import crypto from 'node:crypto';
import { hasStore, writeJSON, list, body } from './_lib.js';
const clip = (s, n) => String(s ?? '').trim().slice(0, n);
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  if (!hasStore()) return res.status(503).json({ error: 'no_store' });
  const b = await body(req);
  if (b.website) return res.status(200).json({ ok: true }); // honeypot
  const r = { id: 'b' + Date.now().toString(36) + crypto.randomBytes(3).toString('hex'), created: Date.now(),
    name: clip(b.name, 80), phone: clip(b.phone, 30), email: clip(b.email, 120), service: clip(b.service, 80),
    date: clip(b.date, 10), time: clip(b.time, 5), mode: clip(b.mode, 30), message: clip(b.message, 1500), dob: clip(b.dob, 10), consent: !!b.consent };
  if (!r.name || !(r.phone || r.email) || !/^\d{4}-\d{2}-\d{2}$/.test(r.date) || !r.consent) return res.status(400).json({ error: 'missing_fields' });
  const { blobs } = await list({ prefix: 'bookings/', limit: 1000 });
  if (blobs.length >= 500) return res.status(429).json({ error: 'too_many' });
  await writeJSON(`bookings/${r.id}.json`, r);
  res.status(200).json({ ok: true, id: r.id });
}
