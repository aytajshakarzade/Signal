import { articles } from './articles.mjs';

import { russianArticles } from './articles-ru.mjs';
import { languages, translated, blogRoot, toolPath, routesFor, languageLinks } from './locales.mjs';

export const blog = new Map();
const tools = {
  calc:['Aktivlik faizini hesabla','Calculate engagement','Рассчитать вовлечённость'],
  write:['AI ilə mətn hazırla','Generate a caption','Создать текст'],
  check:['Mətni yoxla','Check a caption','Проверить текст']
};
for (const lang of languages) {
  const root = blogRoot(lang);
  const list = articles.map((a,index) => {
    const routes = routesFor(code => blogRoot(code)+'/'+a.slugs[code === 'az' ? 0 : 1]);
    const data = lang === 'ru' ? russianArticles[a.slugs[1]] : a[lang];
    return {lang, root, index, path:routes[lang], routes, tool:a.tool, data, title:data[1], description:data[2]};
  });
  blog.set(root,{lang, root, list, routes:routesFor(blogRoot),
    title:translated(lang,'Sosial media bələdçiləri','Social media guides','Руководства по соцсетям'),
    description:translated(lang,'Kiçik biznes nümunələri ilə həftəlik plan qur, paylaşım mətnini redaktə et və nəticələri müqayisə et.',
      'Plan a week of posts, edit a caption and compare results with worked examples from small businesses.',
      'Планируй неделю, редактируй тексты и сравнивай результаты на примерах малого бизнеса.')});
  for (const a of list) blog.set(a.path,a);
}

function card(post) {
  return `<a class="card topic-${post.index}" href="${post.path}"><small>0${post.index+1} / ${post.data[0]}</small>
    <h2>${post.title}</h2><p>${post.description}</p><b>${translated(post.lang,'Oxu','Read guide','Читать')} ↗</b></a>`;
}
function article(post) {
  const t = (...words) => translated(post.lang,...words);
  const [topic,title,summary,lead,h2,step,caption,table,end,a,b]=post.data;
  const url = toolPath(post.lang,post.tool);
  const exercise={
    calc:t('Eyni həftədən iki paylaşım seç. Hər birində bəyənmələri və şərhləri topla, çatdığı hesab sayına böl və 100-ə vur. Əhatə məlum deyilsə, həmin paylaşıma faiz yazma.',
      'Pick two posts from the same week. For each, add likes and comments, divide by accounts reached and multiply by 100. Leave the rate blank if reach is missing.',
      'Возьми два поста одной недели. Для каждого раздели сумму лайков и комментариев на охват и умножь на 100. Если охват неизвестен, оставь поле пустым.'),
    write:t('Bu cümləni tamamla. “Müştərilərimiz tez-tez [sual] soruşurlar. Gəlin [konkret nümunə] üzərində göstərək.” Mötərizələri doldur və bir növbəti addım əlavə et.',
      'Finish this opening. “Customers often ask [question]. Let’s walk through [specific example].” Fill both gaps and add one next step.',
      'Закончи фразу. «Клиенты часто спрашивают [вопрос]. Разберём [конкретный пример]». Заполни оба пропуска и добавь один следующий шаг.'),
    check:t('İlk cümləni ayrıca oxu. Oxucu nə qazanacağını başa düşür? Ümumi girişi konkret fayda ilə əvəz et və hər iki variantı alətdə yoxla.',
      'Read the first sentence on its own. Can readers tell what they will learn? Replace a general introduction with a concrete benefit and check both versions.',
      'Прочти первое предложение отдельно. Понятно, что получит читатель? Замени общее вступление конкретной пользой и проверь оба варианта.')
  };
  const next=blog.get(post.root).list[(post.index+1)%articles.length];
  const csv=table.map(row=>row.map(value=>'"'+value.replaceAll('"','""')+'"').join(',')).join('\r\n');
  return `<article><a href="${post.root}">← ${t('Bütün məqalələr','All guides','Все статьи')}</a>
    <div class="intro"><small>${topic} · Signal Studio · <time datetime="2026-12-20">${t('20 dekabr 2026','20 December 2026','20 декабря 2026')}</time></small>
    <h1>${title}</h1><p>${summary}</p></div>
    <div class="copy"><p>${lead}</p><h2>${h2}</h2><p>${step}</p>
    <div class="sheet"><table><caption>${caption}</caption>
    <thead><tr>${table[0].map(c=>`<th scope="col">${c}</th>`).join('')}</tr></thead>
    <tbody>${table.slice(1).map(row=>`<tr>${row.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    ${post.index===0?`<a class="download" download="signal-studio-${post.lang}.csv" href="data:text/csv;charset=utf-8,%EF%BB%BF${encodeURIComponent(csv)}">↓ ${t('Həftəlik planı yüklə','Download weekly plan','Скачать план')} (CSV)</a>`:''}
    <h2>${end}</h2><p>${a}</p><p>${b}</p>
    <h2>${t('Öz paylaşımında sına','Try it on your post','Попробуй на своей публикации')}</h2><p>${exercise[post.tool]}</p>
    <a class="action" href="${url}">${t(...tools[post.tool])} ↗</a>
    <aside class="next"><small>${t('Növbəti məqalə','Read next','Читать дальше')}</small><a href="${next.path}">${next.title} →</a></aside></div></article>`;
}
export function blogPage(page) {
  const t = (...words) => translated(page.lang,...words);
  const home=t('/', '/en', '/');
  return `<!doctype html><html lang="${page.lang}"><head><meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <!-- public metadata -->
  <link rel="icon" href="/assets/favicon.svg">
  <link rel="stylesheet" href="/assets/english.css?v=1">
  <link rel="stylesheet" href="/assets/blog.css?v=1">
  <link rel="stylesheet" href="/assets/measurement.css?v=1">
  <script defer src="/assets/languages.js?v=2"></script>
  <script defer src="/assets/measurement.js?v=1"></script><link rel="stylesheet" href="/assets/orbit.css?v=1">
<script defer src="/assets/orbit.js?v=1"></script>
</head><body data-localized-page>
  <header><a class="brand" href="${home}"><img src="/assets/favicon.svg" width="35" height="35" alt="">signal<span>/</span>studio</a>
  <nav><a href="${page.root}">${t('Bloq','Blog','Блог')}</a>${languageLinks(page.lang,page.routes)}
  <a class="action" href="${home}#tools">${t('Pulsuz alətlər','Free tools','Инструменты')} ↗</a></nav></header>
  <main>${page.list?`<section class="intro"><small>Signal Studio / ${t('Bloq','Blog','Блог')}</small><h1>${page.title}</h1><p>${page.description}</p></section>
  <div class="library">${page.list.map(card).join('')}</div>`:article(page)}</main>
  <footer><a href="${home}">↖ Signal Studio</a><button data-ga-settings>Google Analytics</button></footer>
  <aside id="ga-choice" hidden aria-label="Google Analytics"><strong>Google Analytics</strong><p></p><button value="no"></button><button value="yes"></button></aside>
  </body></html>`;
}
