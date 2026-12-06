# Signal Studio 3.1 — Premium UX Changelog

3.1 UI/UX təkmilləşdirməsidir. **Yeni funksiya yoxdur, funksiya silinməyib.** Backend (`src/`), API endpoint-ləri, SQLite mexanizmi və `.env` dəyişənləri dəyişdirilməyib (`diff -r src` boşdur).

## Dəyişən fayllar

`public/index.html`, `public/assets/{app.js, v3.js, v3-mimo.js, v3-insights.js, styles.css, v3.css, i18n-v3.js}`, `tests/server.test.mjs` (2 sənədləşdirilmiş assertion), yeni `tests/ui-structure.test.mjs`, sənədlər, `package.json` versiyası 3.1.0.

## Mimo — vahid assistent

- Sidebar-dakı `side-link-mimo` linki silindi. Yeganə giriş: sağ aşağı küncdəki launcher.
- Köhnə üzən çat (öz mesaj siyahısı, öz formu) və Mimo səhifəsindəki ikinci çat birləşdirildi: tək `#mimo-core` (tək `#assistant-messages`, tək `#assistant-form`). `window.SignalMimo` = `open / close / toggle / minimize / expand / collapse / newChat / openHistory`.
- **Genişləndir:** eyni DOM `#view-assistant` daxilindəki `#mimo-page-slot`-a köçürülür — söhbət, kontekst və səs yazısı itmir. Başqa səhifəyə keçdikdə panelə qayıdır.
- **Kiçilt:** yalnız header qalır. **Bağla:** Escape ilə; fokus launcher-ə qayıdır.
- **Tarixçə / Yeni söhbət:** mövcud `/api/v3/mimo/conversations` endpoint-ləri ilə; guided nəticə və kontekst bərpa olunur.
- **Kontekst CTA-ları** (Bağlantılar, İcmal insight, Laboratoriya, Referanslar) `openMimoWithContext` → paneli açır; `contextId`, `conversationId`, guided axın saxlanılıb.
- **Mobil:** ≤640 px tam ekran, `visualViewport` ilə klaviaturaya uyğunlaşır, safe-area; genişləndir/kiçilt mobil-də gizli.
- Nəticə əməliyyatları 7 düymədən 3-ə endi (Plana əlavə et · Təkmilləşdir · Redaktə et) + `⋯` (Kopyala, Yenidən yarat, Qaralamalarda saxla, Kampaniyaya ötür).
- Mətnlər: “Gəl, videolarını birlikdə analiz edək…” → “Videolarımdan yeni kontent yarat”; giriş “Salam! Nə üzərində işləyək?”.

## Naviqasiya

- İki qrup: **İş sahəsi** (7) və açılan **İdarəetmə** (9). Bloger hesabında agentlik bəndi gizlidir; komanda hesabında şəxsi “Komanda” gizlidir.
- Mobil drawer + backdrop: seçimdən sonra, backdrop-a klikdə, Escape ilə bağlanır; `aria-expanded`, `aria-current="page"`.
- Topbar-da təkrarlanan breadcrumb və məqsəd mətni ekran oxuyucuya keçirildi; başlıq = səhifə adı; `document.title` yenilənir.
- Sidebar elementləri sıxlaşdırıldı (54 → 44 px) — 900 px hündürlükdə “İdarəetmə” görünür.

## Səhifələr

