// Zero-dependency server: serves the PWA and proxies chat so the API key never reaches the phone.
const http = require('http'), fs = require('fs'), path = require('path');
const PORT = process.env.PORT || 3000, MODEL = process.env.LUMO_MODEL || 'claude-sonnet-5-5';
const PERS = { friendly: 'warm, upbeat', calm: 'calm and concise', witty: 'dry-witted, never rude', mentor: 'a patient step-by-step mentor' };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.css': 'text/css' };
const hits = new Map(); // naive per-IP rate limit: 20 req/min
const limited = ip => { const n = Date.now(), a = (hits.get(ip) || []).filter(t => n - t < 60000); a.push(n); hits.set(ip, a); return a.length > 20; };

async function chat({ text, personality, facts = [], history = [] }) {
  if (!process.env.ANTHROPIC_API_KEY) return { reply: 'Offline mode (server has no ANTHROPIC_API_KEY). You said: ' + text };
  const system = `You are Lumo, an original AI companion. Personality: ${PERS[personality] || PERS.friendly}. Replies under 60 words (spoken aloud). ` +
    `Known facts about the user: ${facts.slice(-50).join('; ') || 'none'}. If the user shares a durable personal fact, end with a line "REMEMBER: <fact>".`;
  const msgs = [...history.slice(-20).map(h => ({ role: h.role === 'assistant' ? 'assistant' : 'user', content: String(h.content).slice(0, 2000) })), { role: 'user', content: text }];
  const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST',
    headers: { 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: MODEL, max_tokens: 300, system, messages: msgs }) });
  if (!r.ok) throw new Error('LLM ' + r.status);
  const out = (await r.json()).content?.[0]?.text || '';
  const m = out.match(/^REMEMBER:\s*(.+)$/m);
  return { reply: out.replace(/^REMEMBER:.*$/m, '').trim(), remember: m ? m[1].trim() : null };
}

http.createServer(async (req, res) => {
  if (req.method === 'POST' && req.url === '/chat') {
    if (limited(req.socket.remoteAddress)) { res.writeHead(429); return res.end('{"reply":"Slow down a little."}'); }
    let b = ''; req.on('data', c => { b += c; if (b.length > 50000) req.destroy(); });
    req.on('end', async () => {
      try { const j = JSON.parse(b); if (typeof j.text !== 'string' || !j.text.trim()) throw 0;
        j.text = j.text.slice(0, 2000); res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(await chat(j)));
      } catch (e) { res.writeHead(400, { 'content-type': 'application/json' }); res.end(JSON.stringify({ reply: 'Sorry, that failed.' })); }
    }); return;
  }
  const f = path.join(__dirname, 'public', req.url === '/' ? 'index.html' : path.normalize(req.url.split('?')[0]).replace(/^(\.\.[/\\])+/, ''));
  if (!f.startsWith(path.join(__dirname, 'public'))) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); return res.end('Not found'); } res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(d); });
}).listen(PORT, () => console.log('Lumo mobile on http://localhost:' + PORT));
