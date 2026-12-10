import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';
import type { Pattern } from './apod';
import { patternReferenceSchema } from './pattern-reference';
const patternSchema=z.object({id:z.string(),slug:z.string(),name:z.string(),code:z.string(),description:z.string(),layers:z.array(z.object({name:z.string(),color:z.string(),sourceColor:z.string().optional()})),display_url:z.string().nullable(),display_svg:z.string().nullable(),published:z.boolean(),categories:z.array(z.string()).default([]),thumb_version:z.string().nullable().optional()});
const thumbVersion=(r:{pattern_thumbnails?:unknown})=>{const t=r.pattern_thumbnails as {updated_at?:string}|{updated_at?:string}[]|null|undefined;const v=Array.isArray(t)?t[0]:t;return v?.updated_at?String(new Date(v.updated_at).getTime()):null;};
const publicClient=()=>{const key=process.env['SUPABASE_PUBLISHABLE_KEY']; const url=process.env['SUPABASE_URL'];
 if(!key||!url) throw new Error('The design collection is temporarily unavailable.');
 return createClient(url,key,{auth:{persistSession:false},global:{fetch:(input,init)=>{const h=new Headers(init?.headers);if(key.startsWith('sb_')&&h.get('Authorization')===`Bearer ${key}`)h.delete('Authorization');h.set('apikey',key);return fetch(input,{...init,headers:h});}}});};
export const CATEGORIES=['Floral','Geometric','Artistic','Arabic','Heritage','Mineral'] as const;
const categoriesSchema=z.array(z.enum(CATEGORIES)).max(6);

