# Lumo Mobile (PWA)
Installable on Android/iOS from the browser ("Add to Home Screen"); no app store needed.
```
ANTHROPIC_API_KEY=... node server.js     # then open http://<host>:3000
```
- API key lives only on the server; the phone talks to `/chat`. Memory is stored on-device (localStorage).
- Mic and service worker need HTTPS (or localhost) on a real phone: deploy behind HTTPS (e.g. Cloudflare Tunnel, Render, Fly).
- Voice input works in Chrome/Android; iOS Safari support is partial. Typing always works.
- Set `LUMO_ACCESS_CODE` to protect the server (required for any non-localhost use; without it /chat only answers local requests). Plus a per-IP rate limit (20/min).
- Replies stream (SSE) and are spoken sentence by sentence. Mic is hold-to-talk.

## Deploy (Render, free plan, automatic HTTPS)
1. Move `companion-app/` to its own repo (or keep it here and use `rootDir` as in `render.yaml`).
2. Render dashboard → New → Blueprint → select the repo → set `ANTHROPIC_API_KEY` and `LUMO_ACCESS_CODE` when prompted.
3. Open the `https://…onrender.com` URL on your phone → Add to Home Screen.
Notes: the free plan sleeps when idle (first reply after a pause is slow) and plan terms can change; check Render's current pricing. Any Docker host works with the included `Dockerfile`.
Privacy: see `PRIVACY.md` (also served at `/privacy.html`).
