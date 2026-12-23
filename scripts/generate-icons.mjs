import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const crc32=data=>{let crc=0xffffffff;for(const byte of data){crc^=byte;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}return (crc^0xffffffff)>>>0;};
const chunk=(name,data)=>{const type=Buffer.from(name),length=Buffer.alloc(4),crc=Buffer.alloc(4);length.writeUInt32BE(data.length);crc.writeUInt32BE(crc32(Buffer.concat([type,data])));return Buffer.concat([length,type,data,crc]);};
function rect(x,y,left,top,w,h,r){const cx=Math.max(left+r,Math.min(x,left+w-r)),cy=Math.max(top+r,Math.min(y,top+h-r));return Math.hypot(x-cx,y-cy)<=r;}
function sample(x,y){
  if(!rect(x,y,3,3,122,122,23))return [0,0,0,0];
  if(rect(x,y,24,37,51,13,5))return [241,244,245,255];
  if(rect(x,y,24,58,78,13,5))return [241,244,245,255];
  if(rect(x,y,24,79,62,12,5))return [144,212,177,255];
  if(Math.hypot(x-96,y-36)<10)return [144,212,177,255];
  return [21,26,30,255];
}
for(const size of [16,32,48,128]){
  const raw=Buffer.alloc(size*(1+size*4));const n=8;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const sum=[0,0,0,0];for(let sy=0;sy<n;sy++)for(let sx=0;sx<n;sx++){const c=sample((x+(sx+.5)/n)*128/size,(y+(sy+.5)/n)*128/size);for(let k=0;k<4;k++)sum[k]+=c[k];}
    const i=y*(1+size*4)+1+x*4;for(let k=0;k<4;k++)raw[i+k]=Math.round(sum[k]/(n*n));
  }
  const hdr=Buffer.alloc(13);hdr.writeUInt32BE(size,0);hdr.writeUInt32BE(size,4);hdr[8]=8;hdr[9]=6;
  const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',hdr),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);
  const name=size===128?'icon.png':'icon'+size+'.png';fs.writeFileSync(path.join(root,'icons',name),png);
}

