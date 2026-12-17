// Persistent memory: JSON file in the user data dir. Deduplicates facts.
const fs = require('fs');
const path = require('path');
module.exports = function createStore(dir) {
  const file = path.join(dir, 'memory.json');
  let data = { personality: 'friendly', facts: [], history: [] };
  try { data = { ...data, ...JSON.parse(fs.readFileSync(file, 'utf8')) }; } catch {}
  const save = () => { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(file, JSON.stringify(data, null, 2)); };
  return {
    get: () => data,
    setPersonality(p) { data.personality = p; save(); },
    addFact(f) {
      f = String(f).trim().slice(0, 300);
      if (f && !data.facts.some(x => x.toLowerCase() === f.toLowerCase())) { data.facts.push(f); data.facts = data.facts.slice(-50); save(); }
    },
    push(role, content) { data.history.push({ role, content }); data.history = data.history.slice(-20); save(); },
    clear() { data.facts = []; data.history = []; save(); }
  };
};
