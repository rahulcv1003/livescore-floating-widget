import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {JSDOM} from 'jsdom';

test('popup restores visibility without disabling auto-hide, reflects updates, and rolls back failed pause',async()=>{
 const html=fs.readFileSync(new URL('../popup.html',import.meta.url),'utf8');
 const script=fs.readFileSync(new URL('../popup.js',import.meta.url),'utf8');
 const dom=new JSDOM(html,{runScripts:'outside-only',url:'https://extension.test'});
 const w=dom.window,$=id=>w.document.getElementById(id);
 let prefs={autoHide:true,hidden:true,blockedSites:['example.test'],theme:'auto',snoozeUntil:Date.now()+1000}, storageListener,messageListener;
 w.chrome={tabs:{query:async()=>[{url:'https://example.test/path'}]},storage:{local:{get:async()=>({uiPrefs:prefs}),set:async({uiPrefs})=>{prefs=uiPrefs;storageListener({uiPrefs:{newValue:prefs}},'local');}},onChanged:{addListener:fn=>storageListener=fn}},runtime:{sendMessage:async req=>req.type==='GET_STATE'?{paused:false,pinned:false}:Promise.reject(Error('Disconnected')),onMessage:{addListener:fn=>messageListener=fn}}};
 w.eval(script);
 const flush=()=>new Promise(r=>setTimeout(r,5));
 try{
  await flush();assert.equal($('hidden').checked,true);
  $('show').click();await flush();assert.equal(prefs.hidden,false);assert.equal(prefs.autoHide,true);assert.equal(prefs.blockedSites.length,0);assert.equal(prefs.snoozeUntil,0);
  messageListener({type:'SCORE_UPDATE',paused:true,pinned:true,activeMatch:{title:'Test match'}});assert.equal($('paused').checked,true);assert.equal($('auto').disabled,false);assert.equal($('summary').textContent,'Test match');
  $('paused').click();await flush();assert.equal($('paused').checked,true);assert.match($('feedback').textContent,/Unable/);
  prefs={...prefs,theme:'light'};storageListener({uiPrefs:{newValue:prefs}},'local');assert.equal($('theme').value,'light');
 }finally{w.close();}
});
