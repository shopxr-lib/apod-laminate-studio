import { DOMParser, XMLSerializer } from '@xmldom/xmldom';
import type { Layer } from './apod';
import { inlineClassFills } from './svg-classes';
export function prepareSvg(input:string,layers:Layer[]) {
 if(/<!DOCTYPE|<!ENTITY/i.test(input))throw new Error('SVG document entities are not supported.');
 const source=inlineClassFills(input);
 const doc=new DOMParser().parseFromString(source,'image/svg+xml');const root=doc.documentElement;
 if(!root||root.tagName!=='svg'||!root.getAttribute('viewBox'))throw new Error('Upload an SVG with a valid viewBox.');
 const allowed=new Set(['svg','g','path','rect','circle','ellipse','polygon','polyline','line','defs','clipPath','use']);
 const nodes=Array.from(root.getElementsByTagName('*'));
 for(const node of [root,...nodes]){
  if(!allowed.has(node.tagName)){node.parentNode?.removeChild(node);continue;}
  for(const a of Array.from(node.attributes)){
   if(/^on/i.test(a.name)||a.name==='style'||(a.name.includes('href')&&!a.value.startsWith('#'))||(/url\(/i.test(a.value)&&!/^url\(#[\w-]+\)$/.test(a.value)))node.removeAttribute(a.name);
  }
  const fill=node.getAttribute('fill');const i=layers.findIndex(l=>(l.sourceColor??l.color).toLowerCase()===fill?.toLowerCase());
  if(i>=0)node.setAttribute('fill',`var(--area-${i}, ${layers[i]?.color})`);
 }
 root.removeAttribute('width');root.removeAttribute('height');
 // Shrink: trim excess decimal precision (sub-0.01 unit, invisible at panel scale) and collapse whitespace.
 return new XMLSerializer().serializeToString(root).replace(/(\d+\.\d{2})\d+/g,'$1').replace(/\s{2,}/g,' ').replace(/>\s+</g,'><');
}