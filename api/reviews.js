// Admin: see reviews waiting for approval, approve (publish on the site) or reject.
import { isAdmin, hasStore, readJSON, writeJSON, list, del, body, noStore } from './_lib.js';
export default async function handler(req, res) {
  noStore(res);
  if (!isAdmin(req)) return res.status(401).json({ error: 'login_required' });
  if (!hasStore()) return res.status(503).json({ error: 'no_store' });
  if (req.method === 'GET') {
    const { blobs } = await list({ prefix: 'reviews-pending/', limit: 1000 });
    const items = (await Promise.all(blobs.map(b => readJSON(b.pathname)))).filter(Boolean).sort((a, b) => a.created - b.created);
    return res.status(200).json(items);
  }
  const id = String(req.query.id || ''); if (!/^v\w+$/.test(id)) return res.status(400).end();
  const path = `reviews-pending/${id}.json`;
  if (req.method === 'POST') {
    const r = await readJSON(path); if (!r) return res.status(404).end();
    const edits = await body(req).catch(() => ({}));
    const site = (await readJSON('site/site.json')) || {};
    const rev = { id: r.id, name: edits.name || r.name, city: r.city, rating: r.rating, service: r.service, text: edits.text || r.text, date: new Date(r.created).toISOString().slice(0, 10) };
    site.reviews = [...(site.reviews || []).filter(x => x.id !== r.id), rev];
    await writeJSON('site/site.json', site); await del(path).catch(() => {});
    return res.status(200).json({ ok: true });
  }
  if (req.method === 'DELETE') { await del(path).catch(() => {}); return res.status(200).json({ ok: true }); }
  res.status(405).end();
}
