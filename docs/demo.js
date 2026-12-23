'use strict';

// This showcase is intentionally independent of the live provider and Chrome APIs.
// Every team, player, fixture, score and update below is fictional.
const matches = [
  {id:'harbour',title:'Harbour XI vs Summit XI',phase:'live',first:['SMT','174/6','20'],chasing:'HBR'},
  {id:'ridge',title:'Ridge XI vs Coastal XI',phase:'upcoming',status:'Starts tomorrow · 14:00'},
  {id:'pine',title:'Pine XI vs River XI',phase:'final',first:['PNE','142/8','20'],last:['RIV','143/4','18.5'],status:'River won by 6 wickets'}
];
const deliveries = [
  {runs:146,wickets:3,overs:'16.2',remaining:22,batters:'A. Vale 54* (36) · R. Moss 18 (12)',bowler:'S. Finn 1/25 (3.2)'},
  {runs:147,wickets:3,overs:'16.3',remaining:21,batters:'A. Vale 55 (37) · R. Moss 18* (12)',bowler:'S. Finn 1/26 (3.3)'},
  {runs:151,wickets:3,overs:'16.4',remaining:20,batters:'A. Vale 55 (37) · R. Moss 22* (13)',bowler:'S. Finn 1/30 (3.4)'},
  {runs:151,wickets:4,overs:'16.5',remaining:19,batters:'A. Vale 55 (37) · J. Lee 0* (0)',bowler:'S. Finn 2/30 (3.5)'}
];
const $ = id=>document.getElementById(id);
const state={matchId:'harbour',delivery:0,expanded:false,picker:false,pinned:false,dark:false,hidden:false,position:null};
const widget=$('score-widget'),workspace=$('workspace');
const phaseLabels={live:'Live',upcoming:'Upcoming',final:'Final'};
let drag=null;

function scoreState(match){
  if(match.phase==='live'){
    const d=deliveries[state.delivery];
    const last=[match.chasing,`${d.runs}/${d.wickets}`,d.overs];
    return {last,innings:[match.first,last],status:`Harbour need ${175-d.runs} from ${d.remaining} balls`,batters:d.batters,bowler:d.bowler};
  }
  if(match.phase==='final')return {last:match.last,innings:[match.first,match.last],status:match.status};
  return {status:match.status,innings:[]};
}
function scoreText(node,parts,includeTeam=true){
  node.replaceChildren();
  if(!parts){node.textContent='Starts soon';return;}
  node.append(document.createTextNode(`${includeTeam?parts[0]+' ':''}${parts[1]} `));
  const overs=document.createElement('small');overs.textContent=`(${parts[2]})`;node.append(overs);
}
function announce(message){$('demo-announcement').textContent=message;}
function render(){
  const match=matches.find(m=>m.id===state.matchId);
  const data=scoreState(match);
  widget.hidden=state.hidden;widget.classList.toggle('dark',state.dark);
  $('phase').classList.toggle('live',match.phase==='live');
  $('phase-text').textContent=`Sample · ${phaseLabels[match.phase]}`;
  $('match-title').textContent=match.title;$('detail-title').textContent=match.title;
  scoreText($('match-score'),data.last);
  $('match-status').textContent=data.status;$('detail-status').textContent=data.status;
  $('score-detail').hidden=!state.expanded;$('score-expand').hidden=state.expanded;
  $('score-expand').setAttribute('aria-expanded',String(state.expanded));
  $('match-picker').hidden=!state.picker;$('matches-toggle').setAttribute('aria-expanded',String(state.picker));
  $('theme-toggle').setAttribute('aria-pressed',String(state.dark));
  $('theme-toggle').setAttribute('aria-label',state.dark?'Use light theme':'Use dark theme');
  $('visibility-toggle').setAttribute('aria-pressed',String(state.hidden));
  $('visibility-toggle').textContent=state.hidden?'Show widget':'Hide widget';
  $('pin').setAttribute('aria-pressed',String(state.pinned));$('pin').textContent=state.pinned?'Following · Return to auto':'Follow match';
  $('players').hidden=!data.batters;$('batters').textContent=data.batters||'';$('bowler').textContent=data.bowler||'';
  $('innings').replaceChildren();
  for(const parts of data.innings){
    const row=document.createElement('div'),name=document.createElement('span'),value=document.createElement('strong');
    name.textContent=parts[0];scoreText(value,parts,false);row.append(name,value);$('innings').append(row);
  }
  $('advance').disabled=match.phase!=='live';$('advance').textContent=state.delivery===deliveries.length-1?'Restart sample ↺':'Next ball →';
  if(state.picker)renderMatches();
  clampPosition();
}
function renderMatches(){
  const search=$('match-search').value.trim().toLowerCase(),list=$('match-list');list.replaceChildren();
  const found=matches.filter(m=>m.title.toLowerCase().includes(search));
  if(!found.length){const p=document.createElement('p');p.textContent='No matching sample fixtures.';list.append(p);return;}
  for(const match of found){
    const h=document.createElement('h3');h.textContent=phaseLabels[match.phase];list.append(h);
    const button=document.createElement('button');button.type='button';button.textContent=match.title;
    if(match.id===state.matchId)button.setAttribute('aria-current','true');
    const status=document.createElement('small');status.textContent=scoreState(match).status;button.append(status);
    button.addEventListener('click',()=>{
      state.matchId=match.id;state.picker=false;state.pinned=true;render();
      (state.expanded?$('pin'):$('score-expand')).focus();announce(`Showing sample match: ${match.title}`);
    });
    list.append(button);
  }
}
function closePicker(){state.picker=false;render();$('matches-toggle').focus();}
function openPicker(){state.picker=true;$('match-search').value='';render();$('match-search').focus();}
function clampPosition(){
  if(state.hidden||!state.position)return;
  const left=Math.max(7,Math.min(state.position.left,Math.max(7,workspace.clientWidth-widget.offsetWidth-7)));
  const top=Math.max(7,Math.min(state.position.top,Math.max(7,workspace.clientHeight-widget.offsetHeight-7)));
  state.position={left,top};widget.style.left=`${left}px`;widget.style.top=`${top}px`;widget.style.right='auto';widget.style.bottom='auto';
}
function resetPosition(){state.position=null;widget.style.removeProperty('left');widget.style.removeProperty('top');widget.style.removeProperty('right');widget.style.removeProperty('bottom');}
function reset(){Object.assign(state,{matchId:'harbour',delivery:0,expanded:false,picker:false,pinned:false,dark:false,hidden:false,position:null});resetPosition();render();announce('Demo reset to sample live match.');}

