const $ = id => document.getElementById(id);
const KEY = 'lumo-mem';
const mem = Object.assign({ personality: 'friendly', facts: [], history: [] }, JSON.parse(localStorage.getItem(KEY) || '{}'));
const save = () => localStorage.setItem(KEY, JSON.stringify(mem)); // memory stays on this device
const log = (t, c) => { const d = document.createElement('div'); d.className = 'm ' + c; d.textContent = t; $('log').append(d); $('log').scrollTop = 1e9; };
// Free voice upgrade: prefer natural/neural voices installed on the device; user can override.
let pickedVoice = null;
function loadVoices() {
  const vs = (window.speechSynthesis ? speechSynthesis.getVoices() : []).filter(v => v.lang.toLowerCase().startsWith((navigator.language || 'en').slice(0, 2).toLowerCase()));
  if (!vs.length) { $('voice').style.display = 'none'; return; }
  const score = v => (/natural|neural|enhanced|premium/i.test(v.name) ? 3 : 0) + (/google/i.test(v.name) ? 2 : 0) + (v.localService ? 0 : 1);
  vs.sort((a, b) => score(b) - score(a));
  const saved = localStorage.getItem('lumo-voice');
  pickedVoice = vs.find(v => v.name === saved) || vs[0];
  $('voice').innerHTML = vs.map(v => `<option ${v === pickedVoice ? 'selected' : ''}>${v.name}</option>`).join('');
}
$('voice').onchange = e => { pickedVoice = speechSynthesis.getVoices().find(v => v.name === e.target.value) || pickedVoice; localStorage.setItem('lumo-voice', e.target.value); };
if (window.speechSynthesis) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
let code = localStorage.getItem('lumo-code') || '';
function speakChunk(t) { // speak sentence-by-sentence while the reply streams
  if ($('mute').checked || !window.speechSynthesis || !t.trim()) return;
  const u = new SpeechSynthesisUtterance(t); if (pickedVoice) u.voice = pickedVoice; u.rate = 1.02;
  u.onstart = () => $('orb').classList.add('talk');
  u.onend = u.onerror = () => { if (!speechSynthesis.pending) $('orb').classList.remove('talk'); };
  speechSynthesis.speak(u);
}
async function send(text) {
  text = text.trim(); if (!text) return; log(text, 'u'); $('in').value = '';
  window.speechSynthesis && speechSynthesis.cancel();
  const bubble = document.createElement('div'); bubble.className = 'm a'; $('log').append(bubble);
  let full = '', pending = '', remember = null;
  try {
    const res = await fetch('/chat', { method: 'POST', headers: { 'content-type': 'application/json', 'x-lumo-code': code },
      body: JSON.stringify({ text, personality: mem.personality, facts: mem.facts, history: mem.history }) });
    if (res.status === 401) { code = prompt('Access code for this Lumo server:') || ''; localStorage.setItem('lumo-code', code); bubble.textContent = 'Access code needed - send again.'; return; }
    if (res.status === 429) { bubble.textContent = 'Slow down a little.'; return; }
    if (!res.ok) throw 0;
    const rd = res.body.getReader(), dec = new TextDecoder(); let buf = '';
    for (;;) {
      const { done, value } = await rd.read(); if (done) break;
      buf += dec.decode(value, { stream: true });
      let i; while ((i = buf.indexOf('\n\n')) >= 0) {
        const ev = buf.slice(0, i); buf = buf.slice(i + 2);
        const name = (ev.match(/^event: (.+)$/m) || [])[1], data = JSON.parse((ev.match(/^data: (.+)$/m) || [, 'null'])[1]);
        if (name === 'delta') { full += data; pending += data; bubble.textContent = full; $('log').scrollTop = 1e9;
          const m = pending.match(/^([\s\S]*[.!?])\s/); if (m) { speakChunk(m[1]); pending = pending.slice(m[0].length); } }
        else if (name === 'done') remember = data.remember; else if (name === 'error') full = full || data;
      }
    }
    speakChunk(pending); if (!full) bubble.textContent = 'No reply.';
  } catch { full = full || 'I cannot reach the server right now.'; bubble.textContent = full; }
  if (remember && !mem.facts.some(f => f.toLowerCase() === remember.toLowerCase())) mem.facts = [...mem.facts, remember].slice(-50);
  mem.history = [...mem.history, { role: 'user', content: text }, { role: 'assistant', content: full.trim() }].slice(-20); save();
}
$('send').onclick = () => send($('in').value); $('in').onkeydown = e => e.key === 'Enter' && send($('in').value);
$('forget').onclick = () => { if (confirm('Erase everything Lumo remembers on this device?')) { mem.facts = []; mem.history = []; save(); log('Memory cleared.', 'a'); } };
$('pers').innerHTML = ['friendly', 'calm', 'witty', 'mentor'].map(p => `<option ${p === mem.personality ? 'selected' : ''}>${p}</option>`).join('');
$('pers').onchange = e => { mem.personality = e.target.value; save(); };
const SR = window.SpeechRecognition || window.webkitSpeechRecognition; // Chrome/Android yes; iOS Safari partial
if (SR) {
  const r = new SR(); let heard = '', on = false; r.interimResults = true;
  r.onresult = e => { heard = [...e.results].map(x => x[0].transcript).join(''); $('in').value = heard; };
  r.onend = () => { on = false; $('mic').textContent = '\u{1F3A4}'; if (heard.trim()) send(heard); heard = ''; };
  r.onerror = () => log('Voice input unavailable; type instead.', 'a');
  const start = e => { e.preventDefault(); if (on) return; window.speechSynthesis && speechSynthesis.cancel(); heard = ''; on = true; $('mic').textContent = '\u{1F534}'; try { r.start(); } catch {} };
  const stop = e => { e.preventDefault(); if (on) r.stop(); };
  $('mic').addEventListener('pointerdown', start); $('mic').addEventListener('pointerup', stop); $('mic').addEventListener('pointerleave', stop);
  $('mic').addEventListener('contextmenu', e => e.preventDefault()); $('mic').title = 'Hold to talk';
} else $('mic').style.display = 'none';
log('Hi, I am Lumo.' + (mem.facts.length ? ` I remember ${mem.facts.length} thing(s) about you.` : ''), 'a');
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
