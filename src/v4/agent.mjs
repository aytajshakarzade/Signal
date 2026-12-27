// Signal Studio 4.0 — Mimo agent tool catalogue and intent detection.
// Intent detection is deliberately rule-based (AZ/EN/RU keywords + explicit
// quick actions from the UI): it is predictable, free, and keeps social data
// out of an extra AI round-trip. Anything that does not match a tool continues
// as a normal Mimo conversation.

export const TOOLS = Object.freeze({
  list_accounts: { id: 'list_accounts', writes: false, ai: false },
  compare_platforms: { id: 'compare_platforms', writes: false, ai: false },
  performance: { id: 'performance', writes: false, ai: false },
  top_content: { id: 'top_content', writes: false, ai: false },
  weak_content: { id: 'weak_content', writes: false, ai: false },
  build_report: { id: 'build_report', writes: false, ai: false },
  generate_idea: { id: 'generate_idea', writes: true, ai: true },     // → save_draft proposal
  write_caption: { id: 'write_caption', writes: true, ai: true },     // → save_draft proposal
  write_script: { id: 'write_script', writes: true, ai: true },       // → save_draft proposal
  content_plan: { id: 'content_plan', writes: true, ai: true },       // → add_to_calendar proposal
  create_campaign: { id: 'create_campaign', writes: true, ai: true }  // → create_campaign proposal
});
export const PLAN_SIZES = { week: 5, month: 12 };

const has = (text, re) => re.test(text);
const PERIOD = text => (has(text, /((^|[\s,.])(ay|aylıq|ayın)(?=$|[\s,.?!]))|month|месяц|месячн/iu) ? 'month' : 'week');

// Order matters: more specific intents first.
const RULES = [
  [/(kampaniya|campaign|кампани)/iu, 'create_campaign'],
  [/((kontent|paylaşım)\s*plan|həftəlik plan|aylıq plan|content plan|weekly plan|monthly plan|контент[- ]?план|план публикаций|план на (неделю|месяц))/iu, 'content_plan'],
  [/(ssenari|script|сценари)/iu, 'write_script'],
  [/(caption|başlıq mətni|mətn yaz|подпис|напиши текст)/iu, 'write_caption'],
  [/(hesabat|report|отч[её]т)/iu, 'build_report'],
  [/(müqayis|compare|сравн)/iu, 'compare_platforms'],
  [/(zəif|ən pis|weak|worst|underperform|слаб|худш)/iu, 'weak_content'],
  [/(ən uğurlu|ən yaxşı|top post|best post|best performing|лучш|самые успешн)/iu, 'top_content'],
  [/(bağlı hesab|hesablarım|connected accounts|my accounts|подключ[её]нн.* аккаунт|мои аккаунты)/iu, 'list_accounts'],
  [/(ideya ver|yeni ideya|idea for|new idea|content idea|идея|идеи)/iu, 'generate_idea']
];

export function detectIntent(message) {
  const text = String(message || '').trim().toLowerCase().replaceAll('i\u0307','i');
  const plain = text.replaceAll('ə','e').replaceAll('ı','i').replaceAll('ş','s').replaceAll('ç','c').replaceAll('ğ','g').replaceAll('ü','u').replaceAll('ö','o');
  const options = { period: /30\s*(gun|day|дн)|ayliq/.test(plain) ? 'month' : PERIOD(text) };
  if (/^(?:bu )?(?:metni|paylasimi|captionu?|kontenti|this (?:caption|post|text)|этот текст).{0,40}(?:analiz|yoxla|redakte|duzelt|tehlil|review|улучш)|(?:review|rewrite|improve|critique|проверь|улучши|разбери).{0,30}(?:caption|text|post|текст|пост)/.test(plain)) return null;
  if (/ne paylasim|ne paylasaq|what (should|can) i post|что опубликовать/.test(plain)&&!/plan|план/.test(plain)) return {tool:'performance',options:{...options,next:true}};
  if (/hesabat|report|отч[её]т/.test(plain)) return { tool:'build_report', options };
  if (/heftelik (kontent )?plan|ayliq (kontent )?plan/.test(plain)) return { tool:'content_plan', options };
  if (/\ber\b|engagement rate|aktivlik faiz|qarsiliqli elaqe faiz|вовлеч[её]нност/i.test(plain)) {
    if (/en asagi|en az|en zeif|lowest|worst|низк|худш/.test(plain)) return {tool:'weak_content',options};
    if (/en yuksek|en cox|en yaxsi|highest|best|top |высок|лучш/.test(plain)) return {tool:'top_content',options};
  }
  const question = /hansi|ne vaxt|ne zaman|en yaxsi|en ugurlu|muqayise|analiz et|best|which|when|compare|лучш|како|когда|сравн/.test(plain);
  if (question && !/hazirla|yaz|generate|write|создай/.test(plain)) {
    const dimension = /hook|giris|начал|хук/.test(plain) ? 'hooks' :
      /ne vaxt|saat|vaxt|gunu|when|time|когда|время/.test(plain) ? 'time' :
      /format|формат|karusel|carousel|reel|рилс/.test(plain) ? 'formats' :
      /movzu|topic|тем[аыу]/.test(plain) ? 'categories' : '';
    if (dimension) return { tool:'performance', options:{...options,dimension} };
  }
  if (/ortaq xususiyyet|mumkun sebeb|common traits|what do.*have in common/.test(plain)) return null;
  if (/en cox|most (view|like|comment|save|share)|больше всего/.test(plain)) return {tool:'top_content', options};
  if (/en ugurlu|en yaxsi|top (post|video)/.test(plain) && !/niye|nece|ortaq|sebeb/.test(plain)) return {tool:'top_content',options};
  if (/en zeif|en az (baxis|beyen|serh)/.test(plain)) return {tool:'weak_content',options};
  if (/statistik|performans|hesabimi analiz|profilimi analiz|ne paylasim|ne paylasaq|what (should|can) i post|my performance|статистик|что опубликовать/.test(plain) && !/plan|yaz|write|создай/.test(plain)) return {tool:'performance',options};
  // Questions about *why* or *how* stay conversational (handled by /mimo/chat).
  if (/^(niyə|necə|why|how|почему|как)(?=$|[\s,?!])/iu.test(text) && !/(plan|ssenari|script|caption|hesabat|report)/iu.test(text)) return null;
  for (const [re, tool] of RULES) if (has(text, re)) return { tool, options };
  return null;
}
