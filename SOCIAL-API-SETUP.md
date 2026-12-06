# Sosial API qurulumu — sənin etməli olduğun addımlar

Signal Studio 4.0-da Instagram, Facebook, TikTok, YouTube və LinkedIn üçün rəsmi OAuth axını, token şifrələməsi, refresh, avtomatik sinxronizasiya və (icazə verilən yerdə) paylaşım **kodda hazırdır**. Real hesabların qoşulması üçün isə hər platformada **sənin adına** developer tətbiqi yaradılmalı, açarlar `.env`-ə (və ya Render Environment-ə) yazılmalı və çox vaxt platformanın təsdiqi (App Review / audit / verification) alınmalıdır. Bunu kod əvəzinə edə bilməz.

> **Dürüst qeyd.** Bu layihədəki bütün provayder testləri lokal mock serverlə aparılıb. Real açarlar olmadığı üçün heç bir platformada canlı test edilməyib. Portal menyularının adları zamanla dəyişir. Hər addımda platformanın cari sənədinə bax. API versiyaları env ilə dəyişdirilə bilər: `META_GRAPH_VERSION`, `LINKEDIN_API_VERSION`.

## 0. Ümumi hazırlıq

1. **Ictimai HTTPS ünvan.** Production üçün `BASE_URL=https://<servis>.onrender.com` (və ya öz domenin) lazımdır. Lokal test üçün `http://localhost:3000` yalnız Google və bəzi sandbox rejimlərində qəbul olunur. Meta və TikTok HTTPS tələb edir.
2. **Redirect URI.** Hər platformada dəqiq bu formatda qeyd et (sonunda `/` olmadan):
   ```
   ${BASE_URL}/api/oauth/youtube/callback
   ${BASE_URL}/api/oauth/instagram/callback
   ${BASE_URL}/api/oauth/facebook/callback
   ${BASE_URL}/api/oauth/tiktok/callback
   ${BASE_URL}/api/oauth/linkedin/callback
   ```
3. **Hüquqi səhifələr.** Demək olar ki, bütün review prosesləri Privacy Policy, Terms of Service və **Data Deletion** (məlumatın silinməsi) URL-i tələb edir. Tətbiqdə hesab silmə və “Bağlantını kəs + datanı sil” funksiyası var. Bu prosesi təsvir edən səhifəni öz saytında yerləşdir.
4. **Token açarı.** `TOKEN_ENCRYPTION_KEY` (64 hex simvol) — Render Blueprint özü yaradır. Lokal üçün:
   `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. Açar dəyişsə, qoşulmuş hesablar yenidən qoşulmalıdır.
5. **Screencast.** Review üçün demək olar ki, hər yerdə tətbiqin icazəni necə istifadə etdiyini göstərən video istənir. Tətbiqdə axın: Platforma bağlantıları → Hesabı qoş → icazə → sinxronizasiya → Hesab analizi → Mimo tövsiyəsi.

Konfiqurasiya edilməyən platforma UI-da “Konfiqurasiya tələb olunur” kimi görünür. Saxta “Qoşulub” statusu heç vaxt yaranmır. `GET /api/health` → `oauthProvidersConfigured` hansı açarların oxunduğunu göstərir (açarların özünü yox).

---

## 1. YouTube (Google)

| | |
|---|---|
| Env | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` |
| İcazələr | `youtube.readonly`, `yt-analytics.readonly` |
| Nə oxunur | Kanal (abunəçi, video sayı), uploads siyahısı, video statistikası, YouTube Analytics günlük hesabatı |
| Paylaşım | **Yoxdur** (yalnız ixrac/kopyala). Video yükləmə ayrıca audit tələb edir və 4.0-da aktiv edilməyib |
| PKCE | Bəli (S256) |

Addımlar:
1. Google Cloud Console → yeni layihə.
2. APIs & Services → Library → **YouTube Data API v3** və **YouTube Analytics API**-ni aktiv et.
3. OAuth consent screen: User type **External**, tətbiq adı, dəstək e-poçtu, domen, privacy/terms URL. Scopes-a yuxarıdakı iki scope-u əlavə et.
4. Credentials → Create credentials → OAuth client ID → **Web application** → Authorized redirect URI: `${BASE_URL}/api/oauth/youtube/callback`.
5. Client ID və secret-i `.env`-ə yaz.
6. **Testing** rejimində yalnız “Test users” siyahısına əlavə etdiyin Google hesabları qoşula bilər. Bu rejimdə refresh token müddəti qısa ola bilər.
7. İctimai istifadə üçün **Publish app** → Google **verification** (həssas scope-lar üçün; domen təsdiqi, video, izah). Prosesin müddəti dəyişir.

