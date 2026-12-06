# Signal Studio 4.0 — UI/UX dizayn sistemi

> “Less noise. More clarity. Effortless interaction.” 4.0 3.1-in vizual identikasını (dark/light, bənövşəyi + lime, kart dili, sağ aşağıda Mimo) saxlayır və onun üzərinə işləyən məhsul axını qurur. 4.0 dəyişiklikləri sənədin sonundadır.

## Prinsiplər

- **Bir səhifə — bir məqsəd — bir əsas düymə.** İkinci dərəcəli əməliyyatlar overflow menyuda (`⋯`) və ya `<details>` içindədir.
- **Progressive disclosure.** Əlavə parametrlər, CSV formatı, tarix aralığı, ətraflı statistika, dövri hesabat — hamısı bağlı `details.v3-advanced` / `details.v3-disclosure` içində. Funksiya silinməyib, sadəcə gizlədilib.
- **Qısa mətn.** Düymə 1–3 söz, izah 1–2 qısa cümlə. Eyebrow etiketləri (KİÇİK BÖYÜK HƏRFLƏR) iş sahəsindən çıxarılıb (37 → 8, qalanlar landing/auth səhifəsindədir).
- **Dürüst data.** Real olmayan rəqəm göstərilmir; əlçatan olmayan göstərici qeyd olunur; statuslar həqiqi vəziyyəti deyir (“Qurulmayıb”, “Qoşulmayıb”, “Müddəti bitib”).
- **Bir Mimo.** Tək giriş nöqtəsi (sağ aşağı küncdəki launcher), tək söhbət DOM-u (`#mimo-core`), tək state.

## Token-lər (`public/assets/v3.css`, `:root`)

| Qrup | Token-lər |
|---|---|
| Spacing | `--s-1`…`--s-7` = 4 / 8 / 12 / 16 / 24 / 32 / 48 px |
| Radius | `--r-sm` 8, `--r-md` 12, `--r-lg` 16, `--r-xl` 20, `--r-pill` |
| Tipoqrafiya | `--fs-xs` 12 … `--fs-2xl` clamp(24–30) |
| Kölgə | `--shadow-1/2/3` (dark temada ayrıca dəyər) |
| Hərəkət | `--ease`, `--dur-1` .12s, `--dur-2` .2s (`prefers-reduced-motion` → 0) |
| Qatlar (z-index) | `--z-sticky` 50, `--z-backdrop` 7990, `--z-drawer` 8000, `--z-mimo` 9000, `--z-dialog` 9500, `--z-toast` 9800 |
| Layout | `--side-w` (252 px; 761–1180 px arası 224 px; kompakt rejimdə 76 px), `--touch` 44 px |
| Semantik | `--accent-ink` (mətn üçün AA kontrastlı bənövşəyi; light `#5f418f`, dark `#c4a4f1`), `--v3-ok`, `--v3-warn`, `--v3-danger`, `--v3-focus` |

Tema rəngləri (`--surface`, `--surface2`, `--line`, `--text`, `--muted`, `--subtle`, `--purple`, `--lime`) `styles.css`-dəki tema bloklarındadır. 3.1-də light `--muted` və `--subtle` WCAG AA üçün tündləşdirilib.

`--purple` light temada pastel fondur — **mətn üçün istifadə edilmir**; mətn və fokus halqası `--accent-ink` ilə.

## CSS arxitekturası

