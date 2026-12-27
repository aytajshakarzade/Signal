// Loaded alongside the workspace. Each panel belongs to the current account and client.
(() => {
  'use strict';
  const {$,lang,t,add,button,field,post,event,take,transfer,actions,fail}=window.StudioPlus;
  const app=window.SignalApp;
  const date=ms=>new Date(ms).toLocaleDateString(lang());
  function panel(view,title,open=false){
    const node=add(null,'details','','sp-card');
    node.dataset.noTranslate='';node.open=open;
    add(node,'summary',title);
    $('#view-'+view).prepend(node);
    return add(node,'div','','sp-body');
  }
  function grid(root,rows){
    const wrap=add(root,'div','','sp-table'),table=add(wrap,'table');
    rows.forEach((row,i)=>{const tr=add(table,'tr');row.forEach(val=>add(tr,i?'td':'th',val??'—'));});
  }
  function posts(root,items){
    for(const [i,text] of items.entries()){
      const card=add(root,'article','','sp-post');
      add(card,'strong',String(i+1).padStart(2,'0'));
      add(card,'p',text);actions(card,text);
    }
  }
  function series(){
    const root=panel('studio',t('✦ Bir mövzudan 10 paylaşım','✦ Turn a topic into 10 posts','✦ 10 постов по одной теме'));
    const topic=field(root,t('Mövzu (4–500 simvol)','Topic (4–500 characters)','Тема (4–500 символов)'),'textarea',500);
    const output=add(null,'div');output.role='status';
    button(root,t('Seriya yarat','Create series','Создать серию'),async()=>{
      output.replaceChildren();
      const {ai,items,used}=await post('series',{text:topic.value});
      add(output,'small',ai?'Mimo AI · '+used+'/10'+(used<10?t(' · qalanları şablondur',' · remaining posts use templates',' · остальные по шаблону'):''):t('Şablonlar · AI redaktəsi tətbiq edilmədi','Templates · no AI edits','Шаблоны без ИИ'));
      posts(output,items);
    });
    root.append(output);
  }
  function roast(){
    const root=panel('connections',t('✦ Profilin zəif tərəfləri','✦ Profile roast','✦ Слабые места профиля'));
    add(root,'p',t('Son idxal etdiyin profilin paylaşımlarını müqayisə et.','Compare posts from your most recently imported profile.','Сравни публикации последнего импортированного профиля.'));
    const output=add(null,'div');output.role='status';
    button(root,t('Mimo ilə təhlil et','Analyze with Mimo','Разобрать с Мимо'),async()=>{
      output.replaceChildren();
      const r=await post('roast');
      add(output,'strong',r.target+' · '+(r.ai?'Mimo AI':t('Göstəricilərə əsasən','Based on metrics','По показателям')));
      r.items.forEach(x=>add(output,'p',x));posts(output,r.ideas);
    });
    root.append(output);
  }
  function voice(settings){
    const root=panel('brand',t('Yazı üslubumu öyrən','Learn my brand voice','Изучить мой стиль'));
    const msg=add(root,'p');msg.role='status';
    function show(style){
      msg.textContent=style?[t('Söz / cümlə','Words / sentence','Слов в предложении')+' · '+style.words,
        t('Suallar','Questions','Вопросы')+' · '+style.questions,'Emoji · '+style.emoji].join('   /   '):'';
    }
    show(settings.voice);
    const input=field(root,t('Nümunələr (80+ simvol). Boş saxlasan, son qaralamaların işlənəcək.','Samples (80+ characters). Leave empty to use your latest drafts.','Примеры (от 80 символов). Оставь пустым для анализа черновиков.'),'textarea',3500);
    add(root,'small',t('Studio və seriyalar üçün yalnız üslub göstəriciləri saxlanır.','Only style statistics are saved for Studio and series.','Для Студии и серий сохраняются только параметры стиля.'));
    button(root,t('Üslubu tətbiq et','Apply style','Применить стиль'),async()=>{
      const {style}=await post('voice',{text:input.value});show(style);input.value='';
    });
    button(root,t('Üslubu sil','Forget style','Удалить стиль'),async()=>{await post('voice',{remove:true});show(null);},'sp-link');
  }
  function watch(settings){
    const root=panel('competitors',t('Instagram · Həftəlik izləmə','Instagram · Weekly tracking','Instagram · Еженедельная динамика'));
    function show(data){
      root.replaceChildren();
      if(!data.tracking)return add(root,'p',t('Profil xidməti bağlı deyil.','Profile service unavailable.','Сервис профилей недоступен.'));
      const item=data.watch[0];
      if(item){
        add(root,'strong','@'+item.target);
        const rows=item.history;
        add(root,'p',item.failed?t('Alınmadı. Növbəti cəhd sabahdır.','Scan failed. Retrying tomorrow.','Повторим попытку завтра.'):
          rows.length?t('Növbəti yoxlama','Next scan','Следующая проверка')+' · '+date(item.next):t('İlk nəticə gözlənilir.','Waiting for first scan.','Ожидаем первый результат.'));
        if(rows.length)grid(root,[[t('Tarix','Date','Дата'),'Reels',t('Orta baxış','Avg views','Ср. просмотры'),'Δ'],...rows.map((r,i)=>[date(r.at),r.count,r.views,rows[i+1]?r.views-rows[i+1].views:'—'])]);
        button(root,t('Yenilə','Refresh','Обновить'),async()=>show(await post('settings')));
        button(root,t('Dayandır və sil','Stop and delete','Остановить и удалить'),async()=>{
          await post('watch',{remove:true,id:item.id});show(await post('settings'));
        },'sp-link');
      }else{
        const handle=field(root,'Instagram · @username','text',31);
        const agree=field(root,t('Bir profil indi və hər həftə yoxlanacaq. Hər yoxlama limitdən 1 sorğu istifadə edir (5 Reels).','Track one profile now and weekly. Each scan uses one profile request (5 Reels).','Проверять один профиль сейчас и каждую неделю. Каждый раз расходуется 1 запрос (5 Reels).'),'checkbox');
        button(root,t('İzləməyə başla','Track profile','Отслеживать'),async()=>{
          await post('watch',{target:handle.value,consent:agree.checked});show(await post('settings'));
        });
      }
    }
    show(settings);
  }
  function reviews(){
    const root=panel('settings',t('Signal Studio haqqında rəy','Review Signal Studio','Отзыв о Signal Studio'));
    const name=field(root,t('Görünən ad','Display name','Имя для публикации'),'text',45);
    const text=field(root,t('Təcrübən','Your experience','Твой опыт'),'textarea',500);
    const consent=field(root,t('Adımın və rəyimin saytda dərcinə razıyam.','I agree to publish my name and review on the site.','Согласен на публикацию имени и отзыва на сайте.'),'checkbox');
    const status=add(root,'p');status.role='status';
    button(root,t('Yoxlamaya göndər','Submit for review','На модерацию'),async()=>{
      await post('review',{name:name.value,text:text.value,consent:consent.checked});
      status.textContent=t('Yoxlamaya göndərildi.','Sent for moderation.','На модерации.');
    });
    button(root,t('Rəyimi sil','Remove my review','Удалить отзыв'),async()=>{
      await post('review',{remove:true});status.textContent=t('Silindi','Removed','Удалено');name.value=text.value='';consent.checked=false;
    },'sp-link');
  }
  function admin(){
    if(!window.SignalV3.boot?.superAdmin||$('#view-admin .sp-card'))return;
    const root=panel('admin',t('Ziyarətlər, dəstək və rəylər','Visits, support and reviews','Визиты, поддержка и отзывы'));
    const body=add(null,'div');
    const load=async(input={})=>{
      const data=await post('admin',input);body.replaceChildren();
      add(body,'p',t('Razılıq verən sessiyalar · 30 gün. Son addım 30 dəqiqəlik fasilədən sonra çıxış sayılır.','Consenting sessions · 30 days. Exits use the last step after 30 minutes of inactivity.','Сеансы с согласием за 30 дней. Выход — последний шаг после 30 минут бездействия.'));
      const labels=t('Giriş|Demo|Profil|Audit|Plan seçimi|Qeydiyyat forması|Hesab|Studio|Təqvim','Visit|Demo|Profile|Audit|Offer|Signup form|Account|Studio|Calendar','Визит|Демо|Профиль|Аудит|Тариф|Регистрация|Аккаунт|Студия|Календарь').split('|');
      grid(body,[[t('Mərhələ','Stage','Этап'),t('Sessiya','Sessions','Сеансы'),t('Çıxış','Exits','Выходы')],...data.funnel.map((r,i)=>[labels[i],r.visits,r.exits])]);
      for(const {id,kind,name,at,text,approved,reply} of data.messages){
        const box=add(body,'article','','sp-post');
        add(box,'strong',(name||t('Dəstək','Support','Поддержка'))+' · '+date(at));add(box,'p',text);
        if(kind==='review')button(box,approved?t('Gizlət','Hide','Скрыть'):t('Təsdiqlə və dərc et','Approve & publish','Опубликовать'),()=>load({id,approved:!approved}));
        else{
          const msg=field(box,t('Cavab','Reply','Ответ'),'textarea');msg.value=reply;
          button(box,t('Cavabı saxla','Save reply','Сохранить ответ'),()=>load({id,text:msg.value}));
        }
      }
    };
    button(root,t('Yenilə','Refresh','Обновить'),()=>load());root.append(body);
    root.parentNode.ontoggle=()=>{if(root.parentNode.open)load().catch(()=>body.textContent=fail());};
  }
  // A4 with a single embedded JPEG. Browser text rendering preserves AZ/RU glyphs offline.
  function pagePdf(jpeg,width,height){
    const chunks=[], offsets=[0];
    let length=0;
    const write=value=>{
      const bytes=typeof value==='string'?new TextEncoder().encode(value):value;
      chunks.push(bytes);length+=bytes.length;
    };
    const object=(n,body)=>{offsets[n]=length;write(n+' 0 obj\n'+body+'\nendobj\n');};
    write('%PDF-1.4\n');
    object(1,'<< /Type /Catalog /Pages 2 0 R >>');
    object(2,'<< /Type /Pages /Count 1 /Kids [3 0 R] >>');
    object(3,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Image 4 0 R >> >> /Contents 5 0 R >>');
    offsets[4]=length;
    write('4 0 obj\n<< /Type /XObject /Subtype /Image /Width '+width+' /Height '+height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpeg.length+' >>\nstream\n');
    write(jpeg);write('\nendstream\nendobj\n');
    const command='q 595 0 0 842 0 0 cm /Image Do Q\n';
    object(5,'<< /Length '+command.length+' >>\nstream\n'+command+'endstream');
    const start=length;
    write('xref\n0 6\n0000000000 65535 f \n');
    for(const pos of offsets.slice(1))write(String(pos).padStart(10,'0')+' 00000 n \n');
    write('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n');
    return new Blob(chunks,{type:'application/pdf'});
  }

  async function downloadReport(data,brand,color,logo,range){
    const canvas=document.createElement('canvas');
    canvas.width=1785;canvas.height=2526;
    const c=canvas.getContext('2d');c.scale(3,3);
    const rect=(x,y,w,h,fill)=>{c.fillStyle=fill;c.fillRect(x,y,w,h);};
    const line=(s,x,y,w,size=11,bold=false,ink='#181833',right=false)=>{
      c.font=(bold?'bold ':'')+size+'px Arial, sans-serif';
      c.fillStyle=ink;c.textAlign=right?'right':'left';
      let v=String(s??'—').replace(/\s+/g,' ').trim();
      if(c.measureText(v).width>w){
        while(v && c.measureText(v+'…').width>w)v=v.slice(0,-1);
        v+='…';
      }
      c.fillText(v,x,y);
    };
    const fmt=n=>n==null?'—':n.toLocaleString(lang(),{maximumFractionDigits:2});
    const er=n=>n==null?'—':fmt(n)+'%';
    rect(0,0,595,842,'white');rect(0,0,595,10,color);
    line(brand||'Signal Studio',36,55,398,23,true);
    line(range,36,80,400,11,false,'#50536a');
    if(logo){
      const k=Math.min(95/logo.width,54/logo.height);
      c.drawImage(logo,559-logo.width*k,25,logo.width*k,logo.height*k);
    }
    const heading=(y,labels)=>{
      rect(36,y-17,523,25,'#20213d');
      labels.forEach((v,i)=>line(v,[44,329,452,550][i],y,[210,80,110,90][i],10,true,'white',i>0));
    };
    heading(120,[t('Platforma','Platform','Платформа'),t('Paylaşım','Posts','Посты'),t('Baxış','Views','Просмотры'),'Median ER']);
    let y=147;
    for(const row of data.platforms.slice(0,9)){
      line(row.platform,44,y,200,11,true);
      line(fmt(row.posts),329,y,85,11,false,undefined,true);
      line(row.viewsAvailable?fmt(row.views):'—',452,y,112,11,false,undefined,true);
      line(er(row.medianEngagementRate),550,y,90,11,true,undefined,true);
      rect(36,y+6,523,1,'#e6e7ee');y+=24;
    }
    if(data.platforms.length>9)line('+ '+(data.platforms.length-9),44,y,200);
    y+=30;
    line(t('Son paylaşımlar','Recent posts','Последние публикации'),36,y,510,16,true);
    for(const row of data.items.slice(0,10)){
      y+=22;line(row.title||row.platform,36,y,425,11,true);
      line('ER '+er(row.engagementRate),559,y,95,10,true,undefined,true);
      y+=13;line(date(row.publishedAt)+'   /   '+row.platform+'   /   '+t('Baxış','Views','Просмотры')+' '+fmt(row.views),36,y,505,9,false,'#53566b');
      y+=5;
    }
    rect(36,799,523,2,color);line('Signal Studio',36,819,400,10,true);
    const jpeg=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.95));
    if(!jpeg)throw Error('PDF image unavailable');
    const pdf=pagePdf(new Uint8Array(await jpeg.arrayBuffer()),canvas.width,canvas.height);
    const a=document.createElement('a');a.download='Signal-Studio-'+new Date().toISOString().slice(0,10)+'.pdf';
    a.href=URL.createObjectURL(pdf);document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  }
  function reports(settings){
    const root=panel('reports',t('Brendli PDF və həftəlik hesabat','Branded PDF & weekly report','Фирменный PDF и недельная сводка'));
    if(settings.mail||settings.weekly){
      add(root,'p',t('Şəxsi hesabın son 7 gününün nəticələri hesabındakı e-poçta göndərilir.','Email a seven-day summary of your personal workspace to your account address.','Отправлять сводку за 7 дней из личного пространства на почту аккаунта.'));
      const label=()=>settings.weekly?t('Göndərişi dayandır','Unsubscribe','Отписаться'):t('Həftəlik e-poçt al','Subscribe weekly','Подписаться');
      button(root,label(),async b=>{await post('weekly',{enable:!settings.weekly});settings.weekly=!settings.weekly;b.textContent=label();});
    }else add(root,'small',t('E-poçt göndərişi bu hesab üçün əlçatan deyil.','Email delivery is unavailable for this account.','Рассылка недоступна для этого аккаунта.'));
    const brand=field(root,t('Brend / müştəri','Brand / client','Бренд / клиент'),'text',85);
    const color=field(root,t('Rəng','Color','Цвет'),'color');color.value='#7334ec';
    const logo=field(root,t('Loqo','Logo','Логотип'),'file');logo.accept='image/png,image/jpeg,image/webp';
    button(root,t('PDF kimi saxla','Save as PDF','Сохранить PDF'),async()=>{
      const s=app.state;
      const data=await app.api('/api/v3/metrics/snapshot?'+new URLSearchParams({period:s.reportPeriod||'week',platform:s.reportPlatform||'',from:s.reportFrom||'',to:s.reportTo||''}));
      if(!root.isConnected)return;
      if(!data.count)throw {detail:t('Bu dövr üçün məlumat yoxdur.','No data for this period.','Нет данных за этот период.')};
      const image=logo.files[0]?await thumbnail(logo.files[0],512):null;
      if(!root.isConnected)return;
      const period={week:7,month:30,year:365}[s.reportPeriod]||7;
      const end=s.reportTo?Date.parse(s.reportTo):Date.now();
      const range=(s.reportFrom||date(end-period*86400000))+' → '+date(end);
      await downloadReport(data,brand.value,color.value,image,range);
    });
  }
  async function thumbnail(file,size){
    if(file.size>15000000||!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error();
    const img=await createImageBitmap(file);
    const canvas=document.createElement('canvas'),ratio=Math.min(1,size/Math.max(img.width,img.height));
    canvas.width=Math.max(1,Math.round(img.width*ratio));canvas.height=Math.max(1,Math.round(img.height*ratio));
    canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);img.close();return canvas;
  }
  function media(settings){
    const feed=panel('studio',t('Instagram lentini sına','Instagram feed preview','Примерка ленты Instagram'));
    const files=field(feed,t('9 şəkilədək seç. Yerlərini dəyişmək üçün iki şəklə toxun.','Select up to 9 images. Tap two tiles to swap.','Выбери до 9 фото. Нажми на два, чтобы поменять местами.'),'file');
    files.multiple=true;files.accept='image/png,image/jpeg,image/webp';
    const gallery=add(feed,'div','','sp-feed');
    const status=add(feed,'p');status.role='status';
    files.onchange=async()=>{
      gallery.replaceChildren();status.textContent='';
      let selected;
      files.disabled=true;
      try{
        for(const file of [...files.files].slice(0,9)){
          const thumb=await thumbnail(file,540);
          const tile=button(gallery,'',b=>{
            if(!selected){selected=b;b.classList.add('sp-selected');return;}
            if(b!==selected){const old=selected.firstChild;selected.append(b.firstChild);b.append(old);}
            selected.classList.remove('sp-selected');selected=null;
          },'sp-photo');
          tile.setAttribute('aria-label',String(gallery.childElementCount));tile.append(thumb);
        }
      }catch{status.textContent=fail();}finally{files.disabled=false;}
    };
    const cover=panel('lab',t('Reels üz qabığı','Reels cover','Обложка Reels'));
    const file=field(cover,'PNG / JPEG / WebP · 15 MB','file');file.accept=files.accept;
    const result=add(cover,'div');result.role='status';
    file.onchange=async()=>{
      file.disabled=true;result.replaceChildren();
      try{
        const canvas=await thumbnail(file.files[0],960);result.append(canvas);
        const px=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
        let low=0,high=0;
        for(let i=0;i<px.length;i+=4){
          const y=.21*px[i]+.72*px[i+1]+.07*px[i+2];
          if(y<70)low++;if(y>190)high++;
        }
        add(result,'p',t('Tünd / açıq sahə','Dark / light area','Тёмная / светлая область')+' · '+[low,high].map(n=>Math.round(n*400/px.length)+'%').join(' / '));
        add(result,'p',Math.abs(canvas.width/canvas.height-9/16)>.03?t('9:16 kəsimini yoxla.','Check the 9:16 crop.','Проверь кадрирование 9:16.'):'9:16 ✓');
        if(!settings.cover)return add(result,'small',t('Yalnız cihazda analiz · AI əlçatan deyil.','Local check only · AI unavailable.','Локальный анализ · ИИ недоступен.'));
        const notes=add(result,'div');
        button(result,t('Şəkli Mimo AI ilə yoxla','Send image to Mimo AI','Отправить в Мимо ИИ'),async()=>{
          const data=await post('cover',{image:canvas.toDataURL('image/jpeg',.75)});
          notes.replaceChildren();add(notes,'strong',t('Mimo-nun tövsiyə etdiyi yoxlamalar','Checks suggested by Mimo','Что проверить по совету Мимо'));data.items.forEach(note=>add(notes,'p',note));
        });
      }catch{result.textContent=fail();}finally{file.disabled=false;}
    };
  }
  function clear(){document.querySelectorAll('.sp-card,.sp-print').forEach(n=>n.remove());}
  async function init(ready=false){
    clear();
    if(!app.state.user)return;
    const quick=panel('overview',t('3 addımda başla','Quick start in 3 steps','Старт за 3 шага'),true);
    [t('Profil əlavə et','Add a profile','Добавить профиль'),t('Mətn yarat','Create a post','Создать пост'),t('Planlaşdır','Schedule','Запланировать')].forEach((label,i)=>button(quick,(i+1)+' · '+label,()=>app.showView(['connections','studio','calendar'][i])));
    button(quick,t('Tam tur','Full tour','Полный тур'),()=>$('#restart-tour').click(),'sp-link');
    const help=panel('settings',t('Dəstək','Support','Поддержка'));
    button(help,t('Müraciət et və ya cavabı yoxla','Contact support or check a reply','Написать или проверить ответ'),window.StudioPlus.support);
    reviews();series();roast();
    if($('#view-admin.is-active'))admin();
    if(ready){
      event('account');
      const draft=take('draft'),ticket=take('profile');
      if(draft)transfer(draft);
      if(ticket){
        try{
          const r=await post('claim',{ticket});
          if(!quick.isConnected)return;
          add(quick,'h3','@'+r.target+' · '+t('Şəxsi hesaba əlavə edildi','Saved to personal workspace','Добавлено в личный аккаунт'));
          r.findings.forEach(x=>add(quick,'p',x));posts(quick,r.ideas);
          window.SignalV3.sources=null;app.reloadMetrics?.();
        }catch(err){add(quick,'p',err.detail||fail());}
      }
    }
    let settings;
    try{settings=await post('settings');}catch{if(quick.isConnected)add(quick,'p',fail());return;}
    if(!quick.isConnected)return;
    voice(settings);watch(settings);media(settings);reports(settings);
  }
  window.addEventListener('signal:ready',()=>init(true));
  window.addEventListener('signal:scope',()=>init());
  window.addEventListener('signal:logout',clear);
  window.addEventListener('signal-language-change',()=>init());
  window.addEventListener('signal:view',({detail:{name}})=>{
    if(name==='admin')admin();
    if(name==='studio'||name==='calendar')event(name==='studio'?name:'plan');
  });
})();
