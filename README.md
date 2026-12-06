# Signal Studio 6.2 — Billing Edition

Cari təlimat: [RELEASE-6.2.md](RELEASE-6.2.md) və [STRIPE-QURULUMU.md](STRIPE-QURULUMU.md). Qeydiyyat username və şifrə ilədir; əvvəlki sənədlərdəki e-poçt təsdiqi addımları artıq keçərli deyil.

# Signal Studio 6.1 — Public Profile Edition

**Start here:** [RELEASE-6.1.md](RELEASE-6.1.md). OAuth is disabled by default; Profile Analysis uses a single server-side Apify token. Older documentation below describes legacy functionality and may not reflect the new public-profile workflow.

# Signal Studio 6.0 · lokal sınaq buraxılışı

Windows-da START-SIGNAL-STUDIO.bat faylını açın. Digər sistemlərdə Node.js 24 ilə `npm run setup`, `npm ci`, sonra `npm start` icra edin. Ünvan http://localhost:3000. Yeni .env yalnız ilk quraşdırmada yaradılır. Mövcud 5.1 bazasının və token şifrələmə açarının birlikdə ehtiyat nüsxəsini saxlayın. SESSION_SECRET tətbiqi əvvəlki sessiyalara yenidən giriş tələb edir.

Cari sınaqlar TEST-REPORT.md, yüklənmə ölçmələri LOAD-TEST-REPORT.md, xidmətlərin vəziyyəti INTEGRATION-STATUS.md faylındadır. Aşağıda əvvəlki buraxılışın arayışı saxlanılıb.

# Signal Studio 5.0

**Updated release:** See [RELEASE-5.0.md](RELEASE-5.0.md), [ENVIRONMENT-GUIDE.md](ENVIRONMENT-GUIDE.md), [TEST-REPORT-5.0.md](TEST-REPORT-5.0.md) and [INTEGRATION-STATUS.md](INTEGRATION-STATUS.md). Start with `npm ci` and `npm start`. The following original 4.0 documentation is retained as a reference.

# Signal Studio 4.0 — Intelligent Social Media Operating System

Signal Studio sosial media hesablarını rəsmi OAuth ilə birləşdirir, real nəticələri avtomatik sinxronlaşdırır və **Mimo AI** ilə növbəti kontent strategiyasını qurur. Kontent istehsalı, plan, paylaşım/ixrac və nəticənin izlənməsi bir axında birləşir:

```
Qeydiyyat → Onboarding → Hesab qoş → Avtomatik sinxronizasiya → Mimo ilkin analizi
→ Növbəti kontent tövsiyəsi → Studio → Lab → Qaralamalar → Kontent planı
→ Paylaş (təsdiqlə) / İxrac → Nəticənin izlənməsi → Optimallaşdırma
```

4.0 3.1 Premium UX-in üzərində qurulub. Dizayn identikası (dark/light, bənövşəyi + lime, kartlar, sağ aşağıda Mimo), AZ/EN/RU, bütün 2.0–3.1 funksiyaları, API endpoint-ləri və SQLite datası qorunub. Köhnə data ilk açılışda miqrasiyalarla avtomatik genişləndirilir.

## 4.0-da nə var

