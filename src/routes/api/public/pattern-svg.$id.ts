import { createFileRoute } from '@tanstack/react-router';
import { createClient } from '@supabase/supabase-js';

// Serves the sanitized display SVG of a published design (RLS limits reads to published rows). Masters are never served.
export const Route = createFileRoute('/api/public/pattern-svg/$id')({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ params }) => {
        if (!/^[0-9a-f-]{36}$/i.test(params.id)) return new Response('Not found', { status: 404 });
        const key = process.env['SUPABASE_PUBLISHABLE_KEY']; const url = process.env['SUPABASE_URL'];
        if (!key || !url) return new Response('Unavailable', { status: 503 });
        const client = createClient(url, key, { auth: { persistSession: false }, global: { fetch: (input, init) => { const h = new Headers(init?.headers); if (key.startsWith('sb_') && h.get('Authorization') === `Bearer ${key}`) h.delete('Authorization'); h.set('apikey', key); return fetch(input, { ...init, headers: h }); } } });
        const { data } = await client.from('patterns').select('display_svg').eq('id', params.id).maybeSingle();
        if (!data?.display_svg) return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } });
        const bytes = new TextEncoder().encode(data.display_svg);
        return new Response(bytes, { headers: { 'X-Svg-Bytes': String(bytes.length), 'Access-Control-Expose-Headers': 'X-Svg-Bytes', 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400', 'X-Content-Type-Options': 'nosniff' } });
      },
    },
  },
});
