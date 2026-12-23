import {parseLiveMatches,parseMatchScore} from '../utils/dom-selectors.js';
import {canonicalMatch} from '../utils/match-state.js';
const BASE='https://www.cricbuzz.com';
async function fetchPage(url) {
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),12000);
  try {
    const result=await fetch(url,{signal:controller.signal,credentials:'omit',redirect:'error'});
    if(!result.ok) throw Error('Source HTTP '+result.status);
    if(result.url!==url)throw Error('Unexpected score source URL');
    return await result.text();
  } finally {clearTimeout(timeout);}
}
export const cricbuzzProvider={
  name:'Cricbuzz',
  async list(){
    const matches=parseLiveMatches(await fetchPage(BASE+'/cricket-match/live-scores'));
    if(!matches.length)throw Error('Match list unavailable');
    return matches;
  },
  async score(url){
    const match=canonicalMatch(url);
    if(!match)throw Error('Invalid match URL');
    return {...parseMatchScore(await fetchPage(match.url)),matchId:match.id};
  }
};