| Sahə | Nə edildi |
|---|---|
| **Sidebar** | Kompakt rejimin kök səbəbi düzəldildi: genişlənmiş rejimin layout qaydaları `:where(:not(.sidebar-compact))` ilə əhatələndi (spesifiklik dəyişmədi), köhnə 18 ziddiyyətli compact qaydası silindi, yeni ikon-rail komponenti yazıldı. Yalnız ikonlar, ortalanmış 44 px hədəflər, aktiv fon yalnız ikonda, grid sütunu `--side-w` ilə sinxron, hover/focus tooltip, nazik scrollbar, profil/çıxış ikon rejimində, `localStorage`-da yadda saxlanılır, ≤760 px drawer. |
| **Landing** | Yenidən quruldu: hero (“Kontentini sadəcə yaratma. Onu strategiyaya çevir.”), **DEMO** kimi işarələnmiş interaktiv məhsul önizləməsi (5 tab), platformalar, 3 addım, Mimo, analitika, Studio, plan, istifadə ssenariləri, qiymətlər, FAQ, final CTA, footer. Saxta rəy, loqo və statistika yoxdur. Açıq (qeydiyyatsız) mətn analizatoru saxlanılıb. |
| **Sosial inteqrasiyalar** | 5 platforma rəsmi OAuth (state, PKCE harada dəstəklənirsə), AES-256-GCM tokenlər, refresh pəncərəsi, **qoşulan kimi avtomatik ilk sinxronizasiya**, 12 saatdan bir planlaşdırılmış sinxronizasiya, manual sinxronizasiya, növbə + retry/backoff, restartdan sonra bərpa, sinxronizasiya tarixçəsi, izləyici snapshot-ları, auditoriya (verildikdə), revoke + data silmə. Apify ayrıca “açıq məlumat” kimi qalır. |
| **Mimo agent** | Kontekstli agent: hesabları oxu, platformaları müqayisə et, ən yaxşı/zəif kontent, hesabat (0 token, deterministik); ideya, caption, ssenari, həftəlik/aylıq plan, kampaniya (AI). Data dəyişən hər əməliyyat **önizləmə + təsdiq** kartı ilə. Ayrıca chatbot və sidebar linki yoxdur. |
| **İlkin analiz** | İlk sinxronizasiyadan sonra 8 suala cavab (ən yaxşı kontent, mövzular, formatlar, zəif paylaşımlar, nə etməli, növbəti mövzu, platforma, vaxt) — hər birində mənbə, tarix aralığı və data kifayətliliyi. Az data varsa açıq deyilir. |
| **Növbəti kontentin** | İcmalda əsas kart: mövzu, platforma, format, hook, caption, ssenari, müddət, vizual, CTA, hashtag-lər, vaxt, məqsəd, səbəb, əsaslandığı paylaşımlar, kifayətlilik. **Kontent yarat** (Studio-da açılır) · **Plana əlavə et** · **Mimo ilə müzakirə et**. Data dəyişmədikcə cache-dən gəlir. |
| **Gündəlik xülasə** | Son 7 gün, bugünkü təklif, qarşıdakı 3 gün, vaxtı keçmiş planlar, zəif format, istifadə olunmayan imkan, sinxronizasiya problemləri — real datadan, **AI tokeni sərf etmədən**, data dəyişəndə yenilənir. |
| **Onboarding** | 2 addım: hesab növü, sahə, auditoriya, məqsəd, brend dili, platformalar. “Keç” var. Mimo tövsiyələri bu profilə uyğunlaşır. |
| **Studio ↔ Plan ↔ Paylaşım** | Tövsiyə → Studio (sahələr dolu) → Lab → Qaralamalar → Plan (draftId/recommendationId bağlı qalır) → **Yayımla və ya ixrac et**: rəsmi API (LinkedIn, Facebook Səhifəsi, Instagram — env ilə aktiv edildikdə) yalnız önizləmə + açıq təsdiqlə; digərlərində kopyala / .txt / əl ilə paylaşıldı kimi qeyd et + link. Paylaşımdan sonra sinxronizasiya nəticəni plana bağlayır. |
| **Smart Analytics** | Platformalar ayrıca (metriklər toplanmır), həftə/ay, əvvəlki dövrlə müqayisə, həftəlik trend qrafiki, format və mövzu nəticələri, ən yaxşı paylaşımlar, tezlik, izləyici artımı (verildikdə), auditoriya, “Mimo ilə izah et”. |
| **Bildirişlər** | Sinxronizasiya tamamlandı/alınmadı, ilkin analiz hazırdır — topbar-da zəng ikonu. |
| **Super admin paneli** | İstifadəçilər, aktiv/yeni, planlar, AI sorğuları və tokenlər, provider xətaları, bağlantılar, sinxronizasiya və paylaşım statusları, sistem sağlamlığı, limitlər. Sidebar-da yoxdur (hesab menyusunda yalnız super admin görür); secret və token qaytarılmır. |
| **AI provider** | Groq default qalır; `src/ai/providers.mjs` router OpenAI-uyğun ikinci provider və fallback-i dəstəkləyir. |
| **DB** | SQLite saxlanılıb; `schemaMigrations` ilə versiyalı miqrasiyalar (4 ədəd, idempotent); yeni kolleksiyalar: snapshot, tövsiyə, brief, publishing job, bildiriş, Mimo action, onboarding profili. |

Ətraflı: [CHANGELOG.md](CHANGELOG.md) · [ARCHITECTURE.md](ARCHITECTURE.md) · [INTEGRATIONS.md](INTEGRATIONS.md) · [SOCIAL-API-SETUP.md](SOCIAL-API-SETUP.md) · [design.md](design.md) · [TEST-REPORT.md](TEST-REPORT.md) · [RENDER-DEPLOY.md](RENDER-DEPLOY.md).

## Tez başlanğıc

Node.js **22.13+** lazımdır (`node:sqlite` üçün). Tövsiyə: Node.js 24 LTS.

```bash
npm install
npm start          # http://localhost:3000
npm test           # 93 test
```

Windows: `START-SIGNAL-STUDIO.bat` (Node versiyasını yoxlayır, `.env` yoxdursa `.env.example`-dan yaradır).

### Mövcud `.env` və data

- ZIP-də `.env` və `data/` **yoxdur** (secret və istifadəçi datası paylaşılmır).
- Köhnə qovluqdakı `.env`-i və bütün `data/` qovluğunu (`signal-studio.sqlite`, `.token-key` daxil) yeni qovluğa kopyala. Serveri dayandırıb kopyala.
- İlk açılışda miqrasiyalar avtomatik tətbiq olunur (`schemaMigrations`-da qeyd olunur, təkrar tətbiq edilmir). Mövcud data silinmir.
- Yeni dəyişənlər `.env.example`-ın sonunda “Signal Studio 4.0” bölməsindədir. Hamısı istəyə bağlıdır.

