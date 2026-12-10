import { z } from 'zod';
import { toCMYK, type CMYK, type Layer } from './apod';
export const paletteColorSchema=z.object({id:z.string().min(1).max(80),name:z.string().min(1).max(60),hex:z.string().regex(/^#[0-9a-f]{6}$/i),cmyk:z.tuple([z.number().min(0).max(100),z.number().min(0).max(100),z.number().min(0).max(100),z.number().min(0).max(100)])});
export const paletteInputSchema=z.object({id:z.string().uuid().optional(),slug:z.string().regex(/^[a-z0-9-]+$/).max(100),name:z.string().min(2).max(100),description:z.string().max(500),colors:z.array(paletteColorSchema).min(2).max(10),display_order:z.number().int().min(0).max(9999),active:z.boolean(),starts_at:z.string().datetime().nullable(),ends_at:z.string().datetime().nullable(),image_url:z.string().url().startsWith('https://').nullable()}).superRefine((p,ctx)=>{if(p.starts_at&&p.ends_at&&p.ends_at<=p.starts_at)ctx.addIssue({code:'custom',message:'End date must follow start date.',path:['ends_at']});if(new Set(p.colors.map(c=>c.id)).size!==p.colors.length)ctx.addIssue({code:'custom',message:'Colour identities must be unique.',path:['colors']});});
export type PaletteColor=z.infer<typeof paletteColorSchema>;
export type CuratedPalette=Omit<z.infer<typeof paletteInputSchema>,'id'> & {id:string};
export type PaletteMapping={pattern_id:string;palette_id:string;mapping:string[]};
export function isPaletteAvailable(p:Pick<CuratedPalette,'active'|'starts_at'|'ends_at'>,now:Date){return p.active&&(!p.starts_at||Date.parse(p.starts_at)<=now.getTime())&&(!p.ends_at||Date.parse(p.ends_at)>now.getTime());}
function brightness(hex:string){return [1,3,5].reduce((sum,i,j)=>sum+parseInt(hex.slice(i,i+2),16)*([.2126,.7152,.0722][j]??0),0);}
export function mapPalette(layers:Layer[],p:CuratedPalette,mapping?:string[]){
 const lightToDark=[...p.colors].sort((a,b)=>brightness(b.hex)-brightness(a.hex));
 const fallback=[lightToDark[0],lightToDark[lightToDark.length-1],...lightToDark.slice(1,-1)];
 const mapped=layers.map((_,i)=>p.colors.find(c=>c.id===mapping?.[i])??fallback[i%fallback.length]);
 return {colors:mapped.map(c=>c?.hex??layers[0]?.color??'#231F20'),values:mapped.map(c=>[...(c?.cmyk??toCMYK(layers[0]?.color??'#231F20'))] as CMYK)};
}
export function replaceArea<T>(values:T[],area:number,next:T){return values.map((v,i)=>i===area?next:v);}
