# 6.0
Hesab üzrə tur addımı, real model tool_calls cavablarının emalı, sessiya heşləməsi, istehsalda e-poçt üzrə admin yoxlaması, avtomatik məxfi açar yaradılması, yeni giriş səhifəsi başlığı və önizləmə dizaynı, Docker konfiqurasiyası və Nodemailer 10.6.3.

# Changelog

## 4.0.0 — 2026-12-05 — Intelligent Social Media Operating System

### Əlavə edildi
- **Sinxronizasiya mühərriki** (`src/v4/sync-engine.mjs`): növbə (paralellik 2, platforma fasiləsi), retry + eksponensial backoff, OAuth-dan sonra avtomatik ilk sinxronizasiya, 12 saatlıq planlayıcı (`SYNC_INTERVAL_HOURS`, `SYNC_SCHEDULER`), restartdan sonra bərpa, tarixçə endpoint-i, bağlantı üzrə `autoSync`.
- **Provider genişlənmələri**: izləyici/avatar (Instagram, Facebook, TikTok, YouTube), hesab snapshot-ları, YouTube Analytics günlük hesabatı, Instagram auditoriyası, Instagram uzunömürlü token-in 7 gün qabaq yenilənməsi; TikTok `user.info.profile/stats`.
- **Paylaşım adapteri**: LinkedIn (`/rest/posts`), Facebook Səhifəsi, Instagram (konteyner + publish) — env ilə opt-in, önizləmə + açıq təsdiq; YouTube/TikTok üçün ixrac, kopyala, .txt, əl ilə qeyd + link; paylaşılmış postların plana bağlanması.
- **Mimo agent** (`/api/v3/mimo/agent`): 10 alət, AZ/EN/RU niyyət aşkarlanması, yazma əməliyyatları üçün önizləmə + təsdiq (`mimoActions`).
- **Mimo ilkin analizi**: ilk sinxronizasiyadan sonra 8 sual, mənbə/tarix/kifayətlilik ilə; Mimo söhbətinə və bildirişlərə yazılır.
- **Növbəti kontentin** kartı (İcmal): 15 sahəli tövsiyə, Kontent yarat / Plana əlavə et / Mimo ilə müzakirə et, cache + şablon fallback.
- **Gündəlik xülasə**: deterministik, 0 token, data dəyişəndə yenilənir.
- **Smart Analytics**: platforma müqayisəsi (toplanmır), həftə/ay, əvvəlki dövr, trend qrafiki, format/mövzu, tezlik, izləyici artımı, auditoriya, Mimo izahı.
- **Onboarding** (2 addım, skip), **bildirişlər**, **hesab menyusu**, **super admin paneli** (`/api/v3/admin/dashboard`).
- **AI provider router** (`src/ai/providers.mjs`): Groq default + OpenAI-uyğun provider + fallback.
- **Miqrasiyalar** (`src/v4/migrations.mjs`, `schemaMigrations`) və 8 yeni kolleksiya.
- **Landing** tamamilə yenidən quruldu (14 bölmə, DEMO önizləmə, saxta iddia yoxdur).
- `SOCIAL-API-SETUP.md`; 20 yeni test (12 inteqrasiya, 8 unit); 271 yeni tərcümə.

### Dəyişdi
- Kompakt sidebar kök səbəbdən yenidən yazıldı (bax: design.md). Studio “Saxla” → “Qaralamalarda saxla” + “Plana əlavə et”. Mimo başlanğıc düymələri agent alətlərinə uyğunlaşdı. İcmaldakı köhnə insight bloku Gündəlik xülasəyə köçdü.
- `package.json` 4.0.0, `engines.node >=22.13.0`; `START-SIGNAL-STUDIO.bat` Node 22.13 yoxlaması; `render.yaml` və `.env.example` 4.0 dəyişənləri.
- `/api/health` `version: "4.0.0"`, `aiProvider`.

### Düzəldildi
- 761–820 px-də sidebar kontentin üstünə düşürdü (3.1-dən qalan `display:block` qaydası).
- 320–360 px-də analitika grid-i və landing hero-su ekrandan çıxırdı (gizli kəsilmə); 768 px-də avatar seçimi kəsilirdi.
- Instagram long-lived token refresh pəncərəsi (60 s → 7 gün); refresh alınmayanda hələ etibarlı token atılırdı.
- `START-SIGNAL-STUDIO.bat`: `if (...)` blokunda mötərizəli `echo` blokun erkən bağlanmasına səbəb ola bilərdi.

### Qorundu
- Bütün 2.0–3.1 endpoint-ləri, SQLite datası, `.env` dəyişənləri, dizayn identikası, Mimo launcher-i, AZ/EN/RU, Apify.

## 3.0.0 — 2026-12-04

