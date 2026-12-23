import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {JSDOM} from 'jsdom';
const script=fs.readFileSync(new URL('../content.js',import.meta.url),'utf8');
const fixtures=[
 {id:'1',url:'https://www.cricbuzz.com/live-cricket-scores/1/india-v-australia',title:'India vs Australia',phase:'live'},
 {id:'2',url:'https://www.cricbuzz.com/live-cricket-scores/2/south-africa-v-england',title:'South Africa vs England',phase:'upcoming',status:'Match starts at 14:00'}
];
async function mount(t,{sample=false}={}){
 const dom=new JSDOM('<!doctype html><body><h1>Work document</h1></body>',{url:'https://example.test',runScripts:'outside-only',pretendToBeVisual:true});
 const w=dom.window;
 t.after(()=>dom.window.close());
 let storage={},change,receive;
 let state={activeMatch:fixtures[0],matches:fixtures,pinned:false,preferences:{},currentScoreData:{matchId:'1',scoreString:'AUS 169/7(20), IND 142/3(16.2)',status:'India needs 28 from 22 balls',phase:'live',fetchedAt:Date.now(),batters:'Batter A 54(36)',bowler:'Bowler B 1/24'}};
 const failures=new Set(),controls={listRequest:null};
 w.matchMedia=()=>({matches:false,addEventListener(){}});
 w.chrome={runtime:{getManifest:()=>({name:sample?'LiveScore - Offline Preview':'LiveScore Floating Widget'}),sendMessage:async req=>{
  if(failures.has(req.type))throw Error('Unavailable');
  if(req.type==='GET_STATE')return state;
  if(req.type==='GET_ALL_LIVE_MATCHES')return controls.listRequest??{matches:state.matches,listError:state.listError};
  if(req.type==='CHANGE_MATCH'){state={...state,pinned:true,activeMatch:fixtures.find(m=>m.id===req.match.id),currentScoreData:null};return {success:true,...state};}
  if(req.type==='SET_AUTO'){state={...state,pinned:false};return {success:true,...state};}
 },onMessage:{addListener:f=>receive=f}},storage:{local:{get:async()=>storage,set:async patch=>{storage={...storage,...patch};if(patch.uiPrefs)change({uiPrefs:{newValue:patch.uiPrefs}},'local');},remove:async key=>delete storage[key]},onChanged:{addListener:f=>change=f}}};
 w.eval(script);
 const flush=()=>new Promise(r=>setTimeout(r,25));
 await flush();
 const host=w.document.getElementById('livescore-ext-host'),s=host.shadowRoot,$=id=>s.getElementById(id);
 return {w,host,s,$,flush,change,failures,controls,get state(){return state;},receive:patch=>{state={...state,...patch};receive({type:'SCORE_UPDATE',...state});}};
}
test('widget renders, expands, filters, follows, hides, restores, and remounts without losing position',async t=>{
 const widget=await mount(t),{w,host,s,$,flush,change,receive}=widget;
 assert.equal($('miniScore').textContent,'IND 142/3 (16.2)');
 assert.equal($('miniPrevious').textContent,'AUS 169/7 (20)');assert.equal($('miniPrevious').hidden,false);
 $('compact').click();assert.equal($('detail').hidden,false);
 assert.equal($('innings').children.length,2);
 $('switch').click();await flush();assert.match($('matchList').textContent,/Upcoming/);
 $('search').value='England';$('search').dispatchEvent(new w.Event('input'));assert.equal($('matchList').querySelectorAll('button').length,1);
 const matchButton=$('matchList').querySelector('button');matchButton.focus();
 receive({matches:[fixtures[0],{...fixtures[1],status:'Match starts at 15:00'}],currentScoreData:{...widget.state.currentScoreData,fetchedAt:Date.now()}});
 assert.equal($('matchList').querySelector('button'),matchButton,'refresh must preserve the interactive row');
 assert.equal(s.activeElement,matchButton,'refresh must preserve keyboard focus');
 assert.match(matchButton.textContent,/15:00/,'updated status must still render');
 $('matchList').querySelector('button').click();await flush();assert.match($('title').textContent,/England/);assert.equal($('follow').textContent,'Following · Return to Auto');
 $('menu').click();$('hideAll').click();await flush();assert.equal(host.style.display,'none');
 change({uiPrefs:{newValue:{hidden:false,autoHide:false,theme:'light'}}},'local');assert.equal(host.style.display,'block');assert.ok(s.querySelector('.shell').classList.contains('light'));
 host.style.left='120px';host.style.top='80px';host.remove();await flush();assert.equal(w.document.getElementById('livescore-ext-host'),host);assert.equal(host.style.left,'120px');
 receive({activeMatch:fixtures[0],currentScoreData:{...widget.state.currentScoreData,matchId:'1',phase:'live',scoreString:'IND 150/3',fetchedAt:Date.now()},error:'network'});
 assert.equal($('phaseText').textContent,'Stale');
});

