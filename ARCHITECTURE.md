# 6.0 runtime
The web process owns an in-memory application state and persists it to SQLite. Use one instance per database. The existing Supabase migrations are schema references. PostgreSQL pooling, shared Redis state, independent durable workers and multi-instance coordination are open work. The Mimo route runs deterministic quick actions first, then requests provider function selection for unclassified messages. Only allowlisted actions reach the workspace-scoped handlers.

# Signal Studio 4.0 — Arxitektura

## Ümumi baxış

```
Brauzer (vanilla JS, build yoxdur)
  i18n-v3.js → i18n.js → app.js (2.0 nüvə) → v3.js → v3-mimo.js → v3-insights.js → v4.js → interactions.js
  (+ landing.css — landing səhifəsi, `lp-` namespace)
        │  fetch /api/*  (same-origin cookie, X-Client-Id başlığı agentlik üçün)
        ▼
src/server.mjs  (Node http, 2.0 router — qorunub)
  ├─ /api/oauth/:platform/callback ─┐
  ├─ /api/v3/*  ────────────────────┼─► src/v3/api.mjs (createV3)
  │                                 │     ├─ permissions.mjs  rollar və icazə matrisi
  │                                 │     ├─ providers.mjs    rəsmi OAuth + API klientləri
  │                                 │     ├─ crypto.mjs       AES-256-GCM token şifrələməsi, PKCE
  │                                 │     ├─ analytics.mjs    deterministik analitika və proqnoz
  │                                 │     ├─ context.mjs      Mimo konteksti, retrieval, fencing, schema
  │                                 │     ├─ references.mjs   URL parsinqi, Apify planı
  │                                 │     └─ register()/internal/engine/hooks → 4.0 modulları
  ├─ 4.0 ───────────────────────────┼─► src/v4/api.mjs (createV4 — v3 router-ə route əlavə edir)
  │                                 │     ├─ sync-engine.mjs  növbə, retry/backoff, planlayıcı, restart bərpası
  │                                 │     ├─ insights.mjs     deterministik analiz: kifayətlilik, dövr müqayisəsi, brief, ilkin analiz
  │                                 │     ├─ agent.mjs        Mimo alətləri + AZ/EN/RU niyyət aşkarlanması
  │                                 │     └─ migrations.mjs   versiyalı miqrasiyalar (schemaMigrations)
  ├─ src/ai/providers.mjs  AI router (groq | openai_compatible, fallback)
  └─ 2.0 endpoint-ləri (auth, billing, analyze, video, trends, studio, calendar…)
        ▼
data/signal-studio.sqlite (node:sqlite, WAL)   |   Groq · Apify · OAuth provayderləri · Stripe · Supabase Auth
```

2.0 router-i yenidən yazılmayıb. `server.mjs` yalnız bu nöqtələrdə dəyişdi:
- `createV3(ctx)` yaradılır, `/api/v3/*` və OAuth callback ona yönləndirilir;
- `groqChat()` əlavə edildi (content + token `usage`), `askGroq()` istəyə görə `meta` qaytarır;
- köhnə AI endpoint-ləri kredit ledger-inə yazır; analizlər (`text`, `video`) saxlanılır;
- yeni yaradılan təqvim/ideya/kampaniya/rəqib/metric qeydləri `workspaceId` (+ `clientId`) ilə etiketlənir (`v3.stamp`);
- Apify normallaşdırması hansı metrikin həqiqətən gəldiyini (`metricAvailability`) qeyd edir;
- `Permissions-Policy: microphone=(self)` (2.0-da mikrofon tam bloklanırdı);
- hesab silinməsi və ixracı v3 kolleksiyalarını əhatə edir.

## Data qatı

Saxlama: `src/sqlite-store.mjs` — `node:sqlite` (`DatabaseSync`), WAL, tranzaksiyalı yazı. Hər kolleksiya `app_records` cədvəlində JSON qeydlər kimi saxlanılır; tətbiq vəziyyəti yaddaşda keşlənir (tək instance). İlk açılışda köhnə `data/app-data.json` varsa idxal olunur. `DB_DRIVER=json` yalnız development/test üçündür (production-da qadağandır).

