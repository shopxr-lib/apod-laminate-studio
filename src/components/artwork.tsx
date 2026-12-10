import { useEffect, useId, useState, type CSSProperties } from 'react';
import type { Pattern } from '@/lib/apod';
import { doorViewBox } from '@/lib/room';
import { wardrobeViewBox } from '@/lib/wardrobe';
import { thumbUrl } from './pattern-thumb';
// One request per drawing URL, shared by every preview on the page.
type Entry={promise:Promise<string>;progress:number|null;listeners:Set<(p:number|null)=>void>};
const svgCache=new Map<string,Entry>();
function loadSvg(url:string,onProgress?:(p:number|null)=>void){
 let e=svgCache.get(url);
 if(!e){const entry:Entry={progress:0,listeners:new Set(),promise:Promise.resolve('')};const emit=(p:number|null)=>{entry.progress=p;entry.listeners.forEach(l=>l(p));};
  entry.promise=fetch(url).then(async r=>{if(!r.ok)throw new Error();const total=Number(r.headers.get('X-Svg-Bytes')||r.headers.get('Content-Length'))||0;if(!r.body||!total){emit(null);return r.text();}
   const reader=r.body.getReader();const chunks:Uint8Array[]=[];let got=0;for(;;){const {done,value}=await reader.read();if(done)break;chunks.push(value);got+=value.length;emit(Math.min(99,Math.round(got/total*100)));}
   emit(100);const all=new Uint8Array(got);let o=0;for(const c of chunks){all.set(c,o);o+=c.length;}return new TextDecoder().decode(all);})
   .then(s=>{if(!/<svg[\s>]/.test(s))throw new Error();return s;});
  entry.promise.catch(()=>svgCache.delete(url));svgCache.set(url,entry);e=entry;}
 if(onProgress){onProgress(e.progress);e.listeners.add(onProgress);e.promise.finally(()=>e!.listeners.delete(onProgress)).catch(()=>{});}
 return e.promise;}
// Shared, reference-counted recoloured tile images, keyed by drawing + colours.
const svgIds=new Map<string,number>();
function svgId(s:string){let id=svgIds.get(s);if(id===undefined){id=svgIds.size+1;svgIds.set(s,id);}return id;}
const tiles=new Map<string,{url:string;refs:number}>();
function acquireTile(key:string,svg:string,colors:string[]){
 let t=tiles.get(key);
 if(!t){const bounds=svg.match(/viewBox="([^"]+)"/)?.[1]??'0 0 3458.27 6803.15';
  const body=svg.replace(/var\(--area-(\d+),\s*([^)]+)\)/g,(_,i,f)=>colors[Number(i)]||f).replace(/<svg\s[^>]*>/,`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${bounds}" preserveAspectRatio="none">`);
  t={url:URL.createObjectURL(new Blob([body],{type:'image/svg+xml'})),refs:0};tiles.set(key,t);}
 t.refs++;return t.url;}
function releaseTile(key:string){const t=tiles.get(key);if(!t)return;t.refs--;if(t.refs<=0){tiles.delete(key);setTimeout(()=>URL.revokeObjectURL(t.url),1000);}}
export function Artwork({pattern,colors,scale='collection',position={x:0,y:0},className='',showStatus=false}:{pattern:Pattern;colors?:string[];scale?:string;position?:{x:number;y:number};className?:string;showStatus?:boolean}) {
 const instanceId=useId().replace(/[^a-zA-Z0-9]/g,'');
 const [svg,setSvg]=useState(pattern.display_svg??'');
 const [failed,setFailed]=useState(false);
 const [attempt,setAttempt]=useState(0);
 const [progress,setProgress]=useState<number|null>(0);
 useEffect(()=>{let active=true;setFailed(false);if(pattern.display_svg){setSvg(pattern.display_svg);return;}setSvg('');if(!pattern.display_url){setFailed(true);return;}loadSvg(pattern.display_url,showStatus?p=>{if(active)setProgress(p);}:undefined).then(s=>{if(active)setSvg(s);}).catch(()=>{if(active){setSvg('');setFailed(true);}});return()=>{active=false;};},[pattern.display_svg,pattern.display_url,attempt]);
 const palette=(colors??pattern.layers.map(l=>l.color)).join(',');
 const [debounced,setDebounced]=useState(palette);
 useEffect(()=>{const t=setTimeout(()=>setDebounced(palette),150);return()=>clearTimeout(t);},[palette]);
 const [tileUrl,setTileUrl]=useState('');
 useEffect(()=>{if(!svg){setTileUrl('');return;}const key=`${svgId(svg)}|${debounced}`;setTileUrl(acquireTile(key,svg,debounced.split(',')));return()=>releaseTile(key);},[svg,debounced]);
 if(showStatus&&!svg)return <div className={`artwork artwork-status ${className}`} role={failed?'alert':'status'}>{failed?<><p>This design's preview couldn't be loaded.</p><button type="button" onClick={()=>setAttempt(a=>a+1)}>Try again</button></>:<>{thumbUrl(pattern)&&<img className="artwork-placeholder" src={thumbUrl(pattern)!} alt=""/>}<div className="artwork-meter" role="progressbar" aria-label="Loading drawing" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress??undefined}><span>{progress===null?'Loading detailed drawing…':progress>=100?'Preparing drawing…':`Loading detailed drawing · ${progress}%`}</span><div className="artwork-meter-track"><div className={`artwork-meter-fill ${progress===null||progress>=100?'is-indeterminate':''}`} style={{width:`${progress===null||progress>=100?100:Math.max(3,progress)}%`}}/></div></div></>}</div>;
 const bounds=svg.match(/viewBox="([^"]+)"/)?.[1]?.split(/[\s,]+/).map(Number)??[0,0,3458.27,6803.15];
 const width=bounds[2]??3458.27;const height=bounds[3]??6803.15;
  const physical=scale==='actual'?300:scale==='compressed'?1800:1200;
  const surface=scale==='wardrobe'?wardrobeViewBox(width,height):scale==='door'?doorViewBox(width,height):null;
  const vw=surface?surface.width:width*physical/1200;const vh=surface?surface.height:scale==='production'?height:height*physical/2400;
 const x=scale==='actual'?position.x*width/1200:0;const y=scale==='actual'?position.y*height/2400:0;
 const tileId=`tile-${instanceId}`;
 const aspect=scale==='collection'?'xMidYMid slice':'none';
 // The drawing is referenced as one shared image (not inlined shapes), so each preview costs a lightweight image instead of a full copy of the vector tree.
 const display=svg&&tileUrl?`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${vw} ${vh}" preserveAspectRatio="${aspect}"><defs><pattern id="${tileId}" width="${width}" height="${height}" patternUnits="userSpaceOnUse"><image href="${tileUrl}" x="0" y="0" width="${width}" height="${height}" preserveAspectRatio="none"/></pattern></defs><rect x="${x}" y="${y}" width="${vw}" height="${vh}" fill="url(#${tileId})"/></svg>`:'';
 return <div className={`artwork ${className}`} aria-label={`${pattern.name} artwork`} role="img" dangerouslySetInnerHTML={{__html:display}}/>;
}