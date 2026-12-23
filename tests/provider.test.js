import {test} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {cricbuzzProvider} from '../src/providers/cricbuzz.js';

test('provider validates exact destination, rejects redirects and HTTP failures, and never sends cookies',async()=>{
 const original=globalThis.fetch;const dom=new JSDOM();globalThis.DOMParser=dom.window.DOMParser;
 const url='https://www.cricbuzz.com/live-cricket-scores/1/test';let calls=0;
 try{
  globalThis.fetch=async(request,opts)=>{calls++;assert.equal(request,url);assert.equal(opts.credentials,'omit');assert.equal(opts.redirect,'error');return {ok:true,url,text:async()=>'<h1>Test</h1><div class="text-cbTxtLive">India need 20 runs</div>'};};
  const score=await cricbuzzProvider.score(url);assert.equal(score.matchId,'1');assert.equal(score.phase,'live');
  await assert.rejects(cricbuzzProvider.score('https://www.cricbuzz.com:444/live-cricket-scores/1/test'),/Invalid match URL/);assert.equal(calls,1);
  globalThis.fetch=async()=>({ok:true,url:'https://www.cricbuzz.com/live-cricket-scores/2/other',text:async()=>{throw Error('Unexpected parsing');}});
  await assert.rejects(cricbuzzProvider.score(url),/Unexpected score source URL/);
  globalThis.fetch=async()=>({ok:false,status:429,url});await assert.rejects(cricbuzzProvider.score(url),/Source HTTP 429/);
 }finally{globalThis.fetch=original;dom.window.close();}
});
