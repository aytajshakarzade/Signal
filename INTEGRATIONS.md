# Signal Studio 4.0 — İnteqrasiyalar

Status sözləri dürüstdür:
- **Kod hazır (mock)** — axın kodda tam həyata keçirilib və lokal mock provider serverinə qarşı avtomatik testlərlə yoxlanılıb.
- **Canlı test edilməyib** — real platforma açarı ilə uç-uca sınaq aparılmayıb, çünki bu mühitdə developer tətbiqləri və açarlar yoxdur.

Qurulum addımları: [SOCIAL-API-SETUP.md](SOCIAL-API-SETUP.md).

## 1. Rəsmi sosial hesab bağlantıları (OAuth)

Redirect URI: `${BASE_URL}/api/oauth/<platform>/callback`

| Platforma | Oxunan icazələr | Paylaşım icazəsi (opt-in env) | Nə sinxronlaşır | Paylaşım | Status |
|---|---|---|---|---|---|
| YouTube | `youtube.readonly`, `yt-analytics.readonly` | — | kanal (abunəçi, video sayı, avatar), uploads → videolar (baxış, bəyənmə, şərh, müddət), YouTube Analytics günlük hesabatı | **Yox** — ixrac/kopyala/əl ilə | Kod hazır (mock), PKCE; canlı test edilməyib |
| Instagram | `instagram_business_basic`, `instagram_business_manage_insights` | `instagram_business_content_publish` (`INSTAGRAM_PUBLISHING=true`) | profil (izləyici, izlədiyi, avatar), media + insights (views, reach, saved, shares), auditoriya (`follower_demographics`, verildikdə) | Konteyner + `media_publish`, **şəkil URL-i tələb olunur** | Kod hazır (mock); canlı test edilməyib |
| Facebook Səhifəsi | `pages_show_list`, `pages_read_engagement`, `read_insights` | `pages_manage_posts` (`FACEBOOK_PUBLISHING=true`) | ilk idarə olunan Səhifə (izləyici/fan sayı), postlar (reaksiya, şərh, paylaşım), Səhifə insights | `/{page}/feed` mətn + link | Kod hazır (mock); canlı test edilməyib |
| TikTok | `user.info.basic`, `user.info.profile`, `user.info.stats`, `video.list` | — | profil (izləyici, bəyənmə, video sayı), videolar (baxış, bəyənmə, şərh, paylaşım, müddət) | **Yox** — ixrac/kopyala/əl ilə | Kod hazır (mock); canlı test edilməyib |
| LinkedIn | `openid`, `profile` | `w_member_social` (`LINKEDIN_PUBLISHING=true`) | yalnız profil. Post statistikası yoxdur (Community Management API lazımdır) | `POST /rest/posts`, `LinkedIn-Version` header | Kod hazır (mock); canlı test edilməyib |

**Əlçatan olmayan metriklər uydurulmur.** Platforma göstəricini vermirsə, `metricAvailability` onu “əlçatan deyil” kimi qeyd edir. UI sıfır əvəzinə “—” və “platforma bu göstəricini vermir” yazır. Fərqli platformaların metrikləri heç vaxt bir rəqəmdə toplanmır.

### İnfrastruktur

| Tələb | Necə |
|---|---|
| State validation | 32 bayt təsadüfi state, yalnız hash saxlanılır, 10 dəq, bir dəfəlik, sessiya istifadəçisi ilə uyğunluq |
| PKCE | Google (S256). Meta/TikTok/LinkedIn web axınında server-side `client_secret` ilə (PKCE onların web axınında tələb olunmur) |
| Token şifrələməsi | AES-256-GCM (`TOKEN_ENCRYPTION_KEY` və ya `data/.token-key`). Tokenlər API cavablarına, loglara, admin panelinə getmir |
| Refresh | Provider-ə görə pəncərə: Instagram long-lived token bitməsinə 7 gün qalmış, digərləri 60 s. Refresh alınmasa, köhnə token hələ etibarlıdırsa istifadə olunur, yoxsa status `expired` |
| Pagination | YouTube `pageToken`, Meta `paging.next`, TikTok `cursor/has_more`. Limit `syncLimit`-ə görə |
| Rate limit | 429/5xx → `provider_rate_limited` / `provider_error`, `Retry-After` nəzərə alınır. Növbədə eyni platforma üçün iki sinxronizasiya arasında ən azı 1,5 s. Bağlantı üzrə saatda 6 manual sinxronizasiya |
| Retry/backoff | Sinxronizasiya mühərriki: eksponensial backoff (2 s, 4 s), maksimum 3 cəhd, yalnız təkrarlana bilən xətalarda (429, 5xx, şəbəkə) |
| Avtomatik ilk sinxronizasiya | OAuth callback uğurlu olduqda dərhal növbəyə qoyulur. Redirect `?job=<id>` daşıyır, UI irəliləyişi göstərir |
| Periodik sinxronizasiya | Planlayıcı 10 dəqiqədən bir yoxlayır, hər bağlantını `SYNC_INTERVAL_HOURS` (12) saatdan bir sinxronlaşdırır. Bağlantı üzrə `autoSync` söndürülə bilər. `SYNC_SCHEDULER=off` |
| Manual sinxronizasiya | Kartdakı “Yenilə” → eyni növbə |
| Dublikatların qarşısı | `(socialConnectionId, externalId)` üzrə upsert. Eyni bağlantı üçün eyni anda yalnız bir aktiv iş |
| Tarixçə | `GET /api/v3/connections/:id/sync-jobs` — status, cəhd, xəta kodu, say, müddət |
| Restartdan sonra bərpa | `running` qalmış işlər `interrupted` olur və bir dəfə yenidən növbəyə qoyulur |
| İzolyasiya | Hər iş və qeyd `workspaceId` + `clientId` daşıyır. Handler-lər workspace/müştəri çıxışını yoxlayır |
| Disconnect/revoke | Google revoke, TikTok revoke, Meta `DELETE /me/permissions`. İstəyə görə sinxronlaşmış kontent və snapshot-lar silinir |