test('keyboard focus follows visible widget controls; Escape closes one level at a time',async t=>{
 const {w,s,$,flush}=await mount(t);
 const escape=()=>s.activeElement.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true,composed:true,cancelable:true}));
 $('compact').focus();$('compact').click();assert.equal(s.activeElement,$('title'));
 assert.equal($('compact').getAttribute('aria-controls'),'detail');assert.equal($('compact').getAttribute('aria-expanded'),'true');
 $('switch').click();await flush();assert.equal(s.activeElement,$('search'));assert.equal($('switch').getAttribute('aria-controls'),'picker');assert.equal($('switch').getAttribute('aria-expanded'),'true');
 escape();assert.equal($('picker').hidden,true);assert.equal($('detail').hidden,false);assert.equal(s.activeElement,$('switch'));assert.equal($('switch').getAttribute('aria-expanded'),'false');
 $('menu').click();assert.equal(s.activeElement,$('closeMenu'));assert.equal($('menu').getAttribute('aria-controls'),'controls');assert.equal($('menu').getAttribute('aria-expanded'),'true');
 escape();assert.equal($('controls').hidden,true);assert.equal(s.activeElement,$('menu'));assert.equal($('detail').hidden,false);
 escape();assert.equal($('detail').hidden,true);assert.equal(s.activeElement,$('compact'));
 $('switch').click();await flush();$('matchList').querySelector('button:last-child').click();await flush();assert.equal($('picker').hidden,true);assert.equal(s.activeElement,$('compact'));
 $('compact').click();$('switch').click();await flush();$('matchList').querySelector('button').click();await flush();assert.equal(s.activeElement,$('title'));
});

test('compact score distinguishes safely parsed prior innings, nonnumeric phases, and paused/stale status',async t=>{
 const {s,$,receive,state}=await mount(t);
 const base={...state.currentScoreData,matchId:'1'};
 receive({currentScoreData:{...base,scoreString:'IND 142 & 80/3, AUS 150/2'}});
 assert.equal($('miniPrevious').hidden,true,'ambiguous prior innings must not be presented as a clean comparison');
 receive({activeMatch:{...fixtures[0],status:'India opt to bat'},currentScoreData:null});
 assert.equal($('miniScore').textContent,'Before play');assert.equal($('miniScore').classList.contains('no-score'),true);
 assert.match($('miniContext').textContent,/Match listing.*India opt to bat/);
 receive({activeMatch:fixtures[1],currentScoreData:null});
 assert.equal($('miniScore').textContent,'Starts soon');assert.equal($('miniPrevious').hidden,true);
 receive({activeMatch:fixtures[0],currentScoreData:{...base,scoreString:'',status:'Awaiting ball-by-ball update'}});
 assert.equal($('miniScore').textContent,'Waiting for score');
 receive({paused:true,currentScoreData:{...base,scoreString:'IND 150/3'}});
 assert.equal(s.querySelector('.shell').dataset.state,'paused');assert.equal($('phase').classList.contains('live'),false);
 receive({paused:false,error:'network'});assert.equal(s.querySelector('.shell').dataset.state,'stale');assert.match($('miniContext').textContent,/last known/);
});

