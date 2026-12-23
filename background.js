import {chooseMatch} from './src/utils/ranking.js';
import {canonicalMatch,normalizeScore,intervals,isFinished,isNamedMatch} from './src/utils/match-state.js';

const KEY='trackerState', ALARM='tracker-tick', DISCOVERY_INTERVAL=120000, SCORE_MIN_INTERVAL=10000;
let state={activeMatch:null,score:null,scoreCache:[],matches:[],pinned:false,paused:false,preferences:{teams:[],competitions:[]},error:null,failures:0,discoveredAt:0,listError:null,listFailures:0,nextDiscoveryAt:0,terminalMatches:[],scoreRequests:[]};
let generation=0, working=null, offscreen=null, pending=false;
const ready=chrome.storage.local.get([KEY,'activeMatch','currentScoreData','manualOverride']).then(data=>{
  if(data[KEY]) state={...state,...data[KEY]};
  else if(data.activeMatch && canonicalMatch(data.activeMatch.url)) {
    state.activeMatch=data.activeMatch;state.pinned=!!data.manualOverride;
  }
  // Older versions persisted generic provider-navigation entries. Do not show
  // them during the interval before the next permitted discovery request.
  state.matches=state.matches.filter(isNamedMatch);
  if(state.activeMatch&&!isNamedMatch(state.activeMatch))select(chooseMatch(state.matches,null,state.preferences),false);
  if(state.score?.matchId===state.activeMatch?.id&&state.score)rememberScore(state.score);
  if(state.activeMatch && state.score?.matchId===state.activeMatch.id && isFinished(state.score))rememberTerminal(state.activeMatch,state.score);
});
function snapshot(){return {activeMatch:state.activeMatch,currentScoreData:state.score,matches:state.matches,pinned:state.pinned,paused:state.paused,preferences:state.preferences,error:state.error||(!state.activeMatch?state.listError:null),listError:state.listError};}
async function publish(){
  await chrome.storage.local.set({[KEY]:state});
  const tabs=await chrome.tabs.query({});
  const message={type:'SCORE_UPDATE',...snapshot()};
  await Promise.allSettled(tabs.filter(t=>t.id!=null).map(t=>chrome.tabs.sendMessage(t.id,message)));
}
async function setupOffscreen(){
  if(!offscreen) offscreen=(async()=>{
    const existing=await chrome.runtime.getContexts({contextTypes:['OFFSCREEN_DOCUMENT']});
    if(!existing.length) await chrome.offscreen.createDocument({url:'offscreen.html',reasons:['DOM_PARSER'],justification:'Parse score documents outside browsing pages.'});
  })().finally(()=>{offscreen=null;});
  await offscreen;
}
async function request(type,extra={}){
  await setupOffscreen();
  const response=await chrome.runtime.sendMessage({type,...extra});
  if(!response?.success) throw Error(response?.error||'Score source unavailable');
  return response;
}
function select(match,pinned){
  if(state.activeMatch?.id!==match?.id){
    generation++;
    const cached=state.scoreCache.find(s=>s.matchId===match?.id);
    // Show the last verified score only for this exact match and phase. Its
    // original timestamp is retained, so the UI can show age and staleness.
    state.score=cached&&cached.phase===match.phase&&(isFinished(cached)||Date.now()-cached.fetchedAt<=180000)?cached:null;
    state.error=null;state.failures=0;
  }
  state.activeMatch=match;state.pinned=pinned;
}
function rememberScore(score){
  state.scoreCache=[...state.scoreCache.filter(s=>s.matchId!==score.matchId),score].slice(-20);
}
function applyTerminalMatches(matches){
  return matches.map(match=>{const finished=state.terminalMatches.find(m=>m.id===match.id);return finished?{...match,phase:finished.phase,status:finished.status}:match;});
}
function rememberTerminal(match,score){
  state.terminalMatches=[...state.terminalMatches.filter(m=>m.id!==match.id),{id:match.id,phase:score.phase,status:score.status}].slice(-100);
  state.matches=applyTerminalMatches(state.matches);
}
async function schedule(){
  const timing=state.paused?{...state,error:null}:!state.activeMatch&&state.listError?{...state,error:state.listError,failures:state.listFailures}:state;
  await chrome.alarms.create(ALARM,{delayInMinutes:intervals(timing)});
}
function launchTick(queue=false){void tick(queue).catch(error=>console.warn('LiveScore refresh:',error.message));}
async function tick(queue=false){
  await ready;
  if(working){pending ||= queue;return working;}
  working=(async()=>{
    let token=generation;
    try {
      if(state.paused) return;
      const now=Date.now();
      if(now-state.discoveredAt>=DISCOVERY_INTERVAL && now>=state.nextDiscoveryAt){
        // Reserve this interval before requesting; a concurrent match change
        // must not cause a second discovery request immediately afterwards.
        state.nextDiscoveryAt=now+DISCOVERY_INTERVAL;
        try {
          const {matches}=await request('FETCH_MATCHES');
          if(token!==generation)return;
          if(!Array.isArray(matches))throw Error('Match list could not be verified');
          state.matches=applyTerminalMatches(matches.filter(isNamedMatch));state.discoveredAt=Date.now();state.listError=null;state.listFailures=0;state.nextDiscoveryAt=0;
          if(!state.pinned) select(chooseMatch(state.matches,state.activeMatch,state.preferences),false);
        }catch(e){
          if(token!==generation)return;
          state.listError=e.message;state.listFailures=(state.listFailures||0)+1;
          state.nextDiscoveryAt=Date.now()+Math.min(15,2**Math.min(state.listFailures,4))*60000;
        }
      }
      token=generation;
      const match=state.activeMatch, scoreToken=generation;
      if(match && !isFinished(state.score)){
        const requestedAt=state.scoreRequests.find(item=>item.id===match.id)?.at;
        if(requestedAt!=null&&Date.now()-requestedAt<SCORE_MIN_INTERVAL)return;
        state.scoreRequests=[...state.scoreRequests.filter(item=>item.id!==match.id),{id:match.id,at:Date.now()}].slice(-100);
        const {data}=await request('FETCH_SCORE',{url:match.url});
        if(scoreToken!==generation || match.id!==state.activeMatch?.id)return;
        const score=normalizeScore(data,match);
        if(!score) throw Error('Score could not be verified');
        state.score=score;
        rememberScore(score);
        state.activeMatch={...match,phase:score.phase,status:score.status};
        state.matches=state.matches.map(m=>m.id===match.id?{...m,phase:score.phase,status:score.status}:m);
        if(isFinished(score))rememberTerminal(match,score);
      }
      state.error=null;state.failures=0;
      if(!state.pinned&&isFinished(state.score)){
        const next=chooseMatch(state.matches,null,state.preferences);
        select(next,false);
        if(next)pending=true;
      }
    }catch(e){
      if(token===generation){state.error=e.message;state.failures=(state.failures||0)+1;}
    }finally{
      try{await publish();}finally{await schedule();}
    }
  })().finally(()=>{working=null;if(pending){pending=false;launchTick();}});
  return working;
}
chrome.alarms.onAlarm.addListener(alarm=>{if(alarm.name===ALARM)launchTick();});
chrome.runtime.onInstalled.addListener(()=>{launchTick(true);});
chrome.runtime.onStartup.addListener(()=>{launchTick(true);});
chrome.runtime.onMessage.addListener((req,sender,respond)=>{
  if(sender.id!==chrome.runtime.id)return;
  if(!['GET_STATE','CHANGE_MATCH','GET_ALL_LIVE_MATCHES','SET_AUTO','SET_PREFERENCES','SET_PAUSED'].includes(req.type))return;
  (async()=>{
    await ready;
    if(req.type==='GET_STATE'){
      respond(snapshot());
      if(!await chrome.alarms.get(ALARM) && !working) launchTick();
      return;
    }
    if(req.type==='GET_ALL_LIVE_MATCHES'){respond({matches:state.matches,error:state.listError});if(!state.matches.length&&!state.activeMatch)launchTick();return;}
    if(req.type==='CHANGE_MATCH'){
      const match=state.matches.find(m=>m.id===req.match?.id && canonicalMatch(m.url));
      if(!match){respond({success:false});return;}
      select(match,true);
    }
    if(req.type==='SET_AUTO'){generation++;state.pinned=false;select(chooseMatch(state.matches,null,state.preferences),false);}
    if(req.type==='SET_PREFERENCES'){
      const clean=v=>Array.isArray(v)?v.filter(x=>typeof x==='string').map(x=>x.slice(0,80)).slice(0,30):[];
      state.preferences={teams:clean(req.preferences?.teams),competitions:clean(req.preferences?.competitions)};
      if(!state.pinned) select(chooseMatch(state.matches,state.activeMatch,state.preferences),false);
    }
    if(req.type==='SET_PAUSED'){generation++;state.paused=!!req.paused;}
    try{await publish();respond({success:true,...snapshot()});}finally{launchTick(true);}
  })().catch(e=>respond({success:false,error:e.message}));
  return true;
});


chrome.commands?.onCommand.addListener(async command=>{
  if(command!=='toggle-widget')return;
  const {uiPrefs={}}=await chrome.storage.local.get('uiPrefs');
  const next=uiPrefs.hidden||uiPrefs.snoozeUntil>Date.now()
    ? {...uiPrefs,hidden:false,snoozeUntil:0}
    : {...uiPrefs,hidden:true};
  await chrome.storage.local.set({uiPrefs:next});
});
