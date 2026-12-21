// One on-demand WebGL surface for all secondary illustrations.
(() => {
  const find = selector => document.querySelector(selector);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  let engine, current, frame, start, last, x, y, spin, pulse;
  function stop() {
    cancelAnimationFrame(frame);
    current?.classList.remove('rendering');
    current = null;
    canvas.remove();
  }
  function animate(now) {
    if (!current || document.hidden || motion.matches || !canvas.clientWidth ||
        now - start > 2400 || current.getBoundingClientRect().bottom < 0) return stop();
    const t = (now-start)/1000;
    if (now-last >= 32) {
      engine({p:Number(current.dataset.pose), t, x, y, spin:spin*Math.PI*(1-Math.cos(Math.min(t,1)*Math.PI)),
        burst:pulse*Math.min(1,t*1.35),elapsed:now-last});
      last=now;
      current.classList.add('rendering');
    }
    frame=requestAnimationFrame(animate);
  }
  async function activate(button, clicked) {
    if (motion.matches) return;
    if (current !== button) {
      stop();
      current=button;
      x=y=0;
      button.append(canvas);
    }
    try {
      const {createStudio}=await import('/assets/signal-3d.js?v=1');
      if (button !== current) return;
      engine ||= createStudio(canvas);
      if (!engine) return stop();
      cancelAnimationFrame(frame);
      start=performance.now();
      last=start-33;
      spin=pulse=Number(clicked);
      frame=requestAnimationFrame(animate);
    } catch { stop(); }
  }
  canvas.addEventListener('webglcontextlost',()=>{ engine=null; stop(); });
  document.addEventListener('visibilitychange',()=>{ if(document.hidden) stop(); });

  function mount(parent, pose) {
    if (!parent) return;
    const button=document.createElement('button');
    button.className='orbit-model';
    button.type='button';
    button.dataset.noTranslate='';
    button.innerHTML='<img alt="" loading="lazy" draggable="false">';
    function label() {
      button.setAttribute('aria-label',({en:'Spin 3D model',ru:'Вращать 3D-модель'})[document.documentElement.lang] || '3D modeli fırlat');
      button.disabled=motion.matches;
      if (motion.matches) button.setAttribute('aria-hidden','true');
      else button.removeAttribute('aria-hidden');
    }
    label();
    motion.addEventListener('change',label);
    new MutationObserver(label).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
    button.onpointerenter=e=>{ if(e.pointerType==='mouse') activate(button,false); };
    button.onpointermove=e=>{
      if(current!==button) return;
      const box=button.getBoundingClientRect();
      x=(e.clientX-box.left)/box.width*2-1;
      y=(e.clientY-box.top)/box.height*2-1;
    };
    button.onclick=()=>activate(button,true);
    return (target=parent,index=pose)=>{
      if(current===button) stop();
      button.dataset.pose=index;
      button.firstChild.src='/assets/mimo-'+index+'.webp';
      target.append(button);
    };
  }
  for(const [selector,pose] of [
    ['#signal-approach',1], ['#studio-feature',0], ['#calendar-feature',2],
    ['#predictor .lp-head',1], ['html[data-public-page=how] #how .lp-head',2],
    ['html[data-public-page=features] #features .lp-head',0], ['main .intro',location.pathname.includes('engagement')?1:0],
    ['.ss-english .guide',2]
  ]) mount(find(selector),pose)?.();
})();