Sağlamlıq: `GET /api/health` → `version: "4.0.0"`, `databaseDriver`, `aiProvider`, `oauthProvidersConfigured`.

## Real hesab qoşmaq üçün sənin addımların

Kod hazırdır, amma hər platformada **sənin** developer tətbiqin, client ID/secret və əksər hallarda platforma təsdiqi lazımdır. Addım-addım: **[SOCIAL-API-SETUP.md](SOCIAL-API-SETUP.md)**. Qısa:

1. `BASE_URL`-i HTTPS ünvana qoy. Redirect URI: `${BASE_URL}/api/oauth/<platform>/callback`.
2. Google Cloud (YouTube Data + Analytics API, OAuth consent, verification).
3. Meta (Instagram API with Instagram Login + Facebook Login for Business, Business Verification, App Review).
4. TikTok Developers (Login Kit + Display API, review).
5. LinkedIn Developers (OpenID Connect; paylaşım üçün Share on LinkedIn).
6. Paylaşımı yalnız təsdiq alındıqdan sonra aç: `LINKEDIN_PUBLISHING`, `FACEBOOK_PUBLISHING`, `INSTAGRAM_PUBLISHING=true`.

## Super admin

`.env`: `SUPER_ADMIN_USERNAMES=<username>` və ya `SUPER_ADMIN_EMAILS=<email>`. Həmin istifadəçi hesab menyusunda (sağ yuxarıda avatar) “Admin panel” görür. Digər istifadəçilər `/api/v3/admin/dashboard`-dan 403 alır.

## Render-ə deploy

1. Repo-nu Render-ə qoş; `render.yaml` Blueprint kimi oxunur: Node 24, `npm install`, `npm start`, `/api/health`, **1 GB persistent disk** `/opt/render/project/src/data`-ya qoşulur. SQLite faylı oradadır və restart/redeploy zamanı qalır.
2. Environment: köhnə `.env` dəyərləri + istədiyin 4.0 dəyişənləri. `TOKEN_ENCRYPTION_KEY` Blueprint tərəfindən yaradılır (dəyişdirmə).
3. `BASE_URL=https://<servis>.onrender.com`, `NODE_ENV=production`, `DEV_EMAIL_MODE=false`.
4. Persistent disk yalnız **ödənişli** instance-da var və bir instance-a bağlıdır. Free plan diski olmadığı üçün data hər redeploy-da itir — production üçün yararsızdır.

Ətraflı: [RENDER-DEPLOY.md](RENDER-DEPLOY.md).

## Vacib məhdudiyyətlər (dürüst siyahı)

- **Canlı provider testi yoxdur.** Bütün OAuth, sinxronizasiya, refresh və paylaşım testləri lokal mock serverlə aparılıb. Real açarlar olmadan heç bir platformada uç-uca sınaq edilməyib.
- **API versiyaları** (`META_GRAPH_VERSION=v21.0`, `LINKEDIN_API_VERSION=202511`) bu mühitdə rəsmi sənədlə canlı yoxlanıla bilmədi. Hər ikisi env ilə dəyişir. Deploy-dan əvvəl platformanın cari versiyasına uyğunlaşdır.
- **Paylaşım:** YouTube və TikTok yalnız ixrac/əl ilə (rəsmi yükləmə API-ləri ayrıca audit tələb edir). Instagram API paylaşımı ictimai şəkil URL-i tələb edir. LinkedIn post statistikası oxunmur (Community Management API).
- **Agent niyyəti** qayda əsaslıdır (AZ/EN/RU açar sözlər), sərbəst function-calling deyil. Tanınmayan sual adi Mimo söhbətinə gedir.
- **Miqyas:** SQLite tək instance üçündür (WAL, tranzaksiyalı yazı, yaddaşda keş). Bir neçə instance və ya yüksək yük üçün Postgres adapteri lazımdır — `supabase/migrations/` sxemi hazırdır, Node adapteri yazılmayıb.
- **Sinxronizasiya növbəsi** server prosesinin içindədir (ayrıca worker yoxdur). Restartdan sonra yarımçıq işlər bir dəfə yenidən növbəyə qoyulur.
- Real mobil klaviatura və iOS/Android cihazlarında test aparılmayıb (Chrome emulyasiyası).

## Dəstək sənədləri

`SOCIAL-API-SETUP.md`, `INTEGRATIONS.md`, `DATABASE-GUIDE.md`, `RENDER-DEPLOY.md`, `APIFY-QURULUMU.txt`, `EMAIL-QURULUMU.txt`, `EMAIL-GMAIL-QURULUMU.txt`, `qa/README.md`, `supabase/`.

## 5.1 — integration setup and guided tour

Start with `SETUP-INTEGRATIONS.bat` (Windows) or edit `.env` locally. Create your own Groq key at https://console.groq.com/keys and social developer credentials using `SOCIAL-API-SETUP.md` / the Connections setup buttons. Run `npm run check:integrations`, restart the app, then approve the real OAuth flow from Connections. No secret values are bundled. See `RELEASE-5.1.md` for the changes and verification limits. Restart the guided tour from Settings.
