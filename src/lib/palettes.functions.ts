import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { paletteInputSchema, type CuratedPalette, type PaletteMapping } from './palettes';
import type { Database } from '@/integrations/supabase/types';
function parsePalette(row:unknown):CuratedPalette {const p=paletteInputSchema.parse(row);if(!p.id)throw new Error('Palette identity is missing.');return {...p,id:p.id};}
export const listPalettes=createServerFn({method:'GET'}).handler(async()=>{
 const key=process.env['SUPABASE_PUBLISHABLE_KEY'];const url=process.env['SUPABASE_URL'];if(!key||!url)throw new Error('Interior Design Palettes are temporarily unavailable.');
 const client=createClient<Database>(url,key,{auth:{persistSession:false},global:{fetch:(input,init)=>{const h=new Headers(init?.headers);if(key.startsWith('sb_')&&h.get('Authorization')===`Bearer ${key}`)h.delete('Authorization');h.set('apikey',key);return fetch(input,{...init,headers:h});}}});
 const {data,error}=await client.from('palettes').select('id,slug,name,description,colors,display_order,active,starts_at,ends_at,image_url').order('display_order').order('name');if(error)throw error;
 const {data:mappings,error:mappingError}=await client.from('pattern_palette_mappings').select('pattern_id,palette_id,mapping');if(mappingError)throw mappingError;
 return {palettes:(data??[]).map(parsePalette),mappings:z.array(z.object({pattern_id:z.string(),palette_id:z.string(),mapping:z.array(z.string())})).parse(mappings??[]) satisfies PaletteMapping[]};
});
export const adminPalettes=createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).handler(async({context})=>{
 const {data:role}=await context.supabase.rpc('has_role',{_user_id:context.userId,_role:'admin'});if(!role)throw new Error('Admin access required.');
 const {data,error}=await context.supabase.from('palettes').select('*').order('display_order').order('name');if(error)throw error;
 const {data:mappings,error:mappingError}=await context.supabase.from('pattern_palette_mappings').select('*');if(mappingError)throw mappingError;
 return {palettes:(data??[]).map(parsePalette),mappings:z.array(z.object({pattern_id:z.string(),palette_id:z.string(),mapping:z.array(z.string())})).parse(mappings??[]) satisfies PaletteMapping[]};
});
export const savePalette=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(paletteInputSchema).handler(async({data,context})=>{
 const {data:role}=await context.supabase.rpc('has_role',{_user_id:context.userId,_role:'admin'});if(!role)throw new Error('Admin access required.');
 const {data:row,error}=await context.supabase.from('palettes').upsert({...data,id:data.id??crypto.randomUUID()}).select('id').single();if(error)throw new Error(error.message);return row;
});
export const savePaletteMapping=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({pattern_id:z.string().uuid(),palette_id:z.string().uuid(),mapping:z.array(z.string()).min(1).max(10).nullable()})).handler(async({data,context})=>{
 const {data:role}=await context.supabase.rpc('has_role',{_user_id:context.userId,_role:'admin'});if(!role)throw new Error('Admin access required.');
 const result=data.mapping===null?await context.supabase.from('pattern_palette_mappings').delete().eq('pattern_id',data.pattern_id).eq('palette_id',data.palette_id):await context.supabase.from('pattern_palette_mappings').upsert({...data,mapping:data.mapping});if(result.error)throw new Error(result.error.message);return true;
});
export const palettesQuery={queryKey:['curated-palettes'],queryFn:()=>listPalettes()};
