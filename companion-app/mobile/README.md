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
