# Lumo (Phase 1 MVP)
Original voice AI desktop companion. Not affiliated with any other product.
```
npm install && npm start      # set ANTHROPIC_API_KEY in your environment first
```
- Key is read from the environment only; never stored. Memory lives in the OS user-data dir (`memory.json`), with a "Forget me" button.
- App launching uses a strict allowlist plus a confirm dialog.
- Voice out: system speech synthesis. Voice in: best-effort (may be unavailable in Electron; typing always works).
- Tested here: syntax only (`npm run check`); GUI not run in this headless container.
