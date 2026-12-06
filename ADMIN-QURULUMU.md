# Signal Studio 6.3 — Super Admin

## Render-də yalnız öz hesabına admin icazəsi ver

1. GitHub-a 6.3 mənbə kodunu göndər. `.env`, `data/`, `email.local`, `.git` və `node_modules` göndərilməməlidir. Mövcud `.env` faylı dəyişməyib; məxfi açarları yalnız Render Environment-də saxla.
2. Render-in hazırkı SQLite bazasını qorumaq üçün əvvəlcə davamlı disk/backup vəziyyətini yoxla. Free planın müvəqqəti fayl sistemi redeploy zamanı məlumat itirə bilər. Bu buraxılış PostgreSQL miqrasiyası etmir. Köhnə məlumatları silmək və ya sıfırlamaq tələb olunmur, amma Render disk zəmanəti olmadan məlumatın qorunması vəd edilə bilməz.
3. Yeni sayta öz şəxsi hesabınla daxil ol. **Tənzimləmələr → Məxfilik və aktivlik analitikası** bölməsində `Hesab ID` (UUID) dəyərini kopyala. Hesab ID eyni zamanda öz sessiyanda `/api/me` cavabında `user.id` olaraq görünür. Başqa istifadəçinin ID-sini seçmə.
4. Render → Signal → Environment → Add Environment Variable: `SUPER_ADMIN_USER_IDS` = öz hesab ID-n. Mövcud açarları dəyişmə. Birdən çox etibarlı administrator üçün ID-lər vergüllə ayrıla bilər. Username allowlist production-da admin hüququ vermir: qeydiyyatdan keçən kimsə eyni adı götürsə də admin ola bilməz.
5. Dəyişiklikləri tətbiq et və sayt açıldıqdan sonra yenidən login et. Sağ yuxarı avatar menyusunda **Admin panel** görünəcək. `/api/admin/analytics` və köhnə `/api/v3/admin/*` endpoint-ləri sessiya və platforma admin icazəsi tələb edir. Admin panel yalnız oxuma üçündür.
6. Free plan redeploy zamanı database itərsə, yeni yaradılan hesabın ID-si dəyişəcək. Köhnə ID ona admin hüququ verməyəcək. Daimi disk və ya PostgreSQL bu problemi aradan qaldırmaq üçün ayrıca qurulmalıdır.

Lokal test: `.env`-ə toxunmadan, öz lokal hesabının ID-sini PowerShell-də `$env:SUPER_ADMIN_USER_IDS='HESAB_UUID'` olaraq təyin et və eyni terminalda `npm start` icra et. Render üçün lokal ID-ni deyil, Render-dəki hesabın ID-sini seç.

## Göstəricilərin mənası
- Ad-soyad qeydiyyatdakı `name` sahəsindən, username hesabdan götürülür. Təsdiqlənməmiş/sintetik e-poçtlar görünmür; telefon, real ünvan və başqa toplanmayan məlumatlar uydurulmur.
- Aktiv vaxt: istifadəçi razılıq verdikdən sonra görünən, fokusda olan tabda son 60 saniyədə qarşılıqlı əlaqə olduqda 15 saniyəlik heartbeat-lər göndərilir. Server aralıq vaxtı ölçür, çoxsaylı tabların eyni vaxtı iki dəfə saymasına məhdudiyyət qoyur və uzun fasiləni saymır. Bu təxmini məhsul analitikasıdır, dəqiq iş vaxtı ölçümü deyil. 90 gün saxlanılır, razılıq geri götürüldükdə və hesab silindikdə təmizlənir. Keçmiş aktiv vaxtı hesablamaq mümkün deyil. Giriş sayı da 6.3-dən etibarən sayılır.
- AI sorğuları və tokenləri mövcud `aiUsageLog` qeydlərindən hesablanır; bütün provayderlər token sayını qaytarmaya bilər. Qeyd olmayan nəticə uydurulmur. Tarixlər UTC əsasında qruplaşdırılır.
- Go/Pro nominal aylıq plan dəyəri faktiki gəlir deyil; Stripe sandbox real pul deyil. Real əməliyyatları Stripe Dashboard-dan yoxla.
- Sistem statusları konfiqurasiya vəziyyətidir, canlı xarici API testi deyil.
- Parollar, password hash-lər, cookie-lər, API açarları, Stripe ID-ləri, Mimo yazışmaları və şəxsi kontent mətnləri admin cavabında göstərilmir. Aktivlik ölçməsi məcburi deyil. İctimai istifadəyə başlamazdan əvvəl məxfilik bildirişini və saxlanma qaydalarını məhsuluna uyğun hüquqi qaydada yoxla.

## Test
`npm ci` sonra `npm test`. Testlər müvəqqəti DB və mock provider-lərdən istifadə edir. Orijinal `.env` testlərə daxil edilmir. Canlı Groq, Apify və Stripe əməliyyatları bu buraxılışda icra edilməyib. Lokal Chromium administrator siyasəti səbəbindən səhifəni aça bilmədi; vizual mobil yoxlama real cihazda tamamlanmalıdır. 94 test keçdi. Bu buraxılış üçün yük testi aparılmayıb; mövcud SQLite bir prosesli arxitektura saxlanılıb.