## 2. Paylaşım adapteri

`GET /api/v3/publishing/capabilities` hər platforma üçün `api` / `export` rejimini qaytarır.

1. `POST /api/v3/publishing/preview` → `publishingJobs` qeydi, status `awaiting_confirmation`, platformanın görəcəyi mətnlə.
2. UI önizləməni göstərir. İstifadəçi “Təsdiq edirəm” qutusunu işarələyir.
3. `POST /api/v3/publishing/:id/confirm` `{confirm:true}` → yalnız bundan sonra provider API çağırılır (`content.approve` icazəsi tələb olunur).
4. Uğurlu olduqda plan elementi `published`, `publishedUrl` yazılır. Növbəti sinxronizasiya paylaşımı plana bağlayır və nəticələri göstərir.

`export` rejimi: kopyala, `.txt` yüklə, `POST /api/v3/publishing/manual` ilə “Yayımlandı” qeyd et (istəyə görə HTTPS link).

## 3. Açıq məlumat (Apify) — rəsmi bağlantı DEYİL

`APIFY_API_TOKEN`. 2.0–3.1 actor-ları dəyişməyib. UI-da “Açıq məlumat analizi (Apify)” kimi ayrıca göstərilir və OAuth bağlantısı kimi sayılmır. Private hesablar oxunmur. Hər sorğu Apify kreditindən istifadə edir.

## 4. AI

`src/ai/providers.mjs` — provider router:

| Env | Mənası |
|---|---|
| `AI_PROVIDER` | `groq` (default) və ya `openai_compatible` |
| `GROQ_API_KEY`, `GROQ_MODEL`, `GROQ_BASE_URL` | mövcud Groq qurulumu (dəyişməyib) |
| `AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL`, `AI_PROVIDER_LABEL` | OpenAI-uyğun ikinci provider |
| `AI_FALLBACK_PROVIDER` | yalnız təkrarlana bilən xətalarda (429/5xx/timeout) fallback |

Video analizi və transkripsiya 2.0/3.0 kimi Groq ilə (`GROQ_VISION_MODEL`, `GROQ_TRANSCRIPTION_MODEL`).

Token qənaəti:
- Gündəlik xülasə, ilkin analiz, müqayisə, ən yaxşı/zəif kontent və hesabat deterministikdir (0 token).
- “Növbəti kontent” və analitika izahı data barmaq izi (fingerprint) ilə cache-lənir. Data dəyişmədikcə model yenidən çağırılmır.
- AI cavabı natamamdırsa, boş sahələr şablonla doldurulur və bu açıq qeyd olunur (`source: template`). AI əlçatan deyilsə, tövsiyə şablondan qurulur və UI bunu deyir.

Prompt injection: sosial mətnlər `<untrusted_data>` içində verilir və sanitizasiya olunur. Agent alətləri modelin mətnindən deyil, server-side niyyət aşkarlamasından seçilir. Yazma əməliyyatları yalnız istifadəçi təsdiqi ilə icra olunur.

## 5. Digər

Stripe, e-poçt (Gmail/Resend), Supabase Auth, Google Trends RSS — 3.1 davranışı dəyişməyib.

## 6. Hansı açar və təsdiqlər lazımdır — xülasə

1. `TOKEN_ENCRYPTION_KEY` (Render avtomatik yaradır).
2. Hər platforma üçün developer tətbiqi + client ID/secret + redirect URI.
3. Meta: Business Verification + App Review. TikTok: app review. Google: OAuth verification (ictimai istifadə). LinkedIn: Share on LinkedIn (paylaşım), Community Management API (statistika — 4.0-da yoxdur).
4. Paylaşım env-ləri yalnız təsdiqdən sonra.
5. `SUPER_ADMIN_USERNAMES` / `SUPER_ADMIN_EMAILS` — admin paneli.
