// Admin uploads (photos, short videos) up to 4 MB, served back through /api/media.
import { isAdmin, hasStore, putFile } from './_lib.js';
export const config = { api: { bodyParser: false } };
const OK = /^(image\/(png|jpeg|webp|gif)|video\/(mp4|webm|quicktime))$/;
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  if (!isAdmin(req)) return res.status(401).json({ error: 'login_required' });
  if (!hasStore()) return res.status(503).json({ error: 'no_store' });
  const type = String(req.headers['content-type'] || '');
  if (!OK.test(type)) return res.status(415).json({ error: 'type_not_allowed' });
  const chunks = []; let n = 0;
  for await (const c of req) { n += c.length; if (n > 4.2 * 1024 * 1024) return res.status(413).json({ error: 'too_large' }); chunks.push(c); }
  const ext = type.split('/')[1].replace('quicktime', 'mov').replace('jpeg', 'jpg');
  const b = await putFile(`media/upload.${ext}`, Buffer.concat(chunks), type);
  res.status(200).json({ url: '/api/media?p=' + encodeURIComponent(b.pathname), sizeBytes: n, contentType: type });
}
