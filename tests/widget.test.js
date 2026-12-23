import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {JSDOM} from 'jsdom';
const script=fs.readFileSync(new URL('../content.js',import.meta.url),'utf8');
const fixtures=[
 {id:'1',url:'https://www.cricbuzz.com/live-cricket-scores/1/india-v-australia',title:'India vs Australia',phase:'live'},
 {id:'2',url:'https://www.cricbuzz.com/live-cricket-scores/2/south-africa-v-england',title:'South Africa vs England',phase:'upcoming',status:'Match starts at 14:00'}
];
test('widget renders, expands, filters, follows, hides, restores, and remounts without losing position',async()=>{
 const dom=new JSDOM('<!doctype html><body><h1>Work document</h1></body>',{url:'https://example.test',runScripts:'outside-only',pretendToBeVisual:true});
 const w=dom.window;
 let storage={},change,receive;
 let state={activeMatch:fixtures[0],matches:fixtures,pinned:false,preferences:{},currentScoreData:{matchId:'1',scoreString:'AUS 169/7(20), IND 142/3(16.2)',status:'India needs 28 from 22 balls',phase:'live',fetchedAt:Date.now(),batters:'Batter A 54(36)',bowler:'Bowler B 1/24'}};
 w.matchMedia=()=>({matches:false,addEventListener(){}});
 w.chrome={runtime:{sendMessage:async req=>{
  if(req.type==='GET_STATE')return state;
  if(req.type==='GET_ALL_LIVE_MATCHES')return {matches:fixtures};
  if(req.type==='CHANGE_MATCH'){state={...state,pinned:true,activeMatch:fixtures.find(m=>m.id===req.match.id),currentScoreData:null};return {success:true,...state};}
  if(req.type==='SET_AUTO'){state={...state,pinned:false};return {success:true,...state};}
 },onMessage:{addListener:f=>receive=f}},storage:{local:{get:async()=>storage,set:async patch=>{storage={...storage,...patch};if(patch.uiPrefs)change({uiPrefs:{newValue:patch.uiPrefs}},'local');},remove:async key=>delete storage[key]},onChanged:{addListener:f=>change=f}}};
 w.eval(script);
 const flush=()=>new Promise(r=>setTimeout(r,25));
 await flush();
 const host=w.document.getElementById('livescore-ext-host'),s=host.shadowRoot,$=id=>s.getElementById(id);
 assert.equal($('miniScore').textContent,'IND 142/3 (16.2)');
 $('compact').click();assert.equal($('detail').hidden,false);
 assert.equal($('innings').children.length,2);
 $('switch').click();await flush();assert.match($('matchList').textContent,/Upcoming/);
 $('search').value='England';$('search').dispatchEvent(new w.Event('input'));assert.equal($('matchList').querySelectorAll('button').length,1);
 const matchButton=$('matchList').querySelector('button');matchButton.focus();
 receive({type:'SCORE_UPDATE',matches:[fixtures[0],{...fixtures[1],status:'Match starts at 15:00'}],currentScoreData:{...state.currentScoreData,fetchedAt:Date.now()}});
 assert.equal($('matchList').querySelector('button'),matchButton,'refresh must preserve the interactive row');
 assert.equal(s.activeElement,matchButton,'refresh must preserve keyboard focus');
 assert.match(matchButton.textContent,/15:00/,'updated status must still render');
 $('matchList').querySelector('button').click();await flush();assert.match($('title').textContent,/England/);assert.equal($('follow').textContent,'Following · Return to Auto');
 $('menu').click();$('hideAll').click();await flush();assert.equal(host.style.display,'none');
 change({uiPrefs:{newValue:{hidden:false,autoHide:false,theme:'light'}}},'local');assert.equal(host.style.display,'block');assert.ok(s.querySelector('.shell').classList.contains('light'));
 host.style.left='120px';host.style.top='80px';host.remove();await flush();assert.equal(w.document.getElementById('livescore-ext-host'),host);assert.equal(host.style.left,'120px');
 receive({type:'SCORE_UPDATE',activeMatch:fixtures[0],currentScoreData:{...state.currentScoreData,matchId:'1',phase:'live',scoreString:'IND 150/3',fetchedAt:Date.now()},error:'network'});
 assert.equal($('phaseText').textContent,'Stale');
 dom.window.close();
});
