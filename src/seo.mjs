import {information, informationPage, infoLinks} from './information.mjs';
import {readFileSync} from 'node:fs';
const landing=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
import {front} from './front.mjs';
import { blog, blogPage } from './blog.mjs';
import { englishPage, englishPages, toolPages } from './english.mjs';
const origin = 'https://signalstudio.social';
export const pages = new Map([
  ...englishPages,
  ...Array.from(information, ([path,item]) => [path,item.meta]),
  ...Array.from(toolPages, ([path,item]) => [path,item.meta]),
  ...Array.from(blog, ([path,p]) => [path, [p.title + ' | Signal Studio', p.description]]),
  ['/', ['Signal Studio — AI kontent və sosial media analitikası',
    'Mimo ilə sosial media hesabını analiz et, uğurlu paylaşımlarını tap və nəticələrə əsasən həftəlik kontent planı hazırla.']],
  ['/features', ['Mimo AI və sosial media analitikası | Signal Studio',
    'Mimo ilə paylaşımlarının nəticələrini müqayisə et, auditoriyanın hansı mövzu və formatlara daha çox reaksiya verdiyini öyrən.']],
  ['/how-it-works', ['Signal Studio necə işləyir? Profildən kontent planına',
    'Profilini seç, paylaşım vaxtlarını və mövzuları təhlil et. Mimo tövsiyələrindən istifadə edərək növbəti paylaşımını üç addımda planlaşdır.']],
  ['/predictor', ['Pulsuz paylaşım mətni analizi | Signal Studio',
    'Instagram və digər sosial şəbəkələr üçün yazdığın mətni qeydiyyatsız yoxla. Giriş cümləsini, fikrin aydınlığını və hərəkətə çağırışı qiymətləndir.']]
]);

export function renderPage(html, path) {
  const [title, description] = pages.get(path);
  const entry = blog.get(path);
  const tool = toolPages.get(path);
  const info = information.get(path);
  const localized = entry || tool || info;
  const lang = localized?.lang || (path === '/en' ? 'en' : 'az');
  const english = lang === 'en';
  if (info) html = informationPage(info);
  else if (entry) html = blogPage(entry);
  else if(path==='/en') html=landing.replace('<html lang="az">','<html lang="en">')
    .replaceAll('href="/az/','href="/en/').replaceAll('class="brand" href="/"','class="brand" href="/en"')
    .replace('Bu həftə</span>','This week,</span>').replace('nə paylaşaq?</em>','what’s next?</em>')
    .replace('Mimo ilə profilini təhlil et, uğurlu paylaşımlarını tap və həftəlik kontent planı hazırla.','See how your posts performed, choose a new idea with Mimo and add it to your content calendar.');
  else if (tool) html = englishPage(path);
  if (path==='/' || path==='/en') html=front(html,english);
  const sections={'/features':'features','/how-it-works':'how','/predictor':'predictor'};
  if (sections[path]) {
    const id=sections[path];
    const heading=new RegExp('(<section [^>]*id="'+id+'"[^>]*>\\s*<div class="lp-head">[^\\n]*?)<h2([^>]*)>(.*?)</h2>');
    html=html.replace(/<h1>(.*?)<\/h1>/,'<h2>$1</h2>').replace(heading,'$1<h1$2>$3</h1>');
  }
  if (!info) {
    const links=infoLinks(lang);
    html=html.replace('</footer>',links+'</footer>')
      .replace('<p class="auth-switch">','<p class="auth-terms">'+links+'</p><p class="auth-switch">');
  }
  const url = origin + path;
  const image = origin + (path === '/' ? '/assets/mimo-az.jpg' : path === '/en' ? '/assets/mimo-en.jpg' :
    english ? '/assets/english-preview.png' : '/assets/signal-preview.png');
  const website = { '@type': 'WebSite', '@id': origin + '/#website', name: 'Signal Studio', url: origin + '/' };
  const graph = [website, { '@type': 'WebPage', name: title, description, url,
    inLanguage: lang, isPartOf: { '@id': website['@id'] } }];
  if (entry?.data) graph.push({
    '@type':'BlogPosting', headline: entry.title, description, url, image, mainEntityOfPage:url,
    inLanguage:entry.lang, datePublished:'2026-12-20',
    author:{'@type':'Organization', name:'Signal Studio', url:origin+'/'}
  });
  if (entry?.list) graph.push({
    '@type':'Blog', name:entry.title, url, inLanguage:entry.lang,
    blogPost:entry.list.map(p=>({'@type':'BlogPosting',headline:p.title,url:origin+p.path}))
  });
  if (path === '/' || englishPages.has(path) || tool) graph.push({ '@type': 'WebApplication', name: 'Signal Studio',
    url, description, applicationCategory: 'BusinessApplication', operatingSystem: 'Web' });
  const escape = s => s.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
  const tags = [
    `<title>${escape(title)}</title>`,
    `<meta name="description" content="${escape(description)}"/>`,
    `<link rel="canonical" href="${url}"/>`,
    ...(['/', '/en'].includes(path) ? [
      `<link rel="alternate" hreflang="az" href="${origin}/"/>`,
      `<link rel="alternate" hreflang="en" href="${origin}/en"/>`,
      `<link rel="alternate" hreflang="x-default" href="${origin}/"/>`
    ] : []),
    ...Object.entries(localized?.routes || {}).map(([code,route]) =>
      `<link rel="alternate" hreflang="${code}" href="${origin+route}"/>`),
    ...Object.entries({
      'og:type': entry?.data ? 'article' : 'website', 'og:site_name': 'Signal Studio', 'og:locale': ({en:'en_US',ru:'ru_RU',az:'az_AZ'})[lang],
      'og:url': url, 'og:title': title, 'og:description': description,
      'og:image': image, 'og:image:width': '1200', 'og:image:height': '630',
      'og:image:alt': path === '/' ? 'Qulaqlıqlı Mimo və Signal Studio paylaşım planı' :
        path === '/en' ? 'Mimo wearing headphones, with the Signal Studio weekly planning prompt' : lang==='ru' ? 'Signal Studio — Инструменты для соцсетей' : english ? 'Signal Studio — Free social media tools' : 'Signal Studio — Bu həftə nə paylaşaq?',
      'twitter:card': 'summary_large_image', 'twitter:title': title,
      'twitter:description': description, 'twitter:image': image
    }).map(([key, value]) => `<meta ${key.startsWith('og:') ? 'property' : 'name'}="${key}" content="${escape(value)}"/>`),
    `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replaceAll('<', '\\u003c')}</script>`
  ];
  return html.replace('</head>','<link rel="stylesheet" href="/assets/plus.css?v=1"><script defer src="/assets/plus.js?v=1"></script></head>').replace('<!-- public metadata -->', () => tags.join('\n'));
}