`readDb()` 2.0 kolleksiyalarına əlavə olaraq bu 3.0 kolleksiyalarını saxlayır (köhnə fayllar boş massivlə açılır — data itkisi yoxdur):

| Kolleksiya | Supabase cədvəli | Qeyd |
|---|---|---|
| `workspaces`, `workspaceMembers` | `signal_workspaces`, `signal_workspace_members` | hər istifadəçiyə avtomatik şəxsi workspace |
| `clients`, `clientAccess` | `signal_clients`, `signal_client_access` | agentlik izolyasiyası |
| `socialConnections`, `oauthStates`, `syncJobs` | `signal_social_connections`, `signal_oauth_states`, `signal_sync_jobs` | tokenlər yalnız şifrəli |
| `metrics` (genişləndi) | `signal_metrics` | **Content items + metrics** — ayrıca cədvəl yaradılmayıb |
| `content`, `calendar`, `campaigns` | mövcud cədvəllər | drafts / kontent planı / kampaniyalar |
| `contentAnalyses` | `signal_content_analyses` | mətn, video, proqnoz, optimallaşdırma, müqayisə |
| `referenceCollections`, `referenceItems` | `signal_reference_*` | |
| `aiContexts`, `aiConversations`, `aiMessages` | `signal_ai_*` | istifadəçi + workspace üzrə şəxsi |
| `aiUsageLog` | `signal_ai_usage` (genişləndi) | **AI usage + credit transactions** — bir ledger |
| `auditLogs` | `signal_audit_logs` | |

Transkriptlər `metrics[].details.transcript`-də saxlanılır; chunking sorğu zamanı edilir (ayrıca cədvəl lazım olmadı).

**Supabase:** `supabase/schema.sql` (2.0, 3.0-da bir xəta düzəldildi) + `supabase/migrations/20261204_signal_studio_3.sql`. Migration additive və idempotentdir; real PostgreSQL 16-da iki dəfə tətbiq edilib və RLS üç istifadəçi ilə yoxlanılıb (TEST-REPORT.md). **Node API hələ Postgres-ə yazmır** — bu, açıq qalan addımdır.

## Workspace, rollar və izolyasiya

- `resolveWorkspace(req,user)`: `X-Workspace-Id` başlığı → `user.activeWorkspaceId` → şəxsi workspace. Üzv olmadığın workspace başlığı **nəzərə alınmır**.
- Hər v3 handler `auth(req,res,permission)` çağırır; icazə `ROLE_PERMISSIONS[role]`-dan yoxlanır (bax: `src/v3/permissions.mjs`).
- Müştəri izolyasiyası: `clients.access_all` olmayan rollar (editor, content_creator, viewer) yalnız `clientAccess` ilə verilmiş müştərilərin qeydlərini görür (`visibleRecord`).
- Rol eskalasiyası qadağandır: öz rolundan yüksək/bərabər rolu təyin etmək, sahibi çıxarmaq mümkün deyil.
- Workspace admin ≠ platforma Super Admin. Super Admin `SUPER_ADMIN_EMAILS/USERNAMES` ilə təyin olunur və yalnız aqreqat statistikaya (`/api/v3/admin/overview`, 4.0-da `/api/v3/admin/dashboard`) baxır — çat, token, açar, şəxsi kontent qaytarılmır.

| İcazə | owner | admin | manager | editor | content_creator | viewer |
|---|:-:|:-:|:-:|:-:|:-:|:-:|
| workspace.manage, members.manage, permissions.manage | ✓ | ✓ | | | | |
| billing.view | ✓ | | | | | |
| clients.manage, clients.access_all, social.connect, credits.view, activity.view, content.approve | ✓ | ✓ | ✓ | | | |
| members.view, content.edit | ✓ | ✓ | ✓ | ✓ | | |
| content.create, ai.use | ✓ | ✓ | ✓ | ✓ | ✓ | |
| social.view, content.view, reports.view | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |

## Mimo kontekst idarəetməsi

