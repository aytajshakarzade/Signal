import {appHome, languageLinks, languages, routesFor, translated} from './locales.mjs';

const topics={
  '/privacy':[
    ['Məxfilik','Privacy','Конфиденциальность'],
    ['Hesab və iş məkanı','Account and workspace','Аккаунт и рабочее пространство'],
    ['Signal Studio hesab məlumatlarını, qaralamaları, planları və idxal etdiyin göstəriciləri iş məkanında saxlayır. Qeydiyyat üçün e-poçt tələb olunmur. Dəstək mesajları 90 gün saxlanır. Rəylər yalnız icazənlə və moderator təsdiqindən sonra dərc olunur. Rəyini ayarlardan silə bilərsən. Razılıq versən, sayt keçid mərhələlərini 30 gün saxlayır. Ayarlarda məlumatlarını ixrac edə və hesabını silə bilərsən.',
      'Signal Studio stores account details, drafts, plans and imported metrics for your workspace. No email is required to sign up. Support messages are kept for 90 days. Reviews are published only with permission and moderation. You can remove yours in Settings. With consent, the site retains session stages for 30 days. You can export data and delete your account in Settings.',
      'Signal Studio хранит данные аккаунта, черновики, планы и импортированные показатели. Для регистрации почта не нужна. Обращения хранятся 90 дней. Отзывы публикуются с разрешения после модерации. Удалить отзыв можно в настройках. С согласия пользователя этапы сеанса хранятся 30 дней. В настройках можно экспортировать данные или удалить аккаунт.'],
    ['Xarici xidmətlər','External services','Внешние сервисы'],
    ['Açıq profillərin analizi üçün profil adı və ya keçidi Apify xidmətinə göndərilir. Qonaq sınağında son videoların orta göstəriciləri göstərilir. AI funksiyaları mətnini və uyğun konteksti model xidmətinə göndərə bilər. Mətnə parol və məxfi məlumat əlavə etmə. Ödənişləri Stripe emal edir.',
      'A public profile lookup sends the handle or link to Apify. Guest previews show averages for recent videos. AI tools may send your draft and relevant context to a model provider. Leave out passwords and confidential data. Stripe processes payments.',
      'При анализе открытого профиля имя или ссылка передаётся Apify. Гости видят средние показатели последних видео. ИИ может передавать текст и контекст провайдеру модели. Не вводите пароли и конфиденциальные данные. Платежи обрабатывает Stripe.'],
    ['Kukilər və seçimlər','Cookies and preferences','Файлы cookie и настройки'],
    ['Brauzerdə giriş sessiyası, dil, mövzu və analitika seçimi saxlanılır. Sorğu limitləri üçün IP ünvanından istifadə edilir. İcazə verdikdə Google Analytics ziyarətləri, qeydiyyatı, girişi, Mimo istifadəsini və faydalılıq rəylərini ölçür. Seçimi ana səhifənin sonunda Google Analytics düyməsi ilə dəyişə bilərsən.',
      'Your browser stores session and language, theme and analytics preferences. IP addresses are used for request limits. With consent Google Analytics measures visits, signups, logins, Mimo usage and helpfulness votes. Use Google Analytics in the homepage footer to change your choice.',
      'Браузер сохраняет сеанс, язык, тему и выбор аналитики. Для лимитов запросов используется IP-адрес. С согласия пользователя Google Analytics измеряет посещения, регистрации, входы, использование Мимо и оценки ответов. Изменить выбор можно внизу главной страницы.']
  ],
  '/terms':[
    ['İstifadə şərtləri','Terms of use','Условия использования'],
    ['Kontent və profillər','Content and profiles','Контент и профили'],
    ['Yalnız istifadə hüququn olan materialları yüklə. Profil analizi açıq paylaşımlar üçündür. Mənbədə gizlədilən və ya olmayan göstəricilər natamam nəticə verə bilər.',
      'Upload material you have permission to use. Profile analysis uses public posts. Hidden or unavailable metrics can make results incomplete.',
      'Загружайте материалы, на использование которых у вас есть права. Анализ работает с открытыми публикациями. Скрытые или недоступные показатели могут сделать результат неполным.'],
    ['Mimo tövsiyələri','Mimo recommendations','Рекомендации Мимо'],
    ['Mimo tövsiyələrini və redaktə olunmuş mətni dərc etməzdən əvvəl yoxla. Demo nümunə məlumatlardan istifadə edir. Keçmiş nəticələr gələcək baxış və satış sayına zəmanət vermir.',
      'Review suggestions and edits before publishing. The demo uses sample data. Past results do not guarantee future views or sales.',
      'Проверяйте советы и правки перед публикацией. Демо использует примерные данные. Прошлые результаты не гарантируют будущих просмотров или продаж.'],
    ['Plan və ödəniş','Plans and billing','Планы и оплата'],
    ['Planların qiymətləri və sorğu limitləri ana səhifədə göstərilir. Pulsuz qeydiyyat ödənişli abunə yaratmır. Ödənişi təsdiqləməzdən əvvəl məbləği və yenilənmə tarixini yoxla. Abunəni hesabındakı ödəniş bölməsində idarə edə bilərsən.',
      'See the homepage for plan prices and request limits. Free registration creates no paid subscription. Check the amount and renewal terms before confirming payment. Manage a subscription in your account billing section.',
      'Цены и лимиты указаны на главной странице. Бесплатная регистрация не оформляет платную подписку. Проверьте сумму и условия продления перед оплатой. Управлять подпиской можно в разделе оплаты аккаунта.']
  ]
};
const infoPath = (lang, path) => lang === 'az' ? path : '/' + lang + path;

export const information = new Map();
for (const [path, rows] of Object.entries(topics)) {
  const routes = routesFor(lang => infoPath(lang, path));
  for (const lang of languages) {
    const [title, ...items] = rows.map(row => translated(lang, ...row));
    information.set(routes[lang], {
      lang, routes, title, items,
      meta: [title + ' | Signal Studio', items[1].split('. ')[0] + '.']
    });
  }
}

export function infoLinks(lang) {
  return Object.entries(topics).map(([path, [title]]) =>
    `<a data-info="${path}" href="${infoPath(lang, path)}">${translated(lang, ...title)}</a>`).join(' ');
}

export function informationPage({lang, routes, title, items}) {
  const home = appHome(lang);
  return `<!doctype html><html lang="${lang}"><head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <!-- public metadata --><link rel="icon" href="/assets/favicon.svg">
  <link rel="stylesheet" href="/assets/english.css?v=1">
  <link rel="stylesheet" href="/assets/blog.css?v=1">
  <script defer src="/assets/languages.js?v=3"></script></head>
  <body data-localized-page data-information-page>
  <header><a class="brand" href="${home}"><img src="/assets/favicon.svg" width="35" height="35" alt="">signal<span>/</span>studio</a>
  <nav>${languageLinks(lang, routes)}</nav></header>
  <main><article><div class="intro"><h1>${title}</h1></div>
    <div class="copy">${items.map((text, index) => index % 2 ? `<p>${text}</p>` : `<h2>${text}</h2>`).join('')}
    <a class="action" href="${home}#pricing">${translated(lang, 'Planlar', 'Plans', 'Планы')} ↗</a></div>
  </article></main><footer><a href="${home}">↖ Signal Studio</a></footer></body></html>`;
}
