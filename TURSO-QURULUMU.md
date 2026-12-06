# Signal Studio 6.4 — Turso + Owner Console

## Nə dəyişib?
- `DB_DRIVER=turso`: xarici libSQL məlumat bazası. Node-un HTTPS API-si ilə işləyir, əlavə npm asılılığı yoxdur. Lokal SQLite rejimi saxlanılıb.
- Fərqli DB yazıcılarının köhnə snapshot ilə yeni məlumatı üstələməməsi üçün revision guard; dəyişən sətirlər bir tranzaksiyada yazılır. HTTP JSON cavabları yazının təsdiqini gözləyir. Uğursuz yazıda server yanlış uğur bildirmək əvəzinə dayanır.
- Bu, mövcud kolleksiya modelinə uyğun **tək aktiv yazıcı** adapteridir. Kolleksiyalar hələ RAM-da saxlanılır; horizontal scaling və çox böyük data üçün normallaşdırılmış SQL sorğuları, indekslər, ayrıca worker və real yük testi lazımdır. 5 GB cloud quota RAM zəmanəti deyil.
- Xüsusi owner username + şifrə Render environment-dən götürülür, şifrə scrypt hash kimi saxlanır. Public qeydiyyat bu username-i istifadə edə bilməz. Şifrə dəyişdikdə sessiyalar ləğv olunur. Xüsusi owner konfiqurasiya edildikdə əvvəlki ID/email allowlist admin icazəsi vermir. Adi istifadəçi hesabı adminə çevrilmir.
- Admin Panel: mövcud istifadəçi, aktivlik, AI, abunə və sistem metrikləri + təhlükəsiz kolleksiya sayları. Şifrələr, tokenlər, şəxsi kontent və mesaj mətnləri göstərilmir; aktiv vaxt razılıqla ölçülür.

## Quraşdırma
1. https://app.turso.tech/ saytında Free hesab aç, `signal-studio` adlı database yarat. DB URL (`libsql://...`) və write access database auth token yarat. Açarı yalnız şəxsi konfiqurasiyada saxla.
2. Patch ZIP-dəki faylları 6.3 layihə qovluğuna eyni yollarla köçür (replace). `.env` və `data/` arxivdə yoxdur və toxunulmur.
3. Production-a keçməzdən əvvəl mövcud məlumatların ehtiyat nüsxəsini götür. Render Free-də köhnə ephemeral SQLite faylına çıxış olmadığı halda onu bu patch geri qaytara bilməz. Lokal DB və Render DB fərqlidir.
4. Əvvəl staging/local mühitində ayrıca boş Turso database ilə yoxla. Mövcud SQLite faylını ilkin olaraq köçürmək istəsən, eyni şifrələmə açarı ilə `TURSO_IMPORT_LOCAL=true` və `SQLITE_FILE` dəyərini yalnız bir dəfə istifadə et. Server açıldıqdan sonra import flag-i sil. Import boş olmayan remote bazanı əvəz etmir. Test bazasını production kimi göstərmə.
5. Render-də auto-deploy-u müvəqqəti söndür, yeni kodu push et, yeni env dəyişənlərini bir dəfə əlavə et və yeni commit ilə deploy et. Əvvəlki API açarlarına toxunma. `TOKEN_ENCRYPTION_KEY` və `SESSION_SECRET` sabit qalmalıdır.

Render → Signal → Environment:

```
DB_DRIVER=turso
TURSO_DATABASE_URL=libsql://YOUR-DATABASE.turso.io
TURSO_AUTH_TOKEN=YOUR_PRIVATE_DATABASE_TOKEN
SUPER_ADMIN_USERNAME=signal_owner
SUPER_ADMIN_PASSWORD=YOUR_UNIQUE_STRONG_PASSWORD
```

Şifrə 16–128 simvol olmalıdır. Real dəyəri GitHub-a, chat-a və ZIP-ə əlavə etmə. Əgər seçilən username başqa istifadəçiyə məxsusdursa server onu admin etmir və təhlükəsiz dayanır; yeni username seç. `TURSO_IMPORT_LOCAL` default olaraq deaktivdir.

6. Deploy Live olduqdan sonra `/api/health` endpoint-də `version: 6.4.0`, `databaseDriver: turso`, `durableDatabase: true` yoxla. `signal_owner` və öz təyin etdiyin şifrə ilə adi giriş formundan daxil ol; avatar menyusunda Admin panel açılır.
7. Ayrı test istifadəçisi yarat, test kontenti saxla. Eyni environment və eyni Turso DB ilə redeploy et və həmin hesab, kontent və admin girişini yoxla. Bu real cloud test aparılmadan davamlılığı təsdiqlənmiş hesab etmə.

## Test
`npm test`: 96 test keçdi. Turso transportu yerli SQLite əsaslı HTTP protokol test double ilə yoxlanılıb; canlı Turso hesabı, real Render deploy, brauzer və yeni yük testi yoxlanılmayıb.

## GitHub push
Əgər bu layihə qovluğu əvvəlki Git repository-dirsə, `git status`, `git add` (yalnız patch faylları), `git diff --cached --stat`, `git commit`, `git push` istifadə et. Yeni ZIP qovluğunda `.git` yoxdursa əvvəlki repository-ni clone edib patch-i onun üzərinə köçürmək daha təhlükəsizdir. `.env`, token, SQLite və istifadəçi datasını commit etmə.
