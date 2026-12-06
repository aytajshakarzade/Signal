# SQLite persistence (Signal Studio 4.0)

- **Runtime:** Node.js 22.13+ (`node:sqlite`). Tövsiyə: Node.js 24 LTS.
- **Fayl:** `data/signal-studio.sqlite` (və ya `SQLITE_FILE`). WAL rejimi, tranzaksiyalı yazı. İlk açılışda köhnə `data/app-data.json` varsa idxal olunur (backup saxla).
- **Miqrasiyalar:** açılışda `src/v4/migrations.mjs` avtomatik işləyir. Tətbiq olunanlar `schemaMigrations`-da qeyd olunur və təkrar tətbiq edilmir. Hamısı additivdir — mövcud qeydlər silinmir və dəyişdirilmir, yalnız çatışmayan sahələr əlavə olunur.
- **Köhnə qurulumdan keçid:** hər iki serveri dayandır, köhnə `data/` qovluğunu bütövlükdə (`.token-key` daxil) yeni qovluğa kopyala, sonra yeni serveri başlat. Artıq işə salınmış SQLite bazasının üstünə yazma. `TOKEN_ENCRYPTION_KEY` təyin olunubsa, eyni dəyəri saxla.
- **Məhdudiyyət:** tək instance. Tətbiq vəziyyəti yaddaşda keşlənir; eyni fayla iki server qoşma. Çox-instance və ya yüksək paralellik üçün Postgres repository refaktoru (indeksli tenant sorğuları, pool, tranzaksiyalar, davamlı job növbəsi) və yük testləri lazımdır.
- **Backup:** server dayanmış halda `data/` qovluğunu kopyala; heç vaxt git-ə əlavə etmə.
- **Render:** persistent disk ödənişli instance tələb edir — bax RENDER-DEPLOY.md.
- Yük testi və canlı inteqrasiya yoxlaması iddia edilmir.
