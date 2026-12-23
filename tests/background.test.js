import {test} from 'node:test';
import assert from 'node:assert/strict';

const all=[
 {id:'1',url:'https://www.cricbuzz.com/live-cricket-scores/1/first-match',title:'First Match',phase:'live'},
 {id:'2',url:'https://www.cricbuzz.com/live-cricket-scores/2/second-match',title:'Second Match',phase:'live'},
 {id:'3',url:'https://www.cricbuzz.com/live-cricket-scores/3/third-match',title:'Third Match',phase:'upcoming'},
 {id:'4',url:'https://www.cricbuzz.com/live-cricket-scores/4/fourth-match',title:'Fourth Match',phase:'final'}
];
const score=(phase='live',status='First batting',scoreString='ONE 10/0')=>({success:true,data:{phase,status,scoreString}});
const flush=()=>new Promise(r=>setTimeout(r,5));
const settle=async predicate=>{for(let i=0;i<100;i++){if(predicate())return;await flush();}throw Error('timed out');};
let moduleRun=0;

async function tracker(initial,{list=()=>({success:true,matches:all}),detail=null}={}){
 const listeners={},alarms=new Map(),requests=[],broadcasts=[],scorePending=[];
 let stored={trackerState:{matches:all,activeMatch:all[0],pinned:true,discoveredAt:Date.now(),...initial}};
 let schedules=0,failPublish=false;
 const event=name=>({addListener:f=>listeners[name]=f});
 globalThis.chrome={
  runtime:{id:'test',getContexts:async()=>[{}],onInstalled:event('install'),onStartup:event('startup'),onMessage:event('message'),sendMessage:async m=>{
   requests.push(m); if(m.type==='FETCH_MATCHES')return list();
   if(detail)return detail(m);
   return new Promise(resolve=>scorePending.push({m,resolve}));
  }},
  offscreen:{createDocument:async()=>{}},
  storage:{local:{get:async()=>stored,set:async x=>{stored={...stored,...structuredClone(x)};}}},
  tabs:{query:async()=>{if(failPublish){failPublish=false;throw Error('simulated tab failure');}return [{id:1}];},sendMessage:async(id,m)=>broadcasts.push(m)},
  alarms:{onAlarm:event('alarm'),get:async name=>alarms.get(name),create:async(name,info)=>{schedules++;alarms.set(name,info);}},
  commands:{onCommand:event('command')}
 };
 await import('../background.js?test='+ ++moduleRun);
 return {
  alarms,requests,broadcasts,scorePending,listeners,
  get stored(){return stored.trackerState;},get schedules(){return schedules;},
  failPublish:()=>{failPublish=true;},
  send:req=>new Promise(resolve=>listeners.message(req,{id:'test'},resolve)),
  fire:()=>{alarms.delete('tracker-tick');listeners.alarm({name:'tracker-tick'});},
  setUi:prefs=>{stored.uiPrefs=prefs;},getUI:()=>stored.uiPrefs
 };
}

test('restore pin; many tabs share a single request; discard previous match response',async()=>{
 const t=await tracker({});
 const states=await Promise.all(Array.from({length:20},()=>t.send({type:'GET_STATE'})));
 assert.ok(states.every(s=>s.activeMatch.id==='1'&&s.pinned));
 await settle(()=>t.scorePending.length===1);
 assert.equal(t.requests.filter(m=>m.type==='FETCH_SCORE').length,1);
 await t.send({type:'CHANGE_MATCH',match:all[1]});
 t.scorePending.shift().resolve(score('live','First','ONE 10/0'));
 await settle(()=>t.scorePending.length===1);
 assert.ok(t.scorePending[0].m.url.includes('/2/'));
 t.scorePending.shift().resolve(score('live','Second','TWO 25/1'));
 await settle(()=>t.stored.score?.matchId==='2'&&t.schedules===2);
 assert.equal(t.stored.score.scoreString,'TWO 25/1');
 assert.ok(!t.broadcasts.some(m=>m.activeMatch?.id==='2'&&m.currentScoreData?.scoreString==='ONE 10/0'));
 assert.equal(t.requests.filter(m=>m.type==='FETCH_MATCHES').length,0,'fresh match cache should not be refetched on switch');
 assert.equal(t.alarms.size,1);
 await flush();
});

