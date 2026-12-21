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
  for(const [tag,line1,line2,body,cta,tab] of [
    ['analysis','what','saved','analytics','see','perf'],
    ['calendar','plan','schedule','planning','openPlan','plan']
  ]){
    select('.ss-captions').insertAdjacentHTML('beforeend',`
      <div class="ss-copy" data-no-translate inert>
        <div class="ss-label"><i></i><span data-copy="${tag}"></span></div>
        <h2><span data-copy="${line1}"></span> <em data-copy="${line2}"></em></h2>
        <p data-copy="${body}"></p>
        <div class="ss-actions"><a class="ss-start" data-demo-tab="${tab}" href="${enPage&&tab==='plan'?'#tools':'#demo'}"><span data-copy="${enPage&&tab==='plan'?'tools':cta}"></span>${arrow}</a></div>
      </div>`);
  }
  root.classList.add('tour-only');
  Object.assign(copy,{
    finish:['Başlayaq?','Ready?','Начнём?'],
    join:['Qeydiyyat','Sign up','Регистрация'],
    signIn:['Daxil ol','Log in','Войти'],
    again:['Əvvələ qayıt','Back to start','К началу'],
    access:['Studiyaya keç','Enter studio','В студию'],
    first:['Sənin','Your','Твоя'],
    second:['studiyan.','studio.','студия.']
  });
  const final=document.createElement('div');
  final.className='ss-copy ss-finish';
  final.dataset.noTranslate='';
  final.inert=true;
  final.innerHTML='<div class="ss-label"><i></i> Signal Studio</div><h2><span data-copy="first"></span> <em data-copy="second"></em></h2><div class="ss-actions"></div>';
  select('.ss-captions').append(final);
  for(const [mode,label,style] of [['register','join','ss-start'],['login','signIn','ss-demo']]){
    const button=document.createElement(enPage?'a':'button');
    button.className=style;
    button.innerHTML='<span data-copy="'+label+'"></span>'+arrow;
    if(enPage) button.href='/?lang=en&auth='+mode;
    else {
      button.type='button';
      button.onclick=()=>document.querySelector('#site-header [data-auth="'+mode+'"]').click();
    }
    final.lastElementChild.append(button);
  }
  const details=()=>{
    const id=location.hash.slice(1);
    const section=document.getElementById(id)?.closest('main > section');
    const expanded=!!section && section!==story;
    root.classList.toggle('tour-only',!expanded);
    if(expanded) requestAnimationFrame(()=>section.scrollIntoView({behavior:'instant'}));
  };
  addEventListener('hashchange',details);
  details();
  const mode=new URLSearchParams(location.search).get('auth');
  if(!enPage && ['login','register'].includes(mode)){
    const destination=new URL(location.href);
    destination.searchParams.delete('auth');
    history.replaceState(null,'',destination);
    requestAnimationFrame(()=>{go(3);final.querySelector(mode==='login'?'.ss-demo':'.ss-start').click();});
  }
  // Return to the star as the calendar folds away.
  const modelPosition=p=>p<=2?p:2*(3-p);
  const captions=[...story.querySelectorAll('.ss-copy')];
  stage.insertAdjacentHTML('beforeend',`<div class="ss-controls" data-no-translate>
    <div class="ss-path" role="group"><strong>01</strong>${['studio','analysis','calendar','access'].map(key=>'<button type="button" data-tip="'+key+'"><i></i></button>').join('')}<span>04</span></div>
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
  const setLabel=(el,k)=>{el.title=word(k);el.setAttribute('aria-label',word(k));};
  function translate(){
    if(document.querySelector('#demo.ss-product')){
      document.querySelectorAll('.ss-product [data-copy]').forEach(s=>s.textContent=word(s.dataset.copy));
    }
    next.querySelector('span').dataset.copy=scene===3?'again':scene===2?'access':'next';
    story.querySelectorAll('[data-copy]').forEach(s=>{
      if(s.textContent!==word(s.dataset.copy))s.textContent=word(s.dataset.copy);
    });
    setLabel(sound,'audio');setLabel(motion,paused?'play':'pause');
    setLabel(next,scene===3?'again':scene===2?'access':'next');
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
      voice.frequency.value=[329.63,392,493.88,659.26][n]*ratio;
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
      if(!draw)select('.ss-poster').src='/assets/mimo-'+modelPosition(i)+'.webp';
      select('.ss-path strong').textContent='0'+(i+1);
      dots.forEach((b,k)=>b.setAttribute('aria-pressed',k===i));
      captions.forEach((c,k)=>c.inert=k!==i);
      turn=pitch=0;
      spin=Math.atan2(Math.sin(spin),Math.cos(spin));
      translate();
      if(!first&&visible)note(i);
    }
    const frame=paused||!draw?i:p;
    captions.forEach((c,k)=>{
      const d=clamp(k-frame,-1,1);
      c.style.opacity=k===scene?clamp((.65-Math.abs(d))/.32):0;
      c.style.transform='translateY('+(d*55)+'px) rotateX('+(d*38)+'deg)';
    });
    stage.style.setProperty('--night',clamp(1.62-Math.abs(1-frame)*2.52));
    stage.style.setProperty('--mint',clamp((frame-1.12)*1.36)*clamp(3-frame));
  }
  const background=()=>document.hidden||document.body.classList.contains('in-workspace')||document.body.classList.contains('auth-is-open');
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
      draw({p:modelPosition(paused?scene:progress),t:time,spin,tilt,x:paused?0:x,y:paused?0:y,burst:paused?0:burst,quiet:paused,elapsed});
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
    draw({p:modelPosition(paused?scene:progress),t:time,spin,tilt,x,y,quiet:paused});
  }
  art.addEventListener('webglcontextlost',()=>{
    draw=null;
    select('.ss-poster').src='/assets/mimo-'+modelPosition(scene)+'.webp';
    surface.classList.remove('ss-ready');motion.hidden=true;
  });
  function measure(){
    const rect=story.getBoundingClientRect();
    visible=rect.bottom>0&&rect.top<innerHeight&&rect.height>0;
    root.classList.toggle('ss-past',rect.bottom<stage.clientHeight*.92);
    if(!visible||background()){before=0;return;}
    target=clamp(-rect.top/Math.max(1,stage.offsetHeight),0,3);
    if(scene<0||paused||!draw||Math.abs(progress-target)>1.25)pose(target);
    load();request();
  }
  function go(i){
    const top=story.getBoundingClientRect().top+scrollY+stage.offsetHeight*i;
    window.scrollTo({top,behavior:paused?'instant':'smooth'});
  }
  dots.forEach((el,i)=>el.onclick=()=>go(i));
  next.onclick=()=>go((scene+1)%4);
  story.querySelectorAll('[data-demo-tab]').forEach(a=>a.onclick=()=>{
    document.querySelector('[data-lp-tab="'+a.dataset.demoTab+'"]')?.click();
  });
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
  translate();
  measure();
})();
