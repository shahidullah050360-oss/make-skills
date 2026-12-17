const $ = id => document.getElementById(id);
const log = (t, c) => { const d = document.createElement('div'); d.className = 'm ' + c; d.textContent = t; $('log').append(d); $('log').scrollTop = 1e9; };
function speak(t) {
  if ($('mute').checked || !window.speechSynthesis) return;
  const u = new SpeechSynthesisUtterance(t);
  u.onstart = () => $('orb').classList.add('talk'); u.onend = u.onerror = () => $('orb').classList.remove('talk');
  speechSynthesis.cancel(); speechSynthesis.speak(u);
}
async function send(text) {
  text = text.trim(); if (!text) return;
  log(text, 'u'); $('in').value = '';
  const r = await window.lumo.chat(text);
  log(r.reply, 'a'); speak(r.reply);
  // Human approval gate before launching any app.
  if (r.open && confirm(`Lumo wants to open "${r.open}". Allow?`)) {
    const l = await window.lumo.launch(r.open); if (!l.ok) log(l.error, 'a');
  }
}
$('send').onclick = () => send($('in').value);
$('in').onkeydown = e => { if (e.key === 'Enter') send($('in').value); };
$('forget').onclick = async () => { if (confirm('Erase everything Lumo remembers?')) { await window.lumo.forget(); log('Memory cleared.', 'a'); } };
$('pers').onchange = e => window.lumo.setPersonality(e.target.value);
// Voice input is best-effort: Electron's Chromium may not ship a speech-recognition backend.
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SR) { const rec = new SR(); rec.onresult = e => send(e.results[0][0].transcript); rec.onerror = () => log('Voice input unavailable here; type instead.', 'a'); $('mic').onclick = () => rec.start(); }
else $('mic').style.display = 'none';
window.lumo.state().then(s => { $('pers').innerHTML = s.personalities.map(p => `<option ${p === s.personality ? 'selected' : ''}>${p}</option>`).join(''); log('Hi, I am Lumo.' + (s.facts.length ? ' I remember ' + s.facts.length + ' thing(s) about you.' : ''), 'a'); });