test('list outage does not interrupt active score, backoff prevents repeated discovery, publish failure still schedules',async()=>{
 const t=await tracker({discoveredAt:0},{list:()=>({success:false,error:'list unavailable'}),detail:()=>score()});
 t.failPublish();
 await t.send({type:'GET_STATE'});
 await settle(()=>t.schedules===1);
 assert.equal(t.stored.listError,'list unavailable');
 assert.equal(t.stored.error,null);
 assert.equal(t.stored.score.matchId,'1');
 assert.equal(t.alarms.get('tracker-tick').delayInMinutes,.5);
 assert.ok(t.stored.nextDiscoveryAt>Date.now());
 t.fire();await settle(()=>t.schedules===2);
 assert.equal(t.requests.filter(m=>m.type==='FETCH_MATCHES').length,1);
 assert.equal(t.requests.filter(m=>m.type==='FETCH_SCORE').length,1,'early alarm must respect per-match request floor');
 assert.equal((await t.send({type:'GET_STATE'})).error,null);
 assert.equal(t.alarms.size,1);
 await flush();
});

test('manual refresh and discovery stay within configured request limits',async()=>{
 const originalNow=Date.now;let now=originalNow();Date.now=()=>now;
 try{
  const t=await tracker({discoveredAt:0},{detail:()=>score()});
  await t.send({type:'GET_STATE'});await settle(()=>t.schedules===1);
  await t.send({type:'CHANGE_MATCH',match:all[0]});await settle(()=>t.schedules===2);
  assert.equal(t.requests.filter(m=>m.type==='FETCH_SCORE').length,1);
  now+=10000;t.fire();await settle(()=>t.schedules===3);
  assert.equal(t.requests.filter(m=>m.type==='FETCH_SCORE').length,2);
  assert.equal(t.requests.filter(m=>m.type==='FETCH_MATCHES').length,1);
  now+=110000;t.fire();await settle(()=>t.schedules===4);
  assert.equal(t.requests.filter(m=>m.type==='FETCH_MATCHES').length,2);
  assert.equal(t.alarms.size,1);
  await flush();
 }finally{Date.now=originalNow;}
});

test('returning rapidly to a live match restores its own last verified score without an extra request',async()=>{
 const originalNow=Date.now;let now=originalNow();Date.now=()=>now;
 try{
  const t=await tracker({pinned:false},{detail:m=>m.url.includes('/3/')?score('upcoming','Starts tomorrow',''):score('live','First batting','ONE 10/0')});
  await t.send({type:'GET_STATE'});await settle(()=>t.schedules===1);
  const fetchedAt=t.stored.score.fetchedAt;
  await t.send({type:'CHANGE_MATCH',match:all[2]});await settle(()=>t.schedules===2);
  now+=2000;const restored=await t.send({type:'SET_AUTO'});await settle(()=>t.schedules===3);
  assert.equal(restored.currentScoreData.matchId,'1');assert.equal(restored.currentScoreData.scoreString,'ONE 10/0');assert.equal(restored.currentScoreData.fetchedAt,fetchedAt);
  assert.equal(t.requests.filter(m=>m.url?.includes('/1/')).length,1);
  assert.equal(t.alarms.get('tracker-tick').delayInMinutes,.5);
  now+=30000;t.fire();await settle(()=>t.schedules===4);
  assert.equal(t.requests.filter(m=>m.url?.includes('/1/')).length,2);
  await flush();
 }finally{Date.now=originalNow;}
});

test('old cached generic navigation entries are removed on startup without forced discovery',async()=>{
 const fake={id:'9',url:'https://www.cricbuzz.com/live-cricket-scores/9/unknown',title:'Live Score',phase:'live'};
 const t=await tracker({matches:[fake,...all],activeMatch:fake,pinned:false},{detail:()=>score()});
 const restored=await t.send({type:'GET_STATE'});assert.equal(restored.activeMatch.id,'1');assert.ok(restored.matches.every(m=>m.id!=='9'));
 await settle(()=>t.schedules===1);assert.equal(t.requests.filter(m=>m.type==='FETCH_MATCHES').length,0);await flush();
});

