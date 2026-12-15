# Signal Studio — Render deployment

## Deploy
1. Upload this project to a private GitHub repository (do not add `.env`).
2. In Render, choose **New → Blueprint** and connect that repository.
3. Render will detect `render.yaml`. Create the service and persistent disk.
4. In the Render service's Environment settings, set `BASE_URL` to the deployed HTTPS URL, e.g. `https://your-service.onrender.com`.
5. Add only the credentials you actually use from your local `.env` as Render environment variables:
   - `SUPABASE_URL`
   - `SUPABASE_SECRET_KEY` (or the supported service-role variable)
   - `GMAIL_USER` and `GMAIL_APP_PASSWORD`, and/or `RESEND_API_KEY` and `EMAIL_FROM`
   - `GROQ_API_KEY` for AI analysis
   - `APIFY_API_TOKEN` for public-data imports
   - `STRIPE_SECRET_KEY`, `STRIPE_PRICE_GO`, `STRIPE_PRICE_PRO`, `STRIPE_WEBHOOK_SECRET` for Stripe
6. Deploy, then visit `https://your-service.onrender.com/api/health`.
7. In Stripe, create/update the webhook endpoint to `https://your-service.onrender.com/api/stripe/webhook` and subscribe to the event types required by the app.
8. Update Supabase Auth's allowed redirect/site URLs to the deployed HTTPS domain if Supabase Auth is enabled.

## Important
- `.env` is intentionally excluded from this deployment archive. Do not commit secrets to GitHub.
- `BASE_URL` must be the real HTTPS deployment URL, not localhost.
- Verify that the server binds to the platform-provided port and that `/api/health` returns healthy after deployment.
- The persistent disk is mounted at the app's `data` directory to preserve local JSON data. A persistent disk can affect plan/region choices and may add cost.
- Test signup/email verification, login, video upload, and Stripe test checkout after deploy. Use Stripe test credentials until ready for live payments.

## Signal Studio 3.0 əlavələri

- `render.yaml` 3.0 dəyişənlərini ehtiva edir; `TOKEN_ENCRYPTION_KEY` avtomatik yaradılır (dəyişdirmə — dəyişsə, qoşulmuş sosial hesablar yenidən qoşulmalıdır).
- OAuth redirect URI-ləri: `https://<servis>.onrender.com/api/oauth/{instagram|tiktok|youtube|facebook|linkedin}/callback`.
- Persistent disk (`data/`) tək instance-a bağlıdır; 3.0 bir instance üçün nəzərdə tutulub.
- Deploy-dan sonra: `/api/health` → `version: "3.0.0"`.

## Signal Studio 4.0

- **Node:** `render.yaml` `NODE_VERSION=24`. `node:sqlite` üçün minimum 22.13 (`package.json engines`).
- **Persistent storage:** SQLite faylı `SQLITE_FILE=/opt/render/project/src/data/signal-studio.sqlite`, disk `/opt/render/project/src/data`-ya qoşulur (1 GB). Restart və redeploy zamanı data qalır. Bunun üçün:
  - Servis **ödənişli** instance tipində olmalıdır (Free web service-də persistent disk yoxdur — data hər deploy-da itir).
  - Instance sayı **1** olmalıdır (disk bir instance-a bağlıdır; SQLite çox-instance üçün deyil).
  - Diskə əlavə olunan servis redeploy zamanı qısa fasilə ilə yenidən başlayır (zero-downtime deploy disklə işləmir).
  - Backup: Render disk snapshot-ları + vaxtaşırı `data/` qovluğunun (server dayanmış halda) nüsxəsi. `.token-key` faylını və ya `TOKEN_ENCRYPTION_KEY`-i itirmə.
- **Yeni env-lər** Blueprint-dədir: `SYNC_INTERVAL_HOURS`, `SYNC_SCHEDULER`, `*_PUBLISHING` (default `false`), `META_GRAPH_VERSION`, `LINKEDIN_API_VERSION`, `AI_*`, `SUPER_ADMIN_USERNAMES`.
- **OAuth redirect URI-ləri:** `https://<servis>.onrender.com/api/oauth/{youtube|instagram|facebook|tiktok|linkedin}/callback` (bax: SOCIAL-API-SETUP.md).
- **Planlayıcı** server prosesinin içində işləyir; Render servisi yuxuya getmirsə (ödənişli instance) periodik sinxronizasiya davam edir.
- Deploy-dan sonra: `/api/health` → `version: "4.0.0"`, `databaseDriver: "sqlite"`.
- Çox-instance və ya yüksək yük lazım olarsa: Postgres adapteri (supabase/migrations sxemi hazırdır, Node adapteri yazılmayıb) + ayrıca worker.

## Buraxılış yoxlaması

1. GitHub PR-da `npm test` nəticəsini yoxla.
2. Canlı Turso bazasından nüsxə yarat və ayrıca bazada bərpa sınağı apar. `PRAGMA integrity_check` nəticəsi `ok` olmalı, istifadəçi, kontent, statistika və təqvim qeydləri gözlənilən sayla uyğun gəlməlidir.
3. Mövcud Render xidmətində **Health Check Path** dəyərinin `/api/health/ready` olduğunu yoxla. Git-dəki Blueprint yeni xidmət üçündür. Canlı xidmətdə Turso ünvanını, `TOKEN_ENCRYPTION_KEY` və `SESSION_SECRET` dəyərlərini saxla.
4. Yeni commit Render-də **Live** olduqdan sonra `/api/health/ready` ünvanından HTTP 200 cavabını, paneldə son qeydləri və dəyişmiş funksiyanı yoxla.
5. Yayımdan əvvəl və sonra eyni cihaz və şəbəkə ilə DevTools Network panelində ilkin və təkrar açılışı ölç. İlk ölçü üçün keşsiz yeni brauzer profili, təkrar ölçü üçün həmin profildə aktiv keş istifadə et. Ana sənədin TTFB dəyərini, yüklənən faylların sayını və İcmala girişdə `/api/v3/bootstrap` sorğusunun sayını qeyd et. İlk açılışdan əvvəl server boşdayanma rejimindən çıxıbsa, həmin ölçünü ayrıca saxla.