// Small, section-specific motion studies shared by navigation and card badges.
(() => {
  const root=document.querySelector('#workspace-view');
  if(!root)return;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const themes={
    overview:['#8855ff','rotateY(180deg) scale(.8)'],
    lab:['#0aaebe','rotate(-24deg) translateY(-3px)'],
    studio:['#965aff','rotate(90deg) scale(1.32)'],
    calendar:['#00a69c','rotateX(-100deg)'],
    trends:['#ff6977','translate(4px,-5px) skewX(-12deg)'],
    connections:['#5278fa','rotateY(-42deg) translateX(5px)'],
    reports:['#8550ff','scaleY(1.55) translateY(-2px)'],
    library:['#ff9138','rotateY(-62deg) translateX(-4px)'],
    campaigns:['#f1519c','rotate(-18deg) scale(1.32)'],
    brand:['#8653ff','rotate(45deg) scale(.78)'],
    competitors:['#4877f9','rotateY(180deg) translateX(-3px)'],
    workspace:['#198fcb','translateY(-5px) rotateY(40deg)'],
    team:['#06a881','scaleX(1.32) rotate(-8deg)'],
    rewards:['#fa615f','translateY(-7px) rotate(14deg)'],
    billing:['#8f51e8','rotateY(360deg)'],
    settings:['#6972a1','rotate(110deg)'],
    admin:['#5666ce','rotateY(-90deg) scale(.85)'],
    assistant:['#8e47fb','translateY(-6px) rotate(-16deg)']
  };
  const cards='.workspace-card,.kpi-card,.result-card,.buddy-settings-card,.v3-card,.billing-plan-card';
  const links='.side-link,.v3-menu-item';
  const targets=cards+','+links;
  const shortcuts=['library','reports','connections','studio'];
  const headings={'ov-upcoming-title':'calendar','ov-brief-title':'trends','ov-platforms-title':'reports','ov-ideas-title':'studio','v4-next-title':'assistant','onboarding-title':'overview'};
  const icons=new Map([...root.querySelectorAll('.side-link[data-view]')].map(el=>[el.dataset.view,el.querySelector('svg')]));
  function decorate(el){
    if(el.hasAttribute('data-depth') && (el.matches(links)||el.querySelector('.facet')))return;
    const isKpi=el.matches('.kpi-card');
    const title=el.querySelector('h2,h3,.billing-plan-label');
    let name=el.dataset.view || headings[title?.id] || el.closest('.workspace-page')?.id.slice(5);
    if(isKpi && el.closest('.overview-kpis')){
      name=shortcuts[[...el.parentElement.children].indexOf(el)];
      if(!name)return;
      el.tabIndex=0;
      el.setAttribute('role','link');
      el.onclick=()=>window.SignalApp.showView(name);
      el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();el.click();}};
    }
    if(!themes[name])return;
    el.dataset.depth=name;
    el.style.setProperty('--glaze',themes[name][0]);
    if(el.matches(links) || (!isKpi&&!title))return;
    const badge=document.createElement('span');
    badge.className='facet';badge.setAttribute('aria-hidden','true');
    if(name==='assistant') badge.innerHTML='<img src="/assets/mimo-star.svg" alt="">';
    else if(icons.get(name))badge.append(icons.get(name).cloneNode(true));
    else badge.innerHTML='<svg viewBox="0 0 24 24"><path d="M12 2 21 6v6q0 6-9 10-9-4-9-10V6Z M8 12l3 3 5-6"/></svg>';
    if(isKpi)el.append(badge);
    else title.prepend(badge);
  }
  function scan(node){
    if(node.nodeType!==1)return;
    if(node.matches(targets))decorate(node);
    node.querySelectorAll(targets).forEach(decorate);
    if(node.matches('h2,h3') || node.querySelector('h2,h3')){
      const host=node.closest(cards);
      if(host)decorate(host);
    }
  }
  scan(root);
  new MutationObserver(changes=>{
    for(const change of changes)change.addedNodes.forEach(scan);
  }).observe(root,{subtree:true,childList:true});

  // Animate the working elements of the selected view once, including late API results.
  const entrances={
    overview:['.kpi-card','translateY(28px) rotateX(-35deg)'],
    studio:['.studio-layout .workspace-card','rotateY(-18deg) translateX(-22px)'],
    lab:['.lab-steps button','translateX(-24px) rotateX(42deg)'],
    calendar:['.calendar-agenda>*,.v3-advanced','rotateX(-75deg)'],
    library:['tbody tr,.library-toolbar','translateY(-18px) rotateX(26deg)'],
    connections:['.chip,.scrape-kpis>*','scale(.4) rotate(-14deg)'],
    reports:['.v4-cmp,.bar-list li','scaleX(.14)'],
    campaigns:['.record-list>*,.filter-grid>*','translateX(-28px) rotateY(38deg)'],
    trends:['.trend-results>*,.segmented button','translate(-12px,26px) skewX(-15deg)'],
    competitors:['.record-grid>*,.filter-grid>*','rotateY(54deg) scale(.86)'],
    brand:['.settings-grid>*','rotateZ(-5deg) translateY(20px)'],
    billing:['.billing-plan-card','rotateY(-48deg) translateZ(-65px)'],
    workspace:['.v3-stack>*,.v3-state-icon','translateZ(-90px) rotateX(20deg)'],
    team:['.feature-gate-points>*,.team-manager-card','translateX(25px) scale(.9)'],
    rewards:['.reward-milestones>*,.reward-total','translateY(20px) rotate(-12deg) scale(.6)'],
    settings:['.settings-intro-icon,.account-form-icon,.buddy-settings-avatar','rotate(-110deg) scale(.55)'],
    admin:['.kpi-card,tbody tr','translateY(12px) scaleX(.88)'],
    assistant:['.assistant-message','translateY(18px) rotateX(24deg)']
  };
  let currentView,seen=new WeakSet(),pending;
  function reveal(){
    pending=null;
    if(reduce.matches || !document.body.classList.contains('in-workspace'))return;
    const view=root.querySelector('.workspace-page.is-active');
    const spec=entrances[view?.id.slice(5)];
    if(!spec)return;
    if(view!==currentView){currentView=view;seen=new WeakSet();}
    let count=0;
    for(const item of view.querySelectorAll(spec[0])){
      if(seen.has(item)||!item.getClientRects().length)continue;
      seen.add(item);
      if(count>=12)continue;
      const origin=view.id==='view-calendar'?'center top':view.id==='view-reports'?'left center':'center';
      item.animate([{transform:'perspective(950px) '+spec[1],opacity:.2,transformOrigin:origin},
        {transform:'perspective(950px) translateZ(0)',opacity:1,transformOrigin:origin}],
        {duration:510,delay:count++*48,fill:'backwards',easing:'cubic-bezier(.18,.82,.23,1)'});
    }
  }
  const queue=()=>{if(!pending)pending=requestAnimationFrame(reveal);};
  const views=new MutationObserver(queue);
  views.observe(document.body,{attributes:true,attributeFilter:['class']});
  root.querySelectorAll('.workspace-page').forEach(el=>views.observe(el,{attributes:true,attributeFilter:['class']}));
  new MutationObserver(changes=>{
    if(changes.some(c=>c.addedNodes.length&&c.target.closest?.('.workspace-page.is-active')))queue();
  }).observe(root,{childList:true,subtree:true});
  queue();
  function play(el){
    if(reduce.matches)return;
    const icon=el.querySelector('.facet>*,.side-icon svg');
    if(!icon||!themes[el.dataset.depth])return;
    icon.getAnimations().forEach(a=>a.cancel());
    icon.animate([{transform:'none'},{transform:themes[el.dataset.depth][1],offset:.55},{transform:'none'}],
      {duration:680,easing:'cubic-bezier(.22,.7,.28,1)'});
  }
  function interact(e){
    const bar=e.target.closest('.bar-chart-col');
    if(bar) {
      const chart=bar.parentElement;
      chart.dataset.value=bar.dataset.readout;
      chart.querySelector('.selected')?.classList.remove('selected');
      bar.classList.add('selected');
    }
    const el=e.target.closest(targets);
    if(el && !el.contains(e.relatedTarget))play(el);
  }
  root.addEventListener('pointerover',interact);
  root.addEventListener('focusin',interact);
  let active,raf;
  function clear(){
    cancelAnimationFrame(raf);
    if(!active)return;
    active.classList.remove('floating');
    for(const key of ['--rx','--ry','--light-x','--light-y'])active.style.removeProperty(key);
    active=null;
  }
  root.addEventListener('pointermove',e=>{
    if(reduce.matches||e.pointerType!=='mouse')return;
    const el=e.target.closest(targets);
    if(el!==active)clear();
    if(!el||el.matches(':focus-within:has(input,textarea,select)')||el.querySelector('dialog[open],details[open]'))return;
    active=el;
    cancelAnimationFrame(raf);
    raf=requestAnimationFrame(()=>{
      const rect=el.getBoundingClientRect();
      const x=(e.clientX-rect.left)/rect.width,y=(e.clientY-rect.top)/rect.height;
      const angle=el.matches(links)?22:Math.min(11,3000/Math.max(rect.width,rect.height));
      el.style.setProperty('--rx',(0.5-y)*angle+'deg');
      el.style.setProperty('--ry',(x-.5)*angle+'deg');
      el.style.setProperty('--light-x',x*100+'%');
      el.style.setProperty('--light-y',y*100+'%');
      el.classList.add('floating');
    });
  },{passive:true});
  root.addEventListener('pointerleave',clear);
  root.addEventListener('pointerdown',clear);
  root.addEventListener('focusin',clear);
  document.addEventListener('scroll',clear,{capture:true,passive:true});
})();

