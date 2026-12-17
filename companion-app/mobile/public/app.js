const $ = id => document.getElementById(id);
const KEY = 'lumo-mem';
const mem = Object.assign({ personality: 'friendly', facts: [], history: [] }, JSON.parse(localStorage.getItem(KEY) || '{}'));
const save = () => localStorage.setItem(KEY, JSON.stringify(mem)); // memory stays on this device
const log = (t, c) => { const d = document.createElement('div'); d.className = 'm ' + c; d.textContent = t; $('log').append(d); $('log').scrollTop = 1e9; };
function speak(t) {
  if ($('mute').checked || !window.speechSynthesis) return;
  const u = new SpeechSynthesisUtterance(t); u.onstart = () => $('orb').classList.add('talk'); u.onend = u.onerror = () => $('orb').classList.remove('talk');
  speechSynthesis.cancel(); speechSynthesis.speak(u);
}
async function send(text) {
  text = text.trim(); if (!text) return; log(text, 'u'); $('in').value = '';
  let r; try { r = await (await fetch('/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, personality: mem.personality, facts: mem.facts, history: mem.history }) })).json(); }
  catch { r = { reply: 'I cannot reach the server right now.' }; }
  log(r.reply, 'a'); speak(r.reply);
  if (r.remember && !mem.facts.some(f => f.toLowerCase() === r.remember.toLowerCase())) mem.facts = [...mem.facts, r.remember.slice(0, 300)].slice(-50);
  mem.history = [...mem.history, { role: 'user', content: text }, { role: 'assistant', content: r.reply }].slice(-20); save();
}
$('send').onclick = () => send($('in').value); $('in').onkeydown = e => e.key === 'Enter' && send($('in').value);
$('forget').onclick = () => { if (confirm('Erase everything Lumo remembers on this device?')) { mem.facts = []; mem.history = []; save(); log('Memory cleared.', 'a'); } };
$('pers').innerHTML = ['friendly', 'calm', 'witty', 'mentor'].map(p => `<option ${p === mem.personality ? 'selected' : ''}>${p}</option>`).join('');
$('pers').onchange = e => { mem.personality = e.target.value; save(); };
const SR = window.SpeechRecognition || window.webkitSpeechRecognition; // Chrome/Android yes; iOS Safari partial
if (SR) { const r = new SR(); r.onresult = e => send(e.results[0][0].transcript); r.onerror = () => log('Voice input unavailable; type instead.', 'a'); $('mic').onclick = () => r.start(); } else $('mic').style.display = 'none';
log('Hi, I am Lumo.' + (mem.facts.length ? ` I remember ${mem.facts.length} thing(s) about you.` : ''), 'a');
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
