// SubhBlessing stand-alone shim: gives the pages the same "claude.use(...)" helpers they use inside Claude,
// backed by /api/ai (AI), browser downloads, and localStorage for the public page's demo editing.
(function () {
  if (window.claude && window.claude.use) return;
  window.SB_SERVER = true;
  const code = () => { try { return localStorage.getItem('sb-access') || ''; } catch { return ''; } };
  async function call(body) {
    let r = await fetch('/api/ai', { method: 'POST', headers: { 'content-type': 'application/json', 'x-access-code': code() }, body: JSON.stringify(body) });
    if (r.status === 401) throw { code: 'not_granted', message: 'Please log in as admin to use AI.' };
    if (r.status === 429) throw { code: 'rate_limited', message: 'Too many requests' };
    if (r.status === 503) throw { code: 'not_granted', message: 'AI is not configured on this server (missing API key).' };
    if (!r.ok) throw { code: 'unavailable', message: 'AI request failed' };
    return r;
  }
  const toMsgs = input => typeof input === 'string' ? [{ role: 'user', content: input }] : input.map(m => ({ role: m.role, content: m.content }));
  async function sample(input, opts = {}) {
    const tier = opts.modelTier || 'default';
    let msgs = toMsgs(input);
    if (opts.tools && opts.tools.length) {
      const defs = opts.tools.map(t => ({ name: t.name, description: t.description, input_schema: t.inputSchema || { type: 'object', properties: {} } }));
      let text = '';
      for (let step = 0; step < 8; step++) {
        const j = await (await call({ messages: msgs, tier, tools: defs })).json();
        const blocks = j.content || [];
        const t = blocks.filter(b => b.type === 'text').map(b => b.text).join('');
        if (t) { text += (text ? '\n\n' : '') + t; opts.onText && opts.onText({ text, delta: t }); }
        if (j.stop_reason !== 'tool_use') break;
        msgs = msgs.concat([{ role: 'assistant', content: blocks }]);
        const results = [];
        for (const b of blocks.filter(b => b.type === 'tool_use')) {
          const tool = opts.tools.find(x => x.name === b.name);
          try { const out = await tool.execute(b.input || {}); results.push({ type: 'tool_result', tool_use_id: b.id, content: JSON.stringify(out ?? null).slice(0, 60000) }); }
          catch (e) { results.push({ type: 'tool_result', tool_use_id: b.id, content: String(e && e.message || e), is_error: true }); }
        }
        msgs = msgs.concat([{ role: 'user', content: results }]);
      }
      return { text, truncated: false };
    }
    const r = await call({ messages: msgs, tier, stream: true });
    const reader = r.body.getReader(), dec = new TextDecoder();
    let text = '';
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      const d = dec.decode(value, { stream: true });
      text += d;
      opts.onText && opts.onText({ text, delta: d });
    }
    return { text, truncated: false };
  }
  sample.json = async (input, opts = {}) => {
    const msgs = toMsgs(input);
    msgs[msgs.length - 1] = { role: 'user', content: msgs[msgs.length - 1].content + '\n\nReply with valid JSON only, no other text.' };
    const { text } = await sample(msgs, opts);
    const m = text.match(/[\[{][\s\S]*[\]}]/);
    return JSON.parse(m ? m[0] : text);
  };
  sample.limits = async () => ({ images: false });

  const downloads = {
    async save({ filename, data }) {
      const blob = data instanceof Blob ? data : new Blob([data], { type: 'application/octet-stream' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }
  };

  // Admin status comes from the server login (signed cookie).
  let me = null; const getMe = async () => { if (!me) me = fetch('/api/me').then(r => r.ok ? r.json() : {}).catch(() => ({})); return me; };
  window.SB_ME = getMe;
  const isAdmin = async () => !!(await getMe()).admin;
  const user = { isOwner: isAdmin, canEdit: isAdmin, can: async () => null, id: async () => null };
  const artifact = {
    async publish(html) {
      const m = html.match(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/);
      if (!m) throw { code: 'unavailable' };
      const r = await fetch('/api/site', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: m[1] });
      if (r.status === 401) { alert('Please log in as admin first.'); location.href = '/login?next=/'; return; }
      if (r.status === 503) { alert('Cloud storage is not connected yet (see README: Vercel Blob). Changes were not saved.'); throw { code: 'unavailable' }; }
      if (!r.ok) throw { code: 'unavailable' };
      location.reload();
    }
  };
  const assets = {
    async upload(file) {
      if (file.size > 4 * 1024 * 1024) { alert('Files must be under 4 MB. Trim the video, or post it on YouTube/Instagram.'); throw { code: 'too_large' }; }
      const r = await fetch('/api/upload', { method: 'POST', headers: { 'content-type': file.type || 'application/octet-stream' }, body: file });
      if (!r.ok) { alert(r.status === 415 ? 'Use JPG, PNG, WEBP, GIF, MP4, WEBM or MOV.' : r.status === 503 ? 'Cloud storage is not connected yet.' : 'Upload failed.'); throw { code: 'upload_failed' }; }
      const j = await r.json(); return { id: j.url, url: j.url, sizeBytes: j.sizeBytes, contentType: j.contentType };
    },
    list: async () => ({ assets: [], usage: {} }), delete: async () => {}
  };
  const map = { sample, downloads, user, artifact, assets };
  window.claude = { use: name => Promise.resolve(map[name] || null) };
})();