test('widget dimensions account for scrollbar-reduced viewport space on resize',async t=>{
 const {w,host,s,$,flush}=await mount(t);
 Object.defineProperty(w,'innerWidth',{value:320,configurable:true});
 Object.defineProperty(w,'innerHeight',{value:440,configurable:true});
 Object.defineProperty(w.document.documentElement,'clientWidth',{value:305,configurable:true});
 Object.defineProperty(w.document.documentElement,'clientHeight',{value:425,configurable:true});
 w.dispatchEvent(new w.Event('resize'));await flush();
 assert.equal(host.style.getPropertyValue('--ls-client-w'),'305px');
 assert.equal(host.style.getPropertyValue('--ls-client-h'),'425px');
 assert.match(s.querySelector('style').textContent,/width:min\(350px,calc\(var\(--ls-client-w,100vw\)/);
 $('compact').click();await flush();assert.equal(host.style.getPropertyValue('--ls-client-w'),'305px');
});

test('picker and selection failures are recoverable and pending list requests do not steal focus',async t=>{
 const {s,$,flush,failures,controls}=await mount(t);
 failures.add('GET_ALL_LIVE_MATCHES');$('switch').click();await flush();assert.match($('pickerFeedback').textContent,/Unable to load/);assert.equal($('picker').hidden,false);
 failures.delete('GET_ALL_LIVE_MATCHES');$('closePicker').click();
 let complete;controls.listRequest=new Promise(resolve=>{complete=resolve;});$('switch').click();$('closePicker').click();complete({matches:fixtures});await flush();assert.equal(s.activeElement,$('switch'));assert.equal($('picker').hidden,true);
 controls.listRequest=null;$('switch').click();await flush();assert.equal($('pickerFeedback').textContent,'');
 failures.add('CHANGE_MATCH');const btn=$('matchList').querySelector('button');btn.focus();btn.click();await flush();assert.match($('pickerFeedback').textContent,/Unable to select/);assert.equal($('picker').hidden,false);assert.equal(s.activeElement,btn);
 failures.delete('CHANGE_MATCH');btn.click();await flush();assert.equal($('picker').hidden,true);assert.equal(s.activeElement,$('compact'));
 $('compact').click();failures.add('SET_AUTO');$('follow').click();await flush();assert.match($('detailFeedback').textContent,/Unable to update/);
});

test('sample identity persists through pause and stale break states; disabled live provider is a setup state',async t=>{
 const preview=await mount(t,{sample:true});
 const oldBreak={...preview.state.currentScoreData,phase:'break',fetchedAt:Date.now()-361000};
 preview.receive({activeMatch:{...fixtures[0],demo:true,phase:'break'},currentScoreData:oldBreak,paused:true});
 assert.match(preview.$('phaseText').textContent,/Sample.*Paused/);
 preview.receive({paused:false});assert.match(preview.$('phaseText').textContent,/Sample.*Stale/);assert.match(preview.$('miniContext').textContent,/last known/);
 preview.receive({currentScoreData:{...oldBreak,fetchedAt:Date.now()}});assert.match(preview.$('phaseText').textContent,/Sample.*Break/);
 const live=await mount(t);live.receive({activeMatch:null,matches:[],currentScoreData:null,error:null,listError:'Live provider setup required'});
 assert.equal(live.$('phaseText').textContent,'Setup required');assert.equal(live.$('miniContext').textContent,'Live provider setup required');assert.equal(live.host.style.display,'block');assert.ok(!live.$('phase').classList.contains('stale'));
 live.$('switch').click();await live.flush();assert.match(live.$('matchList').textContent,/Live provider setup required/);
 live.receive({listError:'Network unavailable'});assert.equal(live.$('phaseText').textContent,'Stale');assert.match(live.$('matchList').textContent,/Match source unavailable/);
});

