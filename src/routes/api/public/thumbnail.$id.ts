import { createFileRoute } from '@tanstack/react-router';
import { createClient } from '@supabase/supabase-js';

// Serves the JPG thumbnail of a published design. Only published designs are readable (RLS).
export const Route = createFileRoute('/api/public/thumbnail/$id')({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ params }) => {
        if (!/^[0-9a-f-]{36}$/i.test(params.id)) return new Response('Not found', { status: 404 });
        const key = process.env['SUPABASE_PUBLISHABLE_KEY']; const url = process.env['SUPABASE_URL'];
        if (!key || !url) return new Response('Unavailable', { status: 503 });
        const client = createClient(url, key, { auth: { persistSession: false }, global: { fetch: (input, init) => { const h = new Headers(init?.headers); if (key.startsWith('sb_') && h.get('Authorization') === `Bearer ${key}`) h.delete('Authorization'); h.set('apikey', key); return fetch(input, { ...init, headers: h }); } } });
        const { data } = await client.from('pattern_thumbnails').select('jpg').eq('pattern_id', params.id).maybeSingle();
        const b64 = data?.jpg?.split(',')[1];
        if (!b64) return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } });
        const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
        return new Response(bytes, { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800' } });
      },
    },
  },
});
