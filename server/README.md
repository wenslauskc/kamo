# Kamo's answer server

A small Cloudflare Worker between the app and Claude.

- Your Claude key stays here as a secret. The app never sees it.
- Settings are in `wrangler.jsonc`: which Claude answers, questions a day for each student and network, and the most to spend in a day, in US dollars. Spending is checked before each question, so answers already under way can go slightly over.
- `/` says whether it is ready, `/privacy` is the privacy policy, and `/reports` shows reported answers and today's spending. It needs your reports password, with any username.
- Questions are passed on, not kept.

`npm test` runs every check without a key or any cost.
