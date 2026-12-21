import { articles } from './articles.mjs';

export const blog = new Map();
const tools = {
  calc: ['/en/instagram-engagement-rate-calculator','Aktivlik faizini hesabla (EN)','Calculate engagement'],
  write: ['/en/ai-caption-generator','AI ilə mətn hazırla (EN)','Generate a caption'],
  check: ['/predictor','Mətni yoxla','Check a caption']
};
for (const lang of ['az','en']) {
  const en = lang === 'en';
  const root = en ? '/en/blog' : '/blog';
  const other = en ? '/blog' : '/en/blog';
  const list = articles.map((a,i) => ({
    lang, root, index:i, path:root+'/'+a.slugs[+en], alternate:other+'/'+a.slugs[+!en],
    tool:a.tool, data:a[lang], title:a[lang][1], description:a[lang][2]
  }));
  blog.set(root,{lang, root, list, alternate:other,
    title:en ? 'Social media guides' : 'Sosial media bələdçiləri',
    description:en ? 'Plan a week of posts, edit a caption and compare results with worked examples from small businesses.' :
      'Kiçik biznes nümunələri ilə həftəlik plan qur, paylaşım mətnini redaktə et və nəticələri müqayisə et.'});
  for (const a of list) blog.set(a.path,a);
}

function card(post) {
  return `<a class="card topic-${post.index}" href="${post.path}"><small>0${post.index+1} / ${post.data[0]}</small>
    <h2>${post.title}</h2><p>${post.description}</p><b>${post.lang==='en'?'Read guide':'Oxu'} ↗</b></a>`;
}
function article(post) {
  const en=post.lang==='en';
  const [topic,title,summary,lead,h2,step,caption,table,end,a,b]=post.data;
  const [url,azText,enText]=tools[post.tool];
  const next=blog.get(post.root).list[(post.index+1)%articles.length];
  const csv=table.map(row=>row.map(value=>'"'+value.replaceAll('"','""')+'"').join(',')).join('\r\n');
  return `<article><a href="${post.root}">← ${en?'All guides':'Bütün məqalələr'}</a>
    <div class="intro"><small>${topic} · Signal Studio · <time datetime="2026-12-20">${en?'20 December 2026':'20 dekabr 2026'}</time></small>
    <h1>${title}</h1><p>${summary}</p></div>
    <div class="copy"><p>${lead}</p><h2>${h2}</h2><p>${step}</p>
    <div class="sheet"><table><caption>${caption}</caption>
    <thead><tr>${table[0].map(c=>`<th scope="col">${c}</th>`).join('')}</tr></thead>
    <tbody>${table.slice(1).map(row=>`<tr>${row.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    ${post.index===0?`<a class="download" download="signal-studio-${post.lang}.csv" href="data:text/csv;charset=utf-8,%EF%BB%BF${encodeURIComponent(csv)}">↓ ${en?'Download weekly plan':'Həftəlik planı yüklə'} (CSV)</a>`:''}
    <h2>${end}</h2><p>${a}</p><p>${b}</p>
    <a class="action" href="${en && post.tool==='check'?'/en/ai-caption-checker':url}">${en?enText:azText} ↗</a>
    <aside class="next"><small>${en?'Read next':'Növbəti məqalə'}</small><a href="${next.path}">${next.title} →</a></aside></div></article>`;
}
export function blogPage(page) {
  const en=page.lang==='en';
  const home=en?'/en':'/';
  return `<!doctype html><html lang="${page.lang}"><head><meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <!-- public metadata -->
  <link rel="icon" href="/assets/favicon.svg">
  <link rel="stylesheet" href="/assets/english.css?v=1">
  <link rel="stylesheet" href="/assets/blog.css?v=1">
  <link rel="stylesheet" href="/assets/measurement.css?v=1">
  <script defer src="/assets/measurement.js?v=1"></script><link rel="stylesheet" href="/assets/orbit.css?v=1">
<script defer src="/assets/orbit.js?v=1"></script>
</head><body>
  <header><a class="brand" href="${home}"><img src="/assets/favicon.svg" width="35" height="35" alt="">signal<span>/</span>studio</a>
  <nav><a href="${page.root}">${en?'Blog':'Bloq'}</a><a href="${page.alternate}" lang="${en?'az':'en'}">${en?'AZ':'EN'}</a>
  <a class="action" href="${en?'/en#tools':'/predictor'}">${en?'Free tools':'Mətn auditi'} ↗</a></nav></header>
  <main>${page.list?`<section class="intro"><small>Signal Studio / ${en?'Blog':'Bloq'}</small><h1>${page.title}</h1><p>${page.description}</p></section>
  <div class="library">${page.list.map(card).join('')}</div>`:article(page)}</main>
  <footer><a href="${home}">↖ Signal Studio</a><button data-ga-settings>Google Analytics</button></footer>
  <aside id="ga-choice" hidden aria-label="Google Analytics"><strong>Google Analytics</strong><p></p><button value="no"></button><button value="yes"></button></aside>
  </body></html>`;
}
