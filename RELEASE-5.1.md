# Signal Studio 5.1 — Responsive Guide & Integration Setup

- Rebuilt first-login tour: 18 steps including Studio, calendar, brand kit and campaigns; adaptive card positioning, short landscape screen scrolling, focus trap, Escape/back/next, progress accessibility, Mimo avatar, replay via Settings, logout cleanup.
- Onboarding: safer save/retry, responsive form/actions, Pinterest selection, delayed launch after the guide.
- Official OAuth: existing six adapters preserved. Unconfigured cards now open an explicit setup dialog with required variable names, callback URI and developer portal. No credentials or accounts are fabricated.
- Local `.env` contains empty credential slots. `SETUP-INTEGRATIONS.bat` / `.ps1` collect user-owned credentials privately and save them locally. `npm run check:integrations` checks configuration and, if a real Groq key is present, requests the official models list and a small real text completion. OAuth authorization must still be completed by each user.
- Groq default: GPT-OSS 20B; vision Qwen 3.8 27B; audio Whisper Large V3 Turbo. Models checked against https://console.groq.com/docs/models; availability for a given key and quota still requires live validation.

## Test results and limits

- `npm test`: 96 passing, zero failures (existing automated Node tests).
- JS syntax checks passed. The integration check correctly reported all six OAuth credential pairs and Groq key missing.
- Chromium launched, but navigation to local app returned `ERR_BLOCKED_BY_ADMINISTRATOR` in all attempted viewports (320×568, 390×844, 844×390, 768×1024, 1440×900). Therefore no browser-rendered tour or all-page responsive pass is claimed. `qa/tour51.py` is included for local verification (requires Python Playwright, Chromium, local server and a test account `qa51user`/`validpassword1`; set CHROMIUM_PATH if needed). Run only on a disposable test database, never production.
- No live social OAuth, actual Groq completion, real email/payment or external service test was possible without user-owned credentials. Other social platforms remain unimplemented. Database remains single-instance SQLite; multi-server scaling remains incomplete.
- Windows PowerShell helper was added but not executed on Windows in this environment. If execution policy prevents running it, manually edit `.env` instead.
