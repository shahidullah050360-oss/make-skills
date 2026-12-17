# Lumo privacy note
- **Stored on your device:** your chat history (last 20 messages), remembered facts (max 50) and chosen personality, in the browser's localStorage. "Forget me" erases them.
- **Sent to the server on each message:** your message, recent history, remembered facts and personality. The server forwards them to the Anthropic API to generate a reply, and does not write them to disk or log message content.
- **Voice:** speech recognition and speech output use your browser/OS speech services. Depending on the browser (e.g. Chrome), recognition audio may be processed by the browser vendor; see their policy.
- **No accounts, ads or analytics.** The access code is kept in localStorage on your device.
- Anthropic's handling of API data is governed by Anthropic's own terms and privacy policy; check the current versions.
- Do not tell Lumo secrets (passwords, card or ID numbers): remembered facts are sent to the API with every message.
- Lumo is an AI; replies can be wrong. It is not medical, legal or financial advice.
