import { useState, useRef, type CSSProperties, type PointerEvent, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Link, useBlocker } from '@tanstack/react-router';
import { ArrowLeft, ArrowUpRight, Check, RotateCcw, MessageCircle, LockKeyhole, UnlockKeyhole, ZoomIn, ZoomOut, Maximize } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import logo from '@/assets/apod-logo.svg.asset.json';
import { Artwork } from './artwork';
import { RoomPreview } from './room-preview';
import { WardrobePreview } from './wardrobe-preview';
import { PalettePicker } from './palette-picker';
import { PaletteGenerator } from './palette-generator';
import { generatePalette } from '@/lib/palette-generator';
import { mapPalette, replaceArea, type CuratedPalette, type PaletteMapping } from '@/lib/palettes';
import { clampSamplePosition, fromCMYK, sampleMessage, toCMYK, type CMYK, type Pattern } from '@/lib/apod';

const ZOOMS = [1, 1.5, 2];
type Tab = 'palettes' | 'colours' | 'sample';

export function Studio({ pattern, paletteLibrary }: { pattern: Pattern; paletteLibrary: { palettes: CuratedPalette[]; mappings: PaletteMapping[] } }) {
  const defaults = pattern.layers.map(l => l.color);
  const [colors, setColors] = useState(defaults);
  const [values, setValues] = useState(pattern.layers.map(l => toCMYK(l.color)));
  const [area, setArea] = useState(0);
  const [scale, setScale] = useState('actual');
  const [mode, setMode] = useState('spectrum');
  const [view, setView] = useState<'panel' | 'room' | 'wardrobe'>('panel');
  const [zoom, setZoom] = useState(1);
  const [tab, setTab] = useState<Tab>('palettes');
  const [confirming, setConfirming] = useState(false);
  const [position, setPosition] = useState({ x: 450, y: 1050 });
  const [locked, setLocked] = useState(pattern.layers.map(() => false));
  const [generation, setGeneration] = useState(0);
  const panel = useRef<HTMLDivElement>(null);
  const [preview, setPreview] = useState<CuratedPalette | null>(null);
  const [applied, setApplied] = useState<CuratedPalette | null>(null);
  const [customised, setCustomised] = useState(false);

  const dirty = colors.some((c, i) => c.toLowerCase() !== defaults[i]?.toLowerCase()) || values.some((v, i) => v.join() !== toCMYK(defaults[i] ?? '#000000').join());
  useBlocker({ shouldBlockFn: () => dirty && !window.confirm('Leave the studio? Your colour changes will be lost.'), enableBeforeUnload: dirty });

  function paletteValues(p: CuratedPalette) { return mapPalette(pattern.layers, p, paletteLibrary.mappings.find(m => m.pattern_id === pattern.id && m.palette_id === p.id)?.mapping); }
  function applyPalette(p: CuratedPalette) { const next = paletteValues(p); setColors(next.colors); setValues(next.values); setApplied(p); setCustomised(false); setPreview(null); }
  const previewColors = preview ? paletteValues(preview).colors : colors;
  function markCustom() { setPreview(null); if (applied) setCustomised(true); }
  function shuffle() { if (locked.every(Boolean)) return; const next = generatePalette(colors, values, locked, 'random'); markCustom(); setColors(next.colors); setValues(next.values); setGeneration(n => n + 1); }
  function selectSection(e: PointerEvent<HTMLDivElement>) { const b = panel.current?.getBoundingClientRect(); if (!b) return; setPosition(clampSamplePosition((e.clientX - b.left) / b.width * 1200 - 150, (e.clientY - b.top) / b.height * 2400 - 150)); setScale('actual'); }
  function moveSection(e: ReactKeyboardEvent<HTMLButtonElement>) { const moves: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }; const move = moves[e.key]; if (!move) return; e.preventDefault(); const step = e.shiftKey ? 100 : 10; setPosition(p => clampSamplePosition(p.x + move[0] * step, p.y + move[1] * step)); }
  function colour(hex: string) { markCustom(); setColors(c => replaceArea(c, area, hex)); setValues(c => replaceArea(c, area, toCMYK(hex))); }
  function cmyk(index: number, value: number) { markCustom(); const next = [...(values[area] ?? [0, 0, 0, 0])] as CMYK; next[index] = Math.max(0, Math.min(100, value)); setValues(c => c.map((v, i) => i === area ? next : v)); setColors(c => c.map((v, i) => i === area ? fromCMYK(next) : v)); }
  function reset() { setColors(defaults); setValues(pattern.layers.map(l => toCMYK(l.color))); setApplied(null); setPreview(null); setCustomised(false); }
  const message = sampleMessage(pattern, scale, values, position);
  const requestButton = (cls = '') => <Button className={`request-button ${cls}`} disabled={Boolean(preview)} title={preview ? 'Apply or cancel the palette preview first' : undefined} onClick={() => setConfirming(true)}><MessageCircle /> Purchase Physical Sample</Button>;

  return <div className="studio-page" data-tab={tab}>
    <header className="studio-header">
      <Link to="/" className="studio-logo" aria-label="APOD home"><img src={logo.url} alt="APOD" /></Link>
      <Button asChild variant="ghost" size="sm"><Link to="/"><ArrowLeft /> Back to Collection</Link></Button>
      <div className="studio-title"><strong>{pattern.name}</strong><span>{pattern.code}</span>{dirty && <em className="unsaved" title="Colour changes are not saved">Unsaved changes</em>}</div>
      <Button variant="ghost" size="icon" title="Reset original colours" aria-label="Reset original colours" onClick={reset}><RotateCcw /></Button>
      {requestButton('header-request')}
    </header>

    <main className="studio-workspace">
      <section className="studio-stage" aria-label="Artwork preview">
        <div className="stage-scroll">
        <div className="stage-toolbar">
          <div className="view-toggle" role="group" aria-label="Preview view">
            {([['panel', 'Production panel'], ['room', 'Door view'], ['wardrobe', 'Wardrobe View']] as const).map(([v, label]) => <Button key={v} size="sm" variant={view === v ? 'default' : 'ghost'} aria-pressed={view === v} onClick={() => setView(v)}>{label}</Button>)}
          </div>
          <div className="zoom-toggle" role="group" aria-label="Zoom">
            <Button size="icon" variant="ghost" aria-label="Zoom out" disabled={zoom === ZOOMS[0]} onClick={() => setZoom(z => ZOOMS[Math.max(0, ZOOMS.indexOf(z) - 1)] ?? 1)}><ZoomOut /></Button>
            <span>{zoom === 1 ? 'Fit' : `${zoom}×`}</span>
            <Button size="icon" variant="ghost" aria-label="Zoom in" disabled={zoom === ZOOMS[ZOOMS.length - 1]} onClick={() => setZoom(z => ZOOMS[Math.min(ZOOMS.length - 1, ZOOMS.indexOf(z) + 1)] ?? 2)}><ZoomIn /></Button>
            <Button size="icon" variant="ghost" aria-label="Fit to view" disabled={zoom === 1} onClick={() => setZoom(1)}><Maximize /></Button>
          </div>
        </div>
        <div className="stage-canvas" style={{ '--zoom': zoom } as CSSProperties}>
          <div className={`stage-item stage-${view}`}>
            {view === 'wardrobe' ? <WardrobePreview pattern={pattern} colors={previewColors} /> : view === 'room' ? <RoomPreview pattern={pattern} colors={previewColors} /> : <div className="production-preview">
              <div className="sample-dimension">1200 mm</div>
              <div className="production-frame" ref={panel} onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); selectSection(e); }} onPointerMove={e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) selectSection(e); }} onPointerUp={e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId); }}>
                <Artwork pattern={pattern} colors={previewColors} scale="production" showStatus />
                {scale === 'actual' && <Button variant="ghost" className="sample-selection" aria-label="Selected sample section" title="Drag on the panel or use arrow keys to move" onKeyDown={moveSection} style={{ '--sample-left': `${position.x / 1200 * 100}%`, '--sample-top': `${position.y / 2400 * 100}%` } as CSSProperties}><span>300 × 300</span></Button>}
                <span className="dimension-side">2400 mm</span>
              </div>
              <p className="preview-note">Production panel · 1200 × 2400 mm{scale === 'actual' ? ' · drag to choose your sample area' : ''}</p>
            </div>}
          </div>
        </div>
        </div>

        <section className="studio-section section-colours custom-colour-panel" aria-label="Fine-tune individual colours">
          <div className="custom-colour-head"><h2 className="section-title">Fine-tune Individual Colours</h2><div><Button variant={mode === 'spectrum' ? 'secondary' : 'ghost'} size="sm" onClick={() => setMode('spectrum')}>Spectrum</Button><Button variant={mode === 'cmyk' ? 'secondary' : 'ghost'} size="sm" onClick={() => setMode('cmyk')}>CMYK</Button></div></div>
          <div className="layer-list">{pattern.layers.map((l, i) => <div className={`layer-row ${locked[i] ? 'is-locked' : ''}`} key={i}><Button variant="ghost" aria-pressed={area === i} className={`layer-button ${area === i ? 'selected' : ''}`} onClick={() => setArea(i)}><span className="swatch" style={{ background: colors[i] }} /><span>{l.name}</span><small>{values[i]?.map((v, j) => `${'CMYK'[j]}${v}`).join(' ')}</small>{area === i && <Check />}</Button><Button variant="ghost" size="icon" className="layer-lock" aria-label={`${locked[i] ? 'Unlock' : 'Lock'} ${l.name} colour`} aria-pressed={locked[i]} title={`${locked[i] ? 'Unlock' : 'Lock'} ${l.name} for Randomiser`} onClick={() => setLocked(v => v.map((value, j) => j === i ? !value : value))}>{locked[i] ? <LockKeyhole /> : <UnlockKeyhole />}</Button></div>)}</div>
          <div className="picker-heading"><h3>{pattern.layers[area]?.name}</h3><span>{mode === 'cmyk' ? 'Cyan · Magenta · Yellow · Black' : 'Tap to choose a colour'}</span></div>
          {mode === 'spectrum' && <label className="spectrum-picker"><input type="color" aria-label="Select area colour" value={colors[area]} onChange={e => colour(e.target.value)} /><span>Choose colour <ArrowUpRight size={16} /></span></label>}
          <div className="cmyk-controls">{['C', 'M', 'Y', 'K'].map((label, i) => <label key={label}><span>{label}</span><input aria-label={`${label} percentage`} type="number" min="0" max="100" value={values[area]?.[i] ?? 0} onChange={e => cmyk(i, Number(e.target.value))} /><span>%</span></label>)}</div>
          {mode === 'cmyk' && <div className="cmyk-sliders">{['Cyan', 'Magenta', 'Yellow', 'Black'].map((label, i) => <label key={label}><span>{label}</span><input type="range" min="0" max="100" aria-label={`${label} slider`} value={values[area]?.[i] ?? 0} onChange={e => cmyk(i, Number(e.target.value))} /></label>)}</div>}
          <PaletteGenerator onGenerate={shuffle} lockedCount={locked.filter(Boolean).length} layerCount={pattern.layers.length} generation={generation} />
        </section>
      </section>

      <nav className="studio-tabs" aria-label="Studio controls">
        {([['palettes', 'Palettes'], ['colours', 'Colours'], ['sample', 'Sample']] as const).map(([t, label]) => <button key={t} type="button" aria-pressed={tab === t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>{label}</button>)}
      </nav>

      <aside className="studio-sidebar">
        <div className="studio-section section-palettes">
          <PalettePicker palettes={paletteLibrary.palettes} preview={preview} applied={applied} customised={customised} onPreview={applyPalette} onApply={() => { if (preview) applyPalette(preview); }} onCancel={() => setPreview(null)} onReapply={() => { if (applied) applyPalette(applied); }} />
        </div>

        <section className="studio-section section-sample" aria-label="Physical sample">
          <h2 className="section-title">Physical Sample</h2>
          <div className="sample-layout">
            <div className="sample-frame"><Artwork pattern={pattern} colors={previewColors} scale={scale} position={position} /></div>
            <div className="sample-scale-options" role="group" aria-label="Sample scale">
              <button type="button" aria-pressed={scale === 'actual'} className={scale === 'actual' ? 'active' : ''} onClick={() => setScale('actual')}><strong>Actual scale 1:1</strong><span>The pattern at its intended physical size — a 300 mm section of the panel.</span></button>
              <button type="button" aria-pressed={scale === 'compressed'} className={scale === 'compressed' ? 'active' : ''} onClick={() => setScale('compressed')}><strong>Compressed scale 1:6</strong><span>Scaled down to show more of the design within the same sample.</span></button>
            </div>
          </div>
          <p className="preview-note">300 × 300 mm sample. On-screen size and colour are indicative and depend on your display; the physical sample confirms the final finish.</p>
          <div className="sample-cta"><span>$10 Physical Sample</span>{requestButton()}<p>{preview ? 'Apply or cancel the palette preview before requesting.' : 'Payment & delivery arranged directly via WhatsApp.'}</p></div>
        </section>
      </aside>
    </main>

    <div className="studio-mobile-bar">{requestButton()}</div>

    <Dialog open={confirming} onOpenChange={setConfirming}>
      <DialogContent className="sample-summary">
        <DialogHeader><DialogTitle>Confirm your sample request</DialogTitle><DialogDescription>Review the details below. WhatsApp will open with this message so you can send it to APOD.</DialogDescription></DialogHeader>
        <dl className="summary-list">
          <div><dt>Design</dt><dd>{pattern.name} · {pattern.code}</dd></div>
          <div><dt>Sample size</dt><dd>300 × 300 mm · $10</dd></div>
          <div><dt>Scale</dt><dd>{scale === 'actual' ? `Actual 1:1 · ${position.x} mm from left, ${position.y} mm from top` : 'Compressed 1:6'}</dd></div>
        </dl>
        <ul className="summary-colours">{pattern.layers.map((l, i) => <li key={i}><span className="swatch" style={{ background: colors[i] }} /><span>{l.name}</span><span>{['C', 'M', 'Y', 'K'].map((s, j) => `${s} ${values[i]?.[j] ?? 0}%`).join(' · ')}</span></li>)}</ul>
        <p className="preview-note">Nothing is ordered or paid yet — payment and delivery are arranged with APOD on WhatsApp.</p>
        <DialogFooter><Button variant="ghost" onClick={() => setConfirming(false)}>Keep editing</Button><Button asChild><a href={`https://wa.me/6596606488?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" onClick={() => setConfirming(false)}><MessageCircle /> Open WhatsApp <ArrowUpRight /></a></Button></DialogFooter>
      </DialogContent>
    </Dialog>
  </div>;
}