$('advance').addEventListener('click',()=>{
  if(state.matchId!=='harbour')return;
  state.delivery=(state.delivery+1)%deliveries.length;render();
  const match=matches[0],data=scoreState(match);announce(`Sample score ${data.last.join(' ')}. ${data.status}.`);
});
$('reset').addEventListener('click',reset);
$('score-expand').addEventListener('click',()=>{state.expanded=true;render();$('collapse').focus();});
$('collapse').addEventListener('click',()=>{state.expanded=false;render();$('score-expand').focus();});
$('matches-toggle').addEventListener('click',()=>state.picker?closePicker():openPicker());
$('close-picker').addEventListener('click',closePicker);
$('match-search').addEventListener('input',renderMatches);
$('theme-toggle').addEventListener('click',()=>{state.dark=!state.dark;render();announce(state.dark?'Demo dark theme enabled.':'Demo light theme enabled.');});
$('visibility-toggle').addEventListener('click',()=>{state.hidden=!state.hidden;render();announce(state.hidden?'Sample widget hidden.':'Sample widget shown.');});
$('pin').addEventListener('click',()=>{state.pinned=!state.pinned;if(!state.pinned)state.matchId='harbour';render();announce(state.pinned?'Following this sample match.':'Automatic sample selection enabled.');});
widget.addEventListener('keydown',event=>{if(event.key==='Escape'){if(state.picker){closePicker();event.preventDefault();}else if(state.expanded){state.expanded=false;render();$('score-expand').focus();event.preventDefault();}}});

const grip=$('drag-grip');
grip.addEventListener('pointerdown',event=>{
  if(event.button!==0)return;
  const r=widget.getBoundingClientRect(),w=workspace.getBoundingClientRect();
  drag={id:event.pointerId,dx:event.clientX-r.left,dy:event.clientY-r.top,originX:w.left,originY:w.top};
  grip.setPointerCapture(event.pointerId);event.preventDefault();
});
grip.addEventListener('pointermove',event=>{
  if(!drag||event.pointerId!==drag.id)return;
  state.position={left:event.clientX-drag.originX-drag.dx,top:event.clientY-drag.originY-drag.dy};clampPosition();
});
for(const name of ['pointerup','pointercancel','lostpointercapture'])grip.addEventListener(name,()=>{drag=null;});
grip.addEventListener('keydown',event=>{
  const change={ArrowLeft:[-16,0],ArrowRight:[16,0],ArrowUp:[0,-16],ArrowDown:[0,16]}[event.key];
  if(!change)return;
  const r=widget.getBoundingClientRect(),w=workspace.getBoundingClientRect();
  state.position={left:r.left-w.left+change[0],top:r.top-w.top+change[1]};clampPosition();event.preventDefault();
});
window.addEventListener('resize',clampPosition);
// Motion is opt-in and can be stopped immediately; no media is loaded on page open.
$('walkthrough-play').addEventListener('click',()=>{
  const media=$('walkthrough-media'),playing=!media.hidden;
  media.hidden=playing;
  $('walkthrough-poster').hidden=!playing;
  if(playing)media.removeAttribute('src');else media.src='media/livescore-walkthrough.gif';
  $('walkthrough-play').setAttribute('aria-expanded',String(!playing));
  $('walkthrough-play').querySelector('span:last-child').textContent=playing?'Play walkthrough':'Stop walkthrough';
  $('walkthrough-play').querySelector('.play-icon').textContent=playing?'▶':'■';
});
render();
