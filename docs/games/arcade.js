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
    document.getElementById('jf-submit')?.remove();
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
    last={day,mode,score,progress:extra.level??extra.depth_m??extra.routed};
    if(['greedy-bubble','switchyard','blind-dive'].includes(slug))offerScore(last);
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
  const arcadeAPI='https://khzvcehablbypvmedefz.supabase.co/rest/v1/rpc/'
  const publishable='sb_publishable_F76Lt3oHoE8Qz9lYezqvXg_yvsDOxsd'
  async function rpc(method,data){
    const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),15000)
    try{
      const res=await fetch(arcadeAPI+method,{
        method:'POST',headers:{apikey:publishable,'Content-Type':'application/json'},
        body:JSON.stringify(data),signal:abort.signal,cache:'no-store'
      })
      if(!res.ok)throw Error('Leaderboard unavailable')
      return await res.json()
    }finally{clearTimeout(timer)}
  }
  let temporaryId;
  function browserId(){
    const key='orbit.player.v1',saved=get(key);
    if(/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(saved))return saved;
    temporaryId??=crypto.randomUUID();
    put(key,temporaryId);
    return temporaryId;
  }
  function leaderboardButton(result){
    if(!['blind-dive','greedy-bubble','switchyard'].includes(slug))return '';
    return '<button type="button" data-board="'+(result?'result':'menu')+'" style="color:'+games[i][2]+'">🏆 Top 10</button>';
  }
  // Keep the score optional and the replay button available during requests.
  function offerScore(entry){
    const anchor=document.querySelector(slug==='greedy-bubble'?'#results h2':'.over-score-box');
    if(!anchor||!entry.score)return;
    const box=document.createElement('div');
    box.id='jf-submit';box.className='no-steer';
    box.innerHTML=`<style>
      #jf-submit{box-sizing:border-box;width:100%;max-width:360px;margin:10px auto 13px;padding:12px;border:1px solid #ffce67;border-radius:15px;background:linear-gradient(115deg,#38293b,#141931 75%);box-shadow:0 0 17px #ffc14524,inset 0 1px #fff2;letter-spacing:normal;text-transform:none;line-height:1.25;text-align:left}
      aside #jf-submit{width:91%}
      aside:has(#jf-submit) #action{margin-block:2.6cqw}
      aside:has(#jf-submit) :is(#choices,#audio){display:inline-flex;vertical-align:middle;margin:0}
      aside:has(#jf-submit) h2{margin-block:1cqw;font-size:8cqw}
      aside:has(#jf-submit) #detail .row{padding-block:.65cqw}
      #jf-submit .jf-heading{display:flex;align-items:center;gap:10px;margin:0}
      #jf-submit .jf-cup{font:28px/1 system-ui;filter:drop-shadow(0 2px 6px #fbaa1544)}
      #jf-submit [role=status]{display:block;color:#fff5d7;font:800 19px/1.14 system-ui;letter-spacing:-.5px;overflow-wrap:anywhere}
      #jf-submit .jf-sub{display:block;color:#ffda89;font:700 11px/1.35 system-ui;letter-spacing:1px;margin-top:3px}
      #jf-submit form{display:flex;gap:8px;margin:11px 0 0}
      #jf-submit form[hidden]{display:none}
      #jf-submit :is(input,button){box-sizing:border-box;height:46px;margin:0;border-radius:10px;min-width:0;touch-action:manipulation;letter-spacing:normal;text-transform:none;pointer-events:auto}
      #jf-submit input{flex:1;width:0;font:16px system-ui;background:#090f24;color:white;border:1px solid #948aa3;padding:0 10px;user-select:text;-webkit-user-select:text}
      #jf-submit input::placeholder{color:#c9c7da}
      #jf-submit button{font:850 16px system-ui;background:linear-gradient(#ffe599,#ffb831);color:#2e1900;cursor:pointer;padding:0 14px;width:auto;border:0;box-shadow:0 3px #bc6b0e}
      #jf-submit button:disabled{opacity:.65}
      #jf-submit button[data-board]{height:32px;font-size:14px;background:transparent;color:#ffda89;text-decoration:underline;box-shadow:none;margin-top:5px}
      @media(max-width:360px),(max-height:650px){
        #jf-submit{padding:9px;margin-block:7px}
        #jf-submit form{gap:6px;margin-top:8px}
        #jf-submit button{font-size:14px;padding-inline:9px}
        #jf-submit [role=status]{font-size:17px}
        #jf-submit .jf-sub{font-size:10px;letter-spacing:.6px}
      }
      .over-card:has(#jf-submit) .trace-box{margin-bottom:10px}
      @media(max-height:720px){
        .over-card:has(#jf-submit){padding-block:12px}
        .over-card:has(#jf-submit) :is(.over-score-box,.stats-grid,.trace-box,.over-cause,.over-top){margin-bottom:6px}
        .over-card:has(#jf-submit) :is(.over-score-box,.stat-cell,.trace-box){padding-block:5px}
      }
    </style><div class="jf-heading"><span class="jf-cup" aria-hidden="true">🏆</span><div><span role="status">Post your score</span><span class="jf-sub">GLOBAL TOP 10 · ${entry.score.toLocaleString()} PTS</span></div></div>
    <form><input required maxlength="16" pattern="[A-Za-z0-9_]{1,16}" title="Use letters, numbers or underscores" aria-label="Public nickname" placeholder="Nickname" autocomplete="off" autocapitalize="off" spellcheck="false"><button type="submit">Post score</button></form>`;
    anchor.after(box);
    const panel=anchor.closest('aside,.overlay-panel');
    if(panel)panel.scrollTop=0;
    const form=box.querySelector('form'),input=form.querySelector('input'),btn=form.querySelector('button'),msg=box.querySelector('[role=status]');
    input.value=get('orbit.nickname')||'';
    function finish(message){
      form.hidden=true;
      msg.textContent=message;
      const view=document.createElement('button');
      view.type='button';view.dataset.board='result';view.textContent='View top 10';
      box.append(view);
    }
    form.onsubmit=async e=>{
      e.preventDefault();
      if(last!==entry||entry.posting||form.hidden)return;
      entry.posting=btn.disabled=input.disabled=true;
      const name=input.value;
      msg.textContent='Posting your score…';
      try{
        const ok=await rpc('arcade_submit',{p_game:slug,p_player:browserId(),p_name:name,p_points:entry.score,p_progress:entry.progress});
        if(ok){put('orbit.nickname',name);entry.posted=true}
        if(last!==entry)return;
        finish(ok?'✓ Score posted as '+name:'Only your best top 10 score counts.');
      }catch{
        btn.disabled=input.disabled=false;
        msg.textContent='Couldn’t confirm the post. Try again.';
      }finally{entry.posting=false}
    };
    // The server also checks the cutoff atomically when the player submits.
    rpc('arcade_top',{p_game:slug}).then(rows=>{
      if(last!==entry||entry.posting||form.hidden||input===document.activeElement)return;
      if(rows.length===10&&entry.score<=rows[9].points)finish('Beat '+rows[9].points.toLocaleString()+' to enter the top 10.');
    }).catch(()=>{}); // A failed lookup should not prevent submission.
  }
  async function openBoard(result){
    const entry=result?last:null;
    const pop=document.createElement('dialog');
    pop.id='jf-board';pop.className='no-steer';pop.setAttribute('aria-label',games[i][1]+' leaderboard');
    pop.style.setProperty('--rank-color',games[i][2]);
    pop.innerHTML=`<style>
      #jf-board{box-sizing:border-box;position:fixed;inset:0;margin:auto;width:min(92vw,375px);max-height:91dvh;padding:22px;border:1px solid #405478;border-radius:20px;overflow:auto;background:linear-gradient(145deg,#182642,#080f21);color:#f5faff;touch-action:pan-y;text-align:left;font:15px/1.45 system-ui;letter-spacing:normal;text-transform:none}
      #jf-board::backdrop{background:#020613d6}
      #jf-board *{box-sizing:border-box;touch-action:pan-y;pointer-events:auto}
      #jf-board div{font:bold 23px system-ui}
      #jf-board small{color:var(--rank-color);font:bold 11px system-ui;letter-spacing:2px}
      #jf-board button{position:static;cursor:pointer;color:#081425;background:var(--rank-color);font:700 14px system-ui;min-width:0;width:auto;margin:0;padding:10px 13px;border:0;border-radius:12px;height:42px;box-shadow:none;text-transform:none;letter-spacing:normal;touch-action:manipulation}
      #jf-board button:first-of-type[data-back]{float:right;background:#ffffff16;color:white}
      #jf-board p{font:14px/1.45 system-ui;color:#d1e0fa;margin:12px 0}
      #jf-board ol{padding:0;margin:12px 0 0;list-style:none}
      #jf-board li{display:flex;justify-content:space-between;border-top:1px solid #ffffff19;padding:7px 3px;font:600 14px system-ui;font-variant-numeric:tabular-nums}
      #jf-board li:first-child{color:#ffdc75}
      #jf-board li.mine{color:var(--rank-color)}
    </style><button data-back autofocus>Back</button><small>GLOBAL TOP 10</small>
    <div></div><p>All modes · Best per browser</p><p role="status">Loading scores…</p>
    <ol></ol>`;
    const el=s=>pop.querySelector(s),msg=el('[role=status]');
    el('div').textContent=games[i][1];
    el('[data-back]').onclick=()=>pop.close();
    pop.onclose=()=>pop.remove();
    document.body.append(pop);pop.showModal();
    const top=()=>rpc('arcade_top',{p_game:slug});
    function draw(rows,own){
      el('ol').replaceChildren(...rows.map(({nickname,points},k)=>{
        const row=document.createElement('li'),score=document.createElement('span');
        row.textContent=(k+1)+'.  '+nickname;
        score.textContent=points.toLocaleString();
        row.append(score);
        if(own===nickname&&points===entry?.score)row.className='mine';
        return row;
      }));
    }
    try{
      const rows=await top();
      if(!pop.open)return;
      draw(rows,entry?.posted?get('orbit.nickname'):null);
      msg.textContent=entry?.posted?'Score posted.':!rows.length?'No scores yet. Be the first!':'';
    }catch{msg.textContent='Scores unavailable. You can still play.'}
  }
  function links(result=false){
    if(!result&&slug==='greedy-bubble')document.getElementById('jf-submit')?.remove();
    let n=(i+1+Math.max(number-1,0)%(games.length-1))%games.length;
    if(result&&last&&!last.shown){last.shown=true;track('recommendation_view',{target_game:games[n][0],game_mode:last.mode})}
    const url=base+games[n][0]+'/?from='+slug+(last?.mode==='daily'?'&daily=1':n>=2?'&mode=endless':'');
    return '<div class="jf-links no-steer"><a href="/games/?from='+slug+((result?last?.mode==='daily':daily)?'#daily':'')+'">← Arcade</a>'+
      leaderboardButton(result)+(result?'<button type="button" data-copy>Copy score</button><a style="color:'+games[n][2]+'" href="'+url+'" data-target="'+games[n][0]+'">Try '+games[n][1]+' →</a>':
      (i>=2?'':'<a href="'+page+(daily?'':'?daily=1')+'">'+(daily?'Daily · Switch to classic':'Play daily')+'</a>')+'<button type="button" data-privacy>Analytics · '+(allow?'On':'Off')+'</button>')+'</div>';
  }
  function summary(){
    if(i<0)return 'JF Arcade · '+date()+'\n'+games.map(([k,name],j)=>name+' · '+(record(j).today?.toLocaleString()??'—')).join('\n')+'\n'+location.origin+base+'#daily';
    if(!last)return '';
    return games[i][1]+(last.mode==='daily'?' · Daily '+last.day:'')+' · '+last.score.toLocaleString()+' points\n'+location.origin+page+(last.mode==='daily'?'?daily=1':i>=2?'?mode=endless':'');
  }
  document.addEventListener('click',async e=>{
    let el=e.target.closest('a,button');if(!el)return;
    if(el.hasAttribute('data-board'))openBoard(el.dataset.board==='result');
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
    if(document.querySelector('#jf-options[open],#jf-board[open]')||e.target.closest?.('.jf-links,#jf-submit'))e.stopImmediatePropagation();
  },true);
  window.Arcade={games,date,track,seed,rng,start,end,pause,links,record,daily,privacy,
    get allowed(){return allow},get playing(){return !!run}};
  document.addEventListener('DOMContentLoaded',()=>{
    document.querySelectorAll('[data-arcade]').forEach(el=>el.innerHTML=links(el.dataset.arcade==='result'));
    configure(get(choice));
  });
})();