1. `POST /api/v3/mimo/contexts` seçilmiş mənbədən (`conn:<id>`, `public:<platform>:<author>`, `csv:<platform>`, `all:<platform>`) son N kontenti/tarix aralığını seçir və **server-də** statistikanı hesablayır (`computeContentAnalytics`). Kontekst `itemIds` + kompakt statistikanı saxlayır.
2. Hər çatda: system prompt (qaydalar) + `PROFILE` (hesab tipi, brend səsi) + `CONTEXT` (etiket, say, tarix) + `STATISTICS` (server rəqəmləri) + sualla ən uyğun caption/transkript parçaları (`retrieveRelevant`, ~2400 token büdcə) + son 12 mesaj.
3. Xarici mətn (caption, transkript, referans) `<untrusted_data>` içində verilir, `sanitizeUntrusted()` tag-ları silir, system prompt onun içindəki təlimatlara əməl etməməyi tələb edir.
4. Guided axın server-də state machine-dir (`account → goal → topic → usePrevious → format`); kontekstdən bilinən cavablar soruşulmur. Nəticə JSON-dur və `validateGeneratedContent()` ilə yoxlanır. Paylaşım vaxtı **modeldən alınmır** — `postingWindow()` öz datandan hesablayır.
5. Rəqəmlər heç vaxt AI-dan gəlmir; AI yalnız şərh edir.

## Kredit və token

- Ledger sahələri: `userId, workspaceId, clientId, feature, provider, model, requestId, inputTokens, outputTokens, credits, status, countsTowardLimit, createdAt`.
- 1 kredit = 1 uğurlu AI sorğusu (video analiz transkriptlə 2). Uğursuz sorğular 0 kredit.
- Eyni `requestId` ilə təkrar sorğu: Mimo/optimize üçün keşlənmiş cavab qaytarılır, model yenidən çağırılmır, kredit yazılmır. Frontend şəbəkə xətasında eyni `requestId` ilə bir dəfə təkrar cəhd edir.
- Plan limiti 2.0 qaydası ilə eynidir (Free 10 / Go 100 / Pro 400 gündəlik söhbət+generasiya); Mimo və köhnə assistent eyni sayğacı paylaşır.

## Sinxronizasiya

> 4.0-da sinxronizasiya mühərrikinə köçürülüb — aşağıda “4.0: Sinxronizasiya mühərriki”. 3.0 təsviri tarixçə üçün saxlanılıb.

`POST /connections/:id/sync` → `syncJobs` qeydi → `setImmediate` ilə arxa plan → provayder səhifələmə (cursor/pageToken/paging.next), 429/5xx üçün exponential backoff (2 təkrar, `Retry-After`) → `(socialConnectionId, externalId)` üzrə dedup (yenidən sinxronizasiyada göstəricilər yenilənir) → frontend 1.5 s-də bir progress sorğulayır. Bağlantı üzrə saatda 6 sinxronizasiya limiti.

## Təhlükəsizlik xülasəsi

| Risk | Tədbir |
|---|---|
| Cross-workspace / BOLA | server-side workspace + client yoxlaması hər handlerdə; testlər: `tests/v3-platform.test.mjs` |
| OAuth | 32-baytlıq state (hash saxlanılır, 10 dəq, bir dəfəlik), sessiya istifadəçisi ilə uyğunluq, PKCE (Google), tokenlər AES-256-GCM, frontend-ə/loglara getmir, disconnect-də revoke |
| CSRF | mövcud Origin yoxlaması + SameSite=Lax cookie; OAuth callback state ilə |
| SSRF | referans URL-ləri allowlist host-larla parse olunur, server onları özü fetch etmir |
| Prompt injection | `<untrusted_data>` fencing + sanitizasiya + system qaydaları |
| XSS | v3 UI yalnız `textContent`; AI Markdown əvvəl HTML-escape olunur |
| Fayl yükləmə | audio: content-type + magic byte, 8 MB, 3 dəq, temp fayl cavabdan əvvəl silinir |
| AI abuse | plan limitləri, rate limit, requestId dedup |

---

# 4.0 əlavələri

## Modul qoşulması

`createV3()` 4.0 üçün kiçik genişlənmə nöqtələri ixrac edir: `register(method, path, handler)`, `internal` (auth, can, fail, audit, cap, recordUsage, overDailyLimit, freshTokens, …), `engine` (sinxronizasiya mühərriki) və `hooks` (`afterSync`, `afterSyncFailed`). `createV4(ctx, v3)` öz route-larını eyni router-ə yazır, beləliklə bütün 4.0 endpoint-ləri eyni autentifikasiya, workspace/müştəri izolyasiyası, rate limit və audit qatından keçir. 2.0/3.0 endpoint-ləri dəyişməyib.

