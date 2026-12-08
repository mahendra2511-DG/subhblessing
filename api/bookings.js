// Admin: list and remove booking requests.
import { isAdmin, hasStore, readJSON, list, del, noStore } from './_lib.js';
export default async function handler(req, res) {
  noStore(res);
  if (!isAdmin(req)) return res.status(401).json({ error: 'login_required' });
  if (!hasStore()) return res.status(503).json({ error: 'no_store' });
  if (req.method === 'GET') {
    const { blobs } = await list({ prefix: 'bookings/', limit: 1000 });
    const items = (await Promise.all(blobs.map(b => readJSON(b.pathname)))).filter(Boolean).sort((a, b) => a.created - b.created);
    return res.status(200).json(items);
  }
  if (req.method === 'DELETE') {
    const id = String(req.query.id || ''); if (!/^b[\w]+$/.test(id)) return res.status(400).end();
    await del(`bookings/${id}.json`).catch(() => {}); return res.status(200).json({ ok: true });
  }
  res.status(405).end();
}