// Workspace only. Keep input, routing and account state in the application.
(() => {
  const root=document.querySelector('#workspace-view');
  if(!root)return;
  const bar=root.querySelector('.workspace-topbar');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const palettes={
    overview:['#8150fc','#f790c5','mimo-0'],lab:['#008faa','#70ffc5','stop-7'],
    studio:['#a343ff','#ff738b','stop-4'],calendar:['#008c82','#bafd46','mimo-2'],
    trends:['#e84560','#ffc85a','mimo-1'],connections:['#3150e0','#31eaea','stop-1'],
    reports:['#6740ea','#58c7ff','mimo-1'],library:['#df6515','#ffe16d','stop-7'],
    campaigns:['#cc268a','#ff9559','stop-4'],brand:['#9532db','#fe699e','stop-6'],
    competitors:['#155ec2','#34d2cb','mimo-1'],workspace:['#2284cb','#b39bff','stop-6'],
    team:['#08886d','#5cddff','stop-6'],rewards:['#df365e','#fdbb65','stop-10'],
    billing:['#713fe8','#ebac35','stop-8'],settings:['#536baf','#90bcff','stop-1'],
    admin:['#27649c','#50ffbe','mimo-1'],assistant:['#7626e1','#f287e3','stop-3']
  };
  const scene=document.createElement('button');
  scene.type='button';scene.className='orbit-model room-model';
  scene.dataset.noTranslate='';
  scene.innerHTML='<img alt="" draggable="false"><canvas aria-hidden="true"></canvas>';
  const hero=scene.lastElementChild;
  const sky=document.createElement('div');
  sky.className='room-sky';sky.setAttribute('aria-hidden','true');
  sky.innerHTML='<i></i><i></i><i></i><i></i><i></i>';
  const scenery=document.createElement('canvas');
  sky.append(scenery);root.prepend(sky);
  let skyView;
  function changeScene(){
    if(!engine||skyView===view)return;
    skyView=view;
    engine.environment(scenery,view,...palettes[view]);
    if(!still())scenery.animate([
      {transform:'perspective(900px) translateZ(320px) rotate(-8deg)',opacity:.75},
      {transform:'perspective(900px) translateZ(0)',opacity:.34}
    ],{duration:640,easing:'cubic-bezier(.2,.72,.28,1)'});
  }
  let parallax;
  root.addEventListener('pointermove',e=>{
    if(still()||e.pointerType!=='mouse'||parallax)return;
    parallax=requestAnimationFrame(()=>{
      scenery.style.translate=(.5-e.clientX/innerWidth)*28+'px '+(.5-e.clientY/innerHeight)*21+'px';
      parallax=null;
    });
  },{passive:true});
  let engine,loading,view,raf=0,stamp=0,until=0,begin=0,spin=0,turn=0,tilt=0,pitch=0,drag,hover;
  let clock=0,visible=false;
  const signedIn=()=>document.body.classList.contains('in-workspace');
  const still=()=>motion.matches||document.hidden;
  const cache=new Map();
  function tile(slot,subject){
    if(!engine||slot.querySelector('canvas')||!subject)return;
    const thumb=document.createElement('canvas');
    thumb.setAttribute('aria-hidden','true');
    thumb.dataset.model=subject;
    thumb.width=thumb.height=128;
    thumb.getContext('2d',{willReadFrequently:true});
    if(cache.has(subject))thumb.getContext('2d').drawImage(cache.get(subject),0,0);
    else {
      if(!engine.model(thumb,subject,{mini:true,time:.45}))return;
      const copy=document.createElement('canvas');
      copy.width=copy.height=128;
      copy.getContext('2d',{willReadFrequently:true}).drawImage(thumb,0,0);
      cache.set(subject,copy);
    }
    slot.append(thumb);
  }
  const minis=['library','engagement','connections','idea'];
  function decorate(){
    if(!signedIn())return;
    changeScene();
    const page=root.querySelector('.workspace-page.is-active');
    const steps=page?.querySelector('#v3-onboarding .onboarding-steps');
    if(steps&&!steps.id){
      const parent=steps.parentElement,heading=parent.querySelector('.card-heading');
      const expand=document.createElement('button');
      expand.type='button';expand.className='steps-toggle';
      steps.id='room-steps';
      expand.setAttribute('aria-controls',steps.id);
      expand.setAttribute('aria-labelledby','onboarding-title');
      const completed=steps.querySelectorAll('.is-done').length;
      heading.style.setProperty('--done',100*completed/Math.max(steps.children.length,1)+'%');
      const toggle=open=>{
        expand.setAttribute('aria-expanded',String(open));
        parent.classList.toggle('steps-folded',!open);
        expand.textContent=open?'−':'+';
      };
      toggle(parent.dataset.open==='yes');
      expand.onclick=()=>{
        const open=parent.classList.contains('steps-folded');
        parent.dataset.open=open?'yes':'no';toggle(open);
      };
      heading.append(expand);
    }
    page?.querySelectorAll('.facet').forEach(el=>{
      const card=el.closest('[data-depth]');
      if(!card)return;
      const i=card.closest('.overview-kpis')?[...card.parentNode.children].indexOf(card):-1;
      tile(el,minis[i]||card.dataset.depth);
    });
    page?.querySelectorAll('.v4-chart').forEach(plot=>drawPlot(plot));
  }
  function drawPlot(plot,yaw=0){
    if(!engine||!plot.dataset.levels||!plot.clientWidth)return;
    const marks=plot.querySelectorAll('.chart-zone');
    let canvas=plot.querySelector('canvas');
    if(!canvas){
      canvas=document.createElement('canvas');
      canvas.setAttribute('aria-hidden','true');plot.prepend(canvas);
      let scheduled;
      plot.addEventListener('pointermove',e=>{
        if(motion.matches||scheduled)return;
        scheduled=requestAnimationFrame(()=>{
          scheduled=null;
          if(!plot.isConnected)return;
          const r=plot.getBoundingClientRect();
          drawPlot(plot,2*(e.clientX-r.left)/r.width-1);
        });
      });
      const refresh=()=>drawPlot(plot);
      for(const event of ['focusin','pointerover','click','pointerleave'])plot.addEventListener(event,refresh);
    }
    const rows=JSON.parse(plot.dataset.levels);
    const index=[...marks].findIndex(e=>e.classList.contains('picked'));
    plot.classList.toggle('plotted',engine.graph(canvas,rows,index,yaw));
  }
  function paint(now){
    raf=0;
    if(!engine||document.hidden||!signedIn())return;
    if(now-stamp<32&&!motion.matches){raf=requestAnimationFrame(paint);return;}
    const delta=Math.min(64,now-stamp);
    stamp=now;
    if(!motion.matches)clock+=delta*.001;
    const follow=motion.matches?1:1-Math.exp(-delta*.014);
    spin+=(turn-spin)*follow;tilt+=(pitch-tilt)*follow;
    if(visible&&hero.clientWidth){
      const enter=motion.matches?1:Math.min(1,(now-begin)/610);
      const intro=(1-enter)**3;
      const ok=engine.model(hero,view,{time:clock,spin:spin-intro*2.8,tilt:tilt+intro*.5,zoom:1+intro*.3});
      scene.classList.toggle('rendering',ok);
    }
    if(hover&&hover.isConnected&&!motion.matches){
      const progress=Math.min(1,(now-hoverStart)/830);
      engine.model(hover,hover.dataset.model,{time:.45+Math.sin(progress*Math.PI),mini:true,spin:Math.PI*(1-Math.cos(progress*Math.PI))});
      if(progress===1)hover=null;
    }
    if(!still()&&(hover||visible&&(now<until||Math.abs(spin-turn)>.002)))raf=requestAnimationFrame(paint);
  }
  function request(ms=0){
    until=Math.max(until,performance.now()+ms);
    if(!raf&&engine&&signedIn())raf=requestAnimationFrame(paint);
  }
  let hoverStart=0;
  function animateTile(e){
    if(!engine||still())return;
    const owner=e.target.closest('.side-link,[data-depth]');
    if(!owner||owner.contains(e.relatedTarget))return;
    const canvas=owner.querySelector('canvas[data-model]');
    if(!canvas)return;
    if(hover){
      const ctx=hover.getContext('2d');
      ctx.clearRect(0,0,128,128);ctx.drawImage(cache.get(hover.dataset.model),0,0);
    }
    hover=canvas;hoverStart=performance.now();request(880);
  }
  root.addEventListener('pointerover',animateTile);
  root.addEventListener('focusin',animateTile);
  const label=()=>{
    scene.disabled=motion.matches;
    scene.setAttribute('aria-label',({en:'Rotate model',ru:'Повернуть модель'})[document.documentElement.lang]||'Modeli fırlat');
  };
  label();
  new MutationObserver(label).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  motion.addEventListener('change',()=>{label();pitch=turn=0;request();});
  scene.onpointerdown=e=>{
    if(e.button!==0||still())return;
    scene.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,turn,pitch};
  };
  scene.onpointermove=e=>{
    if(still())return;
    if(drag&&drag.id===e.pointerId){
      turn=drag.turn+(e.clientX-drag.x)*.023;
      pitch=Math.max(-.68,Math.min(.68,drag.pitch+(e.clientY-drag.y)*.013));
    }else if(!drag){
      const r=scene.getBoundingClientRect();
      turn=Math.round(turn/(2*Math.PI))*2*Math.PI+(e.clientX-r.left-r.width/2)/r.width;
      pitch=(e.clientY-r.top-r.height/2)/r.height*.55;
    }
    request(1600);
  };
  scene.onpointerup=e=>{
    if(drag&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7)turn+=2*Math.PI;
    drag=null;request(1800);
  };
  scene.onclick=e=>{if(!e.detail){turn+=2*Math.PI;request(1800);}};
  scene.onlostpointercapture=scene.onpointercancel=()=>{drag=null;};
  scene.onpointerleave=()=>{if(!drag){pitch=0;turn=Math.round(turn/(2*Math.PI))*2*Math.PI;request(680);}};
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)request(2600);}).observe(scene);
  new ResizeObserver(()=>request(150)).observe(scene);
  window.addEventListener('resize',()=>{if(view==='reports')decorate();});
  document.addEventListener('visibilitychange',()=>request(1600));
  let source,flight;
  root.addEventListener('click',e=>{
    source=null;
    const icon=e.target.closest('.side-link,.overview-kpis .kpi-card')?.querySelector('canvas[data-model]');
    if(!icon||still()||!engine)return;
    const {left,top,width,height}=icon.getBoundingClientRect();
    source={icon,left,top,width,height};
    setTimeout(()=>{source=null;},180);
  },true);
  function launch(){
    flight?.remove();
    if(!source||still())return;
    const {icon,left,top,width,height}=source;
    source=null;
    const box=scene.getBoundingClientRect();
    const dx=box.left+box.width/2-left-width/2;
    const dy=box.top+box.height/2-top-height/2;
    const sprite=document.createElement('canvas');
    flight=sprite;
    sprite.width=sprite.height=128;
    sprite.getContext('2d').drawImage(icon,0,0);
    sprite.setAttribute('aria-hidden','true');
    Object.assign(sprite.style,{position:'fixed',left:left+'px',top:top+'px',width:width+'px',height:height+'px',zIndex:90,pointerEvents:'none'});
    document.body.append(sprite);
    sprite.animate([
      {transform:'scale(1)',opacity:1},
      {transform:'translate('+dx*.54+'px,'+(dy*.5-50)+'px) scale(1.8) rotate(-24deg)',opacity:.86,offset:.53},
      {transform:'translate('+dx+'px,'+dy+'px) scale(2.4) rotate(12deg)',opacity:0}
    ],{duration:440,easing:'cubic-bezier(.22,.6,.35,1)'}).onfinish=()=>sprite.remove();
  }
  function react(){
    if(!engine||still())return;
    begin=performance.now()-290;
    pitch=0;turn=Math.round(turn/(2*Math.PI))*2*Math.PI;
    request(1400);
  }
  root.addEventListener('change',e=>{
    if(e.target.matches('select,#calendar-date,input[type=radio]'))react();
  });
  root.addEventListener('click',e=>{
    if(e.target.closest('.lab-steps button,.segmented button,.chip,summary,.steps-toggle'))react();
  });
  function enter(){
    const next=root.querySelector('.workspace-page.is-active')?.id.slice(5);
    if(!signedIn()||!palettes[next])return;
    if(view!==next){
      const [a,b,fallback]=palettes[next];
      if(view&&source&&window.scrollY>0)window.scrollTo({top:0,behavior:'instant'});
      view=next;bar.dataset.section=root.dataset.room=view;
      root.style.setProperty('--room',a);root.style.setProperty('--glint',b);
      scene.firstChild.src='/assets/'+fallback+'.webp';
      scene.classList.remove('rendering');
      (view==='overview'?root.querySelector('.overview-welcome'):bar).append(scene);
      turn=pitch=tilt=spin=0;drag=null;begin=performance.now();
      if(!still()){
        launch();
        sky.getAnimations().forEach(a=>a.cancel());
        sky.animate([{transform:'scale(1.34) rotate(4deg)',opacity:.35},{transform:'none',opacity:1}],{duration:560,easing:'ease-out'});
        scene.animate([{transform:'perspective(720px) translateZ(135px) rotate(-14deg)',opacity:0},{transform:'none',opacity:1}],{duration:460,easing:'ease-out'});
      }
    }
    if(!loading){
      loading=import('/assets/signal-3d.js?v=rooms').then(({createWorkspace})=>{
        engine=createWorkspace();
        if(!engine)return;
        begin=performance.now();request(4300);decorate();
        const dock=[...root.querySelectorAll('.side-link .side-icon')];
        function prepare(){
          const slot=dock.shift();
          if(slot)tile(slot,slot.closest('.side-link').dataset.view);
          if(dock.length)requestAnimationFrame(prepare);
        }
        requestAnimationFrame(prepare);
      }).catch(()=>scene.classList.remove('rendering'));
    }
    request(4000);decorate();
  }
  const watcher=new MutationObserver(enter);
  watcher.observe(document.body,{attributes:true,attributeFilter:['class']});
  root.querySelectorAll('.workspace-page').forEach(el=>watcher.observe(el,{attributes:true,attributeFilter:['class']}));
  let pending;
  new MutationObserver(list=>{
    if(pending||!list.some(c=>[...c.addedNodes].some(n=>n.nodeType===1&&n.tagName!=='CANVAS')))return;
    pending=requestAnimationFrame(()=>{pending=null;decorate();});
  }).observe(root.querySelector('.workspace-main'),{childList:true,subtree:true});
  enter();
})();
