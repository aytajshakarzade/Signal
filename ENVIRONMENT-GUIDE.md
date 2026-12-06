# Signal Studio 5.0 — `.env` setup

A blank-safe `.env` is included for local use. It contains variable names, not real secrets. `.env` is ignored by Git. Do not share it after adding credentials. Start with Node.js 22.13+ (24 LTS recommended), `npm ci`, `npm start`, and open http://localhost:3000. Windows: `START-SIGNAL-STUDIO.bat`.

For deployment use the Render environment dashboard, not a committed `.env`. `NODE_ENV=production`, `DEV_EMAIL_MODE=false`, HTTPS `BASE_URL` and a persistent disk are required for a real deployment. Set `TOKEN_ENCRYPTION_KEY` to a securely generated 32-byte key (hex or base64), or keep the automatically generated key on the persistent disk and back it up. Changing the key makes existing OAuth tokens unreadable. Generate a key locally with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. Never send it to another service.

| Configuration | Purpose |
|---|---|
| GROQ_API_KEY | AI features via the configured Groq models |
| AI_BASE_URL, AI_API_KEY, AI_MODEL, AI_PROVIDER | Optional OpenAI-compatible provider, see existing AI router |
| RESEND_API_KEY, EMAIL_FROM or GMAIL_USER, GMAIL_APP_PASSWORD | Real email verification and password reset |
| GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET | YouTube OAuth |
| INSTAGRAM_CLIENT_ID, INSTAGRAM_CLIENT_SECRET | Instagram OAuth |
| FACEBOOK_APP_ID, FACEBOOK_APP_SECRET | Facebook OAuth |
| TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET | TikTok OAuth |
| LINKEDIN_CLIENT_ID, LINKEDIN_CLIENT_SECRET | LinkedIn OAuth |
| PINTEREST_APP_ID, PINTEREST_APP_SECRET | Pinterest read-only OAuth (new) |
| STRIPE_SECRET_KEY, STRIPE_PRICE_GO, STRIPE_PRICE_PRO, STRIPE_WEBHOOK_SECRET | Optional billing |
| APIFY_API_TOKEN | Public data import, not official account connection |
| SUPABASE_URL, SUPABASE_SECRET_KEY or SUPABASE_SERVICE_ROLE_KEY | Optional Auth provisioning; does not migrate app DB to Postgres |
| MAX_ACTIVE_API_REQUESTS | Admission limit per server process; default 100 |
| SYNC_CONCURRENCY | Sync jobs per process, 1–10, default 2 |

Register the exact callback URL shown in Connections for each provider. Pinterest: `${BASE_URL}/api/oauth/pinterest/callback`; request `user_accounts:read`, `boards:read`, `pins:read`. An approved Pinterest app and real credentials are needed. Profiles and owned pins can be read through the adapter; this release does not request pin analytics or publishing scopes. Local disconnect removes stored tokens; revoke app access in the provider's account settings if needed.

Without credentials the application starts, but the corresponding connection or AI function is unavailable; there are no fabricated connections. Check developer API approval, app type, quotas and supported API versions before enabling each service. See SOCIAL-API-SETUP.md for the earlier providers. Existing platform API versions/models were not reverified live in this release.

## Deployment limitations

The application still uses a single-process, in-memory collection model with SQLite WAL persistence. Do not run multiple web instances against one shared SQLite file. The included Render blueprint is a single-instance deployment, not a horizontally scalable production architecture. PostgreSQL/Redis/workers require a separate persistence redesign and real infrastructure. A free or small hosting plan cannot guarantee capacity for thousands of concurrent active users. Back up the disk and token key before upgrade.
