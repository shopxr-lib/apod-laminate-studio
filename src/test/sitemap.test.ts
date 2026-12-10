import { QueryClient } from '@tanstack/react-query';
import { createRouter } from '@tanstack/react-router';
import { describe, expect, it } from 'vitest';
import { routeTree } from '@/routeTree.gen';
import { sitemapStaticPaths, sitemapXML } from '@/lib/sitemap';

describe('APOD public sitemap', () => {
  it('includes the public collection, about and contact pages only', () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(sitemapStaticPaths(router)).toEqual(['/', '/about', '/collection', '/contact']);
  });
  it('uses the APOD domain without invented modification dates', () => {
    const xml = sitemapXML('https://apod.sg', [{ path: '/' }, { path: '/about' }, { path: '/contact' }]);
    expect(xml).toContain('<loc>https://apod.sg/contact</loc>');
    expect(xml).not.toContain('<lastmod>');
  });
});