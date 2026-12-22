// Share the same plan details between both entry points. Labels are also
// available before JS loads. The locale picker updates only our own labels.
export function front(html, english) {
  const lang=english?'en':'az';
  const label=(az,en,ru)=>`<span data-en="${en}" data-ru="${ru}" data-az="${az}">${english?en:az}</span>`;
  const plans=[
    ['free',0,10,label('Kontent Lab, qaralamalar, hesabatlar və CSV idxalı','Content Lab, drafts, reports and CSV import','Контент-лаборатория, черновики, отчёты и импорт CSV')],
    ['go',9,100,label('Pulsuz plan, video analizi və CSV/JSON ixracı','Free features, video analysis and CSV/JSON export','Бесплатные функции, анализ видео и экспорт CSV/JSON')],
    ['pro',19,400,label('Go planı, komanda, biznes profilləri və agentlik iş məkanı','Go features, team access, business profiles and agency workspace','Всё из Go, команда, бизнес-профили и агентство')]
  ];
  const cards=plans.map(([id,price,count,features])=>{
    const name=price?id==='go'?'Go':'Pro':label('Pulsuz','Free','Бесплатно');
    const limits=price?label('Saatda 3 profil sorğusu · hərəsində 25 paylaşımadək','3 profile scans per hour · up to 25 posts each','3 анализа в час · до 25 публикаций каждый'):label('Gündə 1 profil sorğusu · 5 paylaşımadək','1 profile scan daily · up to 5 posts','1 анализ в день · до 5 публикаций');
    const button=price?label(name+' ilə davam et','Continue with '+name,'Выбрать '+name):label('Pulsuz başla','Start free','Начать бесплатно');
    return `<article class="offer offer-${id}"><h3>${name}</h3>
      <p class="fee">$${price} <small>${label('/ ay','/ month','/ месяц')}</small></p>
      <ul><li>${count} ${label('AI sorğusu / gün','AI requests per day','ИИ-запросов в день')}</li><li>${limits}</li><li>${features}</li></ul>
      <a href="/?lang=${lang}&amp;auth=register&amp;plan=${id}" data-offer="${id}">${button} ↗</a></article>`;
  }).join('');
  const faq=[
    [label('Hansı profilləri analiz edə bilərəm?','Which accounts can I analyze?','Какие профили можно анализировать?'),label('Instagram Reels, TikTok videoları, YouTube Shorts, Facebook səhifələri və LinkedIn şəxsi profillərindəki açıq paylaşımları.','Public Instagram Reels, TikTok videos, YouTube Shorts, Facebook Pages and LinkedIn personal posts.','Открытые Instagram Reels, видео TikTok, YouTube Shorts, страницы Facebook и публикации личных профилей LinkedIn.')],
    [label('Mimo mənim adımdan paylaşır?','Does Mimo post for me?','Мимо публикует за меня?'),label('Mimo qaralama hazırlayır. Paylaşım vaxtını seçib mətni özün yayımlayırsan.','Mimo prepares a draft. You pick a time and publish it yourself.','Мимо готовит черновик. Вы выбираете время и публикуете текст сами.')],
    [label('Məlumat az olduqda nə baş verir?','What if there is little data?','А если данных мало?'),label('Fərdi tövsiyə üçün ən azı üç açıq paylaşım lazımdır. Ümumi məsləhətlər ayrıca göstərilir.','Personalized suggestions require at least three public posts. General advice is labeled separately.','Для персональных советов нужны три открытые публикации. Общие рекомендации отмечены отдельно.')],
    [label('Hansı dillər var?','Which languages are supported?','Какие языки доступны?'),label('Azərbaycan, ingilis və rus dilləri.','Azerbaijani, English and Russian.','Азербайджанский, английский и русский.')],
    [label('Şifrəmi necə bərpa edə bilərəm?','How do I recover my account?','Как восстановить доступ?'),label('Qeydiyyatdan sonra ayarlarda bərpa e-poçtunu təsdiqlə. Sonra giriş pəncərəsində “Şifrəni unutdum?” seç.','Verify a recovery email in Settings after signup. Then use Forgot password on the login screen.','Подтвердите почту в настройках после регистрации. Затем выберите «Забыли пароль?» при входе.')]
  ];
  const details=`<div class="after-tour" data-no-translate>
    <section id="pricing" aria-labelledby="prices-title">
      <div class="band-title"><h2 id="prices-title">${label('Planını seç.','Pick your plan.','Выберите план.')}</h2><img width="156" height="122" loading="lazy" alt="" src="/assets/stop-8.webp"></div>
      <div class="offers">${cards}</div>
      <p class="offer-note">${label('Qiymətlər ABŞ dolları ilədir. Ödənişi ayrıca təsdiqləyirsən.','Prices in USD. Payment requires a separate confirmation.','Цены в долларах США. Оплата подтверждается отдельно.')}</p>
    </section>
    <section id="faq" aria-labelledby="questions-title"><div class="band-title"><h2 id="questions-title">${label('Tez-tez verilən suallar','Common questions','Частые вопросы')}</h2><img width="156" height="122" loading="lazy" alt="" src="/assets/stop-9.webp"></div>
    ${faq.map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join('')}
    <div class="access-links" id="access"><a data-offer="free" href="/?lang=${lang}&amp;auth=register">${label('Pulsuz başla','Start free','Начать бесплатно')} ↗</a>
    <a href="/?lang=${lang}&amp;auth=login" data-login>${label('Daxil ol','Log in','Войти')}</a></div>
    </section></div>`;
  // Native anchors for the last two sections and no duplicate targets.
  html=html.replace(/<section [^>]*id="(?:pricing|faq)"[^>]*>[\s\S]*?<\/section>/g,'');
  html=html.replace('</main>',details+'</main>');
  if (!english) {
    // Load the dashboard's theme and scripts only once a visitor needs the app.
    html=html.replace(/<link [^>]*href="(\/assets\/(?:styles|enhancements|shared|orbit|review)\.css[^"]*)"[^>]*>/g,'<meta data-shell-style="$1">')
      .replace(/<script [^>]*src="(\/assets\/(?:review|app|orbit)\.js[^"]*)"[^>]*><\/script>/g,'<meta data-shell-script="$1">')
      .replace(/<link [^>]*href="https:\/\/fonts\.googleapis\.com[^>]*>/,'')
      .replace('</head>','<script defer src="/assets/shell.js?v=1"></script></head>')
      .replace('<body>', '<body class="guest-home">');
  }
  return html.replace('</head>','<link rel="stylesheet" href="/assets/front.css?v=1"></head>');
}