1. `styles.css` — baza tema + 2.x qatları. 3.1-də **yeni override faylı əlavə edilmədi**; problemlər mənbədə düzəldildi:
   - eyni selektor/at-rule/property üçün sonradan tam üstələnən 2446 ölü deklarasiya və 465 boş qayda silindi (48/48 screenshot piksel-identik qaldı);
   - istifadə olunmayan köhnə widget (`.signal-chat-*`, 129 qayda) və köhnə “welcome hero” (40 qayda) silindi;
   - `.side-link > span` / `.side-link span` selektorları `.side-icon`-a dəyişdirildi (menyu etiketinin “pill” kimi görünməsinin kök səbəbi);
   - sidebar grid sütunu və sidebar eni artıq tək `var(--side-w)` token-dən gəlir (19 deklarasiya) — tema/breakpoint üzrə ayrışma mümkün deyil;
   - sidebar linkləri 54 → 44 px, ikon 42 → 34 px (İdarəetmə qrupu 900 px hündürlükdə görünür).
   - Ölçü: 368 KB → 283 KB; `!important` 1681 → 1216.
2. `v3.css` — token-lər + komponentlər. `!important` 26 → 4 (yalnız `[hidden]` və 3 qorunan yer). Komponentlər spesifiklik və yüklənmə sırası ilə qalib gəlir.

## Komponentlər

| Komponent | Sinif | Qeyd |
|---|---|---|
| Mimo launcher | `.mimo-launcher#signal-chat-launcher` | avatar + ad; açıq/genişlənmiş vəziyyətdə gizlənir |
| Mimo panel | `.mimo-panel#signal-chat-panel` → `#mimo-core` | header (tarixçə, yeni, genişləndir, kiçilt, bağla), kontekst bar, mesajlar, footer (başlanğıc düymələri, compose, səs) |
| Expanded Mimo | `#mimo-page-slot` (`#view-assistant`) | eyni `#mimo-core` bura köçürülür |
| Overflow menu | `details.v3-menu` (`V3.menu()`) | kənara klik və Escape ilə bağlanır, viewport-dan çıxmır (flip-x / flip-y) |
| Təsdiq dialoqu | `V3.confirm()` (native `<dialog>`) | fokus “Ləğv et”-dədir, Escape bağlayır; silmə/çıxarma/kəsmə üçün |
| Advanced bölmə | `details.v3-advanced` | 44 px summary, chevron |
| Stepper | `ol.lab-steps` | 3 addım; aktiv addım `--accent-ink` |
| Bağlantı kartı | `.conn-card` | logo · ad + hesab · status · əsas düymə · `⋯` (Yenilə / İcazələr / Bağlantını kəs) |
| Agenda | `.agenda-day`, `.agenda-item` | gün başlıqları (Bu gün / Sabah / tarix), status, `⋯` |
| Referans kartı | `.ref-card` | glyph, başlıq, platforma, status, insight (3 sətir), `<details>` analiz, “Referansdan kontent yarat”, `⋯` |
| Hesabat tabları | `.report-tabs` (`role=tablist`) | agentlik: Ümumi / Müştərilər / Komanda / Kredit / Səlahiyyətlər / Fəaliyyət; ox düymələri |

## Naviqasiya

- **İş sahəsi:** İcmal, Kontent Laboratoriyası, Kontent Studio, Kontent planı, Aktual mövzular, Platforma bağlantıları, Hesabatlar.
- **İdarəetmə** (açılıb-bağlanan): Qaralamalar, Kampaniyalar, Brend, Rəqiblər, Komanda və müştərilər (yalnız komanda hesabı), Komanda (yalnız şəxsi), Dəvətlər, Ödəniş, Tənzimləmələr.
- Desktop: expand/collapse (`sidebar-compact`). 761–1180 px: dar sidebar (224 px). ≤760 px: drawer + backdrop; seçimdən sonra, backdrop-a klikdə və Escape ilə bağlanır; fokus aktiv linkə keçir.
- Mimo sidebar-da yoxdur.

## Responsive

Real Chrome-da yoxlanılan 11 viewport: 320×568, 360×800, 375×667, 390×844, 414×896, 430×932, 768×1024, 1024×768, 1280×800, 1440×900, 1920×1080. `overflow-x: hidden` ilə gizlətmə edilmədi — ölçü `document.scrollWidth` və elementlərin sağ kənarı ilə yoxlanılır (TEST-REPORT.md).

