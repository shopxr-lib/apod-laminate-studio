import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Pattern } from '@/lib/apod';
import { artworkView, resolutionStep, tileSize, viewTransform, type ArtworkScale } from '@/lib/artwork-view';
import { requestTile, type Tile } from '@/lib/tile-raster';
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

// The drawing is rasterised once per colour set into a shared bitmap (see tile-raster); each preview only repaints
// that bitmap onto its own canvas, so switching views, moving the sample and zooming never re-render the vector drawing.
export function Artwork({pattern,colors,scale='collection',position={x:0,y:0},className='',showStatus=false}:{pattern:Pattern;colors?:string[];scale?:ArtworkScale;position?:{x:number;y:number};className?:string;showStatus?:boolean}) {
 const [svg,setSvg]=useState(pattern.display_svg??'');
 const [failed,setFailed]=useState(false);
 const [attempt,setAttempt]=useState(0);
 const [progress,setProgress]=useState<number|null>(0);
 useEffect(()=>{let active=true;setFailed(false);if(pattern.display_svg){setSvg(pattern.display_svg);return;}setSvg('');if(!pattern.display_url){setFailed(true);return;}loadSvg(pattern.display_url,showStatus?p=>{if(active)setProgress(p);}:undefined).then(s=>{if(active)setSvg(s);}).catch(()=>{if(active){setSvg('');setFailed(true);}});return()=>{active=false;};},[pattern.display_svg,pattern.display_url,attempt]);
 const palette=(colors??pattern.layers.map(l=>l.color)).join(',');
 const [debounced,setDebounced]=useState(palette);
 useEffect(()=>{const t=setTimeout(()=>setDebounced(palette),150);return()=>clearTimeout(t);},[palette]);

 const canvas=useRef<HTMLCanvasElement>(null);
 const [size,setSize]=useState({width:0,height:0});
 useLayoutEffect(()=>{const el=canvas.current;if(!el)return;
  const measure=()=>{const r=el.getBoundingClientRect();const dpr=window.devicePixelRatio||1;const next={width:Math.round(r.width*dpr),height:Math.round(r.height*dpr)};setSize(s=>s.width===next.width&&s.height===next.height?s:next);};
  measure();const ro=new ResizeObserver(measure);ro.observe(el);return()=>ro.disconnect();},[]);

 const tile=useMemo(()=>svg?tileSize(svg):null,[svg]);
 const view=useMemo(()=>tile?artworkView(tile,scale,{x:position.x,y:position.y}):null,[tile,scale,position.x,position.y]);
 const transform=useMemo(()=>view&&size.width&&size.height?viewTransform(view,size.width,size.height):null,[view,size.width,size.height]);
 const resolution=transform?resolutionStep(Math.max(transform.sx,transform.sy)):0;

 const [bitmap,setBitmap]=useState<Tile|null>(null);
 useEffect(()=>{if(!svg)setBitmap(null);},[svg]);
 useEffect(()=>{if(!svg||!resolution)return;return requestTile(svg,debounced.split(','),resolution,setBitmap);},[svg,debounced,resolution]);

 const pattern2d=useRef<{source:HTMLCanvasElement;fill:CanvasPattern}|null>(null);
 useLayoutEffect(()=>{const el=canvas.current;if(!el||!tile||!view||!transform)return;
  if(el.width!==size.width)el.width=size.width;if(el.height!==size.height)el.height=size.height;
  const ctx=el.getContext('2d');if(!ctx)return;
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,el.width,el.height);
  if(!bitmap)return;
  if(pattern2d.current?.source!==bitmap.canvas){const fill=ctx.createPattern(bitmap.canvas,'repeat');if(!fill)return;pattern2d.current={source:bitmap.canvas,fill};}
  const {fill}=pattern2d.current;
  fill.setTransform(new DOMMatrix([bitmap.period.width/bitmap.canvas.width,0,0,bitmap.period.height/bitmap.canvas.height,0,0]));
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  ctx.setTransform(transform.sx,0,0,transform.sy,transform.tx,transform.ty);
  ctx.fillStyle=fill;ctx.fillRect(view.x,view.y,view.width,view.height);
 },[bitmap,size.width,size.height,tile,view,transform]);

 const ready=Boolean(svg&&bitmap);
 return <>
  <div className={`artwork ${className}`} aria-label={`${pattern.name} artwork`} role="img"><canvas ref={canvas} aria-hidden="true"/></div>
  {showStatus&&!ready&&<div className="artwork artwork-status artwork-overlay" role={failed?'alert':'status'}>{failed?<><p>This design's preview couldn't be loaded.</p><button type="button" onClick={()=>setAttempt(a=>a+1)}>Try again</button></>:<>{thumbUrl(pattern)&&<img className="artwork-placeholder" src={thumbUrl(pattern)!} alt=""/>}<div className="artwork-meter" role="progressbar" aria-label="Loading drawing" aria-valuemin={0} aria-valuemax={100} aria-valuenow={svg?100:progress??undefined}><span>{!svg&&progress!==null&&progress<100?`Loading detailed drawing · ${progress}%`:svg||progress!==null?'Preparing drawing…':'Loading detailed drawing…'}</span><div className="artwork-meter-track"><div className={`artwork-meter-fill ${svg||progress===null||progress>=100?'is-indeterminate':''}`} style={{width:`${svg||progress===null||progress>=100?100:Math.max(3,progress)}%`}}/></div></div></>}</div>}
 </>;
}
