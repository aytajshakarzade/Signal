import {languages,translated,toolPath,toolSlugs,appHome,blogRoot,routesFor,languageLinks} from './locales.mjs';
const calc = '/en/instagram-engagement-rate-calculator';
const write = '/en/ai-caption-generator';
const check = '/en/ai-caption-checker';
export const englishPages = new Map([
  ['/en', ['Signal Studio | AI Social Media Analytics & Content Planning',
    'Turn your post performance into a weekly content plan with Mimo. Try free tools for Instagram engagement, caption writing and editing without signing up.']],
  [calc, ['Free Instagram Engagement Rate Calculator | Signal Studio',
    'Calculate engagement by followers or reach for one Instagram post. See how likes, comments, saves and shares change your rate, with a worked example.']],
  [write, ['Free AI Caption Generator for Social Media | Signal Studio',
    'Turn a brief into three English captions for Instagram, TikTok, LinkedIn or YouTube. Pick a tone, compare openings and copy your favorite without an account.']],
  [check, ['Free AI Caption Checker | Signal Studio',
    'Check your social media caption for a clear opening, readability and call to action. Get practical editing suggestions for your next post without signing up.']]
]);

const tools = [
  [calc, 'Instagram Engagement Rate Calculator', 'Compare interactions with your follower count or the people a post reached.', 'Calculate a rate'],
  [write, 'AI Caption Generator', 'Start with a topic and get three drafts with different opening lines.', 'Write a caption'],
  [check, 'AI Caption Checker', 'Check the opening, readability and call to action before you publish.', 'Review a draft']
];
const brand = '<a class="brand" href="/en"><img src="/assets/favicon.svg" width="35" height="35" alt="">signal<span>/</span>studio</a>';

function directory(path,lang='en') {
  const t = (...values) => translated(lang,...values);
  return `<section class="directory" id="tools"><h2>${path === '/en' ? 'Free social media tools' : t('Başqa aləti sına','Try another tool','Другие инструменты')}</h2>
    <div class="cards">${toolCards(lang).map(([url, name, text, label], i) => url === path ? '' :
      `<a class="card" href="${url}"><small>0${i + 1} / ${t(['Ölç','Yarat','Redaktə et'],['Measure','Create','Edit'],['Измерить','Создать','Изменить'])[i]}</small><h3>${name}</h3><p>${text}</p><b>${label} ↗</b></a>`).join('')}</div></section>`;
}

function home() {
  return `<section class="ss-story" id="home"><div class="ss-stage"><div class="ss-space">
    <div class="ss-visual"><img class="ss-poster" src="/assets/mimo-0.webp" width="1280" height="1024" fetchpriority="high" alt=""><canvas class="ss-art" aria-hidden="true"></canvas></div>
    <div class="ss-captions"><div class="ss-copy"><div class="ss-label"><i></i>Social media studio</div>
    <h1>What should you <em>post next?</em></h1>
    <p>Analyze your public profile with Mimo and turn your strongest posts into a weekly plan.</p>
    <div class="ss-actions"><a class="ss-start" href="/?lang=en&amp;auth=register">Start free ↗</a><a class="ss-demo" href="#demo"><i></i>View demo</a></div></div></div>
    </div></div></section>
    <section class="hero" id="demo"><div><small>Social media analytics &amp; planning</small><h2>See what your audience saves</h2>
    <p>Compare the results of two formats. Mimo uses those differences to suggest a new post for your calendar.</p></div>
    <aside class="sample"><small>Sample week · Instagram</small><h2>Which format earned more saves?</h2>
    <p>Average saves per post</p>
    <div class="bar">Carousels <b>24</b></div><div class="bar short">Reels <b>9</b></div>
    <p class="note"><strong>Mimo’s suggestion</strong><br>Turn your best Reel into a step-by-step carousel. Compare saves per 100 people reached after seven days.</p></aside></section>
    ${directory('/en')}
    <section class="guide"><h2>From analytics to a weekly plan</h2>
    <p><strong>Choose a goal.</strong> For a tutorial series, start with saves. For a discussion, look at comments. Compare posts from the same account over the same time window.</p>
    <p><strong>Give Mimo the context.</strong> Import your metrics or analyze a supported public profile. Ask which topics worked, then check the source posts before repeating a format.</p>
    <p><strong>Schedule a small experiment.</strong> Add the draft to your calendar. Change one thing, such as the opening line, and compare results after a week.</p></section>`;
}

