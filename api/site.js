// Public site content: anyone can read; only the admin can change it.
import { isAdmin, hasStore, readJSON, writeJSON, body, noStore } from './_lib.js';
export default async function handler(req, res) {
  noStore(res);
  if (!hasStore()) return res.status(503).json({ error: 'no_store' });
  if (req.method === 'GET') return res.status(200).json((await readJSON('site/site.json')) || null);
  if (req.method === 'PUT') {
    if (!isAdmin(req)) return res.status(401).json({ error: 'login_required' });
    const b = await body(req); if (!b || typeof b !== 'object' || !b.name || !Array.isArray(b.reviews || [])) return res.status(400).json({ error: 'bad_request' });
    await writeJSON('site/site.json', b); return res.status(200).json({ ok: true });
  }
  res.status(405).end();
}
