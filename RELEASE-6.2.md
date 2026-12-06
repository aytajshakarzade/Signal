# Signal Studio 6.2

- Lazımsız landing və auth mətnləri çıxarıldı; profil analizi axınına uyğun copy yeniləndi.
- Qeydiyyatda email yoxdur. Hesab username/password ilə dərhal açılır. Köhnə təsdiqli e-poçtlu hesablar üçün password recovery saxlanılıb; yeni hesablar üçün email recovery yoxdur. Şifrə dəyişmə işləyir. Köhnə təsdiqlənməmiş hesablar düzgün şifrə ilə daxil olduqda təsdiqlənməmiş email səlahiyyəti çıxarılır; admin və recovery hüquqları verilmir.
- Stripe Checkout, real price validation, plan confirmation, customer portal plan changes/cancellation, signed webhook və mock test. İkiqat checkout riskini azaltmaq üçün istifadəçi üzrə lock və əvvəlki açıq sessiya yoxlanması. Plan Stripe subscription price əsasında müəyyən olunur.
- Stripe setup: `SETUP-STRIPE.bat`, `STRIPE-QURULUMU.md`. Məhsul və qiymət ID-ləri avtomatik tapılır. Orijinal `.env` byte-for-byte saxlanıb; açarlar boş olduğundan canlı sandbox əlaqəsi təsdiqlənməyib. Groq/Apify dəyərləri dəyişməyib, xarici API sınağı aparılmayıb.
- Orijinal lokal data (SQLite/WAL/token key) saxlanılıb; node_modules arxivə daxil edilməyib. Məxfi ZIP-i paylaşmayın.
- Köhnə email-verification testləri `qa/retired-email-tests` altında istinad kimi saxlanıb, yeni username-only testlər əlavə edilib; digər regressiya testləri işlədilib. Brauzerdə vizual E2E bu buraxılışda aparılmayıb.
