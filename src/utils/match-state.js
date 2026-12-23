export const PHASES = Object.freeze({ LIVE:'live', BREAK:'break', UPCOMING:'upcoming', FINAL:'final', ABANDONED:'abandoned', UNKNOWN:'unknown' });
export function phaseOf(text='', {live=false, completed=false, preview=false}={}) {
  const s=text.toLowerCase();
  if (/abandon|no result|cancelled|canceled|washed out/.test(s)) return PHASES.ABANDONED;
  if (completed || /\b(won|drawn|tied|result)\b/.test(s)) return PHASES.FINAL;
  if (/rain|delay|stumps|lunch|tea break|innings break|bad light|interruption/.test(s)) return PHASES.BREAK;
  if (preview || /preview|match starts|starting|yet to begin|scheduled|upcoming/.test(s)) return PHASES.UPCOMING;
  if (live || /\blive\b|need\s+\d+|\btrail(s|ing)?\b|\blead(s|ing)?\b|opt to|chose to/.test(s)) return PHASES.LIVE;
  return PHASES.UNKNOWN;
}
export function canonicalMatch(url) {
  try {
    const u=new URL(url,'https://www.cricbuzz.com');
    if(u.protocol!=='https:' || u.hostname!=='www.cricbuzz.com') return null;
    const m=u.pathname.match(/^\/live-cricket-scores\/(\d+)\/[\w-]+\/?$/);
    return m ? {id:m[1],url:u.origin+u.pathname.replace(/\/$/,'')} : null;
  } catch {return null;}
}
export const isActive = m => ['live','break'].includes(m?.phase);
export const isFinished = m => ['final','abandoned'].includes(m?.phase);
export function intervals(state) {
  if (state.error) return Math.min(15, Math.max(1, 2 ** Math.min(state.failures||1, 4)));
  if (state.paused || !state.activeMatch) return 5;
  return state.score?.phase==='live' ? .5 : state.score?.phase==='break' ? 2 : 5;
}
export function normalizeScore(raw, match, now=Date.now()) {
  if (!raw || (!raw.status && !raw.scoreString) || !raw.phase || raw.phase==='unknown') return null;
  return {...raw,matchId:match.id,fetchedAt:now};
}

export function parseInnings(text='') {
  return String(text).split(',').map(t=>t.trim()).filter(Boolean).map(raw=>{
    const m=raw.match(/^([A-Z][A-Z\d -]*?)\s*(\d+)(?:[/-](\d+))?\s*(?:\((\d+(?:\.[0-5])?)\))?$/);
    if(!m)return {raw,team:null,runs:null,wickets:null,overs:null};
    return {raw,team:m[1].trim(),runs:Number(m[2]),wickets:m[3]===undefined?null:Number(m[3]),overs:m[4]||null};
  });
}

