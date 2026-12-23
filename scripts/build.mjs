import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const preview=process.argv.includes('--preview');
const out=path.join(root,'dist',preview?'preview':'extension');
const files=['manifest.json','background.js','content.js','offscreen.js','offscreen.html','popup.html','popup.css','popup.js','icons/icon.png','icons/icon16.png','icons/icon32.png','icons/icon48.png','src/providers/cricbuzz.js','src/utils/dom-selectors.js','src/utils/ranking.js','src/utils/match-state.js'];
fs.mkdirSync(out,{recursive:true});
function list(dir, prefix=''){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?list(path.join(dir,e.name),prefix+e.name+'/'):[prefix+e.name]);}
const unexpected=list(out).filter(f=>!files.includes(f));if(unexpected.length)throw Error('Unexpected existing build files: '+unexpected.join(', '));
for(const file of files){const dest=path.join(out,file);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(path.join(root,file),dest);}
const manifest=JSON.parse(fs.readFileSync(path.join(out,'manifest.json'),'utf8'));
if(preview){
  fs.copyFileSync(path.join(root,'scripts','preview-provider.mjs'),path.join(out,'src','providers','cricbuzz.js'));
  manifest.name='LiveScore — Offline Preview';
  manifest.description='Fictional sample cricket scores for offline interaction testing.';
  manifest.host_permissions=[];
  manifest.action.default_title='LiveScore Offline Preview';
  fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2));
}
const declared=[manifest.background.service_worker,manifest.action.default_popup,...Object.values(manifest.icons),...manifest.content_scripts.flatMap(s=>s.js)];
for(const p of declared)if(!fs.existsSync(path.join(out,p)))throw Error('Missing manifest asset: '+p);
console.log('Packaged '+files.length+' allowlisted runtime files → '+out);

for(const [size,p] of Object.entries(manifest.icons)){
  const png=fs.readFileSync(path.join(out,p));
  if(!png.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))||png.readUInt32BE(16)!==Number(size)||png.readUInt32BE(20)!==Number(size))throw Error('Invalid icon: '+p);
}

