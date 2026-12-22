/* Landing-only orchestration. The analyzer and signed-in workspace stay independent. */
(() => {
  const root=document.documentElement;
  const story=document.querySelector('.ss-story');
  if(!story || (root.dataset.publicPage && root.dataset.publicPage!=='home'))return;
  const path=document.currentScript.dataset.art;
  story.dataset.shot='0';
  const enPage=document.body.classList.contains('ss-english');
  const select=s=>story.querySelector(s);
  const stage=select('.ss-stage'), surface=select('.ss-visual'), art=select('.ss-art');
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const copy={
    studio:['Sosial media studiyası','Social media studio','Студия соцсетей'],
    week:['Bu həftə','This week,','Что публикуем'],
    share:['nə paylaşaq?','what’s next?','на неделе?'],
    intro:['Paylaşımlarının nəticələrinə bax, Mimo ilə növbəti ideyanı seç və kontent təqvimində yerini ayır.','See how your posts performed, choose a new idea with Mimo and add it to your content calendar.','Оцени результаты публикаций, выбери новую идею вместе с Mimo и добавь её в контент-план.'],
    start:['Pulsuz başla','Start free','Начать бесплатно'],
    demo:['Demoya bax','View demo','Смотреть демо'],
    preview:['İnteraktiv demo','Interactive demo','Интерактивное демо'],
    demoTitle:['Mimo nə görür?','What does Mimo see?','Что видит Mimo?'],
    demoBody:['Nümunə hesabın nəticələrini araşdır. Mimo-nun təklif etdiyi mövzuya və həftəlik plana bax.','Explore a sample account. Compare post performance, review Mimo’s idea and open the weekly plan.','Изучи результаты на примере аккаунта. Посмотри на идею Mimo и план публикаций на неделю.'],
    tools:['Pulsuz alətlər','Explore free tools','Бесплатные инструменты'],
    audit:['Mətnini sına','Check your caption','Проверить текст'],
    analysis:['Mimo AI · Analitika','Mimo AI · Analytics','Mimo AI · Аналитика'],
    what:['Ən çox nə','What gets','Что чаще'],
    saved:['yadda qalır?','saved?','сохраняют?'],
    analytics:['Hansı videoya daha çox şərh gəldi? Hansı paylaşımı yadda saxladılar? Mimo nəticələri müqayisə edib növbəti mövzunu təklif edir.','Which video started a conversation? Which posts did people save? Mimo compares the results and suggests a topic to try.','Какие видео чаще комментируют, а какие посты сохраняют? Mimo сравнит результаты и предложит тему для новой публикации.'],
    see:['Nəticələrə bax','See sample results','Пример анализа'],
    calendar:['Kontent təqvimi','Content calendar','Календарь контента'],
    plan:['Bir ideyadan','One idea.','Из идеи'],
    schedule:['həftəlik plana.','A week of posts.','в план недели.'],
    planning:['Mövzunu seç, mətnini Mimo ilə hazırla və paylaşım vaxtını təyin et. Həftəlik təqvimdə hər platforma üçün planın bir yerdədir.','Choose a topic, draft the caption with Mimo and pick a time to share. See the week across your platforms in one calendar.','Выбери тему, подготовь текст с Mimo и назначь время публикации. В одном календаре видны планы для всех твоих соцсетей.'],
    openPlan:['Plana bax','Explore the plan','Посмотреть план'],
    next:['Aşağı sürüşdür','Scroll to explore','Листай вниз'],
    pause:['Hərəkəti dayandır','Pause motion','Остановить движение'],
    play:['Hərəkəti başlat','Play motion','Включить движение'],
    audio:['Səs effektləri','Sound effects','Звуковые эффекты'],
    spin:['Fırlat','Drag to spin','Вращать'],
    title:['3D təqdimat','3D tour','3D-презентация']
  };
  const word=k=>copy[k][({az:0,en:1,ru:2})[root.lang]||0];
  const icon=d=>'<svg aria-hidden="true" viewBox="0 0 22 22"><path d="'+d+'"/></svg>';
  const arrow=icon('M4 11h14M12 5l6 6-6 6');
  // Short headings stay readable during camera moves. Extra details are explorable in place.
  const chapters=[
    ['home','studio','week','share',''],
    ['platforms','profiles','one','place','sources'],
    ['demo','analysis','what','saved','compare'],
    ['tools','tools','before','publish','check'],
  ];
  const last=chapters.length-1;
  const words={
    login:['Daxil ol','Log in','Войти'],register:['Pulsuz başla','Start free','Начать бесплатно'],
    'Content Studio':['Kontent studiyası','Content Studio','Студия контента'],
    FAQ:['Suallar','FAQ','Вопросы'],
    profiles:['Profil analizi','Profile analysis','Анализ профиля'],
    one:['5 platforma.','5 platforms.','5 платформ.'],
    place:['Bir studiya.','One studio.','Одна студия.'],
    sources:['Instagram, TikTok, YouTube, Facebook və LinkedIn açıq profillərini analiz et.','Analyze public profiles on Instagram, TikTok, YouTube, Facebook and LinkedIn.','Изучай открытые профили Instagram, TikTok, YouTube, Facebook и LinkedIn.'],
    compare:['Həftələr üzrə baxışları, şərhləri və yadda saxlanmaları müqayisə et.','Compare weekly views, comments and saves for each channel.','Сравнивай просмотры, комментарии и сохранения по неделям.'],
    ask:['Mimo ilə','Meet','Знакомься,'],mimo:['tanış ol.','Mimo.','Мимо.'],
    brief:['Gündəlik xülasəni oxu. Mimo nəticələrinə və brend üslubuna uyğun mövzular təklif edir.','Read your daily brief. Mimo suggests ideas based on your results and brand voice.','Читай ежедневную сводку. Мимо предложит темы с учётом статистики и стиля бренда.'],
    idea:['İdeyadan','From idea','От идеи'],video:['videoya.','to video.','до видео.'],
    script:['Reels ssenarisi, paylaşım mətni və etiketlər hazırla. Videonun ilk saniyələrini yoxla.','Draft a Reel, write the caption, add hashtags and review the opening seconds.','Подготовь сценарий Reels, подпись и хештеги. Проверь начало ролика.'],
    agenda:['Qaralamaları günlərə böl, vaxtı seç və paylaşım planını ixrac et.','Schedule drafts by day, pick a time and export your content plan.','Распредели черновики по дням, выбери время и экспортируй план.'],
    teams:['Komanda və agentliklər','Teams and agencies','Команды и агентства'],
    together:['Hər brendin','Every brand','У бренда'],brand:['öz səsi.','has a voice.','свой голос.'],
    clients:['Tək və ya komanda ilə işlə. Hər müştərinin brend kitabçası və hesabatı ayrı qalsın.','Work solo or assign team roles. Keep each client’s brand guide and reports separate.','Работай один или с командой. У каждого клиента свои отчёты и брендбук.'],
    before:['Paylaşmadan','Before you','Перед'],publish:['əvvəl.','publish.','публикацией.'],
    check:['Mətnini yoxla, yeni variant yarat və aktivlik faizini hesabla.','Review a caption, generate alternatives or calculate engagement.','Проверь текст, создай варианты или рассчитай вовлечённость.'],
    plans:['Qiymətlər','Pricing','Тарифы'],choose:['Planını','Pick your','Выбери'],level:['seç.','plan.','тариф.'],
    common:['Tez-tez verilən','Common','Частые'],questions:['suallar.','questions.','вопросы.'],
    first:['Sənin','Your','Твоя'],second:['studiyan.','studio.','студия.'],
    access:['Studiyaya keç','Enter studio','В студию'],again:['Əvvələ qayıt','Back to start','К началу'],
    free:['Pulsuz','Free','Бесплатно'],try:['Mətn auditi','Caption review','Проверка текста'],
    generate:['Mətn yarat','Generate','Создать'],rate:['ER hesabla','Calculate ER','Расчёт ER'],
    answers:['Cavab','Answer','Ответ'],
    price0:['Gündə 10 AI sorğusu · Kontent Lab, qaralamalar, hesabatlar və CSV idxalı.','10 AI requests a day · Content Lab, drafts, reports and CSV import.','10 запросов в день · Лаборатория, черновики, отчёты и импорт CSV.'],
    price1:['Ayda $9 · Gündə 100 AI sorğusu, video analizi və platformalardan kontent idxalı.','$9/month · 100 AI requests daily, video analysis and content imports.','$9 в месяц · 100 запросов в день, анализ видео и импорт контента.'],
    price2:['Ayda $19 · Gündə 400 AI sorğusu, komanda, biznes profilləri və agentlik iş məkanı.','$19/month · 400 AI requests daily, team access, business profiles and agency tools.','$19 в месяц · 400 запросов в день, команда, бизнес-профили и агентство.'],
    close:['Bağla','Close','Закрыть'],
    close:['Bağla','Close','Закрыть'],
    trial:['Profili sına','Try a profile','Проверить профиль'],
    analyze:['Təhlil et','Analyze','Анализ'],
    handle:['Instagram istifadəçi adı','Instagram handle','Имя в Instagram'],
    trialHint:['Gündə 1 sınaq · 5 açıq Reels videosunadək. Məlumat Apify vasitəsilə alınır.','One daily trial · up to 5 public Reels via Apify.','Одна проверка в день · до 5 открытых Reels через Apify.'],
    wait:['Reels yoxlanılır…','Checking Reels…','Проверяем Reels…'],
    stats:['Hər video üzrə orta göstərici','Average per video','В среднем за видео'],
    views:['Baxış','Views','Просмотры'],likes:['Bəyənmə','Likes','Отметки «Нравится»'],comments:['Şərh','Comments','Комментарии'],
    failed:['Sorğu alınmadı. Yenidən sına.','Could not load. Please retry.','Не удалось загрузить. Попробуйте ещё раз.'],
    newIdea:['Ssenarini aç','View script','Открыть сценарий'],
    sampleScript:['İlk 10 saniyədə CV-də nəyə baxırlar? Vakansiyaya uyğun bir nəticəni ilk sətrə yaz. Sonra həmin nəticəni necə əldə etdiyini göstər.','What stands out on a CV in ten seconds? Open with one relevant result. Then show how you achieved it.','Что заметят в резюме за десять секунд? Начните с результата, затем покажите, как его добились.'],
    addPlan:['Nümunə plana əlavə et','Add to sample plan','В пример плана'],
    added:['Plana əlavə edildi ✓','Added to plan ✓','Добавлено ✓'],
    planItem:['Cümə axşamı · Reels · CV-də ilk 10 saniyə','Thursday · Reels · The first ten seconds of your CV','Четверг · Reels · Первые десять секунд резюме'],
  };
  Object.assign(copy,words);
  const keyText=k=>copy[k]?word(k):k;
  const colors=['#e3d8ff','#b6f7ea','#30185d','#c7eaff'];
  const poses=[0,1,2,7];
  const dark=[2];
  const poster=i=>'/assets/'+({0:'mimo-0',2:'mimo-1',5:'mimo-2'}[poses[i]]||'stop-'+poses[i])+'.webp';
  root.classList.add('tour-only','journey');
  story.style.setProperty('--count',chapters.length);
  const wrap=select('.ss-captions');
  const original=select('.ss-copy');
  const main=story.parentElement;
  const originalIntro=original.querySelector('p');
  copy.intro=['Mimo ilə profilini təhlil et, uğurlu paylaşımlarını tap və həftəlik kontent planı hazırla.','Analyze your public profile with Mimo and turn your strongest posts into a weekly plan.','Мимо поможет найти удачные публикации и составить контент-план на неделю.'];
  originalIntro.dataset.copy='intro';
  const label=k=>'<span data-copy="'+k+'"></span>';
  for(const [index,[id,tag,a,b,desc]] of chapters.entries()){
    if(!index)continue;
    const el=document.createElement('div');
    el.className='ss-copy journey-'+id;
    el.dataset.noTranslate='';
    el.inert=true;
    el.innerHTML='<div class="ss-label"><i></i>'+label(tag)+'</div><h2>'+label(a)+' <em>'+label(b)+'</em></h2>'+(desc?'<p>'+label(desc)+'</p>':'');
    wrap.append(el);
  }
  const profile=document.createElement('form');
  profile.className='trial';
  profile.innerHTML='<label><span class="trial-label" data-copy="handle"></span><input type="text" maxlength="160" required autocapitalize="none" spellcheck="false" autocomplete="off" placeholder="Instagram · @username"></label><button type="submit">'+label('analyze')+' ↗</button>';
  original.append(profile);
  const pop=document.createElement('dialog');
  pop.className='journey-demo-window trial-window';
  pop.setAttribute('data-no-translate','');
  pop.innerHTML='<form method="dialog"><button type="submit" data-close>×</button></form><h2>Instagram · Reels</h2><p data-copy="trialHint"></p><div role="status"></div><div class="trial-links"><button type="button" data-open-demo data-copy="demo"></button></div>';
  main.append(pop);
  const result=pop.querySelector('[role=status]');
  let pending=false;
  profile.onsubmit=async e=>{
    e.preventDefault();
    if (pending) return;
    const target=profile.querySelector('input').value.trim();
    if (!target) {profile.querySelector('input').focus();return;}
    pending=true;
    const submit=profile.querySelector('button');
    submit.disabled=true;
    result.textContent=word('wait');
    pop.showModal();
    try {
      const response=await fetch('/api/instagram-preview',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({target,language:root.lang})});
      const data=await response.json();
      if(!response.ok || !data.ok){result.textContent=data.message||word('failed');return;}
      const title=document.createElement('strong');
      title.textContent='@'+data.target+' · '+data.count+' Reels';
      const caption=document.createElement('p');
      caption.textContent=word('stats');
      result.replaceChildren(title,caption);
      for(const k of ['views','likes','comments']){
        const line=document.createElement('div');
        const value=data.stats[k];
        line.textContent=word(k)+' · '+(value.count?value.mean.toLocaleString(root.lang)+' (n='+value.count+')':'—');
        result.append(line);
      }
    }catch{result.textContent=word('failed');}
    finally{pending=false;submit.disabled=false;}
  };
  const register=original.querySelector('.ss-start').cloneNode(true);
  register.removeAttribute('id');
  pop.querySelector('.trial-links').append(register);
  pop.onclick=e=>{if(e.target===pop || e.target.closest('.ss-start'))pop.close();};
  pop.onclose=()=>wake();
  const append=(selector,html)=>select(selector).insertAdjacentHTML('beforeend','<div class="journey-options">'+html+'</div>');
  append('.journey-tools',[['try',enPage?'/en/ai-caption-checker':'/predictor'],['generate','/en/ai-caption-generator'],['rate','/en/instagram-engagement-rate-calculator']].map(([k,href])=>'<a href="'+href+'">'+label(k)+' ↗</a>').join(''));
  append('.journey-platforms','<button type="button">'+label('trial')+' ↗</button>');
  select('.journey-platforms button').onclick=()=>{go(0,true);profile.querySelector('input').focus({preventScroll:true});};
  append('.journey-demo','<button data-open-demo type="button">'+label('demo')+' ↗</button>');
  const preview=document.querySelector('#demo .lp-preview') || document.querySelector('#demo .sample');
  const dialog=document.createElement('dialog');
  dialog.className='journey-demo-window ss-product';
  dialog.innerHTML='<form method="dialog"><button type="submit" data-close>×</button></form>';
  if(preview) dialog.append(preview);
  main.append(dialog);
  const openDemo=e=>{
    e?.preventDefault();
    if(pop.open)pop.close();
    if(!dialog.open)dialog.showModal();
  };
  document.querySelectorAll('[data-open-demo],.ss-actions .ss-demo').forEach(b=>b.onclick=openDemo);
  dialog.onclick=e=>{if(e.target===dialog)dialog.close();};
  dialog.onclose=()=>wake();
  const demoActions=dialog.querySelector('.lp-mini-actions') || preview;
  if(demoActions) {
    if(demoActions.classList.contains('lp-mini-actions'))demoActions.replaceChildren();
    const actions=document.createElement('div');
    actions.className='try-actions';
    actions.setAttribute('data-no-translate','');
    actions.innerHTML='<button type="button" aria-expanded="false">'+label('newIdea')+'</button><button type="button">'+label('addPlan')+'</button><p hidden data-copy="sampleScript"></p>';
    demoActions.append(actions);
    const [show,add]=actions.querySelectorAll('button');
    const sample=actions.querySelector('p');
    show.onclick=()=>{sample.hidden=!sample.hidden; show.setAttribute('aria-expanded',!sample.hidden);};
    add.onclick=()=>{
      const list=dialog.querySelector('.lp-agenda');
      const line=document.createElement(list?'li':'p');
      line.dataset.copy='planItem'; line.dataset.noTranslate='';
      (list||actions).append(line);add.disabled=true;
      add.firstChild.dataset.copy='added';translate();
      dialog.querySelector('[data-lp-tab="plan"]')?.click();
    };
  }
  const aliases={how:1,'signal-approach':2,predictor:3,'free-tools-title':3,features:2,'studio-feature':2,'calendar-feature':2,'use-cases':2};
  function followHash(){
    const id=location.hash.slice(1);
    const i=aliases[id]??chapters.findIndex(c=>c[0]===id);
    if(i>=0)go(i,true);
    else if(['pricing','faq','access'].includes(id)) document.getElementById(id)?.scrollIntoView({behavior:'instant'});
  }
  addEventListener('hashchange',followHash);
  requestAnimationFrame(followHash);
  function navigate(i) {
    const id=chapters[i]?.[0]||'pricing';
    if(location.hash!=='#'+id)history.pushState(null,'','#'+id);
    if(i>last)document.getElementById('pricing').scrollIntoView({behavior:paused?'instant':'smooth'});
    else go(i);
  }
  const captions=[...story.querySelectorAll('.ss-copy')];
  stage.insertAdjacentHTML('beforeend',`<div class="ss-controls" data-no-translate>
    <div class="ss-path" role="group"><strong>01</strong>${chapters.map(([id,key])=>'<button type="button" data-tip="'+key+'"><i></i></button>').join('')}<span>0${chapters.length}</span></div>
    <button type="button" class="ss-next"><b>${arrow}</b><span data-copy="next"></span></button>
    <div class="ss-switches">
      <button type="button" class="ss-sound" aria-pressed="false"><i></i><i></i><i></i><i></i><i></i></button>
      <button type="button" class="ss-motion">${icon('M8 5v12M14 5v12')}${icon('M7 4l11 7-11 7Z')}</button>
    </div></div>`);
  surface.insertAdjacentHTML('beforeend','<span class="ss-hint" data-no-translate hidden>↔ <span data-copy="spin"></span></span>');
  const hint=select('.ss-hint');
  const dots=[...story.querySelectorAll('[data-tip]')];
  const motion=select('.ss-motion'),sound=select('.ss-sound'),next=select('.ss-next');
  let silent=true, audio, paused=reduced.matches || !!navigator.connection?.saveData;
  let activeUntil=0,scene=-1, progress=0, target=0, tick=0, before=0, visible=true, draw, loading=false;
  let time=0, turn=0, pitch=0, spin=0, tilt=0, x=0, y=0, tx=0, ty=0, burst=0, drag, timer;
  const clamp=(n,min=0,max=1)=>Math.min(max,Math.max(min,n));
  const setLabel=(el,k)=>{el.title=keyText(k);el.setAttribute('aria-label',keyText(k));};
  function translate(){
    if(document.querySelector('#demo.ss-product')){
      document.querySelectorAll('.ss-product [data-copy]').forEach(s=>s.textContent=keyText(s.dataset.copy));
    }
    next.querySelector('span').dataset.copy=scene===last?'plans':'next';
    main.querySelectorAll('.after-tour [data-az]').forEach(el=>{
      const nextValue=el.dataset[root.lang]||el.dataset.az;
      if (el.textContent!==nextValue) el.textContent=nextValue;
    });
    dialog.setAttribute('aria-label',word('demo'));
    pop.setAttribute('aria-label',word('trial'));
    main.querySelectorAll('[data-close]').forEach(b=>setLabel(b,'close'));
    main.querySelectorAll('.ss-story [data-copy],dialog [data-copy]').forEach(s=>{
      if(s.textContent!==keyText(s.dataset.copy))s.textContent=keyText(s.dataset.copy);
    });
    story.querySelectorAll('.journey-tools a').forEach(a=>{
      if (/^\/(az|ru|en)\//.test(a.pathname)) a.pathname='/'+root.lang+'/'+a.pathname.split('/').pop();
      else a.search='?lang='+root.lang;
    });
    setLabel(sound,'audio');setLabel(motion,paused?'play':'pause');
    setLabel(next,scene===last?'plans':'next');
    motion.setAttribute('aria-pressed',paused);
    select('.ss-path').setAttribute('aria-label',word('title'));
    dots.forEach(el=>setLabel(el,el.dataset.tip));
  }
  window.addEventListener('signal-language-change',translate);
  new MutationObserver(translate).observe(root,{attributes:true,attributeFilter:['lang']});
  function note(n){
    if(silent||!audio||document.hidden)return;
    const t=audio.currentTime;
    [1,1.5,2].forEach((ratio,i)=>{
      const voice=audio.createOscillator(),vol=audio.createGain(),start=t+i*.075;
      voice.type='sine';
      voice.frequency.value=[329.63,392,493.88,659.26,523.25,440,392,523.25,587,493.88,659.26][n]*ratio;
      vol.gain.setValueAtTime(.0001,start);
      vol.gain.exponentialRampToValueAtTime(.031,start+.014);
      vol.gain.exponentialRampToValueAtTime(.0001,start+.44);
      voice.connect(vol).connect(audio.destination);
      voice.start(start);voice.stop(start+.46);
    });
  }
  sound.hidden=!window.AudioContext;
  sound.onclick=async()=>{
    audio??=new AudioContext();
    silent=!silent;sound.setAttribute('aria-pressed',!silent);
    if(silent)await audio.suspend();else{await audio.resume();note(scene);}
  };
  function pose(p){
    progress=p;
    const i=Math.round(p);
    if(scene!==i){
      const first=scene<0;
      scene=i;story.dataset.shot=i;root.dataset.signalShot=i;
      if(!draw)select('.ss-poster').src=poster(i);
      select('.ss-path strong').textContent=String(i+1).padStart(2,'0');
      dots.forEach((b,k)=>b.setAttribute('aria-pressed',k===i));
      captions.forEach((c,k)=>c.inert=k!==i);
      turn=pitch=0;
      spin=Math.atan2(Math.sin(spin),Math.cos(spin));
      translate();
      if(!first&&visible)note(i);
    }
    const f=paused||!draw?i:p;
    const phase=Math.abs(i-f);
    const bright=!dark.includes(i)&&root.dataset.theme!=='dark';
    root.classList.toggle('journey-dark',!bright);
    story.classList.toggle('reverse',i%2===1);
    captions.forEach((c,k)=>{
      c.style.opacity=k===i?Math.max(0,1-phase*2.3):0;
      c.style.transform='translate3d(0,'+((k-f)*150)+'px,'+(-phase*270)+'px) rotateX('+((k-f)*40)+'deg)';
    });
    const start=Math.floor(f),end=Math.min(last,start+1);
    const palette=j=>root.dataset.theme==='dark'?['#201139','#093339','#2b105d','#482045','#281745','#142f28','#3e2431','#102647','#231348','#311839','#180c38'][j]:colors[j];
    stage.style.setProperty('--sky-a',palette(start));
    stage.style.setProperty('--sky-b',palette(end));
    stage.style.setProperty('--sky-mix',(f-start)*100+'%');
    stage.style.setProperty('--progress',(f/last*100)+'%');
    stage.style.setProperty('--light-at',i%2?'26%':'74%');
  }
  const background=()=>document.hidden||pop.open||!!document.querySelector('.journey-demo-window[open]')||document.body.classList.contains('in-workspace')||document.body.classList.contains('auth-is-open');
  function request(){if(!tick&&visible&&!background())tick=requestAnimationFrame(frame);}
  function wake() {
    activeUntil=performance.now()+4200;
    request();
  }
  function frame(now){
    tick=0;
    if(!visible||background())return;
    const elapsed=before?now-before:16;
    before=now;
    const dt=clamp(elapsed,0,200)*.001;
    const follow=paused?1:1-Math.exp(-dt*11);
    if(target!==progress)pose(Math.abs(target-progress)<.0005?target:progress+(target-progress)*follow);
    if(!paused){time+=dt;burst=Math.max(0,burst-dt*1.35);}
    x+=(tx-x)*follow;y+=(ty-y)*follow;
    spin+=(turn-spin)*follow;tilt+=(pitch-tilt)*follow;
    if(draw){
      const prev=Math.floor(progress), nextPose=Math.min(prev+1,last);
      const trip=poses[prev]+(poses[nextPose]-poses[prev])*(progress-prev);
      draw({trip:paused?poses[scene]:trip,choice:1,t:time,spin,tilt,x:paused?0:x,y:paused?0:y,burst:paused?0:burst,quiet:paused,elapsed});
      if(!paused && (now<activeUntil || target!==progress || drag))request();
    }
  }
  async function load(){
    if(!visible||loading||draw||background()||paused)return;
    loading=true;
    try{
      const {createStudio}=await import(path);
      if(background()){loading=false;return;}
      draw=createStudio(art);
      if(draw){
        frameOnce();
        surface.classList.add('ss-ready');
        wake();
      }else motion.hidden=true;
    }catch(err){motion.hidden=true;console.warn('Using illustrated tour',err.message);}
  }
  function frameOnce(){
    const prev=Math.floor(progress), nextPose=Math.min(prev+1,last);
      const trip=poses[prev]+(poses[nextPose]-poses[prev])*(progress-prev);
      draw({trip:paused?poses[scene]:trip,choice:1,t:time,spin,tilt,x,y,quiet:paused});
  }
  art.addEventListener('webglcontextlost',()=>{
    draw=null;
    select('.ss-poster').src=poster(scene);
    surface.classList.remove('ss-ready');motion.hidden=true;
  });
  function measure(){
    const rect=story.getBoundingClientRect();
    visible=rect.bottom>0&&rect.top<innerHeight&&rect.height>0;
    root.classList.toggle('ss-past',rect.bottom<stage.clientHeight*.92);
    if(!visible||background()){before=0;return;}
    target=clamp(-rect.top/Math.max(1,stage.offsetHeight),0,last);
    const from=Math.floor(target),u=clamp((target-from-.17)/.66);
    target=from+u*u*(3-2*u);
    if(scene<0||paused||!draw||Math.abs(progress-target)>1.25)pose(target);
    load();wake();
  }
  function go(i,instant=false){
    const top=story.getBoundingClientRect().top+scrollY+stage.offsetHeight*i;
    window.scrollTo({top,behavior:paused||instant?'instant':'smooth'});
  }
  // Avoid resting halfway inside a transition after a wheel or touch gesture.
  let settle,previousY=scrollY;
  addEventListener('scroll',()=>{
    clearTimeout(settle);
    const forward=scrollY>previousY;
    previousY=scrollY;
    if(!visible||paused||!draw||background())return;
    settle=setTimeout(()=>{
      if(drag||paused||background()||!visible)return;
      const position=-story.getBoundingClientRect().top/Math.max(stage.offsetHeight,1);
      const fraction=position-Math.floor(position);
      if(fraction>.37&&fraction<.63)go(forward?Math.ceil(position):Math.floor(position));
    },460);
  },{passive:true});
  dots.forEach((el,i)=>el.onclick=()=>navigate(i));
  next.onclick=()=>navigate(scene+1);

  const pause=value=>{paused=value;hint.hidden=true;before=0;pose(target);translate();load();wake();};
  motion.onclick=()=>pause(!paused);
  reduced.addEventListener('change',e=>pause(e.matches));
  art.onpointerdown=e=>{
    if(drag||e.button!==0)return;
    art.setPointerCapture(e.pointerId);hint.hidden=true;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,total:0};
    burst=1;note(scene);request();
  };
  art.onpointermove=e=>{
    const r=art.getBoundingClientRect();
    tx=(e.clientX-r.left)/r.width-.5;
    ty=(e.clientY-r.top)/r.height-.5;
    if(drag?.id===e.pointerId){
      const dx=(e.clientX-drag.x)/r.width;
      drag.total+=Math.abs(dx);
      turn+=dx*6.9;pitch=clamp(pitch+(e.clientY-drag.y)*3/r.height,-.8,.8);
      drag.x=e.clientX;drag.y=e.clientY;
    }else if(!paused&&e.pointerType==='mouse'&&innerWidth>760){
      hint.hidden=false;
      hint.style.transform='translate('+Math.min(e.clientX-r.left+16,r.width-118)+'px,'+(e.clientY-r.top+16)+'px)';
      clearTimeout(timer);timer=setTimeout(()=>hint.hidden=true,1250);
    }
    wake();
  };
  art.onpointerup=art.onpointercancel=art.onlostpointercapture=e=>{
    if(drag?.id===e.pointerId){
      if(drag.total<.009&&!paused&&e.type==='pointerup')turn+=Math.PI*2;
      drag=null;wake();
    }
  };
  art.ondblclick=()=>{turn=pitch=0;wake();};
  art.onpointerleave=()=>{tx=ty=0;hint.hidden=true;wake();};
  new MutationObserver(measure).observe(document.body,{attributes:true,attributeFilter:['class']});
  addEventListener('scroll',measure,{passive:true});
  addEventListener('resize',measure);
  document.addEventListener('visibilitychange',measure);
  new ResizeObserver(measure).observe(stage);
  new MutationObserver(()=>pose(progress)).observe(root,{attributes:true,attributeFilter:['data-theme']});
  translate();
  measure();
  if(!paused && !draw && !loading)load();
})();
