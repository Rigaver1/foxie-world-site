# FOXIE — Первая встреча (pilot)
- Direct URL after publishing: https://miafan.ru/welcome/.
- Completed users return to the homepage; repeat explicitly with /welcome/?replay=1.
- Only this directory is new. Main page, links to content, authentication, payment UI and existing storage are unchanged. Automatic homepage onboarding is intentionally deferred until the pilot is evaluated.
- Progress is saved solely under foxie.welcome.v1 in localStorage. Name/nickname is stored only on this device while the introduction is unfinished; it is removed on completion. No backend requests, tracking, cookies, or new external services.
- Progress resumes after name entry, at the story choice, or the final invitation; an interrupted unfinished branch is replayed. Both branches must be completed in either order. The final CTA replaces the history entry with the real homepage to avoid a redirect loop.
- JS-disabled users can open the main page from the noscript fallback. Storage errors do not block access.
- Media files copied byte-for-byte from the approved version 13 of FOXIE_Lite.html. Approved text, portraits, timing, and order preserved.
- Local verification: run node welcome/test-welcome.cjs from repository root (Node.js, no dependencies). Real mobile Safari and Android Chrome check is required prior to production release.
