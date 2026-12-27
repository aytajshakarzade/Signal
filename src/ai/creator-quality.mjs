// Validate the generated prose separately from quoted source text.
export function matchesLanguage(text,lang){
  const prose=text.replace(/https?:\/\/\S+|[@#]\S+/gu,' ');
  if(lang==='ru')return /[а-яё]{3}/iu.test(prose);
  if(/[а-яё]{3}/iu.test(prose))return false;
  if(lang==='en')return !/[əƏıİğĞşŞ]/u.test(prose);
  return /[əƏıİğĞşŞçÇüÜöÖ]/u.test(prose) && !/\b(the|your|this|should|instead|consider|with|which|caption is|you can)\b/i.test(prose);
}

const coverTips={
  readability:[
    'Şəkli telefon ekranında kiçilt. Başlıq bir baxışda oxunmursa, şrifti böyüt.',
    'Preview the thumbnail on a phone. Enlarge the title if it is hard to read.',
    'Проверь миниатюру на телефоне. Если заголовок трудно прочесть, увеличь шрифт.'
  ],
  contrast:[
    'Əsas detalı fondan ayırmaq üçün kontrastı artırıb hər iki variantı müqayisə et.',
    'Compare the original with a higher-contrast version to check subject separation.',
    'Сравни оригинал с более контрастной версией, чтобы проверить видимость главного объекта.'
  ],
  crop:[
    'Lentdə kəsilmə riskini yoxlamaq üçün əsas detalı mərkəzə yaxınlaşdır və önizləməyə bax.',
    'Preview the feed crop with the key detail closer to the centre.',
    'Сдвинь главный элемент к центру и проверь обрезку в ленте.'
  ],
  focus:[
    'Şəkli kiçildəndə ilk hansı detal görünür? Diqqəti bir əsas elementə yönəlt.',
    'Check what stands out at thumbnail size. Give one element visual priority.',
    'Проверь, что видно первым на миниатюре. Выдели один главный элемент.'
  ],
  controls:[
    'Reels düymələrinin əsas detalı örtməməsi üçün sağ və aşağı kənarlarda boşluq saxla.',
    'Leave space on the right and bottom for Reel controls.',
    'Оставь справа и снизу место для кнопок Reels.'
  ]
};
export function coverAdvice(keys,lang){
  if(!Array.isArray(keys))return [];
  const index={az:0,en:1,ru:2}[lang]??0;
  return [...new Set(keys)].filter(k=>typeof k==='string' && Object.hasOwn(coverTips,k))
    .slice(0,3).map(k=>coverTips[k][index]);
}

export function assembleSeries(topic,leads,generated,lang,valid){
  const body=topic.trim();
  const seen=new Set();
  let used=0;
  const items=leads.map((fallback,i)=>{
    const raw=generated?.[i];
    const line=typeof raw==='string'?raw.replace(/\\n/g,'\n').trim():'';
    const id=line.toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
    const accept=line.length>=8 && line.length<=260 && !seen.has(id) &&
      !line.includes(body) && matchesLanguage(line,lang) && valid(body+'\n\n'+line);
    if(accept){seen.add(id);used++;}
    const lead=accept?line:fallback;
    return i%2 ? body+'\n\n'+lead : lead+'\n\n'+body;
  });
  return {items,used};
}