Kvota: Data API-nin gündəlik kvotası var. Sinxronizasiya 50-lik paketlərlə oxuyur və `SYNC_INTERVAL_HOURS` (default 12) ilə məhdudlaşır.

---

## 2. Instagram (Instagram API with Instagram Login)

| | |
|---|---|
| Env | `INSTAGRAM_CLIENT_ID`, `INSTAGRAM_CLIENT_SECRET`, istəyə görə `INSTAGRAM_PUBLISHING=true` |
| İcazələr | `instagram_business_basic`, `instagram_business_manage_insights` (+ `instagram_business_content_publish` yalnız `INSTAGRAM_PUBLISHING=true` olduqda) |
| Hesab tipi | Yalnız **Business** və ya **Creator** hesablar. Şəxsi hesab dəstəklənmir |
| Token | Qısa token → long-lived (≈60 gün). Bitməsinə 7 gün qalmış avtomatik yenilənir |
| Paylaşım | Konteyner + `media_publish`. **Ictimai şəkil URL-i tələb olunur** (yalnız mətnlə Instagram paylaşımı mümkün deyil) |

Addımlar:
1. developers.facebook.com → My Apps → Create App → use case: **Instagram API** (Instagram Login variantı).
2. Instagram product → API setup with Instagram login → Instagram app ID/secret-i götür (Facebook App ID **deyil** — Instagram bölməsindəki ayrıca ID).
3. Business login settings → OAuth redirect URI: `${BASE_URL}/api/oauth/instagram/callback`.
4. Development rejimində yalnız tətbiqə rol verilmiş (Instagram Tester) hesablar qoşula bilər. Tester dəvətini Instagram tətbiqində qəbul etmək lazımdır.
5. Canlı istifadə üçün **App Review**: hər icazə üçün istifadə izahı + screencast. Əvvəlcə **Business Verification** istənə bilər.
6. Paylaşımı yalnız `instagram_business_content_publish` təsdiqləndikdən sonra `INSTAGRAM_PUBLISHING=true` et. İstifadəçilər bu icazəni almaq üçün hesabı **yenidən qoşmalıdırlar**.

---

## 3. Facebook Səhifələri

| | |
|---|---|
| Env | `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET`, `META_GRAPH_VERSION` (default `v21.0`), istəyə görə `FACEBOOK_PUBLISHING=true` |
| İcazələr | `pages_show_list`, `pages_read_engagement`, `read_insights` (+ `pages_manage_posts` paylaşım aktiv olduqda) |
| Nə oxunur | İdarə etdiyin Səhifənin postları (reaksiya, şərh, paylaşım), izləyici sayı, Səhifə insights |
| Məhdudiyyət | Şəxsi profil dəstəklənmir. Yalnız Səhifələr |

Addımlar:
1. developers.facebook.com → Create App → **Business** tipli tətbiq (və ya “Manage everything on your Page” use case).
2. **Facebook Login for Business** → Settings → Valid OAuth Redirect URIs: `${BASE_URL}/api/oauth/facebook/callback`.
3. App settings → Basic: App ID / App Secret → `.env`. Privacy policy, data deletion URL və kateqoriyanı doldur.
4. Development rejimində yalnız tətbiq rolu olan istifadəçilər (Admin/Developer/Tester) icazə verə bilər.
5. **Business Verification** + **App Review**: hər icazə üçün izah və screencast. `pages_read_engagement` və `read_insights` adətən **Advanced Access** tələb edir.
6. `META_GRAPH_VERSION` dəyərini Meta-nın cari dəstəklənən versiyasına uyğun saxla. Köhnə versiyalar müəyyən tarixdən sonra bağlanır.

---

## 4. TikTok

| | |
|---|---|
| Env | `TIKTOK_CLIENT_KEY`, `TIKTOK_CLIENT_SECRET` |
| İcazələr | `user.info.basic`, `user.info.profile`, `user.info.stats`, `video.list` |
| Nə oxunur | Profil, izləyici/bəyənmə/video sayı, video siyahısı (baxış, bəyənmə, şərh, paylaşım) |
| Paylaşım | **Yoxdur** (ixrac/kopyala). TikTok Content Posting API ayrıca audit tələb edir. Audit olunmamış tətbiqin paylaşımları yalnız “private” görünür. Ona görə 4.0-da aktiv edilməyib |

