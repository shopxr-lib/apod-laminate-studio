import { Check, RotateCcw, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { CuratedPalette } from '@/lib/palettes';
export function PalettePicker({palettes,preview,applied,customised,onPreview,onApply,onCancel,onReapply}:{palettes:CuratedPalette[];preview:CuratedPalette|null;applied:CuratedPalette|null;customised:boolean;onPreview:(p:CuratedPalette)=>void;onApply:()=>void;onCancel:()=>void;onReapply:()=>void}){
 return <section className="palette-library" aria-label="Interior Design Palettes"><div className="palette-heading"><h2>Interior Design Palettes</h2><span>{palettes.length} collections</span></div>
 {applied&&<div className="applied-palette" role="status"><span>{customised?'Customised from':'Applied'} {applied.name}</span><Button size="icon" variant="ghost" title="Reapply palette" aria-label="Reapply palette" onClick={onReapply}><RotateCcw/></Button></div>}
 <div className="curated-grid">{palettes.map(p=>{return <button type="button" key={p.id} className={`curated-palette ${preview?.id===p.id?'is-previewing':''} ${applied?.id===p.id?'is-applied':''}`} aria-label={`Preview ${p.name}`} aria-pressed={preview?.id===p.id||applied?.id===p.id} onClick={()=>onPreview(p)}><span className="palette-title">{p.name}{applied?.id===p.id&&<Check aria-label="Applied" size={12}/>}</span><span className="palette-strip">{p.colors.map(c=><i key={c.id} style={{background:c.hex}} title={`${c.name} · C ${c.cmyk[0]}% M ${c.cmyk[1]}% Y ${c.cmyk[2]}% K ${c.cmyk[3]}%`}/>)}</span><span className="palette-description">{p.description}</span></button>;})}</div>
 {preview&&<div className="palette-actions"><span>Previewing {preview.name}</span><div><Button size="sm" onClick={onApply}>Apply Palette <Check/></Button><Button variant="ghost" size="icon" aria-label="Cancel palette preview" title="Cancel palette preview" onClick={onCancel}><X/></Button></div></div>}
 {!palettes.length&&<p className="preview-note">No interior design palettes currently available.</p>}
 </section>;
}
