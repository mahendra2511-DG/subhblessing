// Studio data: one private JSON file per collection. Admin only.
import { isAdmin, hasStore, readJSON, writeJSON, body, noStore } from './_lib.js';
const COLS = ['clients', 'readings', 'payments', 'appts', 'pairs', 'journal', 'meta'];
export default async function handler(req, res) {
  noStore(res);
  if (!isAdmin(req)) return res.status(401).json({ error: 'login_required' });
  if (!hasStore()) return res.status(503).json({ error: 'no_store' });
  if (req.method === 'GET') {
    const out = {}; await Promise.all(COLS.map(async c => { out[c] = await readJSON(`studio/${c}.json`); }));
    return res.status(200).json(out);
  }
  if (req.method === 'PUT') {
    const b = await body(req); const col = String(req.query.col || '');
    if (!COLS.includes(col)) return res.status(400).json({ error: 'bad_collection' });
    await writeJSON(`studio/${col}.json`, { updated: Number(b.updated) || Date.now(), items: b.items ?? null });
    return res.status(200).json({ ok: true });
  }
  res.status(405).end();
}
