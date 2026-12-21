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
const studio = '<a class="action" href="/?lang=en">Open Signal Studio</a>';

function directory(path) {
  return `<section class="directory" id="tools"><h2>${path === '/en' ? 'Free social media tools' : 'Try another tool'}</h2>
    <div class="cards">${tools.map(([url, name, text, label], i) => url === path ? '' :
      `<a class="card" href="${url}"><small>0${i + 1} / ${['Measure','Create','Edit'][i]}</small><h3>${name}</h3><p>${text}</p><b>${label} ↗</b></a>`).join('')}</div></section>`;
}

function home() {
  return `<section class="ss-story" id="home"><div class="ss-stage"><div class="ss-space">
    <div class="ss-visual"><img class="ss-poster" src="/assets/mimo-0.webp" width="1280" height="1024" fetchpriority="high" alt=""><canvas class="ss-art" aria-hidden="true"></canvas></div>
    <div class="ss-captions"><div class="ss-copy"><div class="ss-label"><i></i>Social media studio</div>
    <h1>What should you <em>post next?</em></h1>
    <p>Use last week’s posts to plan the next ones. Mimo, your AI assistant, helps you compare formats, find promising topics and draft a weekly calendar.</p>
    <div class="ss-actions"><a class="ss-start" href="/?lang=en">Open Signal Studio</a><a class="ss-demo" href="#tools">Free tools</a></div></div></div>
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

const field = (key, label, required = false) =>
  `<label>${label}<input type="number" inputmode="numeric" min="${key === 'base' ? 1 : 0}" max="99999999999" step="1" name="${key}" placeholder="0" ${required ? 'required' : ''}></label>`;
function form(path) {
  const generator = path === write;
  const calculator = path === calc;
  const fields = calculator ? `<label>Calculate by<select name="basis"><option>Followers</option><option>Reach</option></select></label>
    ${field('base','Audience size',true)}<div class="two">${field('likes','Likes',true)}${field('comments','Comments',true)}${field('saves','Saves (optional)')}${field('shares','Shares (optional)')}</div>
    <p class="hint">Use totals for one post. Blank optional fields count as zero. Your numbers stay in this browser.</p>` :
    `<label>${generator ? 'What is the post about?' : 'Your English caption'}<textarea name="copy" minlength="8" maxlength="${generator ? 500 : 1200}" required rows="5" placeholder="${generator ? 'A Saturday pottery workshop for beginners in Baku' : 'Paste your draft here…'}"></textarea></label>
    <div class="two"><label>Platform<select name="platform"><option>Instagram</option><option>TikTok</option><option>LinkedIn</option><option>YouTube</option></select></label>
    ${generator ? '<label>Tone<select name="tone"><option>Friendly</option><option>Professional</option><option>Playful</option></select></label>' :
    '<label>Goal<select name="goal"><option value="engagement">Conversation</option><option value="leads">Inquiries</option><option value="awareness">Awareness</option></select></label>'}</div>
    <p class="hint">Use public information only. Your text may be sent to Groq for AI processing. If AI is unavailable, ${generator ? 'you’ll see labeled templates' : 'we’ll use a labeled rule-based check'}.</p>`;
  return `<div class="work"><form method="post" id="tool" data-mode="${calculator ? 'rate' : generator ? 'draft' : 'review'}">
    ${fields}<div class="row"><button class="action" type="submit">${calculator ? 'Calculate rate' : generator ? 'Generate captions' : 'Check caption'} ↗</button>
    <button type="button" id="example">Use example</button></div></form>
    <section class="output" aria-labelledby="results"><small>Output</small><h2 id="results">${calculator ? 'Engagement rate' : generator ? 'Your drafts' : 'Caption review'}</h2>
    <div role="status" id="result" tabindex="-1">Try the example or enter your own ${calculator ? 'numbers' : 'text'} to get started.</div></section></div>`;
}
const guides = {
  [calc]: ['How to calculate engagement rate', 'Add likes, comments, saves and shares. Divide by followers or reach, then multiply by 100. For example, 80 likes + 12 comments + 6 saves + 2 shares = 100 interactions. With 2,000 followers, that’s 5%. With 1,250 accounts reached, the same post scores 8%.', 'Compare posts using the same denominator and interaction types. A person can take several actions, so this rate can exceed 100%. A zero audience has no defined rate.'],
  [write]: ['What makes a good caption brief?', 'Give the reader, the real details and one next step. For example, “Our Saturday pottery class in Baku is for first-time potters. Clay is included. Ask people to message us for the schedule.”', 'Pick the opening that sounds like you. Verify dates, prices and claims before publishing. A useful final edit is to cut any sentence that repeats what the photo already shows.'],
  [check]: ['How to use your caption review', 'Read the first line on its own. “Our new menu is here” gives little detail. “Which should stay on the menu, lemon tart or pistachio cake?” gives readers a clear way to reply.', 'The scores describe writing structure. They cannot predict reach or sales. Try one edit at a time, then compare the post’s actual results with similar posts.']
};
function tool(path) {
  const [, name, text] = tools.find(([url]) => url === path);
  const [title, a, b] = guides[path];
  return `<section class="intro"><small>Free tool · No sign-up</small><h1>${name}</h1><p>${text}</p></section>
    ${form(path)}<section class="guide"><h2>${title}</h2><p>${a}</p><p>${b}</p></section>${directory(path)}`;
}
export function englishPage(path) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <!-- public metadata -->
    <link rel="icon" href="/assets/favicon.svg">
    <link rel="stylesheet" href="/assets/english.css?v=1">
    <link rel="stylesheet" href="/assets/measurement.css?v=1">
    <script defer src="/assets/measurement.js?v=1"></script>
    ${path === '/en' ? '<link href="/assets/experience.css?v=3" rel="stylesheet"><script defer src="/assets/experience.js?v=journey3" data-art="/assets/signal-3d.js?v=3"></script>' : '<script defer src="/assets/tools.js?v=1"></script>'}<link rel="stylesheet" href="/assets/orbit.css?v=1">
<script defer src="/assets/orbit.js?v=1"></script>
</head>
    <body${path === '/en' ? ' class="ss-english"' : ''}><header>${brand}<nav><a href="/en/blog">Blog</a><a href="/en#tools">Free tools</a><a href="/?lang=az" lang="az" aria-label="Azərbaycan dili">AZ</a>${studio}</nav></header>
    <main>${path === '/en' ? home() : tool(path)}</main>
    <footer>${brand}<button data-ga-settings>Google Analytics</button>${studio}</footer>
    <aside id="ga-choice" hidden aria-label="Google Analytics"><strong>Google Analytics</strong><p></p><button value="no"></button><button value="yes"></button></aside>
    </body></html>`;
}
