// Shared only by the blog editions. Gameplay and local records never depend on GA.
(() => {
  const games = [
    ['greedy-bubble','Greedy Bubble','#ff98da'],
    ['one-more-orbit','One More Orbit','#90caff'],
    ['blind-dive','Blind Dive','#60ead5'],
    ['switchyard','Switchyard','#ffbe3b']
  ];
  const slug = location.pathname.split('/')[2]?.replace('index.html','') || 'arcade';
  const i = games.findIndex(g => g[0] === slug);
  const base = '/games/';
  const params = new URLSearchParams(location.search);
  const daily = params.get('daily') === '1';
  const date = () => {
    const d = new Date();
    return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  };
  const get = key => {try{return localStorage.getItem(key)}catch{return null}};
  const put = (key,val) => {try{localStorage.setItem(key,val)}catch{}};
  const parse = key => {try{return JSON.parse(get(key))}catch{return null}};
  const id='G-725HB2N4HL', choice='jf-arcade-consent-v1', log='jf-arcade-days-';
  const prod=location.origin==='https://ferraijv.github.io' && window.top===window.self;
  let allow=false, loaded=false, visits=false, run=null, last=null, number=0;
  const tag=function(){(window.dataLayer??=[]).push(arguments)};
  const page=slug==='arcade'?base:base+slug+'/';
  const source=['arcade',...games.map(g=>g[0])].includes(params.get('from'))?params.get('from'):'direct';
  function track(event,data={}){
    if(!allow||!prod)return;
    tag('event',event,{send_to:id,game_id:slug,entry_point:source,...data});
  }
  function configure(value){
    allow=value==='yes';
    if(prod){
      window['ga-disable-'+id]=!allow;
      if(loaded)tag('consent','update',{analytics_storage:allow?'granted':'denied'});
      if(allow&&!loaded){
        loaded=true;
        tag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
        tag('js',new Date());
        tag('config',id,{cookie_prefix:'jfarcade',cookie_domain:'none',cookie_path:base,
          send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,
          page_location:location.origin+page,page_referrer:''});
        const script=document.createElement('script');
        script.async=true;script.referrerPolicy='no-referrer';
        script.src='https://www.googletagmanager.com/gtag/js?id='+id;
        document.head.append(script);
      }
      if(allow&&!visits){visits=true;track('page_view',{page_location:location.origin+page,page_referrer:''})}
    }
    if(!allow&&value==='no'){
      try{
        for(const [key] of games)localStorage.removeItem(log+key);
        localStorage.removeItem('gb-last-play-day');
        localStorage.setItem('gb-analytics-choice-v1','no');
        for(const part of document.cookie.split(';')){
          const key=part.split('=')[0].trim();
          if(key.startsWith('jfarcade_')||key.startsWith('greedybubble_'))
            document.cookie=key+'=; Max-Age=0; Path='+(key.startsWith('jfarcade_')?base:base+'greedy-bubble/')+'; Secure';
        }
      }catch{}
    }
    document.querySelectorAll('[data-privacy]').forEach(el=>el.textContent='Analytics · '+(allow?'On':'Off'));
    document.querySelectorAll('[data-ask]').forEach(el=>el.hidden=!!value);
  }
  function consent(yes){
    put(choice,yes?'yes':'no');configure(yes?'yes':'no');
    document.getElementById('jf-options')?.close();
  }
  window.addEventListener('pageshow',e=>{if(e.persisted)configure(get(choice))});
  window.addEventListener('storage',e=>{if(e.key===choice||!e.key)configure(get(choice))});
  function privacy(){
    let p=document.getElementById('jf-options');
    if(!p){
      p=document.createElement('dialog');p.id='jf-options';p.className='no-steer';
      p.setAttribute('aria-label','Arcade analytics');
      p.innerHTML='<strong>Share arcade stats?</strong><p>Optional Google Analytics across these four games and the arcade uses cookies, device information and local play dates to measure plays, scores, retries, return visits and game switches. No ad personalization. Your scores stay saved either way.</p><a target="_blank" rel="noreferrer" href="https://policies.google.com/technologies/partner-sites">How Google uses data ↗</a><div><button data-choice="no">No thanks</button><button data-choice="yes">Allow</button></div>';
      document.body.append(p);
    }
    p.showModal();
  }
  function seed(key){
    let v=2166136261;
    for(const c of slug+(run?.day??date())+key)v=Math.imul(v^c.charCodeAt(0),16777619);
    return v>>>0;
  }
  function rng(key){
    if(!daily)return Math.random;
    let v=seed(key);
    return ()=>{v=(Math.imul(1664525,v)+1013904223)>>>0;return v/4294967296};
  }
  function start(mode=daily?'daily':'classic'){
    if(run)end(0,'abandoned');
    last=null;
    const day=date();
    if(allow&&prod){
      const now=Date.parse(day)/86400000, past=parse(log+slug);
      if(!past||past.last!==now){
        if(past&&now>past.last)track('return_play',{days_since_first:now-past.first,days_since_last:now-past.last});
        put(log+slug,JSON.stringify({first:past?.first??now,last:now}));
      }
    }
    run={mode,day,start:performance.now(),paused:0};
    const data={run_number:++number,game_mode:mode};
    track('game_start',data);
    if(number>1)track('retry',data);
    if(number===1&&source!=='arcade'&&source!=='direct'&&source!==slug)track('cross_game_start',{...data,from_game:source});
    if(mode==='daily')track('daily_start',data);
  }
  function pause(stop){
    if(!run)return;
    if(stop&&!run.paused)run.paused=performance.now();
    if(!stop&&run.paused){run.start+=performance.now()-run.paused;run.paused=0}
  }
  function end(score,cause,extra={}){
    if(!run)return;
    const {mode,day,start,paused}=run;
    const data={score,game_mode:mode,end_reason:cause,run_number:number,duration_ms:Math.round((paused||performance.now())-start),...extra};
    run=null;
    track('run_end',data);
    if(cause==='abandoned')return;
    last={day,mode,score};
    if(mode==='daily'){
      track('daily_complete',data);
      const key='jf-daily-'+slug,old=parse(key);
      if(old?.day!==day||score>old.score)put(key,JSON.stringify({day,score}));
    }
  }
  function record(n){
    const key=games[n][0],d=parse('jf-daily-'+key);
    const today=d?.day===date()?d.score:null;
    const best=[parse('greedy-bubble-v2')?.best,parse('omoBranchBest'),parse('blind_dive_endless_score'),parse('switchyard_v2_endless_score')][n];
    const nativeDaily=n===2?parse('blind_dive_daily_score_'+date()):n===3?parse('switchyard_v2_daily_score_'+date()):null;
    return {best:best||0,today:nativeDaily??today};
  }
  function links(result=false){
    let n=(i+1+Math.max(number-1,0)%(games.length-1))%games.length;
    if(result&&last&&!last.shown){last.shown=true;track('recommendation_view',{target_game:games[n][0],game_mode:last.mode})}
    const url=base+games[n][0]+'/?from='+slug+(last?.mode==='daily'?'&daily=1':n>=2?'&mode=endless':'');
    return '<div class="jf-links no-steer"><a href="/games/?from='+slug+((result?last?.mode==='daily':daily)?'#daily':'')+'">← Arcade</a>'+
      (result?'<button type="button" data-copy>Copy score</button><a style="color:'+games[n][2]+'" href="'+url+'" data-target="'+games[n][0]+'">Try '+games[n][1]+' →</a>':
      (i>=2?'':'<a href="'+page+(daily?'':'?daily=1')+'">'+(daily?'Daily · Switch to classic':'Play daily')+'</a>')+'<button type="button" data-privacy>Analytics · '+(allow?'On':'Off')+'</button>')+'</div>';
  }
  function summary(){
    if(i<0)return 'JF Arcade · '+date()+'\n'+games.map(([k,name],j)=>name+' · '+(record(j).today?.toLocaleString()??'—')).join('\n')+'\n'+location.origin+base+'#daily';
    if(!last)return '';
    return games[i][1]+(last.mode==='daily'?' · Daily '+last.day:'')+' · '+last.score.toLocaleString()+' points\n'+location.origin+page+(last.mode==='daily'?'?daily=1':i>=2?'?mode=endless':'');
  }
  document.addEventListener('click',async e=>{
    let el=e.target.closest('a,button');if(!el)return;
    if(el.hasAttribute('data-privacy'))privacy();
    if(el.dataset.choice)consent(el.dataset.choice==='yes');
    if(el.dataset.target)track(i<0?'arcade_select':'cross_game_click',{target_game:el.dataset.target,game_mode:el.href.includes('daily=1')?'daily':'classic'});
    if(el.hasAttribute('data-copy')){
      const msg=summary();if(!msg)return;
      const label=el.textContent;
      try{await navigator.clipboard.writeText(msg);track('score_copied');el.textContent='Copied!'}
      catch{window.prompt('Copy your result',msg);return}
      el.disabled=true;setTimeout(()=>{el.textContent=label;el.disabled=false},1700);
    }
  });
  window.addEventListener('keydown',e=>{
    if(document.querySelector('#jf-options[open]')||e.target.closest?.('.jf-links'))e.stopImmediatePropagation();
  },true);
  window.Arcade={games,date,track,seed,rng,start,end,pause,links,record,daily,privacy,
    get allowed(){return allow},get playing(){return !!run}};
  document.addEventListener('DOMContentLoaded',()=>{
    document.querySelectorAll('[data-arcade]').forEach(el=>el.innerHTML=links(el.dataset.arcade==='result'));
    configure(get(choice));
  });
})();