export const listPatterns = createServerFn({method:'GET'}).handler(async()=>{
 const client=publicClient();
 const {data,error}=await client.from('patterns').select('id,slug,name,code,description,layers,display_url,published,categories,pattern_thumbnails(updated_at)').order('created_at');
 if(error)throw error;return z.array(patternSchema).parse((data??[]).map(({pattern_thumbnails,...r})=>({...r,display_svg:null,thumb_version:thumbVersion({pattern_thumbnails})}))) satisfies Pattern[];
});
export const patternSvg = createServerFn({method:'GET'}).inputValidator(z.object({id:z.string().uuid()})).handler(async({data})=>{
 const {data:row,error}=await publicClient().from('patterns').select('display_svg').eq('id',data.id).maybeSingle();if(error)throw error;return row?.display_svg??null;
});
export const adminPatterns = createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).handler(async({context})=>{
 const {data:role}=await context.supabase.rpc('has_role',{_user_id:context.userId,_role:'admin'});if(!role)throw new Error('Admin access has not been granted to this account.');
 const {data,error}=await context.supabase.from('patterns').select('id,slug,name,code,description,layers,display_url,published,categories,pattern_thumbnails(updated_at)').order('created_at');if(error)throw error;return z.array(patternSchema).parse((data??[]).map(({pattern_thumbnails,...r})=>({...r,display_svg:null,thumb_version:thumbVersion({pattern_thumbnails})}))) satisfies Pattern[];
});
export const adminPatternSvg = createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).inputValidator(z.object({id:z.string().uuid()})).handler(async({data,context})=>{
 const {data:role}=await context.supabase.rpc('has_role',{_user_id:context.userId,_role:'admin'});if(!role)throw new Error('Admin access required.');
 const {data:row,error}=await context.supabase.from('patterns').select('display_svg').eq('id',data.id).maybeSingle();if(error)throw error;return row?.display_svg??null;
});
export const savePattern = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({name:z.string().min(2).max(100),code:patternReferenceSchema,description:z.string().max(1000),svg:z.string().max(5000000),categories:categoriesSchema.default([]),layers:z.array(z.object({name:z.string().min(1).max(50),color:z.string().regex(/^#[0-9a-fA-F]{6}$/),sourceColor:z.string().regex(/^#[0-9a-fA-F]{6}$/).optional()})).min(1).max(10)})).handler(async({data,context})=>{
 const {data:role}=await context.supabase.rpc('has_role',{_user_id:context.userId,_role:'admin'});if(!role)throw new Error('Admin access required.');
 const {prepareSvg}=await import('./svg.server'); const display=prepareSvg(data.svg,data.layers);
 const id=crypto.randomUUID();const path=`${id}/master.svg`;
 const {error:uploadError}=await context.supabase.storage.from('apod-masters').upload(path,new Blob([data.svg],{type:'image/svg+xml'}));if(uploadError)throw uploadError;
 const {error}=await context.supabase.from('patterns').insert({id,name:data.name,code:data.code,slug:data.name.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'-'+id.slice(0,6),description:data.description,layers:data.layers,categories:data.categories,display_svg:display});
 if(error){await context.supabase.storage.from('apod-masters').remove([path]);throw error;}
 const {error:masterError}=await context.supabase.from('pattern_masters').insert({pattern_id:id,storage_path:path});if(masterError){await context.supabase.from('patterns').delete().eq('id',id);await context.supabase.storage.from('apod-masters').remove([path]);throw masterError;}
 return {id};
});
export const setPublished=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({id:z.string().uuid(),published:z.boolean()})).handler(async({data,context})=>{
 const {data:role}=await context.supabase.rpc('has_role',{_user_id:context.userId,_role:'admin'});if(!role)throw new Error('Admin access required.');const {error}=await context.supabase.from('patterns').update({published:data.published}).eq('id',data.id);if(error)throw error;return true;
});
export const deletePattern=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({id:z.string().uuid()})).handler(async({data,context})=>{
 const {data:role}=await context.supabase.rpc('has_role',{_user_id:context.userId,_role:'admin'});if(!role)throw new Error('Admin access required.');
 const db=context.supabase;
 const {data:master,error:readError}=await db.from('pattern_masters').select('storage_path').eq('pattern_id',data.id).maybeSingle();if(readError)throw readError;
  for(const t of ['pattern_palette_mappings','pattern_masters'] as const){const {error}=await db.from(t).delete().eq('pattern_id',data.id);if(error)throw new Error(`Could not delete the design: ${error.message}`);}
  const {data:gone,error}=await db.from('patterns').delete().eq('id',data.id).select('id');if(error)throw new Error(`Could not delete the design: ${error.message}`);
  if(!gone?.length)throw new Error('The design could not be deleted. Please check your admin access.');
  if(master)await db.storage.from('apod-masters').remove([master.storage_path]);
  return true;
});export const setCategories=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({id:z.string().uuid(),categories:categoriesSchema})).handler(async({data,context})=>{
 const {data:role}=await context.supabase.rpc('has_role',{_user_id:context.userId,_role:'admin'});if(!role)throw new Error('Admin access required.');const {error}=await context.supabase.from('patterns').update({categories:data.categories}).eq('id',data.id);if(error)throw error;return true;
});

export const setThumbnail=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({id:z.string().uuid(),jpg:z.string().startsWith('data:image/jpeg;base64,').max(3000000)})).handler(async({data,context})=>{
 const {data:role}=await context.supabase.rpc('has_role',{_user_id:context.userId,_role:'admin'});if(!role)throw new Error('Admin access required.');
 const {error}=await context.supabase.from('pattern_thumbnails').upsert({pattern_id:data.id,jpg:data.jpg,updated_at:new Date().toISOString()});if(error)throw error;return true;
});
export const adminThumbnail=createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).inputValidator(z.object({id:z.string().uuid()})).handler(async({data,context})=>{
 const {data:role}=await context.supabase.rpc('has_role',{_user_id:context.userId,_role:'admin'});if(!role)throw new Error('Admin access required.');
 const {data:row,error}=await context.supabase.from('pattern_thumbnails').select('jpg').eq('pattern_id',data.id).maybeSingle();if(error)throw error;return row?.jpg??null;
});
