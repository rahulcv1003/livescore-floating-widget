import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cricbuzzProvider} from '../scripts/preview-provider.mjs';
test('offline provider returns explicit sample phases and makes no network calls',async()=>{
 const original=globalThis.fetch;globalThis.fetch=()=>{throw Error('Forbidden network access');};
 try{
  const entries=await cricbuzzProvider.list();
  assert.ok(entries.every(m=>m.demo));
  assert.deepEqual(new Set(entries.map(m=>m.phase)),new Set(['live','upcoming','final','break']));
  const live=await cricbuzzProvider.score(entries[0].url);assert.equal(live.demo,true);assert.match(live.status,/28 runs/);
  await assert.rejects(()=>cricbuzzProvider.score('invalid'));
 }finally{globalThis.fetch=original;}
});
