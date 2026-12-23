import { isActive } from './match-state.js';
const norm = s => String(s||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
export function rankMatches(matches, preferences={}) {
  const teams=(preferences.teams||[]).map(norm);
  const competitions=(preferences.competitions||[]).map(norm);
  return [...matches].map(m=>{
    const parts=String(m.title||'').split(',')[0].split(/\s+vs\s+/i).map(norm);
    const context=norm(m.title+' '+(m.url||''));
    const favorite=parts.some(t=>teams.includes(t));
    const league=competitions.some(t=>t && context.includes(t));
    return {...m,rankScore:(isActive(m)?1000:0)+(favorite?100:0)+(league?50:0)};
  }).sort((a,b)=>b.rankScore-a.rankScore);
}
export function chooseMatch(matches, current, preferences) {
  const live=rankMatches(matches.filter(isActive),preferences);
  return live.find(m=>m.id===current?.id)||live[0]||null;
}

