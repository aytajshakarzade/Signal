import {metricSnapshot} from './v3/report-snapshot.mjs';
import {translated} from './locales.mjs';
const DAY=86400000;
export function profileNotes(items,lang){
  const t=(...a)=>translated(lang,...a);
  const rows=items.filter(i=>i.metricAvailability?.views!==false && i.views>0).sort((a,b)=>b.views-a.views);
  const top=rows[0],last=rows.at(-1);
  const title=x=>String(x?.details?.caption||x?.title||'').replace(/https?:\/\/\S+/g,'').trim().slice(0,70);
  const subject=title(top)||title(items[0])||t('Son Reels','Latest Reel','Последний Reels');
  const findings=[];
  if(rows.length>=3&&top.views>last.views){
    findings.push(t('Ən çox baxılan','Most viewed','Больше всего просмотров')+' · '+top.views+' — '+subject);
    findings.push(t('Daha az baxış','Fewer views','Меньше просмотров')+' · '+last.views+' — '+title(last));
    findings.push(t('Bu iki videonun ilk kadrlarını müqayisə et. Zəif videonu nəticədən başlayaraq yenidən sına.','Compare the opening frames. Try showing the result first in the weaker video.','Сравни первые кадры. Попробуй начать менее популярное видео с результата.'));
  }else findings.push(t('Müqayisə üçün ən azı üç fərqli nəticəli video lazımdır.','Need at least three videos with varied results.','Для сравнения нужны минимум три видео с разными результатами.'));
  const withComments=rows.filter(r=>r.metricAvailability?.comments && title(r));
  const question=r=>/^[^.!?]{1,68}\?/.test(title(r));
  const mean=a=>a.reduce((s,r)=>s+r.comments,0)/a.length;
  const a=withComments.filter(question),b=withComments.filter(r=>!question(r));
  if(a.length>=2&&b.length>=2)findings.push(t('Orta şərh sayı · sualla başlayan / digər','Average comments · question / other','В среднем комментариев · с вопросом / другие')+' '+mean(a).toFixed(1)+' / '+mean(b).toFixed(1));
  const formats=new Map();
  for(const row of rows){
    const kind=row.details?.type||row.format;
    if(!kind)continue;
    if(!formats.has(kind))formats.set(kind,[]);
    formats.get(kind).push(row.views);
  }
  const ranked=[...formats].filter(([,v])=>v.length>=2).map(([k,v])=>[k,Math.round(v.reduce((s,x)=>s+x,0)/v.length),v.length]).sort((a,b)=>b[1]-a[1]);
  if(ranked.length>1&&ranked[0][1]>ranked[1][1]){
    findings.push(t('Orta baxış üzrə lider','Highest mean views','Лидер по средним просмотрам')+' · '+ranked[0][0]+' · '+ranked[0][1]+' (n='+ranked[0][2]+')');
  }
  if(rows.length>=3&&title(top)&&title(last)&&title(top)!==title(last)){
    const low=title(last);
    return {findings,ideas:[
      t('Ən çox baxılan videonun davamı. İlk addımı göstər','Follow up on the top video. Show the first step','Продолжи самое популярное видео. Покажи первый шаг')+' — '+subject,
      t('Daha az baxılan videonu yeni girişlə sına. Əvvəl nəticəni göstər','Retest the lower-view video. Show the outcome first','Пересними менее популярное видео. Начни с результата')+' — '+low,
      t('İki mövzunu müqayisə et. İzləyicidən seçim etməsini istə','Compare both topics and ask viewers to choose','Сравни обе темы и предложи выбрать')+' — '+subject+' / '+low
    ]};
  }
  return {findings,ideas:[t('Addım-addım izah','Step-by-step guide','Пошаговый разбор'),t('Əvvəl və sonra','Before and after','До и после'),t('İzləyicinin sualına cavab','Answer a viewer question','Ответ подписчику')].map(x=>x+' — '+subject)};
}
export function digest(rows,lang){
  const t=(...a)=>translated(lang,...a);
  const {platforms,items}=metricSnapshot(rows,{period:'week',exportRows:true});
  if(!items.length)return t('Son 7 gündə paylaşım tapılmadı. Bir paylaşım planlaşdır və nəticələrini əlavə et.','No posts in the past 7 days. Plan a post and add its results.','За 7 дней нет публикаций. Запланируй пост и добавь результаты.');
  return platforms.map(p=>{
    const best=items.filter(i=>i.platform===p.platform && i.engagementRate!=null).sort((a,b)=>b.engagementRate-a.engagementRate)[0];
    return p.platform+' · '+p.posts+t(' paylaşım',' posts',' публикаций')+' · '+p.views+t(' baxış',' views',' просмотров')+'\n'+(best?t('Ən yüksək ER olan mövzunu yeni formatda sına','Test your highest ER topic in another format','Проверь тему с максимальным ER в другом формате')+' — '+best.title+' ('+best.engagementRate+'%)':t('Müqayisə üçün aktivlik göstəricilərini əlavə et.','Add engagement metrics to compare posts.','Добавь метрики вовлечённости для сравнения.'));
  }).join('\n\n');
}
export function learnVoice(text){
  const sentences=text.split(/[.!?\n]+/).filter(x=>x.trim());
  const words=text.trim().split(/\s+/);
  return {sentences:sentences.length,words:Math.round(words.length/Math.max(1,sentences.length)),
    questions:(text.match(/\?/g)||[]).length,emoji:(text.match(/\p{Extended_Pictographic}/gu)||[]).length,
    formal:/\b(?:siz|sizin|sizə|вам|вы)\b|yazın|edin|ваш|вы /iu.test(text)};
}
export function makeJobs({db,persist,send,scan}){
  let busy=false;
  return async function tick(now=Date.now()){
    if(busy)return;
    busy=true;
    try{
      for(const r of db.studioRecords.filter(r=>['weekly','watch'].includes(r.kind)&&r.next<=now)){
        if(!db.studioRecords.includes(r))continue;
        const user=db.users.find(u=>u.id===r.userId);
        if(!user)continue;
        try{
          if(r.kind==='weekly'){
            if(!user.recoveryEmail||user.recoveryEmail!==r.email)continue;
            const rows=db.metrics.filter(x=>x.userId===user.id&&!x.clientId&&x.workspaceId===r.ws);
            const sent=await send(r.email,{subject:'Signal Studio · '+translated(r.lang,'Həftəlik hesabat','Weekly report','Еженедельный отчёт'),text:digest(rows,r.lang)});
            if(!sent.ok)throw Error();
          }else{
            const sample=await scan(user,r.target);
            if(!sample.length)throw Error();
            r.history=[{at:now,views:Math.round(sample.reduce((n,x)=>n+x.views,0)/sample.length),count:sample.length},...r.history].slice(0,12);
          }
          r.failed=false;r.next=now+7*DAY;
        }catch{r.failed=true;r.next=now+DAY;}
        persist();
      }
    }finally{busy=false;}
  };
}