## 4.0 API

| Endpoint | Təyinat | AI? |
|---|---|---|
| `GET /api/v3/brief` | Gündəlik xülasə (cache, data fingerprint) | yox |
| `GET/POST /api/v3/recommendations/next`, `PATCH /api/v3/recommendations/:id` | Növbəti kontent: oxu / yarat / qəbul et, gizlət | POST: bəli (cache-li, şablon fallback) |
| `GET /api/v3/analysis/initial` | 8 suallıq ilkin analiz | yox |
| `GET /api/v3/analytics/smart?period=week|month&platform=` | Smart Analytics | yox |
| `POST /api/v3/analytics/explain` | Analitikanın Mimo izahı (cache-li) | bəli |
| `GET /api/v3/notifications`, `POST /api/v3/notifications/read` | Bildirişlər | yox |
| `POST /api/v3/mimo/agent` | Niyyət → alət; oxuma alətləri dərhal cavab, yazma alətləri `mimoActions` təklifi | yazma alətləri: bəli |
| `POST /api/v3/mimo/actions/:id/confirm`, `/cancel` | Təklifi təsdiq/ləğv (bir dəfəlik, sahibi yoxlanır) | yox |
| `GET /api/v3/publishing/capabilities`, `POST /api/v3/publishing/preview`, `/:id/confirm`, `/export`, `/manual` | Paylaşım adapteri | yox |
| `GET /api/v3/calendar/performance` | Paylaşılmış plan elementlərinin nəticələri | yox |
| `GET/PUT /api/v3/onboarding/profile` | Onboarding profili (skip daxil) | yox |
| `GET /api/v3/connections/:id/sync-jobs`, `PATCH /api/v3/connections/:id/settings` | Sinxronizasiya tarixçəsi, `autoSync`/`syncLimit` | yox |
| `GET /api/v3/admin/dashboard` | Super admin aqreqatları (secret yoxdur) | yox |

Mövcud endpoint-lərə əlavələr: `POST /api/calendar` `draftId`, `recommendationId`, `publishState` qəbul edir; `PATCH /api/calendar/:id` `publishedUrl` (yalnız https); `POST /api/content` `recommendationId`.

## Miqrasiyalar

`src/v4/migrations.mjs` — açılışda `runMigrations(db)`; tətbiq olunanlar `schemaMigrations` kolleksiyasında id + tarixlə saxlanılır, hər biri idempotentdir:

1. `2026-12-01-v4-collections` — yeni kolleksiyalar.
2. `2026-12-02-sync-job-fields` — köhnə `syncJobs`-a `trigger`, `attempts`, `nextAttemptAt`.
3. `2026-12-03-calendar-publishing-fields` — plan elementlərinə `publishState`.
4. `2026-12-04-connection-sync-settings` — bağlantılara `autoSync`, `syncLimit`.

Yeni kolleksiyalar:

| Kolleksiya | Məzmun |
|---|---|
| `accountSnapshots` | bağlantı üzrə izləyici/hesab göstəriciləri (zaman sırası), auditoriya (verildikdə) |
| `aiRecommendations` | Növbəti kontent tövsiyələri, status (`new/accepted/dismissed/used`), mənbə postlar, fingerprint |
| `aiBriefs` | gündəlik xülasə və ilkin analiz cache-i |
| `publishingJobs` | önizləmə, təsdiq, nəticə, xəta |
| `notifications` | istifadəçi bildirişləri |
| `mimoActions` | agentin təsdiq gözləyən yazma təklifləri |
| `userProfiles` | onboarding: hesab növü, sahə, auditoriya, məqsəd, üslub, platformalar |
| `schemaMigrations` | tətbiq olunmuş miqrasiyalar |

Spec-dəki siyahı ilə uyğunluq: users, workspaces, connected accounts (`socialConnections`), social content + content metrics (`metrics`), sync jobs, AI recommendations, AI conversations (`aiConversations/aiMessages`), drafts (`content`), calendar, publishing jobs, notifications, usage/token history (`aiUsageLog`), audit logs (`auditLogs`).

