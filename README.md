# Signal Studio 2.0

AI dəstəkli sosial media kontent planlama, analiz və iş axını platforması. Bu arxiv əvvəlki Signal Studio MVP kodunun üzərində təkmilləşdirilib; mövcud mətn/video analizi, trend araşdırması, açıq sosial mənbələr, hesabatlar, kontent kitabxanası, hesab və billing axınları qorunub.

## 2.0-da əlavə olunanlar

- **AI Content Studio:** Instagram, TikTok, LinkedIn və digər platformalara uyğun caption, hook, Reels ssenarisi, carousel strukturu, hashtag və CTA hazırlığı. `GROQ_API_KEY` yoxdursa, nəticə açıq şəkildə lokal redaktə edilən şablon kimi işarələnir; AI cavabı kimi təqdim edilmir.
- **Content Calendar:** tarix/saat, platforma, format, status və caption ilə paylaşım planları; qaralama, yoxlama, planlaşdırılıb və yayımlanıb statusları.
- **Brand Kit / Brand Voice:** brend məlumatları, auditoriya, yazı tonu, üstünlük verilən və qaçınılan sözlər, rənglər və HTTPS veb-sayt linki.
- **Competitor Intelligence:** istifadəçinin daxil etdiyi rəqib məlumatı və açıq müşahidələr əsasında müqayisə və tövsiyələr. Profil avtomatik skan edilmir və əl ilə daxil edilməyən göstəricilər uydurulmur.
- **Campaign Planner:** kampaniya brief-i əsasında həftəlik mərhələlər, kontent ideyaları, izlənəcək KPI-lar və risklər.
- **Team Workspace:** Pro planında komanda yaratmaq, mövcud hesabı username ilə dəvət etmək, Owner/Admin/Editor/Viewer rollarını idarə etmək. Bu MVP-də hesab bir komandaya üzv ola bilər; e-poçt dəvəti və çoxsaylı workspace hələ yoxdur.
- **Account security:** e-poçt təsdiqi, təsdiqlənmiş e-poçtla şifrə bərpası, daxil olduqdan sonra şifrə dəyişmə, hesab məlumatlarının JSON ixracı və hesabın lokal məlumatlarla birlikdə silinməsi.
- **Notifications API:** yaxın 7 gün üçün planlaşdırılmış paylaşımlar üzrə bildiriş məlumatı.
- **Content library:** saxlanmış ideyaların redaktə API-si və 5,000 simvola qədər kontent mətni.
- Mövcud frontend üslubunu qoruyan mobil responsive əlavələr və yenilənmiş Windows launcher.

## Tələb olunan mühit

- Node.js 20 və ya daha yeni.
- Windows üçün: `START-SIGNAL-STUDIO.bat`.
- macOS/Linux üçün: terminaldan `npm install` və `npm start`.

## Windows-da quraşdırma

1. ZIP-i yeni, boş qovluğa çıxart.
2. `.env.example` faylının surətini `.env` adı ilə yarat.
3. Lazım olan provayder açarlarını yalnız öz `.env` faylına əlavə et. Bu faylı paylaşma və Git-ə göndərmə.
4. `START-SIGNAL-STUDIO.bat` faylını aç. Skript çatışmayan npm paketlərini quraşdırır və serveri başladır.
5. Brauzerdə `http://localhost:3000` ünvanını aç.
6. Server build-ni yoxlamaq üçün `http://localhost:3000/api/health` səhifəsinə bax. Gözlənilən build: `v22-signal-studio-workspace`.

Alternativ terminal quraşdırması:

```bash
npm install
npm start
```

Testlər:

```bash
npm test
node --check src/server.mjs
node --check public/assets/app.js
```

## Konfiqurasiya

`.env.example` bütün dəstəklənən dəyişənlərin təhlükəsiz nümunəsidir. Ən vacibləri:

