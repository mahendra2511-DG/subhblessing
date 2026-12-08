// Serves the reader's studio only to a logged-in admin.
import fs from 'node:fs/promises';
import path from 'node:path';
import { isAdmin } from './_lib.js';
const FILES = { 'index.html': 'text/html; charset=utf-8', 'app.js': 'text/javascript; charset=utf-8', 'app.css': 'text/css; charset=utf-8', 'data.js': 'text/javascript; charset=utf-8' };
export default async function handler(req, res) {
  const f = String(req.query.f || 'index.html');
  if (!FILES[f]) return res.status(404).end();
  if (!isAdmin(req)) {
    if (f === 'index.html') { res.writeHead(302, { Location: '/login?next=/studio/' }); return res.end(); }
    return res.status(401).end();
  }
  const file = await fs.readFile(path.join(process.cwd(), 'private', 'studio', f));
  res.setHeader('Content-Type', FILES[f]);
  res.setHeader('Cache-Control', 'private, no-store');
  res.status(200).send(file);
}
