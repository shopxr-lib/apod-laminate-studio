export type Layer = { name: string; color: string; sourceColor?: string | undefined };
export type Pattern = { id: string; slug: string; name: string; code: string; description: string; layers: Layer[]; display_url: string | null; display_svg: string | null; published: boolean; thumb_version?: string | null | undefined };
export type CMYK = [number, number, number, number];
export type SamplePosition = { x: number; y: number };
export function clampSamplePosition(x: number, y: number): SamplePosition {
 return {x: Math.max(0, Math.min(900, Math.round(x))), y: Math.max(0, Math.min(2100, Math.round(y)))};
}
export const palette = [{name:'Charcoal Solid',color:'#231F20'},{name:'Orange',color:'#F15622'},{name:'Ochre',color:'#A68665'},{name:'Teal',color:'#036058'},{name:'Lime',color:'#DEE21D'},{name:'Amber',color:'#F57E1F'},{name:'Navy',color:'#152F47'},{name:'Coral',color:'#F3C1C9'},{name:'Putty Grey',color:'#B2AFA2'}];
export function toCMYK(hex: string): CMYK {
  const rgb = [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255); const k=1-Math.max(...rgb);
  if(k===1) return [0,0,0,100];
  return [...rgb.map(v=>Math.round((1-v-k)/(1-k)*100)),Math.round(k*100)] as CMYK;
}
export function fromCMYK([c,m,y,k]:CMYK) { return '#'+[c,m,y].map(v=>Math.round(255*(1-v/100)*(1-k/100)).toString(16).padStart(2,'0')).join(''); }
export function sampleMessage(pattern:Pattern, scale:string, values:CMYK[], position?:SamplePosition) {
  return `Hello APOD, I would like to request a $10 Physical Sample.\n\nPattern: ${pattern.name}\nReference: ${pattern.code}\nSample: 300 mm × 300 mm\nScale: ${scale==='actual'?'Actual (1:1 physical crop)':'Compressed (1:6)'}\nProduction panel: 1200 mm × 2400 mm${scale==='actual'&&position?`\nSample origin: ${position.x} mm from left / ${position.y} mm from top`:''}\n\nPrint specifications:\n${pattern.layers.map((l,i)=>`${l.name}: ${['C','M','Y','K'].map((s,j)=>`${s} ${values[i]?.[j] ?? 0}%`).join(' / ')}`).join('\n')}\n\nPlease coordinate sample payment and delivery with me. Colours are device-independent CMYK estimates; please confirm the production colour profile.`;
}
export function meta(title:string,description:string) {return {meta:[{title:`${title} | APOD`},{name:'description',content:description},{property:'og:title',content:`${title} | APOD`},{property:'og:description',content:description},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]};}