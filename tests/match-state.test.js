import {test} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import fs from 'node:fs';
import {parseLiveMatches,parseMatchScore} from '../src/utils/dom-selectors.js';
import {chooseMatch} from '../src/utils/ranking.js';
import {canonicalMatch,phaseOf,normalizeScore,intervals} from '../src/utils/match-state.js';
globalThis.DOMParser=new JSDOM().window.DOMParser;
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
test('actual snapshot: unique ids, live match outranks previews',()=>{
 const matches=parseLiveMatches(read('live_scores.html'));
 assert.equal(matches.length,new Set(matches.map(m=>m.id)).size);
 assert.equal(chooseMatch(matches,null,{}).phase,'live');
 assert.equal(matches.find(m=>m.id==='148705').phase,'upcoming');
 assert.equal(matches.find(m=>m.id==='151526').phase,'abandoned');
});
test('actual detail snapshots identify live, scheduled, final and tie',()=>{
 const live=parseMatchScore(read('target_live_match.html'));
 assert.equal(live.phase,'live');assert.match(live.scoreString,/127-5/);
 assert.equal(parseMatchScore(read('target_preview.html')).phase,'upcoming');
 assert.equal(parseMatchScore(read('target_match.html')).phase,'final');
 assert.equal(parseMatchScore(read('test_match.html')).phase,'final');
});
test('unknown or invalid response is not committed',()=>{
 assert.equal(normalizeScore({phase:'unknown'},{id:'1'}),null);
 assert.equal(canonicalMatch('https://evil.example/live-cricket-scores/1/test'),null);
 assert.equal(canonicalMatch('/live-cricket-scores/15/team-vs-team?x=1').id,'15');
 assert.equal(phaseOf('Rain delay'),'break');
 assert.equal(intervals({score:{phase:'live'},activeMatch:{id:'1'}}),.5);
 assert.equal(intervals({error:'failed',failures:3}),8);
});
test('current active match is sticky, favorites prioritize exact teams',()=>{
 const matches=[{id:'1',title:'India Tigers vs Titans',phase:'live'},{id:'2',title:'India vs Australia',phase:'live'}];
 assert.equal(chooseMatch(matches,null,{teams:['India']}).id,'2');
 assert.equal(chooseMatch(matches,matches[0],{teams:['India']}).id,'1');
});

