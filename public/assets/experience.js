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
    ['features','Mimo AI','ask','mimo','brief'],
    ['studio-feature','Content Studio','idea','video','script'],
    ['calendar-feature','calendar','plan','schedule','agenda'],
    ['use-cases','teams','together','brand','clients'],
    ['tools','tools','before','publish','check'],
    ['pricing','plans','choose','level',''],
    ['faq','FAQ','common','questions',''],
    ['access','Signal Studio','first','second','']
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
    q0:['Mimo mənim adımdan paylaşır?','Can Mimo publish for me?','Мимо публикует за меня?'],
    a0:['Hazırladığın kontenti ixrac edib özün paylaşırsan.','You export the finished content and publish it yourself.','Ты экспортируешь готовый контент и публикуешь его сам.'],
    q1:['Məlumat az olsa necə?','What if I have little data?','Если данных мало?'],
    a1:['Mimo bunu qeyd edir və ümumi məsləhəti şəxsi statistikan kimi göstərmir.','Mimo flags limited data and separates general advice from your own results.','Мимо предупреждает о нехватке данных и отделяет общие советы от твоих результатов.'],
    q2:['Hansı dillərdə işləyir?','Which languages are supported?','Какие языки доступны?'],
    a2:['Azərbaycan, ingilis və rus dillərində.','Azerbaijani, English and Russian.','Азербайджанский, английский и русский.'],
    q3:['Hansı hesablar dəstəklənir?','Which profiles can I analyze?','Какие профили доступны?'],
    a3:['Instagram, TikTok, YouTube, Facebook və LinkedIn açıq profilləri.','Public Instagram, TikTok, YouTube, Facebook and LinkedIn profiles.','Открытые профили Instagram, TikTok, YouTube, Facebook и LinkedIn.']
  };
  Object.assign(copy,words);
  const keyText=k=>copy[k]?word(k):k;
  const colors=['#e3d8ff','#b6f7ea','#30185d','#ffe1f1','#241541','#d8fbb9','#f9d9bb','#c7eaff','#2b195b','#f5dbff','#241241'];
  const dark=[2,4,8,10];
  const poster=i=>'/assets/'+({0:'mimo-0',2:'mimo-1',5:'mimo-2'}[i]||'stop-'+i)+'.webp';
  root.classList.add('tour-only','journey');
  story.style.setProperty('--count',chapters.length);
  const wrap=select('.ss-captions');
  const original=select('.ss-copy');
  // Keep the server-rendered heading, but remove the initial call to action.
  original.querySelector('.ss-actions')?.remove();
  original.querySelector('p')?.remove();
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
  const final=select('.journey-access');
  final.classList.add('ss-finish');
  final.insertAdjacentHTML('beforeend','<div class="ss-actions"></div>');
  for(const [mode,style] of [['login','ss-demo'],['register','ss-start']]){
    const button=document.createElement(enPage?'a':'button');
    button.className=style;
    button.innerHTML=label(mode)+arrow;
    if(enPage)button.href='/?lang=en&auth='+mode;
    else {
      button.type='button';
      button.onclick=()=>document.querySelector('#site-header [data-auth="'+mode+'"]').click();
    }
    final.lastElementChild.append(button);
  }
  const append=(selector,html)=>select(selector).insertAdjacentHTML('beforeend','<div class="journey-options">'+html+'</div>');
  append('.journey-tools',[['try',enPage?'/en/ai-caption-checker':'/predictor'],['generate','/en/ai-caption-generator'],['rate','/en/instagram-engagement-rate-calculator']].map(([k,href])=>'<a href="'+href+'">'+label(k)+' ↗</a>').join(''));
  Object.assign(copy,{
    creators:['Yaradıcılar','Creators','Авторы'],business:['Biznes','Business','Бизнес'],agency:['Agentlik','Agency','Агентство'],
    solo:['Ən yaxşı videolarını müqayisə et və növbəti Reels üçün mövzu seç.','Compare top videos and choose a topic for your next Reel.','Сравни лучшие видео и выбери тему следующего ролика.'],
    company:['Brend kitabçanı Mimo ilə paylaş. Həftəlik planın və mətnlərin eyni üslubda olsun.','Give Mimo your brand guide for a consistent weekly plan and captions.','Добавь брендбук, чтобы Мимо составлял план и тексты в твоём стиле.'],
    agencyInfo:['Müştəriləri ayrı idarə et, komanda rollarını seç, hesabatları və kreditləri izlə.','Manage clients separately, assign team roles and track reports and credits.','Управляй клиентами отдельно, назначай роли и следи за отчётами и кредитами.'],
    close:['Bağla','Close','Закрыть']
  });
  append('.journey-use-cases',['creators','business','agency'].map(k=>'<button type="button" aria-pressed="false">'+label(k)+'</button>').join(''));
  select('.journey-use-cases').querySelectorAll('button').forEach((button,i,list)=>button.onclick=()=>{
    list.forEach((b,k)=>b.setAttribute('aria-pressed',i===k));
    select('.journey-use-cases p span').dataset.copy=['solo','company','agencyInfo'][i];
    translate();burst=1;request();
  });
  const preview=document.querySelector('#demo .lp-preview');
  if(preview){
    const dialog=document.createElement('dialog');
    dialog.className='journey-demo-window ss-product';
    dialog.innerHTML='<form method="dialog"><button type="submit" aria-label="Close">×</button></form>';
    dialog.append(preview);
    story.parentElement.append(dialog);
    append('.journey-demo','<button type="button">'+label('demo')+' ↗</button>');
    select('.journey-demo button').onclick=()=>{
      dialog.querySelector('button').setAttribute('aria-label',word('close'));
      dialog.setAttribute('aria-label',word('demo'));
      dialog.showModal();
    };
    dialog.onclick=e=>{if(e.target===dialog)dialog.close();};
    dialog.onclose=()=>request();
  }
  let choice=1;
  append('.journey-pricing',['$0','Go · $9','Pro · $19'].map((n,i)=>'<button type="button" aria-pressed="'+(i===choice)+'">'+n+'</button>').join(''));
  select('.journey-pricing').insertAdjacentHTML('beforeend','<p aria-live="polite" data-copy="price1"></p>');
  select('.journey-pricing').querySelectorAll('button').forEach((button,i,list)=>button.onclick=()=>{
    choice=i;
    list.forEach((b,k)=>b.setAttribute('aria-pressed',i===k));
    select('.journey-pricing p').dataset.copy='price'+choice;
    translate();burst=1;request();
  });
  select('.journey-faq').insertAdjacentHTML('beforeend','<div class="qa" aria-live="polite"><b data-copy="q0"></b><p data-copy="a0"></p></div>');
  append('.journey-faq',[0,1,2,3].map(i=>'<button type="button" aria-pressed="'+(!i)+'">0'+(i+1)+'</button>').join(''));
  select('.journey-faq').querySelectorAll('button').forEach((button,i,list)=>button.onclick=()=>{

    list.forEach((b,k)=>b.setAttribute('aria-pressed',i===k));
    select('.qa b').dataset.copy='q'+i;select('.qa p').dataset.copy='a'+i;
    translate();burst=1;request();
  });
  const mode=new URLSearchParams(location.search).get('auth');
  const indexForHash=()=>{
    const id=location.hash.slice(1);
    const aliases={how:1,'signal-approach':2,predictor:7,'free-tools-title':7};
    return aliases[id]??chapters.findIndex(c=>c[0]===id);
  };
  function followHash(){
    const i=indexForHash();
    if(i>=0)go(i,true);
  }
  addEventListener('hashchange',followHash);
  document.querySelectorAll('#site-header a,.ss-english>header a').forEach(a=>{
    const routes={'/how-it-works':1,'/features':3,'/predictor':7};
    const i=routes[a.pathname]??chapters.findIndex(c=>c[0]===a.hash.slice(1));
    if(i<0)return;
    a.onclick=e=>{
      if(e.ctrlKey||e.metaKey||e.shiftKey)return;
      e.preventDefault();
      history.pushState(null,'','#'+chapters[i][0]);
      go(i);
    };
  });
  requestAnimationFrame(()=>{
    if(!enPage&&['login','register'].includes(mode)){
      const destination=new URL(location.href);
      destination.searchParams.delete('auth');
      history.replaceState(null,'',destination);
      go(last,true);final.querySelector(mode==='login'?'.ss-demo':'.ss-start').click();
    }else followHash();
  });
  const captions=[...story.querySelectorAll('.ss-copy')];
  stage.insertAdjacentHTML('beforeend',`<div class="ss-controls" data-no-translate>
    <div class="ss-path" role="group"><strong>01</strong>${chapters.map(([id,key])=>'<button type="button" data-tip="'+key+'"><i></i></button>').join('')}<span>11</span></div>
    <button type="button" class="ss-next"><b>${arrow}</b><span data-copy="next"></span></button>
    <div class="ss-switches">
      <button type="button" class="ss-sound" aria-pressed="false"><i></i><i></i><i></i><i></i><i></i></button>
      <button type="button" class="ss-motion">${icon('M8 5v12M14 5v12')}${icon('M7 4l11 7-11 7Z')}</button>
    </div></div>`);
  surface.insertAdjacentHTML('beforeend','<span class="ss-hint" data-no-translate hidden>↔ <span data-copy="spin"></span></span>');
  const hint=select('.ss-hint');
  const dots=[...story.querySelectorAll('[data-tip]')];
  const motion=select('.ss-motion'),sound=select('.ss-sound'),next=select('.ss-next');
  let silent=true, audio, paused=reduced.matches;
  let scene=-1, progress=0, target=0, tick=0, before=0, visible=true, draw, loading=false;
  let time=0, turn=0, pitch=0, spin=0, tilt=0, x=0, y=0, tx=0, ty=0, burst=0, drag, timer;
  const clamp=(n,min=0,max=1)=>Math.min(max,Math.max(min,n));
  const setLabel=(el,k)=>{el.title=keyText(k);el.setAttribute('aria-label',keyText(k));};
  function translate(){
    if(document.querySelector('#demo.ss-product')){
      document.querySelectorAll('.ss-product [data-copy]').forEach(s=>s.textContent=keyText(s.dataset.copy));
    }
    next.querySelector('span').dataset.copy=scene===last?'again':scene===last-1?'access':'next';
    story.querySelectorAll('[data-copy]').forEach(s=>{
      if(s.textContent!==keyText(s.dataset.copy))s.textContent=keyText(s.dataset.copy);
    });
    story.querySelectorAll('.journey-tools a').forEach(a=>{
      if (/^\/(az|ru|en)\//.test(a.pathname)) a.pathname='/'+root.lang+'/'+a.pathname.split('/').pop();
      else a.search='?lang='+root.lang;
    });
    setLabel(sound,'audio');setLabel(motion,paused?'play':'pause');
    setLabel(next,scene===last?'again':scene===last-1?'access':'next');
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
  const background=()=>document.hidden||!!document.querySelector('.journey-demo-window[open]')||document.body.classList.contains('in-workspace')||document.body.classList.contains('auth-is-open');
  function request(){if(!tick&&visible&&!background())tick=requestAnimationFrame(frame);}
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
      draw({trip:paused?scene:progress,choice,t:time,spin,tilt,x:paused?0:x,y:paused?0:y,burst:paused?0:burst,quiet:paused,elapsed});
      if(!paused)request();
    }
  }
  async function load(){
    if(!visible||loading||draw||background())return;
    loading=true;
    try{
      const {createStudio}=await import(path);
      if(background()){loading=false;return;}
      draw=createStudio(art);
      if(draw){
        frameOnce();
        surface.classList.add('ss-ready');
        request();
      }else motion.hidden=true;
    }catch(err){motion.hidden=true;console.warn('Using illustrated tour',err.message);}
  }
  function frameOnce(){
    draw({trip:paused?scene:progress,choice,t:time,spin,tilt,x,y,quiet:paused});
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
    load();request();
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
  dots.forEach((el,i)=>el.onclick=()=>go(i));
  next.onclick=()=>go((scene+1)%chapters.length);

  const pause=value=>{paused=value;hint.hidden=true;before=0;pose(target);translate();request();};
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
    request();
  };
  art.onpointerup=art.onpointercancel=art.onlostpointercapture=e=>{
    if(drag?.id===e.pointerId){
      if(drag.total<.009&&!paused&&e.type==='pointerup')turn+=Math.PI*2;
      drag=null;request();
    }
  };
  art.ondblclick=()=>{turn=pitch=0;request();};
  art.onpointerleave=()=>{tx=ty=0;hint.hidden=true;request();};
  new MutationObserver(measure).observe(document.body,{attributes:true,attributeFilter:['class']});
  addEventListener('scroll',measure,{passive:true});
  addEventListener('resize',measure);
  document.addEventListener('visibilitychange',measure);
  new ResizeObserver(measure).observe(stage);
  new MutationObserver(()=>pose(progress)).observe(root,{attributes:true,attributeFilter:['data-theme']});
  translate();
  measure();
})();
