(() => {
  if (document.getElementById('livescore-ext-host')) return;
  const host=document.createElement('div');
  host.id='livescore-ext-host';
  host.style.cssText='position:fixed!important;right:var(--ls-edge,20px);bottom:var(--ls-edge,20px);z-index:2147483647!important;pointer-events:auto!important;max-width:calc(var(--ls-client-w,100vw) - 16px);';
  const shadow=host.attachShadow({mode:'open'});
  const icons={
    grip:'<svg viewBox="0 0 16 16" fill="currentColor"><circle cx="5" cy="3" r="1.3"/><circle cx="11" cy="3" r="1.3"/><circle cx="5" cy="8" r="1.3"/><circle cx="11" cy="8" r="1.3"/><circle cx="5" cy="13" r="1.3"/><circle cx="11" cy="13" r="1.3"/></svg>',
    chevron:'<svg viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></svg>',
    more:'<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></svg>',
    close:'<svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg>',
    arrows:'<svg viewBox="0 0 24 24"><path d="M4 7h15m-4-4 4 4-4 4M20 17H5m4-4-4 4 4 4"/></svg>',
    external:'<svg viewBox="0 0 24 24"><path d="M13 5h6v6m0-6-9 9m7-1v6H5V7h6"/></svg>'
  };
  shadow.innerHTML=`
  <style>
    :host{all:initial;--ls-edge:20px;color-scheme:dark;font-family:Inter,"Segoe UI",system-ui,sans-serif}
    @media(max-width:390px),(max-height:480px){:host{--ls-edge:8px}}
    *{box-sizing:border-box} [hidden]{display:none!important}
    .shell{--bg:#151b20;--surface:#202a30;--fg:#f4f6f6;--muted:#a6b1b7;--line:#35434a;--accent:#a5e1bd;--red:#ffc0a8;--shadow:0 2px 4px #0003,0 12px 32px #0005;position:relative;width:min(312px,calc(var(--ls-client-w,100vw) - var(--ls-edge) - var(--ls-edge)));max-height:calc(var(--ls-client-h,100vh) - var(--ls-edge) - var(--ls-edge));background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:12px;box-shadow:var(--shadow);font-size:13px;line-height:1.45;overflow:auto;isolation:isolate;color-scheme:dark;scrollbar-width:thin}
    .shell.light{--bg:#fff;--surface:#f1f4f1;--fg:#182523;--muted:#52625e;--line:#dbe3de;--accent:#1c6945;--red:#9b3924;--shadow:0 2px 4px #14292012,0 12px 30px #14292020;color-scheme:light}
    .shell.expanded{width:min(350px,calc(var(--ls-client-w,100vw) - var(--ls-edge) - var(--ls-edge)))}
    button,a,input{font:inherit} button{border:0;background:none;color:inherit;cursor:pointer}
    button:focus-visible,a:focus-visible,input:focus-visible{outline:2px solid var(--accent);outline-offset:-2px;border-radius:5px}
    button:hover{background:var(--surface)} button:disabled{opacity:.5;cursor:default}
    .icon{display:inline-grid;place-items:center;width:32px;height:32px;border-radius:6px;color:var(--muted);flex:none}
    svg{width:17px;height:17px;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;fill:none}
    .drag{touch-action:none;cursor:grab;width:24px;height:32px;color:var(--muted);display:grid;place-items:center;flex:none}
    .drag svg{width:13px;stroke:none}.drag:active{cursor:grabbing}
    header{display:flex;align-items:center;gap:5px;padding:5px 9px 3px}
    .phase{font-size:10px;font-weight:700;color:var(--muted);display:flex;align-items:center;gap:5px;white-space:nowrap;text-transform:uppercase;letter-spacing:.04em;min-width:0}
    .phase #phaseText{overflow:hidden;text-overflow:ellipsis}
    .phase.live{color:var(--accent)}.phase.stale{color:var(--red)}
    .dot{height:6px;width:6px;background:currentColor;border-radius:50%}.phase:not(.live) .dot{display:none}
    .push{flex:1}.tiny{font-size:10px;color:var(--muted);white-space:nowrap;font-variant-numeric:tabular-nums}
    .compact-main{width:100%;text-align:left;padding:3px 9px 13px 15px;display:flex;gap:7px;align-items:center;border-radius:0 0 11px 11px}
    .copy{flex:1;min-width:0}.match{font-size:12px;color:var(--muted);font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .score{font-size:24px;letter-spacing:-.04em;font-weight:725;font-variant-numeric:tabular-nums;margin-top:3px;line-height:1.16;overflow-wrap:anywhere}
    .score.no-score{font-size:19px;letter-spacing:-.025em;font-weight:650}
    .previous{font-size:11px;color:var(--muted);font-variant-numeric:tabular-nums;margin-top:3px;overflow-wrap:anywhere}
    .context{font-size:11px;color:var(--fg);overflow:hidden;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;margin-top:6px;overflow-wrap:anywhere}
    .shell[data-state=live] .context,.shell[data-state=live] .status{color:var(--accent)}
    .shell[data-state=stale] .context,.shell[data-state=stale] .status{color:var(--red)}
    .detail{padding:4px 15px 15px}.detail .match{font-size:15px;font-weight:650;color:var(--fg);white-space:normal;overflow-wrap:anywhere;margin:5px 0 11px}
    .row{display:flex;align-items:baseline;justify-content:space-between;gap:8px;padding:6px 0;border-bottom:1px solid var(--line)}
    .row:last-child{border:0}.team{font-size:12px;color:var(--muted);font-weight:600;overflow-wrap:anywhere}.value{font-size:23px;letter-spacing:-.035em;font-weight:725;font-variant-numeric:tabular-nums;text-align:right;overflow-wrap:anywhere;min-width:0}
    .status{background:var(--surface);border-radius:6px;padding:9px 10px;font-size:12px;color:var(--fg);margin:7px 0 12px;overflow-wrap:anywhere}
    .label{font-size:10px;text-transform:uppercase;letter-spacing:.065em;color:var(--muted);font-weight:650;margin:11px 0 4px}
    .players{font-size:12px;line-height:1.55;overflow-wrap:anywhere}
    .rule{height:1px;background:var(--line);margin:10px 0}
    .actions{display:flex;flex-wrap:wrap;gap:7px;align-items:center}.action{font-size:11px;border:1px solid var(--line);padding:8px 9px;border-radius:6px;white-space:nowrap;min-height:32px}.action.primary{color:var(--accent);border-color:var(--accent);font-weight:600}
    .source{color:var(--muted);text-decoration:none;font-size:11px;display:flex;align-items:center;gap:3px}.source svg{width:13px;height:13px}
    .panel{padding:11px 13px 13px;border-top:1px solid var(--line)}.panelhead{display:flex;align-items:center;justify-content:space-between;font-size:12px;font-weight:650}
    input{width:100%;border:1px solid var(--line);background:var(--surface);color:var(--fg);padding:8px 9px;border-radius:6px;margin:8px 0}
    .list{max-height:220px;overflow:auto;scrollbar-width:thin}.list button{display:block;text-align:left;width:100%;padding:9px 8px;border-bottom:1px solid var(--line);border-radius:4px;overflow-wrap:anywhere}.list button[aria-current=true]{color:var(--accent);background:var(--surface);box-shadow:inset 2px 0 var(--accent);font-weight:650}.list small{display:block;color:var(--muted);font-size:11px;margin-top:4px;font-weight:400}
    .menuitem{display:flex;width:100%;justify-content:space-between;align-items:center;text-align:left;font-size:12px;padding:9px 7px;border-radius:5px;min-height:34px}
    .menuitem span{color:var(--muted);font-size:11px}.notice{font-size:11px;color:var(--muted);padding:8px 0}
    .feedback{font-size:11px;color:var(--red);overflow-wrap:anywhere;margin:8px 0 0}.feedback:empty{margin:0}
    .flash{animation:flash .6s ease-out}@keyframes flash{0%{color:var(--accent)}100%{color:var(--fg)}}@media(prefers-reduced-motion:reduce){*{animation:none!important}}
  </style>
  <section class="shell" aria-label="LiveScore cricket widget">
    <header>
      <div class="drag" title="Drag to move" aria-label="Drag to move">${icons.grip}</div>
      <div id="phase" class="phase"><span class="dot"></span><span id="phaseText">Connecting</span></div>
      <div class="push"></div><span class="tiny" id="age"></span>
      <button class="icon" id="switch" title="Choose match" aria-label="Choose match" aria-expanded="false" aria-controls="picker">${icons.arrows}</button>
      <button class="icon" id="menu" title="Widget controls" aria-label="Widget controls" aria-expanded="false" aria-controls="controls">${icons.more}</button>
    </header>
    <button class="compact-main" id="compact" aria-label="Expand cricket score" aria-describedby="miniTitle miniScore miniPrevious miniContext" aria-expanded="false" aria-controls="detail">
      <div class="copy"><div class="match" id="miniTitle">Live cricket</div><div id="miniScore" class="score">-</div><div id="miniPrevious" class="previous" hidden></div><div id="miniContext" class="context">Waiting for match data</div></div>
      <span class="icon">${icons.chevron}</span>
    </button>
    <div class="detail" id="detail" hidden>
      <div class="match" id="title" tabindex="-1"></div><div id="innings"></div>
      <div id="status" class="status"></div>
      <div id="playerBlock" hidden><div class="label">At the crease</div><div id="batters" class="players"></div>
      <div class="label">Bowling</div><div id="bowler" class="players"></div></div>
      <div class="rule"></div>
      <div class="actions"><button id="follow" class="action primary">Follow match</button><button id="collapse" class="action">Collapse</button><div class="push"></div><a id="source" class="source" target="_blank" rel="noopener noreferrer" hidden>Scorecard ${icons.external}</a></div>
      <p class="feedback" id="detailFeedback" role="status"></p>
    </div>
    <div class="panel" id="picker" hidden>
      <div class="panelhead">Matches <button id="closePicker" class="icon" aria-label="Close matches">${icons.close}</button></div>
      <input type="search" id="search" placeholder="Find a team or match" aria-label="Search matches">
      <p class="feedback" id="pickerFeedback" role="status"></p>
      <div id="matchList" class="list"></div>
    </div>
    <div class="panel" id="controls" hidden>
      <div class="panelhead">Widget controls <button id="closeMenu" class="icon" aria-label="Close controls">${icons.close}</button></div>
      <button class="menuitem" id="auto">Automatic selection <span id="autoState"></span></button>
      <button class="menuitem" id="snooze">Snooze for 30 minutes</button>
      <button class="menuitem" id="hideSite">Hide on this website</button>
      <button class="menuitem" id="hideAll">Hide widget everywhere</button>
      <button class="menuitem" id="reset">Reset position</button>
      <button class="menuitem" id="theme">Appearance <span id="themeValue">Auto</span></button>
      <p class="feedback" id="controlsFeedback" role="status"></p>
      <div class="notice">Restore the widget or edit favorites from the LiveScore toolbar icon.</div>
    </div>
  </section>`;
  const $=id=>shadow.getElementById(id);
  const shell=shadow.querySelector('.shell');
  let state={activeMatch:null,currentScoreData:null,matches:[],pinned:false,paused:false,error:null,listError:null};
  let prefs={theme:'auto',autoHide:true,hidden:false,snoozeUntil:0,blockedSites:[]};
  let position=null,expanded=false,previousScore='',connected=false,pickerSession=0,pickerLoading=false,selectionPending=false;
  const sampleMode=chrome.runtime.getManifest?.()?.name==='LiveScore - Offline Preview';
  const setPrefs=async patch=>{prefs={...prefs,...patch};await chrome.storage.local.set({uiPrefs:prefs});render();};
  const send=async req=>{try{return await chrome.runtime.sendMessage(req);}catch{return null;}};
  function viewportSize(){return {width:document.documentElement.clientWidth||innerWidth,height:document.documentElement.clientHeight||innerHeight};}
  function syncViewport(){const {width,height}=viewportSize();host.style.setProperty('--ls-client-w',width+'px');host.style.setProperty('--ls-client-h',height+'px');}
  function mount(){if(!host.isConnected)document.documentElement.appendChild(host);syncViewport();}
  function setPosition(left,top,save=false){
    const {width,height}=viewportSize();
    const x=Math.max(8,Math.min(Number(left)||8,Math.max(8,width-host.offsetWidth-8)));
    const y=Math.max(8,Math.min(Number(top)||8,Math.max(8,height-host.offsetHeight-8)));
    host.style.right='auto';host.style.bottom='auto';host.style.left=x+'px';host.style.top=y+'px';
    position={left:x,top:y};if(save)void chrome.storage.local.set({widgetPos:position});
  }
  function resetPosition(){position=null;host.style.left='auto';host.style.top='auto';host.style.right='var(--ls-edge,20px)';host.style.bottom='var(--ls-edge,20px)';void chrome.storage.local.remove('widgetPos');}
  function clamp(){syncViewport();if(position&&host.offsetWidth) setPosition(position.left,position.top);}
  function setExpanded(value){expanded=value;shell.classList.toggle('expanded',value);$('detail').hidden=!value;$('compact').hidden=value;$('compact').setAttribute('aria-expanded',String(value));requestAnimationFrame(clamp);}
  function togglePanel(id,open){
    const pickerOpen=id==='picker'&&open,controlsOpen=id==='controls'&&open;
    if(!pickerOpen&&!$('picker').hidden){pickerSession++;pickerLoading=false;}
    $('picker').hidden=!pickerOpen;$('controls').hidden=!controlsOpen;
    $('switch').setAttribute('aria-expanded',String(pickerOpen));$('menu').setAttribute('aria-expanded',String(controlsOpen));
    requestAnimationFrame(clamp);
  }
  function closePanel(id){togglePanel(id,false);$(id==='picker'?'switch':'menu').focus();}
  function scoreParts(score){return String(score||'').split(',').map(s=>s.trim().replace(/\b([A-Z]{2,})(\d)/g,'$1 $2').replace(/(\d)\(/g,'$1 (')).filter(Boolean);}
  function phaseName(p){return ({live:'Live',break:'Break',upcoming:'Upcoming',final:'Final',abandoned:'Abandoned',unknown:'Unverified'})[p]||'Waiting';}
  const colorQuery=matchMedia('(prefers-color-scheme: light)');
  function render(){
    const m=state.activeMatch,s=state.currentScoreData?.matchId===m?.id?state.currentScoreData:null;
    const setupRequired=!m&&[state.error,state.listError].includes('Live provider setup required');
    const stale=!setupRequired&&(!!state.error || (!m&&!!state.listError) || (s?.phase==='live' && Date.now()-s.fetchedAt>180000) || (s?.phase==='break' && Date.now()-s.fetchedAt>360000));
    const suppressed=prefs.hidden||prefs.snoozeUntil>Date.now()||prefs.blockedSites.includes(location.hostname)||(prefs.autoHide&&connected&&!m&&!state.error&&!state.listError);
    host.style.display=suppressed?'none':'block';host.setAttribute('aria-hidden',String(!!suppressed));
    shell.classList.toggle('light',prefs.theme==='light'||(prefs.theme==='auto'&&colorQuery.matches));
    $('themeValue').textContent=prefs.theme[0].toUpperCase()+prefs.theme.slice(1);
    shell.dataset.state=state.paused?'paused':stale?'stale':s?.phase||m?.phase||'idle';
    $('phase').className='phase '+(stale?'stale':!state.paused&&s?.phase==='live'?'live':'');
    $('phaseText').textContent=(sampleMode||m?.demo||state.matches?.some(match=>match.demo)?'Sample · ':'')+(setupRequired?'Setup required':state.paused?'Paused':stale?'Stale':m?phaseName(s?.phase||m.phase):connected?'Idle':'Connecting');
    const age=s?.fetchedAt?Math.max(0,Math.floor((Date.now()-s.fetchedAt)/1000)):null;
    $('age').textContent=age===null?'':age<60?age+'s ago':Math.floor(age/60)+'m ago';
    const parts=scoreParts(s?.scoreString); const hasNumeric=parts.some(p=>/\d+[-/]/.test(p)||/^[A-Z]{2,}\s+\d+/.test(p));
    const phase=s?.phase||m?.phase;
    const listedStatus=String(m?.status||'');
    const beforePlay=/\b(?:toss|opt(?:ed)? to (?:bat|bowl)|elect(?:ed)? to (?:bat|bowl))\b/i.test(s?.status||listedStatus);
    const primary=hasNumeric?parts.at(-1):setupRequired?'Set up score source':state.paused?'Tracking paused':stale?'Score unavailable':!m?'No active match':beforePlay?'Before play':phase==='upcoming'?'Starts soon':phase==='break'?'Play interrupted':phase==='final'?'Match complete':phase==='abandoned'?'Match abandoned':'Waiting for score';
    const name=m?.title||'No active match';
    $('miniTitle').textContent=name;$('title').textContent=name;
    $('miniScore').textContent=primary;
    $('miniScore').classList.toggle('no-score',!hasNumeric);
    // A second innings gives useful chase context without pretending to know a
    // target or declaring which team is batting in uncertain/Test score layouts.
    const teamCode=part=>part?.match(/^([A-Z]{2,})\s+\d+(?:[-/]\d+)?(?:\s+\(\d+(?:\.\d+)?\))?$/)?.[1];
    const showPrevious=parts.length===2&&!!teamCode(parts[0])&&!!teamCode(parts[1])&&teamCode(parts[0])!==teamCode(parts[1]);
    $('miniPrevious').hidden=!showPrevious;$('miniPrevious').textContent=showPrevious?parts[0]:'';
    if(previousScore&&previousScore!==primary&&hasNumeric&&s?.phase==='live'&&!stale&&!state.paused){$('miniScore').classList.remove('flash');requestAnimationFrame(()=>$('miniScore').classList.add('flash'));}
    previousScore=primary;
    const status=setupRequired?'Live provider setup required':state.paused?'Tracking paused':stale?(s?.status? s.status+' · last known':'Source unavailable'):s?.status||(!m?'No live match right now':listedStatus?'Match listing · '+listedStatus:'Fetching score…');
    $('miniContext').textContent=status;$('status').textContent=status;
    $('innings').replaceChildren();
    if(hasNumeric) for(const part of parts){
      const row=document.createElement('div');row.className='row';
      const team=document.createElement('span'),val=document.createElement('span');team.className='team';val.className='value';
      const split=part.match(/^([^\d]+)\s*(.*)$/);team.textContent=split?.[1]?.trim()||'';val.textContent=split?.[2]?.trim()||part;row.append(team,val);$('innings').append(row);
    }
    $('playerBlock').hidden=!s?.batters&&!s?.bowler;
    $('batters').textContent=s?.batters||'Not available';$('bowler').textContent=s?.bowler||'Not available';
    $('follow').textContent=state.pinned?'Following · Return to Auto':'Follow this match';$('follow').disabled=!m;
    $('autoState').textContent=state.pinned?'Pinned':'On';
    try{const u=new URL(m?.url);$('source').hidden=m?.demo||u.protocol!=='https:'||u.hostname!=='www.cricbuzz.com';$('source').href=u.href;}catch{$('source').hidden=true;$('source').removeAttribute('href');}
    if(!$('picker').hidden)renderMatches();requestAnimationFrame(clamp);
  }
  function renderMatches(){
    const q=$('search').value.trim().toLowerCase(),list=$('matchList');
    // Keep interactive rows alive across score refreshes, including status changes.
    const existing=new Map(Array.from(list.children,node=>[node.dataset.key,node]));
    const next=[];
    const row=(key,tag,create)=>{
      let node=existing.get(key);
      if(!node){node=document.createElement(tag);node.dataset.key=key;create(node);}
      next.push(node);return node;
    };
    const groups=[['Live & interrupted',['live','break']],['Upcoming',['upcoming']],['Results',['final','abandoned']],['Unverified',['unknown']]];
    let count=0;
    for(const [label,phases] of groups){
      const entries=(state.matches||[]).filter(m=>phases.includes(m.phase)&&m.title.toLowerCase().includes(q));
      if(!entries.length)continue;
      row('group:'+label,'div',heading=>{heading.className='label';heading.textContent=label;});
      for(const m of entries){
        count++;
        const btn=row('match:'+m.id,'button',node=>{
          node.append(document.createTextNode(''),document.createElement('small'));
          node.onclick=async()=>{
            if(selectionPending)return;
            selectionPending=true;$('pickerFeedback').textContent='';
            const session=pickerSession,result=await send({type:'CHANGE_MATCH',match:{id:m.id}});
            selectionPending=false;
            const stillOpen=session===pickerSession&&!$('picker').hidden;
            if(result?.success){
              state={...state,...result};if(stillOpen)togglePanel('picker',false);render();
              if(stillOpen)$(expanded?'title':'compact').focus();
            }else if(stillOpen)$('pickerFeedback').textContent='Unable to select match. Try again.';
          };
        });
        btn.setAttribute('aria-current',String(m.id===state.activeMatch?.id));
        if(btn.firstChild.nodeValue!==m.title)btn.firstChild.nodeValue=m.title;
        const detail=phaseName(m.phase)+(m.status&&m.status!==m.title?' · '+m.status:'');
        if(btn.lastChild.textContent!==detail)btn.lastChild.textContent=detail;
      }
    }
    if(!count){const empty=row('empty','div',node=>{node.className='notice';});const error=state.listError||state.error;empty.textContent=pickerLoading?'Loading matches…':error==='Live provider setup required'?'Live provider setup required':error?'Match source unavailable':q?'No matching teams':'No matches found';}
    const focused=shadow.activeElement,scrollTop=list.scrollTop,keep=new Set(next);
    for(const child of Array.from(list.children))if(!keep.has(child))child.remove();
    next.forEach((node,i)=>{if(list.children[i]!==node)list.insertBefore(node,list.children[i]||null);});
    if(keep.has(focused)&&shadow.activeElement!==focused)focused.focus({preventScroll:true});
    list.scrollTop=scrollTop;
  }
  $('compact').onclick=()=>{setExpanded(true);$('title').focus();};
  $('collapse').onclick=()=>{setExpanded(false);togglePanel('',false);$('compact').focus();};
  $('switch').onclick=async()=>{
    if(!$('picker').hidden){closePanel('picker');return;}
    togglePanel('picker',true);const session=++pickerSession;pickerLoading=true;
    $('pickerFeedback').textContent='';renderMatches();$('search').focus();
    const result=await send({type:'GET_ALL_LIVE_MATCHES'});
    if(session!==pickerSession||$('picker').hidden)return;
    pickerLoading=false;
    if(Array.isArray(result?.matches)){state.matches=result.matches;state.listError=result.listError??result.error??null;}
    else $('pickerFeedback').textContent='Unable to load matches. Close and reopen to retry.';
    renderMatches();
  };
  $('search').oninput=renderMatches;$('closePicker').onclick=()=>closePanel('picker');
  $('menu').onclick=()=>{if($('controls').hidden){$('controlsFeedback').textContent='';togglePanel('controls',true);$('closeMenu').focus();}else closePanel('controls');};
  $('closeMenu').onclick=()=>closePanel('controls');
  async function applySelection(request,feedbackId){
    if(selectionPending)return;
    selectionPending=true;$(feedbackId).textContent='';
    const result=await send(request);selectionPending=false;
    if(result?.success){state={...state,...result};render();}
    else $(feedbackId).textContent='Unable to update selection. Try again.';
  }
  $('follow').onclick=()=>applySelection(state.pinned?{type:'SET_AUTO'}:{type:'CHANGE_MATCH',match:{id:state.activeMatch?.id}},'detailFeedback');
  $('auto').onclick=()=>applySelection({type:'SET_AUTO'},'controlsFeedback');
  $('snooze').onclick=()=>setPrefs({snoozeUntil:Date.now()+30*60000});
  $('hideSite').onclick=()=>setPrefs({blockedSites:[...new Set([...prefs.blockedSites,location.hostname])]});
  $('hideAll').onclick=()=>setPrefs({hidden:true});
  $('theme').onclick=()=>setPrefs({theme:({auto:'light',light:'dark',dark:'auto'})[prefs.theme]});
  $('reset').onclick=resetPosition;
  shadow.addEventListener('keydown',e=>{
    if(e.key!=='Escape')return;
    if(!$('picker').hidden)closePanel('picker');
    else if(!$('controls').hidden)closePanel('controls');
    else if(expanded){setExpanded(false);$('compact').focus();}
    else return;
    e.preventDefault();e.stopPropagation();
  });
  const drag=shadow.querySelector('.drag');
  drag.addEventListener('pointerdown',e=>{if(e.button!==0)return;const r=host.getBoundingClientRect();drag.setPointerCapture(e.pointerId);const dx=e.clientX-r.left,dy=e.clientY-r.top;const move=ev=>setPosition(ev.clientX-dx,ev.clientY-dy);const end=()=>{drag.removeEventListener('pointermove',move);if(position)void chrome.storage.local.set({widgetPos:position});};drag.addEventListener('pointermove',move);drag.addEventListener('pointerup',end,{once:true});drag.addEventListener('pointercancel',end,{once:true});e.preventDefault();});
  mount();
  new MutationObserver(()=>{if(!host.isConnected)mount();}).observe(document.documentElement,{childList:true});
  window.addEventListener('resize',clamp);window.addEventListener('pageshow',()=>{mount();render();});
  colorQuery.addEventListener('change',render);
  chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&changes.uiPrefs){prefs={...prefs,...changes.uiPrefs.newValue};render();}});
  chrome.runtime.onMessage.addListener(msg=>{if(msg.type==='SCORE_UPDATE'){state={...state,...msg};connected=true;render();}});
  chrome.storage.local.get(['uiPrefs','widgetPos']).then(data=>{prefs={...prefs,...data.uiPrefs};if(data.widgetPos)setPosition(parseFloat(data.widgetPos.left),parseFloat(data.widgetPos.top));render();});
  send({type:'GET_STATE'}).then(result=>{if(result){state={...state,...result};connected=true;}else state.error='Extension unavailable';render();});
  setInterval(render,10000);
})();