## 4.0: Sinxronizasiya mühərriki (`src/v4/sync-engine.mjs`)

- `request(connection, trigger)` — eyni bağlantı üçün aktiv iş varsa onu qaytarır (dublikat iş yoxdur), yoxsa `syncJobs`-a `queued` yazır.
- Növbə: ümumi paralellik 2 (`SYNC_CONCURRENCY`), eyni platforma üçün iki başlanğıc arasında ≥1,5 s.
- Retry: `provider_rate_limited`, `provider_unreachable`, `provider_error` → 2 s, 4 s backoff, maksimum 3 cəhd. Auth xətaları (`expired`, `revoked`) təkrarlanmır — bağlantı statusu dəyişir.
- Planlayıcı: 10 dəqiqədən bir `due()` — `autoSync` açıq, `connected` və son uğurlu sinxronizasiyadan `SYNC_INTERVAL_HOURS` keçmiş bağlantılar. Yalnız `server.mjs` əsas proses kimi işləyəndə başlayır. `SYNC_SCHEDULER=off`.
- Bərpa: açılışda `running` qalan işlər `interrupted` olur və bir dəfə yenidən növbəyə qoyulur.
- Uğurlu sinxronizasiyadan sonra: `fetchAccountInsights` → `accountSnapshots`, bağlantıda izləyici/avatar, `afterSync` hook-ları (bildiriş; **ilk** sinxronizasiyada ilkin analiz + Mimo söhbətinə `analysis` mesajı; paylaşılmış plan elementlərinin postlarla əlaqələndirilməsi).

## 4.0: Deterministik insights (`src/v4/insights.mjs`)

AI-sız, test olunan funksiyalar: `sufficiency` (insufficient <3, low, medium ≥10, high ≥30), `periodComparison` (platforma üzrə, əvvəlki dövrlə), `weeklySeries`, `postingFrequency`, `followerGrowth`, `recommendationBasis`, `initialAnalysis`, `dailyBrief`, `templateRecommendation`. Hər nəticə `source`, `range` (from/to) və `sufficiency` daşıyır. Rəqəmlər həmişə serverdə hesablanır — AI yalnız izah edir və mətn yazır.

## 4.0: Mimo agent

`POST /api/v3/mimo/agent` → `detectIntent(text)` (AZ/EN/RU qaydalar, Unicode söz sərhədləri) → alət:

| Alət | Yazır? | AI? |
|---|---|---|
| `list_accounts`, `compare_platforms`, `top_content`, `weak_content`, `build_report` | yox | yox |
| `generate_idea`, `write_caption`, `write_script` | qaralama təklifi | bəli (brend profili + data konteksti) |
| `content_plan` (həftə 5 / ay 12 element) | plan təklifi | bəli |
| `create_campaign` | kampaniya təklifi | bəli |

Yazma alətləri heç nə yazmır: `mimoActions`-a `pending` təklif qoyur, UI önizləmə kartı göstərir. `confirm` endpoint-i təklifin sahibini, workspace-ni və statusunu yoxlayır, sonra bir dəfə icra edir. Niyyət tanınmasa, sorğu 3.0 Mimo söhbətinə gedir (kontekst, retrieval, fencing).

## 4.0: Təhlükəsizlik əlavələri

| Risk | Tədbir |
|---|---|
| İcazəsiz paylaşım | env opt-in + scope + `content.approve` + önizləmə + `{confirm:true}`; testlə yoxlanılır |
| Agentin icazəsiz yazması | yazma yalnız təsdiqlənmiş `mimoActions` ilə; sosial mətn alət seçə bilmir |
| Admin sızması | dashboard yalnız aqreqat; token, parol hash-i, e-poçt, API açarı qaytarılmır (testdə JSON-da axtarılır) |
| Tenant izolyasiyası | bütün 4.0 kolleksiyaları `workspaceId`/`clientId`/`userId` ilə; başqa workspace-in tövsiyə/təklif/iş id-si 404 qaytarır |
| Test proxy | `SIGNAL_TEST_PROVIDER_PROXY` yalnız `NODE_ENV=test`-də aktivdir |
