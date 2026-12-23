import assert from 'node:assert/strict';
import fs from 'node:fs';
import {JSDOM} from 'jsdom';

// Standalone smoke test for the public showcase; not part of the extension suite.
const html=fs.readFileSync(new URL('../docs/index.html',import.meta.url),'utf8');
const script=fs.readFileSync(new URL('../docs/demo.js',import.meta.url),'utf8');
const dom=new JSDOM(html,{runScripts:'outside-only',url:'https://example.test/'});
const {window:w}=dom;
const d=w.document,$=id=>d.getElementById(id);

try{
  w.eval(script);
  assert.equal($('match-score').textContent,'HBR 146/3 (16.2)');
  assert.equal($('match-status').textContent,'Harbour need 29 from 22 balls');
  assert.equal($('phase-text').textContent,'Sample · Live');
  $('advance').click();
  assert.equal($('match-score').textContent,'HBR 147/3 (16.3)');
  assert.match($('match-status').textContent,/28 from 21/);
  $('advance').click();$('advance').click();
  assert.equal($('match-score').textContent,'HBR 151/4 (16.5)');
  assert.equal($('advance').textContent,'Restart sample ↺');
  $('score-expand').click();
  assert.equal($('score-detail').hidden,false);
  assert.equal($('innings').children.length,2);
  assert.match($('bowler').textContent,/2\/30/);
  $('matches-toggle').click();
  assert.equal($('match-picker').hidden,false);
  assert.equal($('match-list').querySelectorAll('button').length,3);
  $('match-search').value='ridge';
  $('match-search').dispatchEvent(new w.Event('input'));
  assert.equal($('match-list').querySelectorAll('button').length,1);
  $('match-list').querySelector('button').click();
  assert.equal($('phase-text').textContent,'Sample · Upcoming');
  assert.equal($('advance').disabled,true);
  assert.equal($('pin').getAttribute('aria-pressed'),'true');
  $('matches-toggle').click();$('match-list').querySelector('button:last-child').click();
  assert.equal($('phase-text').textContent,'Sample · Final');
  assert.equal($('match-score').textContent,'RIV 143/4 (18.5)');
  assert.equal($('players').hidden,true);
  $('pin').click();
  assert.equal($('phase-text').textContent,'Sample · Live');
  assert.equal($('advance').disabled,false);
  $('theme-toggle').click();assert.equal($('score-widget').classList.contains('dark'),true);
  $('visibility-toggle').click();assert.equal($('score-widget').hidden,true);
  $('visibility-toggle').click();assert.equal($('score-widget').hidden,false);
  $('collapse').click();assert.equal($('score-detail').hidden,true);
  assert.equal($('walkthrough-media').hasAttribute('src'),false);
  $('walkthrough-play').click();
  assert.equal($('walkthrough-media').hidden,false);
  assert.equal($('walkthrough-media').getAttribute('src'),'media/livescore-walkthrough.gif');
  $('walkthrough-play').click();
  assert.equal($('walkthrough-media').hidden,true);
  assert.equal($('walkthrough-media').hasAttribute('src'),false);
  $('reset').click();
  assert.equal($('match-score').textContent,'HBR 146/3 (16.2)');
  assert.equal($('score-widget').classList.contains('dark'),false);
  const ids=[...d.querySelectorAll('[id]')].map(n=>n.id);
  assert.equal(ids.length,new Set(ids).size);
  for(const node of d.querySelectorAll('[aria-controls],[aria-labelledby]')){
    for(const attr of ['aria-controls','aria-labelledby']){
      if(node.hasAttribute(attr))for(const id of node.getAttribute(attr).split(/\s+/))assert.ok($(id),attr+' '+id);
    }
  }
  assert.ok(!d.querySelector('[src^="https:"]'));
  assert.doesNotMatch(script,/\bfetch\s*\(|XMLHttpRequest|WebSocket/);
  console.log('Showcase checks passed: sample updates, search, upcoming/final, follow, themes, visibility, expansion, motion opt-in, reset, ARIA references, and no external data-fetch APIs.');
}finally{w.close();}
