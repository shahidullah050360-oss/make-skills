# Lumo Mobile (PWA)
Installable on Android/iOS from the browser ("Add to Home Screen"); no app store needed.
```
ANTHROPIC_API_KEY=... node server.js     # then open http://<host>:3000
```
- API key lives only on the server; the phone talks to `/chat`. Memory is stored on-device (localStorage).
- Mic and service worker need HTTPS (or localhost) on a real phone: deploy behind HTTPS (e.g. Cloudflare Tunnel, Render, Fly).
- Voice input works in Chrome/Android; iOS Safari support is partial. Typing always works.
- Server has a basic per-IP rate limit (20/min). Add auth before exposing it publicly: anyone with the URL spends your API credits.