test('pause stops provider requests; upcoming and completed selections remain pinned until Return to Auto',async()=>{
 const t=await tracker({paused:true,pinned:false},{detail:m=>m.url.includes('/3/')?score('upcoming','Starts tomorrow',''):m.url.includes('/4/')?score('final','Fourth won','FOU 125/1'):score()});
 await t.send({type:'CHANGE_MATCH',match:all[2]});await settle(()=>t.schedules===1);
 assert.equal(t.requests.length,0);assert.equal(t.stored.pinned,true);
 await t.send({type:'SET_PAUSED',paused:false});await settle(()=>t.schedules===2);
 assert.equal(t.stored.score.phase,'upcoming');assert.equal(t.stored.pinned,true);
 await t.send({type:'SET_PAUSED',paused:true});await settle(()=>t.schedules===3);
 await t.send({type:'CHANGE_MATCH',match:all[3]});await settle(()=>t.schedules===4);
 assert.equal(t.requests.length,1,'switching while paused must not request data');
 await t.send({type:'SET_PAUSED',paused:false});await settle(()=>t.schedules===5);
 assert.equal(t.stored.score.phase,'final');assert.equal(t.stored.pinned,true);
 t.fire();await settle(()=>t.schedules===6);
 assert.equal(t.requests.length,2,'completed pinned match is not polled');
 await t.send({type:'SET_AUTO'});await settle(()=>t.schedules===7);
 assert.equal(t.stored.activeMatch.id,'1');assert.equal(t.stored.pinned,false);
 assert.equal(t.alarms.size,1);
 await flush();
});

test('auto advances when score becomes terminal, and stale list cannot revive a verified result',async()=>{
 const originalNow=Date.now;let now=originalNow();Date.now=()=>now;
 try{
  const t=await tracker({pinned:false,discoveredAt:0},{detail:m=>m.url.includes('/1/')?score('final','First won','ONE 120/2'):score('live','Second batting','TWO 40/1')});
  await t.send({type:'GET_STATE'});
  await settle(()=>t.stored.score?.matchId==='2'&&t.schedules===2);
  assert.equal(t.stored.matches.find(m=>m.id==='1').phase,'final');
  now+=360000; // provider list still returns the old live entry for match 1
  t.fire();await settle(()=>t.schedules===3);
  assert.equal(t.stored.matches.find(m=>m.id==='1').phase,'final');
  assert.equal(t.requests.filter(m=>m.type==='FETCH_MATCHES').length,2);
  assert.equal(t.requests.filter(m=>m.type==='FETCH_SCORE'&&m.url.includes('/1/')).length,1);
  assert.equal(t.stored.activeMatch.id,'2');assert.equal(t.alarms.size,1);
  await flush();
 }finally{Date.now=originalNow;}
});

test('keyboard toggle resumes a snoozed or hidden widget without changing auto-hide preference',async()=>{
 const t=await tracker({paused:true});
 t.setUi({hidden:true,snoozeUntil:Date.now()+10000,autoHide:true});
 await t.listeners.command('toggle-widget');
 assert.deepEqual(t.getUI(),{hidden:false,snoozeUntil:0,autoHide:true});
 await t.listeners.command('toggle-widget');
 assert.equal(t.getUI().hidden,true);assert.equal(t.getUI().autoHide,true);
});

test('score and discovery outages retain verified data, back off, then recover without changing match',async()=>{
 const originalNow=Date.now;let now=originalNow();Date.now=()=>now;
 try{
  let online=true;
  const t=await tracker({discoveredAt:0},{
   list:()=>online?{success:true,matches:all}:{success:false,error:'Network unavailable'},
   detail:()=>online?score('live','First batting','ONE 20/1'):{success:false,error:'Network unavailable'}
  });
  await t.send({type:'GET_STATE'});await settle(()=>t.schedules===1);
  const verified=t.stored.score;
  online=false;now+=120000;t.fire();await settle(()=>t.schedules===2);
  assert.equal(t.stored.error,'Network unavailable');
  assert.equal(t.stored.listError,'Network unavailable');
  assert.deepEqual(t.stored.score,verified,'retain last verified score and timestamp');
  assert.equal(t.stored.activeMatch.id,'1');assert.equal(t.alarms.get('tracker-tick').delayInMinutes,2);
  now+=120000;t.fire();await settle(()=>t.schedules===3);
  assert.deepEqual(t.stored.score,verified);
  assert.equal(t.alarms.get('tracker-tick').delayInMinutes,4);
  assert.equal(t.stored.nextDiscoveryAt,now+240000);
  online=true;now+=240000;t.fire();await settle(()=>t.schedules===4);
  assert.equal(t.stored.error,null);assert.equal(t.stored.listError,null);
  assert.equal(t.stored.failures,0);assert.equal(t.stored.listFailures,0);
  assert.equal(t.stored.score.matchId,'1');assert.equal(t.stored.score.fetchedAt,now);
  assert.equal(t.alarms.get('tracker-tick').delayInMinutes,.5);
  assert.equal(t.alarms.size,1);
  await flush();
 }finally{Date.now=originalNow;}
});
