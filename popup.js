const $=id=>document.getElementById(id);
const defaults={theme:'auto',autoHide:true,hidden:false,snoozeUntil:0,blockedSites:[]};
let prefs={...defaults}, hostname=null, state={};
const send=async req=>{try{return await chrome.runtime.sendMessage(req);}catch{return null;}};
const feedback=s=>{$('feedback').textContent=s;};
async function update(patch){try{const data=await chrome.storage.local.get('uiPrefs');prefs={...defaults,...data.uiPrefs,...patch};await chrome.storage.local.set({uiPrefs:prefs});render();return true;}catch{feedback('Unable to save visibility settings.');render();return false;}}
function render(){for(const k of ['hidden','autoHide'])$(k).checked=!!prefs[k];$('theme').value=prefs.theme;$('blocked').checked=prefs.blockedSites.includes(hostname);$('blocked').disabled=!hostname;$('paused').checked=!!state.paused;$('auto').disabled=!state.pinned;$('summary').textContent=state.activeMatch?.demo?'Offline sample scores':state.activeMatch?.title||'Cricket at a glance';$('show').textContent=prefs.snoozeUntil>Date.now()?'Resume widget':'Show widget';}
(async()=>{
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
  try{const u=new URL(tab.url);if(['https:','http:'].includes(u.protocol))hostname=u.hostname;}catch{}
  const data=await chrome.storage.local.get('uiPrefs');prefs={...prefs,...data.uiPrefs};
  state=await send({type:'GET_STATE'});if(!state){state={};throw Error('No extension response');}
  $('teams').value=(state.preferences?.teams||[]).join(', ');$('competitions').value=(state.preferences?.competitions||[]).join(', ');render();
})().catch(()=>feedback('Unable to contact the extension.'));
chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&changes.uiPrefs){prefs={...defaults,...changes.uiPrefs.newValue};render();}});
chrome.runtime.onMessage.addListener(msg=>{if(msg.type==='SCORE_UPDATE'){state={...state,...msg};render();}});
for(const k of ['hidden','autoHide'])$(k).onchange=()=>update({[k]:$(k).checked});
$('theme').onchange=()=>update({theme:$('theme').value});
$('blocked').onchange=()=>update({blockedSites:$('blocked').checked?[...new Set([...prefs.blockedSites,hostname])]:prefs.blockedSites.filter(x=>x!==hostname)});
$('show').onclick=async()=>{if(await update({hidden:false,snoozeUntil:0,blockedSites:prefs.blockedSites.filter(x=>x!==hostname)}))feedback(prefs.autoHide&&!state.activeMatch?'Visibility restored. Widget appears when a match is live.':'Widget visibility restored.');};
$('snooze').onclick=async()=>{if(await update({snoozeUntil:Date.now()+30*60000}))feedback('Snoozed for 30 minutes.');};
$('paused').onchange=async()=>{const r=await send({type:'SET_PAUSED',paused:$('paused').checked});if(r?.success){state=r;render();}else{render();feedback('Unable to change tracking state.');}};
$('auto').onclick=async()=>{const r=await send({type:'SET_AUTO'});if(r?.success){state=r;render();feedback('Automatic match selection restored.');}else feedback('Unable to restore automatic selection.');};
$('save').onclick=async()=>{const split=id=>$(id).value.split(',').map(x=>x.trim()).filter(Boolean);const r=await send({type:'SET_PREFERENCES',preferences:{teams:split('teams'),competitions:split('competitions')}});if(r?.success){state=r;render();feedback('Preferences saved.');}else feedback('Unable to save preferences.');};

