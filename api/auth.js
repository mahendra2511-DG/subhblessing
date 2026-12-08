// Login, logout and session check in one function (keeps the project within Vercel Hobby's 12-function limit).
// Public URLs stay /api/login, /api/logout and /api/me through rewrites in vercel.json.
import { checkLogin, makeSession, cookie, body, DAYS, isAdmin, hasStore, noStore } from './_lib.js';
export default async function handler(req, res) {
  const a = (req.query && req.query.a) || new URL(req.url, 'http://x').searchParams.get('a');
  if (a === 'login') {
    if (req.method !== 'POST') return res.status(405).json({ error: 'method_not_allowed' });
    const { username, password } = await body(req);
    if (!password || !checkLogin(username, password)) { await new Promise(r => setTimeout(r, 800)); return res.status(401).json({ error: 'wrong_login' }); }
    res.setHeader('Set-Cookie', cookie(makeSession(), DAYS * 86400));
    return res.status(200).json({ ok: true });
  }
  if (a === 'logout') { res.setHeader('Set-Cookie', cookie('', 0)); res.writeHead(302, { Location: '/' }); return res.end(); }
  noStore(res);
  return res.status(200).json({ admin: isAdmin(req), store: hasStore(), ai: !!process.env.ANTHROPIC_API_KEY });
}
