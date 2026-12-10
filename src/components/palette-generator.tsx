import { Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function PaletteGenerator({ onGenerate, lockedCount, layerCount, generation }: {
  onGenerate: () => void; lockedCount: number; layerCount: number; generation: number;
}) {
  const allLocked = lockedCount === layerCount;
  return <section className="smart-palette" aria-label="Colour randomiser">
    <Button className="randomiser-button" variant="default" title={allLocked ? 'Unlock a layer to randomise' : 'Generate a fresh colour combination'} disabled={allLocked} onClick={onGenerate}><Shuffle /> Randomiser</Button>
    <span className="sr-only" role="status">{generation > 0 ? `Palette generated ${generation}` : ''}</span>
  </section>;
}