Mobil Mimo: `≤640 px` tam ekran; panel `visualViewport` hündürlüyünə və offset-inə bağlanır (`--mimo-vh`, `--mimo-top`), beləliklə klaviatura açıldıqda compose sahəsi görünür qalır. `env(safe-area-inset-*)` header və footer-də.

## Əlçatanlıq

- axe-core WCAG 2 A/AA: 8 səhifə × 2 tema, 0 pozuntu.
- Fokus: bütün interaktiv elementlərdə `outline: 3px solid var(--accent-ink)`.
- Toxunma hədəfləri: `pointer: coarse` və ≤760 px-də 44 px minimum.
- Tablar `role=tablist/tab/tabpanel`, `aria-selected`, ox düymələri; menyular `role=menu/menuitem`; Mimo paneli `role=dialog`, mesajlar `role=log aria-live`.
- Escape: overflow menyu → tarixçə → Mimo paneli (genişlənmiş görünüşdə əvvəlcə panelə qaytarır) → drawer.

## Dil

`public/assets/i18n-v3.js` 263 → 769 ifadə (AZ → EN, RU). İstifadəçi datası (adlar, iş məkanı adları, kontent başlıqları, AI cavabları) `data-no-translate` ilə qorunur. Brauzerdə az-AZ tarix datası natamam olduğundan təqvim gün adları lokal formatlaşdırılır.

---

# 4.0 dəyişiklikləri

## Kompakt sidebar — kök səbəb və həll

**Səbəb:** genişlənmiş sidebar-ın layout qaydaları (`display:block !important` etiketlər, sətir grid-i, profil kartı və s.) kompakt qaydalardan daha spesifik və ya daha sonra gəlirdi. Kompakt rejim onları əlavə `!important` və `overflow:hidden` ilə “örtməyə” çalışırdı — nəticədə yarımçıq etiketlər, üst-üstə düşən ikonlar və yarım görünən “İdarəetmə” başlığı.

**Həll (mənbədə):**
1. Genişlənmiş rejimə aid 78 qayda `.workspace-view:where(:not(.sidebar-compact))` ilə əhatələndi. `:where()` spesifikliyi sıfırdır — genişlənmiş görünüş piksel-identik qaldı (48 screenshot, 0 fərq).
2. Köhnə 18 ziddiyyətli `sidebar-compact` qaydası silindi.
3. `v3.css`-də tək kompakt komponent (`@media (min-width:761px)`): `--side-w: 76px` (grid sütunu ilə eyni token), 44 px ortalanmış ikon hədəfləri, aktiv fon yalnız ikonda, etiketlər və qrup başlıqları DOM-da qalır (ekran oxuyucular üçün), vizual olaraq çıxarılır, profil → avatar, çıxış → ikon, nazik scrollbar (`scrollbar-width: thin`, WebKit 6 px).
4. Tooltip: `interactions.js` sabit mövqeli `.side-tooltip` yaradır (scroll konteyneri onu kəsmir); hover və keyboard focus ilə açılır, Escape/blur ilə bağlanır.
5. Vəziyyət `localStorage.signalStudioSidebarCompactV1`. ≤760 px kompakt sinfi tətbiq olunmur — drawer işləyir.
6. 761–820 px aralığında köhnə `@media (max-width:820px){.workspace-view{display:block}}` qaydası grid-i ləğv edib sidebar-ı kontentin üstünə salırdı (3.1-də də var idi) — silindi.

## Yeni komponentlər