const guides = {
  [calc]: ['How to calculate engagement rate', 'Add likes, comments, saves and shares. Divide by followers or reach, then multiply by 100. For example, 80 likes + 12 comments + 6 saves + 2 shares = 100 interactions. With 2,000 followers, that’s 5%. With 1,250 accounts reached, the same post scores 8%.', 'Compare posts using the same denominator and interaction types. A person can take several actions, so this rate can exceed 100%. A zero audience has no defined rate.'],
  [write]: ['What makes a good caption brief?', 'Give the reader, the real details and one next step. For example, “Our Saturday pottery class in Baku is for first-time potters. Clay is included. Ask people to message us for the schedule.”', 'Pick the opening that sounds like you. Verify dates, prices and claims before publishing. A useful final edit is to cut any sentence that repeats what the photo already shows.'],
  [check]: ['How to use your caption review', 'Read the first line on its own. “Our new menu is here” gives little detail. “Which should stay on the menu, lemon tart or pistachio cake?” gives readers a clear way to reply.', 'The scores describe writing structure. They cannot predict reach or sales. Try one edit at a time, then compare the post’s actual results with similar posts.']
};
const localizedTools = {
  az: [
    ['Instagram aktivlik kalkulyatoru','Bir paylaşımın aktivlik faizini izləyici sayına və ya əhatəyə görə hesabla.','Aktivliyi hesabla',
      'Aktivlik faizi necə hesablanır?',
      'Bəyənmə, şərh, yadda saxlama və paylaşma saylarını topla. Cəmi izləyici sayına və ya əhatəyə böl, sonra 100-ə vur. Məsələn, 80 bəyənmə, 12 şərh, 6 yadda saxlama və 2 paylaşma birlikdə 100 qarşılıqlı əlaqədir. 2 000 izləyiciyə görə nəticə 5%, 1 250 hesablıq əhatəyə görə isə 8% olur.',
      'Müqayisədə eyni göstəriciləri və eyni hesablama üsulunu seç. Bir nəfər bir neçə hərəkət edə bildiyindən nəticə 100%-i keçə bilər. Sıfıra bölmək mümkün deyil.'],
    ['AI ilə paylaşım mətni yarat','Mövzunu yaz və fərqli girişlərlə üç hazır mətn al.','Mətn yarat',
      'AI üçün tapşırığı necə yazmalı?',
      'Auditoriyanı, dəqiq məlumatları və gözlədiyin addımı qeyd et. Məsələn, “Şənbə günü Bakıda yeni başlayanlar üçün keramika dərsi keçiririk. Gil qiymətə daxildir. Dərsin saatını öyrənmək üçün bizə yazmağı təklif et.”',
      'Üslubuna uyğun girişi seç. Tarixləri, qiymətləri və faktları yoxla. Şəkildə görünənləri təkrarlayan cümlələri ixtisar et.'],
    ['AI ilə paylaşım mətnini yoxla','İlk cümləni, oxunaqlılığı və çağırışı yayımdan əvvəl yoxla.','Mətni yoxla',
      'Rəydən necə istifadə etməli?',
      'İlk cümləni ayrıca oxu. “Yeni menyumuz hazırdır” oxucuya az məlumat verir. “Menyuda limonlu tart qalsın, yoxsa püstəli tort?” sualı isə cavab verməyi asanlaşdırır.',
      'Bal mətnin quruluşunu qiymətləndirir. Əhatəni və satışı proqnozlaşdırmır. Hər dəfə bir şeyi dəyiş və nəticəni oxşar paylaşımlarla müqayisə et.']
  ],
  ru: [
    ['Калькулятор вовлечённости Instagram','Рассчитай вовлечённость по числу подписчиков или охвату публикации.','Рассчитать',
      'Как рассчитать вовлечённость',
      'Сложи лайки, комментарии, сохранения и репосты. Раздели сумму на число подписчиков или охват и умножь на 100. Например, 80 лайков, 12 комментариев, 6 сохранений и 2 репоста дают 100 взаимодействий. При 2 000 подписчиках результат равен 5%, а при охвате 1 250 аккаунтов — 8%.',
      'Используй одинаковую основу и виды взаимодействий. Один человек может совершить несколько действий, поэтому результат может превысить 100%. При нулевом знаменателе показатель не определён.'],
    ['Генератор текстов с ИИ','Укажи тему и получи три варианта текста с разными вступлениями.','Создать текст',
      'Как составить задание для ИИ',
      'Опиши аудиторию, укажи факты и одно действие. Например, «В субботу в Баку пройдёт урок керамики для новичков. Глина включена в стоимость. Предложи написать нам, чтобы узнать время».',
      'Выбери вступление в своём стиле. Проверь даты, цены и факты. Сократи фразы, которые повторяют то, что видно на фото.'],
    ['Проверка текста с ИИ','Проверь начало, читаемость и призыв к действию перед публикацией.','Проверить текст',
      'Как применить рекомендации',
      'Прочитай первую фразу отдельно. «Наше новое меню готово» даёт мало информации. «Что оставить в меню, лимонный тарт или фисташковый торт?» помогает читателям ответить.',
      'Оценки отражают структуру текста. Они не предсказывают охват или продажи. Меняй по одной детали и сравнивай результаты с похожими публикациями.']
  ]
};
const keys = Object.keys(toolSlugs);
function toolCards(lang) {
  return lang === 'en' ? tools : localizedTools[lang].map((row,i) => [toolPath(lang,keys[i]),...row]);
}
export const toolPages = new Map();
for (const lang of languages) {
  toolCards(lang).forEach(([path,name,text,action,...guide],i) => {
    const key = keys[i];
    toolPages.set(path,{lang,key,name,text,action,guide:guides[path] || guide,
      meta:englishPages.get(path) || [name+' | Signal Studio',text],
      routes:routesFor(code => toolPath(code,key))});
  });
}
function form({lang,key,action}) {
  const t = (...parts) => translated(lang,...parts);
  const generator = key === 'write', calculator = key === 'calc';
  const field = (key,label,required=false) => `<label>${label}<input type="number" inputmode="numeric" min="${key==='base'?1:0}" max="99999999999" step="1" name="${key}" placeholder="0" ${required?'required':''}></label>`;
  const select = (name,label,values,labels) => `<label>${label}<select name="${name}">${values.map((v,i)=>`<option value="${v}">${labels?.[i]||v}</option>`).join('')}</select></label>`;
  const fields = calculator ? `
    ${select('basis',t('Hesablama əsası','Calculate by','Основа расчёта'),['Followers','Reach'],t(['İzləyicilər','Əhatə'],null,['Подписчики','Охват']))}
    ${field('base',t('Auditoriya sayı','Audience size','Размер аудитории'),true)}
    <div class="two">${field('likes',t('Bəyənmələr','Likes','Лайки'),true)}${field('comments',t('Şərhlər','Comments','Комментарии'),true)}
    ${field('saves',t('Yadda saxlamalar (istəyə bağlı)','Saves (optional)','Сохранения (по желанию)'))}
    ${field('shares',t('Paylaşmalar (istəyə bağlı)','Shares (optional)','Репосты (по желанию)'))}</div>
    <p class="hint">${t('Bir paylaşımın göstəricilərini yaz. Boş saxlanan əlavə xanalar sıfır sayılır. Rəqəmlərin brauzerdə qalır.','Use totals for one post. Blank optional fields count as zero. Your numbers stay in this browser.','Введи данные одной публикации. Пустые необязательные поля считаются нулевыми. Данные останутся в браузере.')}</p>` : `
    <label>${generator?t('Paylaşımın mövzusu nədir?','What is the post about?','О чём публикация?'):t('Paylaşım mətnin','Your caption','Текст публикации')}
    <textarea name="copy" minlength="8" maxlength="${generator?500:1200}" required rows="5" placeholder="${generator?t('Bakıda yeni başlayanlar üçün şənbə keramika dərsi','A Saturday pottery workshop for beginners in Baku','Субботний урок керамики для новичков в Баку'):t('Mətnini bura yaz…','Paste your draft here…','Вставь текст сюда…')}"></textarea></label>
    <div class="two">${select('platform',t('Platforma','Platform','Платформа'),['Instagram','TikTok','LinkedIn','YouTube'])}
    ${generator?select('tone',t('Üslub','Tone','Стиль'),['Friendly','Professional','Playful'],t(['Səmimi','Peşəkar','Əyləncəli'],null,['Дружелюбный','Деловой','Игривый'])):
      select('goal',t('Məqsəd','Goal','Цель'),['engagement','reach','leads','clicks','awareness'],t(['Ünsiyyət','Əhatə','Müraciətlər','Kliklər','Tanınma'],['Conversation','Reach','Inquiries','Clicks','Awareness'],['Общение','Охват','Заявки','Клики','Узнаваемость']))}</div>
    <p class="hint">${t('Yalnız açıq məlumatları yaz. Mətnin emal üçün Groq xidmətinə göndərilə bilər.','Use public information only. Your text may be sent to Groq for AI processing.','Используй только открытые данные. Текст может быть отправлен в Groq для обработки.')}
    ${generator?t('AI işləmədikdə nümunə şablonlar göstərilir.','If AI is unavailable, you’ll see labeled templates.','Если ИИ недоступен, появятся шаблоны.'):t('AI işləmədikdə mətn qaydalarla yoxlanılır.','If AI is unavailable, we’ll use a rule-based check.','Если ИИ недоступен, проверка пройдёт по правилам.')}</p>`;
  return `<div class="work"><form method="post" id="tool" data-mode="${calculator?'rate':generator?'draft':'review'}">
    ${fields}<div class="row"><button class="action" type="submit">${action} ↗</button>
    <button type="button" id="example">${t('Nümunəni sına','Use example','Взять пример')}</button></div></form>
    <section class="output" aria-labelledby="results"><small>${t('Nəticə','Output','Результат')}</small>
    <h2 id="results">${calculator?t('Aktivlik faizi','Engagement rate','Вовлечённость'):generator?t('Qaralamaların','Your drafts','Черновики'):t('Mətn auditi','Caption review','Проверка текста')}</h2>
    <div role="status" id="result" tabindex="-1">${t('Nümunəni sına və ya öz məlumatlarını daxil et.','Try the example or enter your own data to get started.','Используй пример или введи свои данные.')}</div></section></div>`;
}
function tool(path) {
  const item = toolPages.get(path);
  const {name,text,guide:[title,a,b],lang} = item;
  return `<section class="intro"><small>${translated(lang,'Pulsuz alət · Qeydiyyatsız','Free tool · No sign-up','Бесплатно · Без регистрации')}</small><h1>${name}</h1><p>${text}</p></section>
    ${form(item)}<section class="guide"><h2>${title}</h2><p>${a}</p><p>${b}</p></section>${directory(path,lang)}`;
}
export function englishPage(path) {
  const item = toolPages.get(path);
  const lang = item?.lang || 'en';
  const t = (...words) => translated(lang,...words);
  const root = appHome(lang);
  const logo = brand.replace('href="/en"','href="'+root+'"');
  const studioLink = path==='/en' ? `<a href="/?lang=en&amp;auth=login">Log in</a><a class="action" href="/?lang=en&amp;auth=register">Start free</a>` : `<a class="action" href="/?lang=${lang}">${t('Studiyaya keç','Open Signal Studio','Открыть студию')}</a>`;
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <!-- public metadata -->
    <link rel="icon" href="/assets/favicon.svg">
    <link rel="stylesheet" href="/assets/english.css?v=1">
    <link rel="stylesheet" href="/assets/measurement.css?v=1">
    <script defer src="/assets/languages.js?v=2"></script>
    <script defer src="/assets/measurement.js?v=1"></script>
    ${path === '/en' ? '<link href="/assets/experience.css?v=3" rel="stylesheet"><script defer src="/assets/experience.js?v=journey3" data-art="/assets/signal-3d.js?v=3"></script>' : '<link href="/assets/review.css?v=1" rel="stylesheet"><script defer src="/assets/review.js?v=1"></script><script defer src="/assets/tools.js?v=1"></script>'}<link rel="stylesheet" href="/assets/orbit.css?v=1">
    <script defer src="/assets/orbit.js?v=1"></script>
    </head>
    <body data-localized-page${path === '/en' ? ' class="ss-english"' : ''}><header>${logo}<nav><a href="${blogRoot(lang)}">${t('Bloq','Blog','Блог')}</a><a href="${root}#tools">${t('Pulsuz alətlər','Free tools','Инструменты')}</a>${languageLinks(lang,item?.routes || {az:'/?lang=az',en:'/en',ru:'/?lang=ru'})}${studioLink}</nav></header>
    <main>${item ? tool(path) : home()}</main>
    <footer>${logo}<button data-ga-settings>Google Analytics</button>${studioLink}</footer>
    <aside id="ga-choice" hidden aria-label="Google Analytics"><strong>Google Analytics</strong><p></p><button value="no"></button><button value="yes"></button></aside>
    </body></html>`;
}
