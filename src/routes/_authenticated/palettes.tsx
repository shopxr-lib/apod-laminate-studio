import { createFileRoute,Link } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PaletteManager,adminPalettesQuery } from '@/components/palette-manager';
import { adminPatterns } from '@/lib/patterns.functions';
import { meta } from '@/lib/apod';
const patternsQuery={queryKey:['admin-patterns'],queryFn:()=>adminPatterns()};
export const Route=createFileRoute('/_authenticated/palettes')({staticData:{sitemap:false},head:()=>meta('Palette Management','Curate APOD colour collections, availability and pattern-specific colour assignments.'),loader:async({context})=>{await Promise.all([context.queryClient.ensureQueryData(patternsQuery),context.queryClient.ensureQueryData(adminPalettesQuery)]);},component:PaletteAdmin,errorComponent:({error})=><main className="content-page"><h1>Palette management unavailable.</h1><p>{error instanceof Error?error.message:'Admin access required.'}</p><Button asChild variant="outline"><Link to="/admin">Pattern management</Link></Button></main>});
function PaletteAdmin(){const {data:patterns}=useSuspenseQuery(patternsQuery);return <main className="content-page"><Button asChild variant="ghost"><Link to="/admin"><ArrowLeft/>Pattern management</Link></Button><p className="eyebrow">APOD / PRIVATE STUDIO</p><h1>Palette management.</h1><PaletteManager patterns={patterns}/></main>;}
