import {chooseMatch} from './src/utils/ranking.js';
import {canonicalMatch,normalizeScore,intervals,isFinished} from './src/utils/match-state.js';

const KEY='trackerState', ALARM='tracker-tick';
let state={activeMatch:null,score:null,matches:[],pinned:false,paused:false,preferences:{teams:[],competitions:[]},error:null,failures:0,discoveredAt:0};
let generation=0, working=null, offscreen=null, pending=false;
const ready=chrome.storage.local.get([KEY,'activeMatch','currentScoreData','manualOverride']).then(data=>{
  if(data[KEY]) state={...state,...data[KEY]};
  else if(data.activeMatch && canonicalMatch(data.activeMatch.url)) {
    state.activeMatch=data.activeMatch;state.pinned=!!data.manualOverride;
  }
});
function snapshot(){return {activeMatch:state.activeMatch,currentScoreData:state.score,matches:state.matches,pinned:state.pinned,paused:state.paused,preferences:state.preferences,error:state.error};}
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
  if(state.activeMatch?.id!==match?.id){generation++;state.score=null;}
  state.activeMatch=match;state.pinned=pinned;state.error=null;
}
async function schedule(){
  await chrome.alarms.create(ALARM,{delayInMinutes:intervals(state)});
}
async function tick(force=false){
  await ready;
  if(working){pending ||= force;return working;}
  working=(async()=>{
    let token=generation;
    try {
      if(state.paused) return;
      if(force || Date.now()-state.discoveredAt>300000 || !state.matches.length){
        const {matches}=await request('FETCH_MATCHES');
        if(token!==generation)return;
        state.matches=matches;state.discoveredAt=Date.now();
        if(!state.pinned) select(chooseMatch(matches,state.activeMatch,state.preferences),false);
      }
      token=generation;
      const match=state.activeMatch, scoreToken=generation;
      if(match && !isFinished(state.score)){
        const {data}=await request('FETCH_SCORE',{url:match.url});
        if(scoreToken!==generation || match.id!==state.activeMatch?.id)return;
        const score=normalizeScore(data,match);
        if(!score) throw Error('Score could not be verified');
        state.score=score;
        state.activeMatch={...match,phase:score.phase};
        if(isFinished(score)) state.pinned=false;
      }
      state.error=null;state.failures=0;
    }catch(e){
      if(token===generation){state.error=e.message;state.failures=(state.failures||0)+1;}
    }finally{
      await publish();await schedule();
    }
  })().finally(()=>{working=null;if(pending){pending=false;void tick(true);}});
  return working;
}
chrome.alarms.onAlarm.addListener(alarm=>{if(alarm.name===ALARM)void tick();});
chrome.runtime.onInstalled.addListener(()=>{void tick(true);});
chrome.runtime.onStartup.addListener(()=>{void tick(true);});
chrome.runtime.onMessage.addListener((req,sender,respond)=>{
  if(sender.id!==chrome.runtime.id)return;
  if(!['GET_STATE','CHANGE_MATCH','GET_ALL_LIVE_MATCHES','SET_AUTO','SET_PREFERENCES','SET_PAUSED'].includes(req.type))return;
  (async()=>{
    await ready;
    if(req.type==='GET_STATE'){
      respond(snapshot());
      if(!await chrome.alarms.get(ALARM) && !working) void tick();
      return;
    }
    if(req.type==='GET_ALL_LIVE_MATCHES'){respond({matches:state.matches,error:state.error});if(!state.matches.length)void tick(true);return;}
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
    await publish();respond({success:true,...snapshot()});void tick(true);
  })().catch(e=>respond({success:false,error:e.message}));
  return true;
});


chrome.commands?.onCommand.addListener(async command=>{
  if(command!=='toggle-widget')return;
  const {uiPrefs={}}=await chrome.storage.local.get('uiPrefs');
  const next=uiPrefs.hidden||uiPrefs.snoozeUntil>Date.now()
    ? {...uiPrefs,hidden:false,snoozeUntil:0,autoHide:false}
    : {...uiPrefs,hidden:true};
  await chrome.storage.local.set({uiPrefs:next});
});

