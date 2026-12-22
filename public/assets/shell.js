// Only the public homepage defers the full editor and workspace.
(() => {
  const params = new URLSearchParams(location.search);
  const explicit = params.get('auth');
  let loading;
  const load = () => loading ||= (async () => {
    const styles = [...document.querySelectorAll('[data-shell-style]')];
    await Promise.all(styles.map(meta => new Promise((resolve,reject) => {
      if (meta.dataset.loaded) return resolve();
      const link=document.createElement('link');
      link.rel='stylesheet';
      link.href=meta.dataset.shellStyle;
      link.onload=()=>{meta.dataset.loaded='1';resolve();};
      link.onerror=()=>{link.remove(); reject(new Error('stylesheet'));};
      meta.after(link);
    })));
    for (const meta of document.querySelectorAll('[data-shell-script]')) {
      if (meta.dataset.loaded) continue;
      await new Promise((resolve,reject)=>{
        const script=document.createElement('script');
        script.src=meta.dataset.shellScript;
        script.onload=()=>{meta.dataset.loaded='1';resolve();};
        script.onerror=()=>{script.remove(); reject(new Error('script'));};
        meta.after(script);
      });
    }
    await window.SignalApp.ready;
  })().catch(err=>{loading=null;throw err;});

  let last=0;
  async function enter(mode,plan) {
    const run=++last;
    document.documentElement.classList.add('opening-studio');
    try {
      await load();
      if (run===last && mode) window.SignalApp.enter(mode,plan);
    } catch {
      const message=document.querySelector('#toast');
      message.textContent=({en:'Could not load. Try again.',ru:'Ошибка загрузки. Повторите попытку.'})[document.documentElement.lang]||'Yüklənmədi. Yenidən cəhd et.';
      message.classList.add('show','load-error');
      setTimeout(()=>message.classList.remove('show','load-error'),4500);
    } finally {
      if(run===last) document.documentElement.classList.remove('opening-studio');
    }
  }
  document.addEventListener('click',event=>{
    const btn=event.target.closest('[data-auth],[data-offer],[data-login]');
    if (!btn || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button!==0) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    btn.closest('dialog[open]')?.close();
    enter(btn.dataset.auth || (btn.hasAttribute('data-login')?'login':'register'),btn.dataset.offer);
  },true);
  const year=document.getElementById('footer-year');
  if(year) year.textContent=String(new Date().getFullYear());
  if (['register','login'].includes(explicit) && !params.has('reset') && !params.has('verifyRecovery')) {
    const clean=new URL(location.href);
    clean.searchParams.delete('auth'); clean.searchParams.delete('plan');
    history.replaceState(null,'',clean);
    enter(explicit,params.get('plan'));
  } else if (['ref','checkout','billing','reset','verifyRecovery','oauth','code','error'].some(k=>params.has(k))) {
    enter();
  } else {
    fetch('/api/me?optional=1').then(r=>r.ok?r.json():null).then(r=>{
      if(r?.user && !loading) enter();
    }).catch(()=>{ /* Visitors can still use the public pages offline. */ });
  }
})();
