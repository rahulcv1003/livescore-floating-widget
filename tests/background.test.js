import {test} from 'node:test';
import assert from 'node:assert/strict';
const listeners={};
const alarms=new Map(), requests=[], broadcasts=[];
const all=[{id:'1',url:'https://www.cricbuzz.com/live-cricket-scores/1/first-match',title:'First Match',phase:'live'},{id:'2',url:'https://www.cricbuzz.com/live-cricket-scores/2/second-match',title:'Second Match',phase:'live'}];
let stored={trackerState:{matches:all,activeMatch:all[0],pinned:true,discoveredAt:Date.now()}};
let scorePending=[];
const event=name=>({addListener:f=>listeners[name]=f});
globalThis.chrome={
 runtime:{id:'test',getContexts:async()=>[{}],onInstalled:event('install'),onStartup:event('startup'),onMessage:event('message'),sendMessage:async m=>{
    requests.push(m); if(m.type==='FETCH_MATCHES')return {success:true,matches:all};
    return await new Promise(resolve=>scorePending.push({m,resolve}));
 }},
 offscreen:{createDocument:async()=>{}},
 storage:{local:{get:async()=>stored,set:async x=>{stored={...stored,...structuredClone(x)};}}},
 tabs:{query:async()=>[{id:1}],sendMessage:async(id,m)=>broadcasts.push(m)},
 alarms:{onAlarm:event('alarm'),get:async name=>alarms.get(name),create:async(name,info)=>alarms.set(name,info)}
};
await import('../background.js');
const send=req=>new Promise(resolve=>listeners.message(req,{id:'test'},resolve));
const flush=()=>new Promise(r=>setTimeout(r,5));
const settle=async predicate=>{for(let i=0;i<100;i++){if(predicate())return;await flush();}throw Error('timed out');};
test('restore pin; many tabs share a single request; discard previous match response',async()=>{
 const states=await Promise.all(Array.from({length:20},()=>send({type:'GET_STATE'})));
 assert.ok(states.every(s=>s.activeMatch.id==='1'&&s.pinned));
 await settle(()=>scorePending.length===1);
 assert.equal(requests.filter(m=>m.type==='FETCH_SCORE').length,1);
 await send({type:'CHANGE_MATCH',match:all[1]});
 scorePending.shift().resolve({success:true,data:{phase:'live',status:'First',scoreString:'ONE 10/0'}});
 await settle(()=>scorePending.length===1);
 assert.ok(scorePending[0].m.url.includes('/2/'));
 scorePending.shift().resolve({success:true,data:{phase:'live',status:'Second',scoreString:'TWO 25/1'}});
 await settle(()=>stored.trackerState.score?.matchId==='2');
 assert.equal(stored.trackerState.score.scoreString,'TWO 25/1');
 assert.ok(!broadcasts.some(m=>m.activeMatch?.id==='2'&&m.currentScoreData?.scoreString==='ONE 10/0'));
 assert.equal(alarms.size,1);
});

