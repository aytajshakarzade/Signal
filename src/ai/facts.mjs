// Keep factual clauses intact. An ambiguous rewrite is less useful than the original.
const normalize = s=>s.normalize('NFC').toLowerCase().replace(/i\u0307/g,'i').replace(/\s+/g,' ').trim();
const clauses = s=>normalize(s).split(/[.!?;\n]+(?:\s|$)/).map(s=>s.trim()).filter(Boolean);
const inclusion=/qiymətə daxildir|daxil deyil|is included|are included|not included|includes? (?:the |a )?|входит в|включен|включён|включена|включены/iu;
const places=/(?:^|[^\p{L}])(?:bakı|bakıda|baku|баку|gəncə|gəncədə|ganja|qəbələ|şəki|sumqayıt|london|moskva|moscow|istanbul|tbilisi|şənbə|bazar ertəsi|bazar|çərşənbə axşamı|çərşənbə|cümə axşamı|cümə|sunday|monday|tuesday|wednesday|thursday|friday|saturday|суббот[ау]|воскресенье|понедельник|вторник|сред[ау]|четверг|пятниц[ау])(?=$|[^\p{L}])/giu;
export function preservesFacts(source,copy){
  if(!copy || typeof copy!=='string')return false;
  const labels=s=>[...normalize(s).matchAll(places)].map(m=>m[0].trim().replace(/^[^\p{L}]/u,'')).sort().join('|');
  if(labels(source)!==labels(copy))return false;
  const locked=s=>clauses(s).filter(c=>inclusion.test(c)||/\b(?:january|february|march|april|may|june|july|august|september|october|november|december)\b.*\d|\d+\s+(?:yanvar|fevral|mart|aprel|may|iyun|iyul|avqust|sentyabr|oktyabr|noyabr|dekabr|января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря)/iu.test(c));
  return locked(source).every(c=>normalize(copy).includes(c)) && locked(copy).every(c=>normalize(source).includes(c));
}
