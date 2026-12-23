import {parseLiveMatches,parseMatchScore} from './src/utils/dom-selectors.js';
import {canonicalMatch} from './src/utils/match-state.js';
async function fetchPage(url) {
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),12000);
  try {
    const result=await fetch(url,{signal:controller.signal,credentials:'omit'});
    if(!result.ok) throw Error('Source HTTP '+result.status);
    return await result.text();
  } finally {clearTimeout(timeout);}
}
chrome.runtime.onMessage.addListener((request,sender,respond)=>{
  if(sender.id!==chrome.runtime.id || sender.tab) return;
  if(request.type==='FETCH_MATCHES') {
    fetchPage('https://www.cricbuzz.com/cricket-match/live-scores')
      .then(html=>{const matches=parseLiveMatches(html); if(!matches.length) throw Error('Match list unavailable');return matches;})
      .then(matches=>respond({success:true,matches})).catch(e=>respond({success:false,error:e.message}));
    return true;
  }
  if(request.type==='FETCH_SCORE') {
    const match=canonicalMatch(request.url);
    if(!match){respond({success:false,error:'Invalid match URL'});return;}
    fetchPage(match.url).then(html=>parseMatchScore(html)).then(data=>respond({success:true,data})).catch(e=>respond({success:false,error:e.message}));
    return true;
  }
});