| Dəyişən | Nə üçün lazımdır? |
|---|---|
| `GROQ_API_KEY` | AI kontent, analiz, köməkçi və video analiz imkanları |
| `APIFY_API_TOKEN` | Mövcud açıq sosial data actor-ları; əlavə istifadə haqqı yarana bilər |
| `GMAIL_USER`, `GMAIL_APP_PASSWORD` | Gmail SMTP ilə təsdiq və şifrə bərpa məktubları |
| `RESEND_API_KEY`, `EMAIL_FROM` | Alternativ e-poçt göndərişi |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY` | Opsional Supabase Auth sinxronizasiyası |
| `STRIPE_SECRET_KEY`, `STRIPE_PRICE_GO`, `STRIPE_PRICE_PRO`, `STRIPE_WEBHOOK_SECRET` | Stripe Checkout, abunə və webhook axını |
| `BASE_URL` | E-poçt keçidlərində istifadə olunan tətbiq ünvanı |

Supabase üçün yalnız server-side secret və ya köhnə `service_role` açarı istifadə et. `anon` / publishable açarı `SUPABASE_SECRET_KEY` sahəsinə yazma. Heç bir məxfi açarı brauzer JavaScript-inə yerləşdirmə.

### E-poçt və hesab bərpası

Şifrə bərpası yalnız hesabda real e-poçt ünvanı qeyd edilib təsdiqləndikdə işləyir. SMTP və ya Resend qurulmayıbsa, development rejimində lokal bərpa linki server konsoluna yazılır. Production-da `DEV_EMAIL_MODE=false` saxlanmalı və real göndərici domeni təsdiqlənməlidir. E-poçtsuz username hesablarında e-poçt əsaslı bərpa mümkün deyil; belə hesablar daxil olduqdan sonra şifrəni Settings-dən dəyişə bilər.

## Məlumatların saxlanması — vacib məhdudiyyət

Bu versiyada tətbiqin əsas əməliyyat məlumatları hələ `data/app-data.json` lokal faylında saxlanılır. Bu arxivdə əvvəlki istifadəçi bazası və `.env` daxil deyil; ilk başladıqda boş lokal məlumat bazası yaradılır. Fayl yazısı atomik temp-file/rename üsulu ilə edilir, lakin bu, çoxserverli production database əvəzi deyil.

`supabase/schema.sql` genişləndirilmiş Postgres sxeminin və RLS siyasətlərinin **hazırlıq/migrasiya blueprint**-idir. Cari Node.js API-ləri həmin cədvəllərə hələ qoşulmur və avtomatik miqrasiya etmir. Hosted production üçün əvvəlcə Supabase Auth identifikatorlarının bütün cədvəllərə düzgün xəritələnməsi, API-lərin Postgres-ə köçürülməsi, RLS-in real istifadəçi rolları ilə inteqrasiya testləri, backup/restore və multi-instance testləri tamamlanmalıdır. README-də bunu production-ready kimi təqdim etmirik.

## Sosial şəbəkə inteqrasiyalarının sərhədləri

- Mövcud Apify əlaqələri seçilmiş açıq profil və paylaşımlardan məlumat gətirir.
- Bu, Instagram/TikTok/Facebook/YouTube/LinkedIn üçün rəsmi OAuth bağlantısı deyil.
- Private Insights, istifadəçinin şəxsi hesab statistikası və birbaşa publish üçün platformanın developer tətbiqi, OAuth icazələri, review və tokenləri lazımdır.
- Content Calendar hazırda plan və status idarə edir; Instagram/TikTok və s. platformalara avtomatik post göndərmir. Rəsmi publishing inteqrasiyası ayrıca platforma icazələri ilə tamamlanmalıdır.

## AI və analitika haqqında dürüstlük

- Groq konfiqurasiya edilmədikdə AI Content Studio və kampaniya planlayıcısı şablon fallback qaytarır; interfeys API məhdudiyyətini göstərir.
- Rəqib analizi əl ilə daxil edilmiş göstəriciləri təhlil edir; rəqib profillərini avtomatik crawl etmir.
- Mətn keyfiyyəti balı və tövsiyələr viral olma, gələcək baxış sayı və ya satış proqnozu deyil.
- KPI-lar ölçüləcək göstəricilərdir, zəmanətli nəticələr deyil.

## Production-a çıxmazdan əvvəl tamamlanmalı işlər

1. JSON storage-u Supabase Postgres-ə faktiki köçürmək və RLS-i API səviyyəsində yoxlamaq.
2. Background job/queue və obyekt storage ilə uzun video emalını ayrıca worker-ə keçirmək.
3. Sosial platformalar üzrə rəsmi OAuth/publishing icazələrini almaq.
4. Stripe test rejimində checkout, portal, webhook və refund ssenarilərini real hesabla yoxlamaq.
5. Backup/restore, log monitoring, alerting, coordinated rate-limit və HTTPS deployment yoxlaması.
6. Privacy Policy, Terms, məlumatların saxlanma müddəti və silinmə tələblərini hüquqi baxımdan yoxlamaq.
7. Team üçün real e-poçt dəvəti, çox workspace, üzv ayrılması və audit trail əlavə etmək.

## Dəstək sənədləri

- `APIFY-QURULUMU.txt` — Apify API tokeninin qurulması və istifadə xərcləri.
- `EMAIL-QURULUMU.txt` — e-poçt göndərişi üçün ümumi təlimat.
- `EMAIL-GMAIL-QURULUMU.txt` — Gmail SMTP təlimatı.
- `RENDER-DEPLOY.md` — Render deployment qeydləri.
- `supabase/schema.sql` — gələcək Postgres miqrasiyası üçün sxem.
