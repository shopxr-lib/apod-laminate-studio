import { createFileRoute, Link, notFound, useRouter } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Studio } from '@/components/studio';
import { Button } from '@/components/ui/button';
import { collectionQuery } from '@/lib/patterns-query';
import { palettesQuery } from '@/lib/palettes.functions';
import { meta, type Pattern } from '@/lib/apod';
import { normalizePatternReference } from '@/lib/pattern-reference';

export const Route = createFileRoute('/studio/$code')({
  staticData: { sitemap: false },
  loader: async ({ context, params }) => {
    const [patterns] = await Promise.all([context.queryClient.ensureQueryData(collectionQuery), context.queryClient.ensureQueryData(palettesQuery)]);
    const pattern = patterns.find(p => p.code === normalizePatternReference(params.code));
    if (!pattern) throw notFound();
    return { name: pattern.name, code: pattern.code };
  },
  head: ({ loaderData, params }) => {
    const head = meta(loaderData ? `Customise ${loaderData.name} (${loaderData.code})` : 'Design Studio', loaderData ? `Customise the colours of ${loaderData.name} for architectural laminates and HPL panels, preview it at 1200 × 2400 mm and request a 300 × 300 mm physical sample.` : 'Customise APOD designs.');
    return { ...head, links: [{ rel: 'canonical', href: `https://apod.sg/studio/${normalizePatternReference(params.code)}` }] };
  },
  component: StudioPage,
  notFoundComponent: () => <main className="content-page studio-missing"><h1>Design not found</h1><p className="lead">This design isn't in the collection, or it has been removed.</p><Button asChild variant="outline"><Link to="/">Back to Collection</Link></Button></main>,
  errorComponent: ({ error }) => { const router = useRouter(); return <main className="content-page studio-missing" role="alert"><h1>The studio didn't load</h1><p className="lead">{error instanceof Error ? error.message : 'Something went wrong.'}</p><Button onClick={() => router.invalidate()}>Try again</Button> <Button asChild variant="outline"><Link to="/">Back to Collection</Link></Button></main>; },
});

function StudioPage() {
  const { code } = Route.useParams();
  const { data: patterns } = useSuspenseQuery(collectionQuery);
  const { data: library } = useSuspenseQuery(palettesQuery);
  const pattern = patterns.find(p => p.code === normalizePatternReference(code));
  if (!pattern) return null;
  return <StudioWithSvg pattern={pattern} library={library} />;
}

function StudioWithSvg({ pattern, library }: { pattern: Pattern; library: Parameters<typeof Studio>[0]['paletteLibrary'] }) {
  // The drawing streams in separately (cached by the browser) so the studio opens immediately.
  const display_url = pattern.display_url ?? `/api/public/pattern-svg/${pattern.id}?v=${pattern.thumb_version ?? '0'}`;
  return <Studio key={pattern.id} pattern={{ ...pattern, display_svg: null, display_url }} paletteLibrary={library} />;
}
