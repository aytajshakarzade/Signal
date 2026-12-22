// Routes shared by the server-rendered tools and guides.
export const languages = ['az', 'en', 'ru'];
export const translated = (lang, az, en, ru) => ({az, en, ru})[lang];
export const blogRoot = lang => lang === 'az' ? '/blog' : '/' + lang + '/blog';
export const appHome = lang => lang === 'en' ? '/en' : lang === 'ru' ? '/?lang=ru' : '/';
export const toolSlugs = {calc:'instagram-engagement-rate-calculator',write:'ai-caption-generator',check:'ai-caption-checker'};
export const toolPath = (lang,key) => '/' + lang + '/' + toolSlugs[key];
export const routesFor = path => Object.fromEntries(languages.map(lang => [lang,path(lang)]));

export function languageLinks(lang, routes) {
  const labels = {az:'Azərbaycan dili',en:'English',ru:'Русский язык'};
  return '<span class="locale-links" role="group" aria-label="' + translated(lang,'Dil','Language','Язык') + '">' +
    languages.map(code => `<a data-locale="${code}" lang="${code}" aria-label="${labels[code]}" href="${routes[code]}"${code===lang?' aria-current="page"':''}>${code.toUpperCase()}</a>`).join('') + '</span>';
}
