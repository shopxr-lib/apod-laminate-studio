import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from '@tanstack/react-query';
import { ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PatternThumb } from '@/components/pattern-thumb';
import { collectionQuery } from '@/lib/patterns-query';
import { meta } from '@/lib/apod';
import floral from '@/assets/category-floral.jpg';
import geometric from '@/assets/category-geometric.jpg';
import artistic from '@/assets/category-artistic.jpg';
import arabic from '@/assets/category-arabic.jpg';
import heritage from '@/assets/category-heritage.jpg';
import mineral from '@/assets/category-mineral.jpg';

const CATEGORIES = [
  { name: 'Floral', photo: floral, text: 'Petals, stems and blooms — the oldest patterns we know.' },
  { name: 'Geometric', photo: geometric, text: 'Rhythm and repetition, from facades to floor grids.' },
  { name: 'Artistic', photo: artistic, text: 'Expressive gesture and texture, drawn from the studio.' },
  { name: 'Arabic', photo: arabic, text: 'Interlacing stars and arabesques of timeless precision.' },
  { name: 'Heritage', photo: heritage, text: 'Motifs carried through generations of craft and home.' },
  { name: 'Mineral', photo: mineral, text: 'Veins, flecks and strata written into stone.' },
];

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => meta('APOD Pattern Studio — Make it yours', 'Patterns are all around us. Explore floral, geometric, artistic, Arabic, heritage and mineral designs and make them yours on cabinetry and HPL panels.'),
  loader: async ({ context }) => { await context.queryClient.ensureQueryData(collectionQuery); },
  component: Landing,
});

function Landing() {
  const { data: patterns } = useSuspenseQuery(collectionQuery);
  return <main className="landing-page">
    <section className="landing-hero">
      <p className="eyebrow"><span /> ARTISTIC PANELS ON DEMAND</p>
      <h1>APOD Pattern Studio<span>.</span></h1>
      <p className="lead">Patterns are all around us — in the petals of a flower, the rhythm of a building, the veins of a stone. Choose one from our collection, give it your colours, and <strong>make it yours</strong>.</p>
      <Button asChild size="lg"><Link to="/collection">Make it yours <ArrowUpRight /></Link></Button>
    </section>
    <section className="landing-intro"><h2>Patterns are all around us.</h2><p>Six families of pattern, each inspired by the world around us and translated into designs for cabinetry, architectural panels and HPL sheets.</p></section>
    <section className="category-list" aria-label="Pattern categories">
      {CATEGORIES.map(c => {
        const p = patterns.find(x => x.categories?.includes(c.name));
        return <article className="category-row" key={c.name}>
          <div className="category-text"><h3>{c.name}</h3><p>{c.text}</p></div>
          <figure className="category-photo"><Link to="/collection" search={{ category: c.name }} aria-label={`View ${c.name} designs in the collection`}><img src={c.photo} alt={`${c.name} pattern in the real world`} loading="lazy" width={1024} height={1024} /></Link></figure>
          <figure className="category-pattern">{p ? <Link to="/studio/$code" params={{ code: p.code }} aria-label={`Customise ${p.name}`}><PatternThumb pattern={p} /><figcaption>{p.name} · {p.code}</figcaption></Link> : <div className="category-empty" aria-hidden />}</figure>
        </article>;
      })}
    </section>
    <section className="landing-cta"><h2>Make it yours.</h2><p>Pick a pattern, change every colour, then order a 300 × 300 mm physical sample for $10 via WhatsApp.</p><Button asChild size="lg"><Link to="/collection">Explore the collection <ArrowUpRight /></Link></Button></section>
  </main>;
}
