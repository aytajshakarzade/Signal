// Signal Studio 4.0 — Mimo agent tool catalogue and intent detection.
// Intent detection is deliberately rule-based (AZ/EN/RU keywords + explicit
// quick actions from the UI): it is predictable, free, and keeps social data
// out of an extra AI round-trip. Anything that does not match a tool continues
// as a normal Mimo conversation.

export const TOOLS = Object.freeze({
  list_accounts: { id: 'list_accounts', writes: false, ai: false },
  compare_platforms: { id: 'compare_platforms', writes: false, ai: false },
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
  const text = String(message || '').toLocaleLowerCase('az-AZ');
  // Questions about *why* or *how* stay conversational (handled by /mimo/chat).
  if (/^(niyə|necə|why|how|почему|как)(?=$|[\s,?!])/iu.test(text) && !/(plan|ssenari|script|caption|hesabat|report)/iu.test(text)) return null;
  for (const [re, tool] of RULES) if (has(text, re)) return { tool, options: { period: PERIOD(text) } };
  return null;
}
