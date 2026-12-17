// Zero-dependency server: serves the PWA and proxies streaming chat so the API key never reaches the phone.
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const PORT = process.env.PORT || 3000, MODEL = process.env.LUMO_MODEL || 'claude-sonnet-5-5';
const API_URL = process.env.ANTHROPIC_URL || 'https://api.anthropic.com/v1/messages';
const CODE = process.env.LUMO_ACCESS_CODE || '';
const PERS = { friendly: 'warm, upbeat', calm: 'calm and concise', witty: 'dry-witted, never rude', mentor: 'a patient step-by-step mentor' };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.css': 'text/css' };
const loopback = ip => ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
const sha = s => crypto.createHash('sha256').update(String(s)).digest();
function authorized(req) {
  if (!CODE) return loopback(req.socket.remoteAddress); // no code set => local use only
  return crypto.timingSafeEqual(sha(req.headers['x-lumo-code'] || ''), sha(CODE));
}
const hits = new Map(); // per-IP rate limit: 20 req/min
const limited = ip => { const n = Date.now(), a = (hits.get(ip) || []).filter(t => n - t < 60000); a.push(n); hits.set(ip, a); return a.length > 20; };

async function chatStream({ text, personality, facts = [], history = [] }, send) {
  if (!process.env.ANTHROPIC_API_KEY) { send('delta', 'Offline mode (server has no ANTHROPIC_API_KEY). You said: ' + text); return send('done', {}); }
  const system = `You are Lumo, an original AI companion. Personality: ${PERS[personality] || PERS.friendly}. Replies under 60 words (spoken aloud). ` +
    `Known facts about the user: ${(Array.isArray(facts) ? facts : []).slice(-50).map(f => String(f).slice(0, 300)).join('; ') || 'none'}. ` +
    `If the user shares a durable personal fact, end with a final line "REMEMBER: <fact>".`;
  const msgs = [...(Array.isArray(history) ? history : []).slice(-20).map(h => ({ role: h.role === 'assistant' ? 'assistant' : 'user', content: String(h.content).slice(0, 2000) })), { role: 'user', content: text }];
  const r = await fetch(API_URL, { method: 'POST',
    headers: { 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: MODEL, max_tokens: 300, stream: true, system, messages: msgs }) });
  if (!r.ok) throw new Error('LLM ' + r.status);
  let acc = '', sent = 0, buf = '';
  const flush = final => { // never forward the REMEMBER line or a partial prefix of it
    const i = acc.indexOf('REMEMBER:');
    const safe = i >= 0 ? i : final ? acc.length : Math.max(0, acc.length - 9);
    if (safe > sent) { send('delta', acc.slice(sent, safe)); sent = safe; }
  };
  for await (const chunk of r.body) {
    buf += Buffer.from(chunk).toString('utf8');
    let n; while ((n = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, n).trim(); buf = buf.slice(n + 1);
      if (!line.startsWith('data:')) continue;
      try { const j = JSON.parse(line.slice(5)); if (j.type === 'content_block_delta' && j.delta?.text) { acc += j.delta.text; flush(false); } } catch {}
    }
  }
  flush(true);
  const m = acc.match(/^REMEMBER:\s*(.+)$/m);
  send('done', { remember: m ? m[1].trim().slice(0, 300) : null });
}

http.createServer((req, res) => {
  if (req.url === '/healthz') { res.writeHead(200); return res.end('ok'); }
  if (req.method === 'POST' && req.url === '/chat') {
    if (!authorized(req)) { res.writeHead(401, { 'content-type': 'application/json' }); return res.end('{"error":"code"}'); }
    if (limited(req.socket.remoteAddress)) { res.writeHead(429, { 'content-type': 'application/json' }); return res.end('{"error":"rate"}'); }
    let b = ''; req.on('data', c => { b += c; if (b.length > 50000) req.destroy(); });
    req.on('end', async () => {
      let j; try { j = JSON.parse(b); if (typeof j.text !== 'string' || !j.text.trim()) throw 0; j.text = j.text.slice(0, 2000); } catch { res.writeHead(400); return res.end(); }
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' });
      const send = (event, data) => res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
      try { await chatStream(j, send); } catch { send('error', 'Sorry, that failed.'); }
      res.end();
    });
    return;
  }
  const rel = req.url === '/' ? 'index.html' : path.normalize(req.url.split('?')[0]).replace(/^(\.\.[/\\])+/, '');
  const f = path.join(__dirname, 'public', rel);
  if (!f.startsWith(path.join(__dirname, 'public'))) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); return res.end('Not found'); } res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(d); });
}).listen(PORT, () => console.log('Lumo mobile on http://localhost:' + PORT));
