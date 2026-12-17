// Safe app launching: strict allowlist, no arbitrary shell, user must confirm in the UI.
const { spawn } = require('child_process');
const ALLOW = {
  win32: { calculator: ['calc.exe'], notepad: ['notepad.exe'], paint: ['mspaint.exe'] },
  darwin: { calculator: ['open', '-a', 'Calculator'], notes: ['open', '-a', 'Notes'] },
  linux: { calculator: ['gnome-calculator'], terminal: ['x-terminal-emulator'] }
};
const apps = () => Object.keys(ALLOW[process.platform] || {});
function launch(name) {
  const cmd = (ALLOW[process.platform] || {})[name];
  if (!cmd) return { ok: false, error: 'App not in allowlist' };
  spawn(cmd[0], cmd.slice(1), { detached: true, stdio: 'ignore', shell: false }).on('error', () => {}).unref();
  return { ok: true };
}
module.exports = { apps, launch };
