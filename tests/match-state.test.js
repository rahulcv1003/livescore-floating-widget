import {test} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {parseLiveMatches,parseMatchScore} from '../src/utils/dom-selectors.js';
import {chooseMatch} from '../src/utils/ranking.js';
import {canonicalMatch,phaseOf,normalizeScore,intervals,parseInnings} from '../src/utils/match-state.js';
globalThis.DOMParser=new JSDOM().window.DOMParser;
// Original, intentionally minimal synthetic DOM for deterministic offline testing.
const link=(id,slug,title)=>`<a href="/live-cricket-scores/${id}/${slug}" title="${title}">Match</a>`;
const list=link(1,'preview-a','India vs Australia - Preview')+link(1,'duplicate','India vs Australia - Preview')+link(2,'live-b','Titans vs Warriors - Need 18 to win')+link(3,'abandoned','Stars vs Kings - Abandon')+link(4,'final','South Africa vs England - RSA Won');
const scoreRow=(team,score)=>`<div class="flex flex-row justify-between items-end"><div><span class="mr-2">${team}</span><span>${score}</span></div></div>`;
const live=`<h1>Titans vs Warriors</h1><div class="text-cbTxtLive">Titans need 18 runs</div><div id="miniscore-branding-container">${scoreRow('WAR','150(20)')}${scoreRow('TIT','133-2(18.2)')}</div>`;
const upcoming='<h1>India vs Australia</h1><div class="text-cbPreview">Match starts at 14:00 GMT</div>';
const final='<h1>Stars vs Kings</h1><div id="sticky-mcomplete"><div class="text-cbTextLink">Stars won by 5 runs</div><div class="text-lg font-bold"><div class="flex flex-row"><span class="mr-2">STA</span><span>150/5(20)</span></div><div class="flex flex-row"><span class="mr-2">KIN</span><span>145/8(20)</span></div></div></div>';
test('synthetic match list deduplicates and ranks confirmed live before previews',()=>{
 const matches=parseLiveMatches(list);
 assert.equal(matches.length,4);
 assert.equal(chooseMatch(matches,null,{}).id,'2');
 assert.equal(matches.find(m=>m.id==='1').phase,'upcoming');
 assert.equal(matches.find(m=>m.id==='3').phase,'abandoned');
 assert.equal(matches.find(m=>m.id==='4').phase,'final');
});
test('detail layouts classify live, upcoming, final, tie and unknown',()=>{
 const score=parseMatchScore(live);assert.equal(score.phase,'live');assert.match(score.scoreString,/133-2/);
 assert.equal(score.innings.at(-1).runs,133);
 assert.equal(parseMatchScore(upcoming).phase,'upcoming');
 assert.equal(parseMatchScore(final).phase,'final');
 assert.equal(phaseOf('Match tied (super over)'),'final');
 assert.equal(parseMatchScore('<h1>Unexpected response</h1>').phase,'unknown');
});
test('invalid response and URL are rejected; adaptive polling',()=>{
 assert.equal(normalizeScore({phase:'unknown'},{id:'1'}),null);
 assert.equal(canonicalMatch('https://evil.example/live-cricket-scores/1/test'),null);
 assert.equal(canonicalMatch('/live-cricket-scores/15/team-vs-team?x=1').id,'15');
 assert.equal(phaseOf('Rain delay'),'break');
 assert.equal(intervals({score:{phase:'live'},activeMatch:{id:'1'}}),.5);
 assert.equal(intervals({activeMatch:null}),2);
 assert.equal(intervals({paused:true}),5);
 assert.equal(intervals({error:'failed',failures:3}),8);
 assert.deepEqual(parseInnings('IND 142/3(16.2)')[0],{raw:'IND 142/3(16.2)',team:'IND',runs:142,wickets:3,overs:'16.2'});
 assert.equal(parseInnings('IND 142 & 80/3')[0].runs,null);
});
test('toss, pending tiebreak and wrong-match results cannot be mistaken for final scores',()=>{
 assert.equal(phaseOf('India won the toss and elected to bat'),'live');
 assert.equal(phaseOf('Match tied; Super Over in progress'),'live');
 assert.equal(phaseOf('India won by 5 runs'),'final');
 assert.equal(normalizeScore({phase:'garbage',status:'Test'},{id:'1'}),null);
 assert.equal(normalizeScore({phase:'live',matchId:'2',status:'Test'},{id:'1'}),null);
 assert.equal(canonicalMatch('https://www.cricbuzz.com:444/live-cricket-scores/1/test'),null);
 assert.equal(canonicalMatch('https://user@www.cricbuzz.com/live-cricket-scores/1/test'),null);
});
test('active match is sticky and favorites match full team name',()=>{
 const matches=[{id:'1',title:'India Tigers vs Titans',phase:'live'},{id:'2',title:'India vs Australia',phase:'live'}];
 assert.equal(chooseMatch(matches,null,{teams:['India']}).id,'2');
 assert.equal(chooseMatch(matches,matches[0],{teams:['India']}).id,'1');
});