Addımlar:
1. developers.tiktok.com → hesab → **Manage apps** → Create app.
2. Products: **Login Kit** və **Display API** (adlar portalda dəyişə bilər) əlavə et.
3. Login Kit → Redirect URI: `${BASE_URL}/api/oauth/tiktok/callback` (HTTPS).
4. Scopes: yuxarıdakı dörd scope-u seç.
5. **Sandbox** rejimində yalnız əlavə etdiyin test hesabları qoşula bilər.
6. Canlı istifadə üçün **Submit for review**: tətbiq təsviri, hər scope üçün izah, demo video, privacy/terms URL.

---

## 5. LinkedIn

| | |
|---|---|
| Env | `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET`, `LINKEDIN_API_VERSION` (default `202511`), istəyə görə `LINKEDIN_PUBLISHING=true` |
| İcazələr | `openid`, `profile` (+ `w_member_social` paylaşım aktiv olduqda) |
| Nə oxunur | Yalnız profil. **Post statistikası oxunmur.** Bunun üçün Community Management API təsdiqi lazımdır (4.0-da qoşulmayıb) |
| Paylaşım | Mətn postu `POST /rest/posts` ilə, yalnız açıq təsdiqdən sonra |

Addımlar:
1. linkedin.com/developers → Create app (LinkedIn Səhifəsi ilə əlaqələndirmək tələb olunur).
2. Products: **Sign In with LinkedIn using OpenID Connect**. Paylaşım üçün: **Share on LinkedIn** (`w_member_social`).
3. Auth → Authorized redirect URLs: `${BASE_URL}/api/oauth/linkedin/callback`.
4. Client ID/secret → `.env`.
5. `LINKEDIN_API_VERSION` — LinkedIn-in versioning səhifəsində aktiv olan `YYYYMM` dəyərini yaz. Köhnə versiya `426`/`400` qaytara bilər. Bu sahə real açarla yoxlanılmayıb.

---

## 6. Paylaşımı aktiv etmək (istəyə görə)

Paylaşım **default olaraq söndürülüb**. Yalnız platforma müvafiq icazəni təsdiqlədikdən sonra aktiv et:

```
LINKEDIN_PUBLISHING=true
FACEBOOK_PUBLISHING=true
INSTAGRAM_PUBLISHING=true
```

Aktiv edildikdən sonra:
- Yeni icazə scope siyahısına əlavə olunur. Mövcud bağlantılar hesabı **yenidən qoşmalıdır**.
- Hər paylaşım: Kontent planı → “Yayımla və ya ixrac et” → API önizləməsi → **“Təsdiq edirəm”** checkbox → İndi paylaş. Təsdiqsiz API çağırışı edilmir. Server `confirm: true` olmadan rədd edir və `content.approve` icazəsi tələb edir.
- YouTube və TikTok üçün həmişə: mətni kopyala, `.txt` yüklə, platformada əl ilə paylaş, linki “Yayımlandı kimi qeyd et”-ə yapışdır. Bundan sonra növbəti sinxronizasiya nəticəni plana bağlayır.

## 7. Apify (rəsmi bağlantı DEYİL)

`APIFY_API_TOKEN` açıq (public) datanı oxumaq üçündür (rəqib/referans, hesab qoşmadan sınaq). Bu, OAuth bağlantısı deyil və UI-da ayrıca “Açıq məlumat analizi (Apify)” kimi göstərilir. Hər sorğu Apify kreditindən istifadə edir.

## 8. Yoxlama siyahısı (açarları əlavə etdikdən sonra)

1. Serveri yenidən başlat → `GET /api/health` → `oauthProvidersConfigured.<platform> = true`.
2. Platforma bağlantıları → kartda “Hesabı qoş” aktivdir → icazə ekranı → geri qayıdış → “Sinxronlaşır…” → “Hesab qoşuldu”.
3. Bildirişlərdə “Mimo ilkin analizi hazırladı” görünür. İcmalda “Növbəti kontentin” kartı → “Tövsiyə hazırla”.
4. Kartın “⋯” menyusu → “Sinxronizasiya tarixçəsi” → cəhdlər, xətalar, avtomatik sinxronizasiya.
5. Xəta olarsa: kart “Müddəti bitib — yenidən qoş” və ya provayderin xəta kodunu göstərir. Server loglarında token/secret yazılmır.
