import { checkLogin, makeSession, cookie, body, DAYS } from './_lib.js';
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method_not_allowed' });
  const { username, password } = await body(req);
  if (!password || !checkLogin(username, password)) { await new Promise(r => setTimeout(r, 800)); return res.status(401).json({ error: 'wrong_login' }); }
  res.setHeader('Set-Cookie', cookie(makeSession(), DAYS * 86400));
  res.status(200).json({ ok: true });
}