- **İcmal:** salamlama + 2 düymə; 4 KPI (mobil-də 2×2); qısa onboarding checklist (tamamlandıqda gizlənir); Növbəti paylaşımlar, Mimo tövsiyəsi (real data ≥ 8 kontent), Platformalar üzrə engagement, Son ideyalar. Təkrarlanan “action card”-lar və data bildirişi silindi.
- **Kontent Laboratoriyası:** 3 addımlı stepper (Kontent və analiz · Proqnoz · Təkmilləşdir); Mətn/Video seçimi; sektor/auditoriya/məqsəd “Əlavə parametrlər” içində.
- **Kontent planı:** agenda (gün başlıqları, status filtri, `⋯` menyu); “+ Yeni paylaşım” bağlı forma (plan boşdursa açıq); silmə təsdiqlə.
- **Platforma bağlantıları:** kompakt kart, `⋯` (Yenilə / İcazələr / Bağlantını kəs); statuslar qısaldı; tarix aralığı və ətraflı statistika bağlı; Mimo CTA “Datadan strategiyaya / Strategiya yarat”.
- **Aktual mövzular:** tablar “Trendlər / Referanslar”; referans: link + “Əlavə et” (kolleksiya/qeyd bağlı); kart: glyph, başlıq, platforma, status, insight, `<details>` analiz, “Referansdan kontent yarat”, `⋯`; silmə təsdiqlə.
- **Hesabatlar:** şəxsi — tək axın; agentlik — tablar (Ümumi / Müştərilər / Komanda / Kredit / Səlahiyyətlər / Fəaliyyət, ox düymələri). Köhnə dövri hesabat + CSV import bağlı “Dövri hesabat və CSV” bölməsində (funksiya qorunub).
- **Komanda və müştərilər:** eyebrow silindi, mətnlər qısaldı, üzv çıxarma `V3.confirm`.

## Mətnlər

- İş sahəsində 37 eyebrow → 8 (qalanlar landing/auth).
- Uzun izahlar 1–2 cümləyə endirildi; düymələr 1–3 söz. Təhlükəsizlik, OAuth icazələri, ödəniş şərtləri, xəta və data mənbəyi mətnləri saxlanılıb.
- Tərcümə cədvəli 263 → 769 sətir; yeni/dəyişən bütün AZ mətnlərin EN/RU qarşılığı var. Real brauzer yoxlaması: EN/RU rejimində tərcüməsiz qalan yalnız istifadəçi datasıdır (adlar, başlıqlar).
- “Kontent” sözünün EN-də “Posts” kimi səhv tərcüməsi düzəldi.

## CSS (kök səbəb düzəlişləri)

- Ölü deklarasiyalar (2446) və boş qaydalar (465) silindi — 48/48 screenshot piksel-identik.
- `.side-link > span` → `.side-link > .side-icon` (menyu etiketinin pill bug-u); sidebar eni = grid sütunu = `var(--side-w)`.
- İstifadəsiz köhnə widget (129 qayda) və welcome hero (40 qayda) silindi.
- KPI sətri 420 px-dən aşağı tək sütuna düşürdü — indi 2×2; “Instagram” sözü ortadan qırılmır.
- Light tema `--muted/--subtle` və bir neçə sabit rəng AA-ya qaldırıldı; mətn üçün `--accent-ink` token-i.
- `v3.css` token sistemi; `!important` 26 → 4. `styles.css` 368 → 283 KB, `!important` 1681 → 1216.

## Əlçatanlıq

- Görünən fokus halqası (`outline`, köhnə `box-shadow:none !important` qaydalarından asılı deyil).
- 44 px toxunma hədəfləri (coarse pointer / ≤760 px).
- Modal dialoqlar native `<dialog>`; overflow menyular və tablar klaviatura ilə.
- Uzun AI cavabı, uzun link panel daxilində sarınır (əvvəl üfüqi daşırdı).

## Kiçik düzəlişlər

- Pulsuz planda `/api/business-profile` (Pro) hər yükləmədə 403 verirdi — artıq yalnız Pro üçün çağırılır.
- `#data-notice` silindikdən sonra `renderOverview` null xətası.
- Təqvim tarixləri brauzerdə “M12 8” kimi görünürdü — lokal AZ ay/gün adları; dil dəyişəndə yenidən çəkilir.
- Tur addımları silinmiş elementlərə istinad etmirdi.
- Asset cache açarı `v=20261205-v31`.