| Komponent | Sinif / id | Qeyd |
|---|---|---|
| Növbəti kontent | `#v4-next .v4-next` | İcmalın əsas kartı; başlıq + hook, chip-lər (platforma, format, müddət, vaxt, data səviyyəsi), `<details>` ilə ssenari/vizual/hashtag və “Niyə bu tövsiyə?”; bir əsas düymə “Kontent yarat”, ikinci dərəcəlilər + `⋯` (başqa tövsiyə, gizlət) |
| Gündəlik xülasə | `#v4-brief .v4-brief-*` | qısa sətirlər, mənbə və “AI tokeni istifadə olunmayıb” meta |
| Bildirişlər | `#notif-button`, `#notif-panel .notif-*` | topbar zəngi, oxunmamış sayğac, Escape/kənara klik |
| Hesab menyusu | `details.account-menu` | avatar → Tənzimləmələr, (super admin) Admin panel, Çıxış |
| Agent təklifi | `.mimo-proposal`, `.proposal-list` | önizləmə siyahısı + Təsdiqlə / Ləğv et; nəticədən sonra müvafiq səhifəyə keçid |
| Paylaşım dialoqu | `.v4-pub-*` | API önizləməsi + təsdiq checkbox-u (təsdiqsiz düymə deaktiv), əl ilə paylaşım: kopyala, .txt, link + “Yayımlandı kimi qeyd et” |
| Smart Analytics | `.v4-analytics`, `.v4-cmp*`, `.v4-chart`, `.v4-explain` | dövr seçimi, platforma kartları (dəyişmə oxu ilə), SVG həftəlik trend (sütun = paylaşım, xətt = median ER), format/mövzu barları, izah bloku |
| Onboarding | `dialog.v4-onboarding`, `.v4-choice*` | 2 addım, “Keç” həmişə görünür, mobil-də tam en |
| Landing | `landing.css`, `lp-*` | ayrıca fayl; dashboard token-lərini istifadə edir |

## Landing dizayn dili

- Hero solda mesaj + bir əsas CTA (“Pulsuz başla”) və ikinci dərəcəli (“Necə işləyir?”); sağda məhsulun özünə bənzəyən pəncərə (`.lp-window`) — **DEMO · nümunə data** etiketi ilə. 5 tab (`role=tablist`, ox düymələri): Performans, Növbəti kontent, Plan, Bağlantılar, Mimo.
- Bölmələr qısa: 1 başlıq + 1 cümlə + 3–4 bənd. Rəqəmlər yalnız demo pəncərəsindədir və orada demo kimi işarələnib. Rəy, müştəri loqosu və “X istifadəçi” tipli iddialar yoxdur.
- Platforma siyahısı yalnız həqiqətən dəstəklənənlərdir; “Rəsmi API ilə” etiketi OAuth-u Apify-dan ayırır.
- ≤980 px tək sütun; ≤400 px başlıq ölçüsü `clamp(28px,8.6vw,36px)` (320 px-də kəsilmə yoxdur).

## Responsive qaydalar (4.0 QA-dan)

- `repeat(auto-fill|auto-fit, minmax(Npx,1fr))` → `minmax(min(Npx,100%),1fr)`: grid heç vaxt konteynerdən enli ola bilməz (analitika kartları 320–360 px-də kəsilirdi).
- Avatar seçimi `repeat(auto-fill, minmax(40px,48px))` — sabit 8 sütun 768 px-də kənara çıxırdı.
- QA matrix indi `overflow:hidden` ilə **gizlənmiş** kəsilmələri də tutur (scroll konteyneri olmayan valideyndə viewport-dan çıxan element) və sidebar–kontent üst-üstə düşməsini yoxlayır.

## Bir səhifə — bir əsas CTA (4.0)

İcmal: “Kontent yarat” (tövsiyə kartında). Bağlantılar: “Hesabı qoş”. Plan: “Yeni plan”. Hesabatlar: “Mimo ilə izah et”. Studio: “Qaralamalarda saxla” (plan — ikinci dərəcəli). Landing: “Pulsuz başla”.

## Dil

`i18n-v3.js`: 4.0-da 271 yeni ifadə (AZ → EN/RU). Brauzer yoxlaması (`qa/i18ncheck.py`): EN və RU rejimlərində görünən AZ mətni qalmayıb; JS mətnləri (`qa/trcheck.py`) — qalan yalnız regex açar sözləridir (UI deyil).