### Əlavə edildi
- **Workspace modeli**: hər istifadəçiyə şəxsi workspace; agentlik/biznes hesablarında komanda üzvləri, müştərilər, müştəri üzrə çıxış; workspace dəyişdirici və “Aktiv müştəri” seçimi (`X-Client-Id`).
- **Rollar**: Manager və Content Creator (Owner/Admin/Editor/Viewer qorundu); server-side icazə matrisi; rol eskalasiyasından qorunma; audit log.
- **Rəsmi OAuth bağlantıları**: Instagram, TikTok, YouTube, Facebook, LinkedIn — state + PKCE, şifrəli tokenlər, refresh, revoke, arxa plan sinxronizasiyası (10/15/20/30/50/xüsusi, tarix aralığı), dedup, retry/backoff.
- **Hesab analizi dashboard-u**: ümumi göstəricilər, ən yaxşı/zəif kontent, kateqoriya, hook, format, müddət, gün/saat, hashtag, təkrarlanan xüsusiyyətlər, boşluqlar — platformalar ayrı-ayrı.
- **Kontent Laboratoriyası**: Proqnoz + Video laboratoriyaları bir səhifədə; aktiv kontent; performans proqnozu (öz tarixçə, etibarlılıq, əsaslandırma, data çatışmazlığı); 6 optimallaşdırma əməliyyatı; Mimo-ya ötürmə; plana əlavə.
- **Mimo**: data konteksti, server-hesablanmış statistika + retrieval, prompt-injection fencing, guided content creation, redaktə/kopyala/yenidən yarat/təkmilləşdir/draft/kampaniya/plan, söhbət tarixçəsi.
- **Səsli mesaj**: MediaRecorder, icazə idarəsi, taymer (maks. 2 dəq), ləğv, server-side Whisper transkripsiyası, mətn redaktə üçün input-a düşür; audio saxlanılmır; dəstək yoxdursa audio fayl yükləmə.
- **Referans intellekti**: link → platforma/tip, kolleksiyalar, Apify ilə açıq data, statistik + AI analiz, öz kontentlə müqayisə, “Bu referans əsasında Mimo ilə yeni kontent yarat”.
- **Dinamik hesabatlar**: şəxsi (performans, kateqoriya, aktivlik, kredit, Mimo, tövsiyələr) və agentlik (müştəri, əməkdaş, hesab çıxışı, kampaniya, fəaliyyət tarixçəsi, 7 filtr).
- **AI usage ledger**: kredit ≠ token, `requestId` dedup, uğursuz sorğu pulsuz; `/api/v3/usage`.
- **Super Admin hazırlığı**: `/api/v3/admin/overview` (yalnız aqreqat).
- Onboarding bələdçisi, Tənzimləmələrdə hesab tipi seçimi.
- `supabase/migrations/20261204_signal_studio_3.sql` (RLS ilə), `.env.example`, Render env dəyişənləri.
- 25 yeni test.

### Dəyişdi
- Sidebar 4 qrupa bölündü + “İş məkanı və daha çox”; Mimo üçün sidebar keçidi.
- Platforma bağlantıları səhifəsi sadələşdi: 2.0-ın böyük platforma tanıtım kartları əvəzinə status kartları; Apify forması açılan bölməyə köçdü (funksionallıq eynidir).
- Assistent (səhifə və üzən widget) `/api/v3/mimo/chat` istifadə edir; `/api/ai/chat` saxlanılıb.
- AI cavabları təhlükəsiz Markdown ilə göstərilir.
- Mövcud AI endpoint-ləri kredit ledger-inə yazır; yeni qeydlər workspace/müştəri ilə etiketlənir.
- Apify nəticələrində əlçatan olmayan metriklər qeyd olunur.
- `GROQ_BASE_URL` konfiqurasiya edilə bilər.
- Asset cache versiyası `20261204-v3`.

### Düzəldildi
- `Permissions-Policy` mikrofonu tam bloklayırdı → `microphone=(self)`.
- Sidebar etiketlərinin tünd fon/aşağı kontrast xətası; sidebar-ın səhifə başlığını örtməsi.
- `supabase/schema.sql`: `signal_ai_usage.workspace_id` olmadan policy yaradılırdı — skript Postgres-də xəta verirdi.
- Video xəta mesajlarında `GROQ_API_KEY`/FFmpeg kimi texniki detallar istifadəçiyə göstərilirdi.

### Testlərdə dəyişiklik (açıq qeyd)
- `tests/server.test.mjs`: (1) asset versiya sətri `v23-ui-refresh` → `20261204-v3` (cache-busting yeni buraxılışla dəyişməlidir); (2) “sidebar-da Mimo keçidi olmamalıdır” yoxlaması tərsinə çevrildi — 3.0 tələbinə görə Mimo əsas funksiyadır və keçidi olmalıdır. Başqa heç bir köhnə test dəyişdirilmədi/silinmədi.

## 6.3 — Super Admin & Usage Analytics
- Immutable account UUID allowlist for production administrator access.
- Protected admin analytics API, responsive dashboard with account details, period filters, sorting, pagination, feature and plan summaries.
- Optional active-time measurement and per-view summaries, 90-day retention, consent withdrawal, account export/deletion integration.
- Login metadata from this release; existing AI usage ledger and local Stripe plan records reused.
- Original .env and local SQLite data unchanged; 94 automated tests passed. Browser visual test blocked by environment policy; no live provider or load test.
