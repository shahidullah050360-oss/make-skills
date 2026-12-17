const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const createStore = require('./store');
const commands = require('./commands');

const PERSONALITIES = {
  friendly: 'warm, upbeat and encouraging',
  calm: 'calm, concise and reassuring',
  witty: 'dry-witted, playful, never rude',
  mentor: 'a patient mentor who explains step by step'
};
// Model ID is configurable; the API key is read ONLY from the environment, never stored.
const MODEL = process.env.LUMO_MODEL || 'claude-sonnet-5-5';
let store;

async function askLLM(text) {
  const key = process.env.ANTHROPIC_API_KEY;
  const m = store.get();
  if (!key) return { reply: 'I am running offline (no ANTHROPIC_API_KEY set). You said: ' + text, offline: true };
  const system = `You are Lumo, an original AI companion living on the user's desktop. Personality: ${PERSONALITIES[m.personality]}. ` +
    `Keep replies under 60 words (they are spoken aloud). Known facts about the user: ${m.facts.join('; ') || 'none'}. ` +
    `If the user shares a durable personal fact, end with a line "REMEMBER: <fact>". ` +
    `If the user asks to open an app, end with a line "OPEN: <name>" using only: ${commands.apps().join(', ')}.`;
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: MODEL, max_tokens: 300, system, messages: [...m.history, { role: 'user', content: text }] })
  });
  if (!res.ok) throw new Error('LLM error ' + res.status);
  const out = (await res.json()).content?.[0]?.text || '';
  let reply = out, open = null;
  const r = out.match(/^REMEMBER:\s*(.+)$/m); if (r) { store.addFact(r[1]); reply = reply.replace(r[0], ''); }
  const o = out.match(/^OPEN:\s*(\w+)/m); if (o) { open = o[1].toLowerCase(); reply = reply.replace(o[0], ''); }
  reply = reply.trim();
  store.push('user', text); store.push('assistant', reply);
  return { reply, open };
}

app.whenReady().then(() => {
  store = createStore(app.getPath('userData'));
  ipcMain.handle('chat', async (_e, text) => { try { return await askLLM(String(text).slice(0, 2000)); } catch (e) { return { reply: 'Sorry, something went wrong: ' + e.message }; } });
  ipcMain.handle('state', () => ({ ...store.get(), personalities: Object.keys(PERSONALITIES) }));
  ipcMain.handle('setPersonality', (_e, p) => { if (PERSONALITIES[p]) store.setPersonality(p); });
  ipcMain.handle('forget', () => store.clear());
  ipcMain.handle('launch', (_e, n) => commands.launch(String(n)));
  const win = new BrowserWindow({ width: 380, height: 560, title: 'Lumo', alwaysOnTop: true, webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true } });
  win.setMenu(null);
  win.loadFile(path.join(__dirname, 'index.html'));
});
app.on('window-all-closed', () => app.quit());
