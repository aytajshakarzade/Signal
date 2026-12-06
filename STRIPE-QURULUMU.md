# Stripe Sandbox — Signal Studio

Mövcud Stripe məhsulları: Signal Studio Go, 9 USD/ay; Signal Studio Pro, 19 USD/ay. Digər məhsullara toxunulmur. Arxivdəki `.env` orijinaldan dəyişmədən saxlanılıb; Stripe sahələri boşdur.

1. AA sandbox hesabında Developers → API keys bölməsini aç. Sandbox secret key (`sk_test_...`) lazımdır; publishable key (`pk_test_...`) deyil.
2. Lokal test üçün Stripe CLI quraşdır və `stripe login` ilə öz sandbox hesabına daxil ol. Ayrı terminalda `stripe listen --events checkout.session.completed,customer.subscription.updated,customer.subscription.deleted --forward-to http://localhost:3000/api/stripe/webhook` çalışdır. Göstərilən `whsec_...` signing secret-i götür; terminal açıq qalsın. Render-də isə HTTPS URL `/api/stripe/webhook` üçün sandbox Event Destination yarat və həmin endpoint-in signing secret-ini istifadə et. CLI və Dashboard signing secret-ləri fərqlidir.
3. `SETUP-STRIPE.bat` aç. Secret key və signing secret-i gizli giriş sahələrinə daxil et. Skript mövcud Go/Pro məhsullarını Stripe API-dən dəqiq ad, USD, aylıq interval və qiymət əsasında tapır; Price ID-ləri avtomatik yazır. Yalnız boş Stripe dəyərlərini doldurur. Mövcud açarları dəyişdirmir. Eyni adda birdən çox uyğun məhsul/qiymət varsa dayanır; əl ilə düzgün Price ID seçilməlidir.
4. Stripe sandbox Billing → Customer portal ayarlarında abunəlik dəyişmə (Go və Pro qiymətlərini əlavə et) və cancellation funksiyasını aktivləşdir. Portalın aktiv konfiqurasiyası olmalıdır. Proration qaydalarını öz biznes qərarına uyğun seç.
5. Serveri yenidən başlat. Qeydiyyatdan keç → Plan və ödəniş → Go planına keç. Sandbox kartı `4242 4242 4242 4242`, gələcək tarix və istənilən 3 rəqəmli CVC ilə yoxla. Real kart istifadə etmə. Stripe Checkout özü qəbz üçün email istəyə bilər; bu, Signal Studio hesabının e-poçt təsdiqi deyil.
6. Ödəniş bitəndə Go aktivləşməlidir. Pro seçdikdə Stripe portalında plan dəyişmə təsdiqi açılır. Pulsuz plana keçmək üçün abunəliyi portalda ləğv et. Dövr sonunda ləğv seçilibsə, ödənişli plan həmin dövr bitənədək qalır.

Production: test və live qiymətlər, açarlar, webhook və portal ayarları ayrı saxlanılır. Bu arxivdə real sandbox checkout icra edilməyib. `.env` və `data/` şəxsi məlumatlar ehtiva edir; ZIP-i paylaşma və GitHub-a yükləmə.

Rəsmi sənədlər: https://docs.stripe.com/checkout/fulfillment ; https://docs.stripe.com/customer-management ; https://docs.stripe.com/webhooks ; https://docs.stripe.com/stripe-cli
