import {cricbuzzProvider as provider} from './src/providers/cricbuzz.js';
chrome.runtime.onMessage.addListener((request,sender,respond)=>{
  if(sender.id!==chrome.runtime.id || sender.tab) return;
  if(request.type==='FETCH_MATCHES') {
    provider.list().then(matches=>respond({success:true,matches})).catch(e=>respond({success:false,error:e.message}));
    return true;
  }
  if(request.type==='FETCH_SCORE') {
    provider.score(request.url).then(data=>respond({success:true,data})).catch(e=>respond({success:false,error:e.message}));
    return true;
  }
});

