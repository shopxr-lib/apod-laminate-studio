import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ArrowUpRight, ArrowDown, SlidersHorizontal, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PatternThumb } from '@/components/pattern-thumb';
import { palettesQuery } from '@/lib/palettes.functions';
import { collectionQuery } from '@/lib/patterns-query';
import { meta } from '@/lib/apod';
const CATEGORIES=['Floral','Geometric','Artistic','Arabic','Heritage','Mineral'];
export const Route = createFileRoute("/collection")({
  staticData: { sitemap: true },
  validateSearch:(search:Record<string,unknown>)=>(typeof search['category']==='string'&&CATEGORIES.includes(search['category'])?{category:search['category']}:{}),
  head:()=>({...meta('Explore APOD Designs','Discover proprietary APOD patterns. Customise colours for architectural laminates, cabinetry and HPL panels, and request a physical sample.'),scripts:[{type:'application/ld+json',children:JSON.stringify({'@context':'https://schema.org','@type':'CollectionPage',name:'Explore APOD Designs',description:'Customised decorative architectural laminates and high pressure laminate panels',about:{'@type':'Brand',name:'APOD',alternateName:'Artistic Panels on Demand'}})}]}),
  loader:async({context})=>{void context.queryClient.prefetchQuery(palettesQuery);await context.queryClient.ensureQueryData(collectionQuery);},
  component: Collection,
});
function Collection() {
 const {data:patterns}=useSuspenseQuery(collectionQuery);const {category}=Route.useSearch();const [search,setSearch]=useState('');const [searchOpen,setSearchOpen]=useState(false);const [filter,setFilter]=useState(category??'all');
 const filtered=patterns.filter(p=>(p.name+' '+p.code).toLowerCase().includes(search.toLowerCase())&&(filter==='all'||p.categories?.includes(filter)));
 return <main className="collection-page"><section className="collection-intro"><p className="eyebrow"><span/> ARTISTIC PANELS ON DEMAND</p><div className="intro-row"><h1>Explore APOD Designs<span>.</span></h1><p>Distinctive patterns. Your colour story.<br/>Artfully made for the spaces you imagine.</p></div><div className="intro-bottom"><span>THE DESIGN COLLECTION <ArrowDown size={14}/></span><p>Designed to be yours.</p></div></section>
 <section className="catalogue" aria-label="Design collection"><div className="catalogue-toolbar"><div className="collection-tabs"><Button variant="ghost" className={filter==='all'?'active':''} onClick={()=>setFilter('all')}>All <span>{patterns.length.toString().padStart(2,'0')}</span></Button>{CATEGORIES.map(c=><Button key={c} variant="ghost" className={filter===c?'active':''} onClick={()=>setFilter(c)}>{c}</Button>)}</div><div className="catalogue-tools">{searchOpen&&<input autoFocus placeholder="Search designs" aria-label="Search designs" value={search} onChange={e=>setSearch(e.target.value)}/>}<Button title="Search designs" aria-label="Search designs" variant="ghost" size="icon" onClick={()=>{setSearchOpen(!searchOpen);setSearch('');}}>{searchOpen?<X/>:<Search/>}</Button><span className="pattern-count">{filtered.length} designs</span></div></div>
 <div className="pattern-grid">{filtered.map((p,i)=><article className="pattern-card" key={p.id}><div className="pattern-image"><PatternThumb pattern={p}/><span className="artwork-label">APOD / {String(i+1).padStart(2,'0')}</span><Button asChild className="artwork-open" variant="secondary" size="icon"><Link to="/studio/$code" params={{code:p.code}} aria-label={`Customise ${p.name}`}><ArrowUpRight/></Link></Button></div><div className="pattern-details"><div><p className="pattern-code">{p.code}</p><h2>{p.name}</h2></div><Button asChild variant="outline" className="customise-button"><Link to="/studio/$code" params={{code:p.code}}>Customise <ArrowUpRight/></Link></Button></div><div className="pattern-meta"><div className="mini-swatches">{p.layers.map((l,j)=><i key={j} style={{background:l.color}}/>)}</div><span>{p.layers.length} editable colour areas</span></div></article>)}</div>
 {!filtered.length&&<div className="empty-collection"><p>No designs match your search.</p><Button variant="outline" onClick={()=>{setSearch('');setFilter('all');}}>Clear filters</Button></div>}
 </section><section className="collection-footnote"><div><SlidersHorizontal size={20}/><p>Your palette. Our patterns.<span>Made personal, down to the last detail.</span></p></div><div className="footnote-divider"/><div><span className="sample-icon"/><p>Experience it in your space.<span>300 × 300 mm physical samples, just $10.</span></p></div><Button asChild variant="link"><a href="https://wa.me/6596606488" target="_blank" rel="noopener noreferrer">Let’s talk surfaces <ArrowUpRight/></a></Button></section>
 </main>;
}
