import { blog, blogPage } from './blog.mjs';
import { englishPage, englishPages } from './english.mjs';
const origin = 'https://signalstudio.social';
export const pages = new Map([
  ...englishPages,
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
  const english = englishPages.has(path) || entry?.lang === 'en';
  if (entry) html = blogPage(entry);
  else if (english) html = englishPage(path);
  const url = origin + path;
  const image = origin + (path === '/' ? '/assets/mimo-az.jpg' : path === '/en' ? '/assets/mimo-en.jpg' :
    english ? '/assets/english-preview.png' : '/assets/signal-preview.png');
  const website = { '@type': 'WebSite', '@id': origin + '/#website', name: 'Signal Studio', url: origin + '/' };
  const graph = [website, { '@type': 'WebPage', name: title, description, url,
    inLanguage: english ? 'en' : 'az', isPartOf: { '@id': website['@id'] } }];
  if (entry?.data) graph.push({
    '@type':'BlogPosting', headline: entry.title, description, url, image, mainEntityOfPage:url,
    inLanguage:entry.lang, datePublished:'2026-12-20',
    author:{'@type':'Organization', name:'Signal Studio', url:origin+'/'}
  });
  if (entry?.list) graph.push({
    '@type':'Blog', name:entry.title, url, inLanguage:entry.lang,
    blogPost:entry.list.map(p=>({'@type':'BlogPosting',headline:p.title,url:origin+p.path}))
  });
  if (path === '/' || englishPages.has(path)) graph.push({ '@type': 'WebApplication', name: 'Signal Studio',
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
    ...(entry ? [path,entry.alternate].map(p =>
      `<link rel="alternate" hreflang="${blog.get(p).lang}" href="${origin+p}"/>`) : []),
    ...Object.entries({
      'og:type': entry?.data ? 'article' : 'website', 'og:site_name': 'Signal Studio', 'og:locale': english ? 'en_US' : 'az_AZ',
      'og:url': url, 'og:title': title, 'og:description': description,
      'og:image': image, 'og:image:width': '1200', 'og:image:height': '630',
      'og:image:alt': path === '/' ? 'Qulaqlıqlı Mimo və Signal Studio paylaşım planı' :
        path === '/en' ? 'Mimo wearing headphones, with the Signal Studio weekly planning prompt' : english ? 'Signal Studio — Free social media tools' : 'Signal Studio — Bu həftə nə paylaşaq?',
      'twitter:card': 'summary_large_image', 'twitter:title': title,
      'twitter:description': description, 'twitter:image': image
    }).map(([key, value]) => `<meta ${key.startsWith('og:') ? 'property' : 'name'}="${key}" content="${escape(value)}"/>`),
    `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replaceAll('<', '\\u003c')}</script>`
  ];
  return html.replace('<!-- public metadata -->', () => tags.join('\n'));
}
