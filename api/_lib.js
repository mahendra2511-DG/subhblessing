// Shared helpers for the SubhBlessing API (files starting with _ are not exposed as routes).
import crypto from 'node:crypto';
import { put, get, del, list } from '@vercel/blob';

// Default login (username "shubh"); the password is stored only as a SHA-256 hash.
// Change it any time with the ADMIN_USERNAME / ADMIN_PASSWORD environment variables on Vercel.
const DEFAULT_USER = 'shubh';
const DEFAULT_HASH = 'b9b33d6ad860973e3ecc7d3ffb2c6ae777ad924b5a18c6c3b0a6cca3f7ed8288';
export const adminUser = () => process.env.ADMIN_USERNAME || DEFAULT_USER;
const sha = s => crypto.createHash('sha256').update(String(s)).digest('hex');
export function checkLogin(user, pass) {
  const u = String(user || '').trim().toLowerCase() === adminUser().toLowerCase();
  const want = process.env.ADMIN_PASSWORD ? sha(process.env.ADMIN_PASSWORD) : DEFAULT_HASH;
  const ok = crypto.timingSafeEqual(Buffer.from(sha(pass)), Buffer.from(want));
  return u && ok;
}
const SECRET = () => process.env.SESSION_SECRET || ('sb:' + (process.env.ADMIN_PASSWORD || DEFAULT_HASH) + ':' + adminUser());
const sign = v => crypto.createHmac('sha256', SECRET()).update(v).digest('base64url');
export const COOKIE = 'sb_admin';
export const DAYS = 30;

export function makeSession() { const exp = String(Date.now() + DAYS * 864e5); return exp + '.' + sign(exp); }
export function isAdmin(req) {
  const raw = (req.headers.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith(COOKIE + '='));
  if (!raw) return false;
  const [exp, sig] = decodeURIComponent(raw.slice(COOKIE.length + 1)).split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const good = sign(exp);
  return sig.length === good.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good));
}
export function cookie(value, maxAge) { return `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`; }

export const hasStore = () => !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
export async function readJSON(path) {
  try { const r = await get(path, { access: 'private', useCache: false }); if (!r || r.statusCode !== 200 || !r.stream) return null; return JSON.parse(await new Response(r.stream).text()); }
  catch (e) { if (e && e.name === 'BlobNotFoundError') return null; throw e; }
}
export async function writeJSON(path, obj) { await put(path, JSON.stringify(obj), { access: 'private', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json' }); }
export async function putFile(path, body, type) { return put(path, body, { access: 'private', addRandomSuffix: true, contentType: type }); }
export async function stream(path) { return get(path, { access: 'private' }); }
export { del, list };

export async function body(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}');
  const chunks = []; for await (const c of req) chunks.push(c); const s = Buffer.concat(chunks).toString('utf8'); return s ? JSON.parse(s) : {};
}
export function noStore(res) { res.setHeader('Cache-Control', 'no-store'); }
