import { isAdmin, hasStore, noStore } from './_lib.js';
export default function handler(req, res) { noStore(res); res.status(200).json({ admin: isAdmin(req), store: hasStore(), ai: !!process.env.ANTHROPIC_API_KEY }); }
