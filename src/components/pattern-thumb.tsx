import type { Pattern } from '@/lib/apod';

export function thumbUrl(p: Pattern) {
  return p.thumb_version ? `/api/public/thumbnail/${p.id}?v=${p.thumb_version}` : null;
}

export function PatternThumb({ pattern, src }: { pattern: Pattern; src?: string | null }) {
  const url = src ?? thumbUrl(pattern);
  if (!url) return <div className="artwork pattern-thumb-empty" role="img" aria-label={`${pattern.name} (no picture yet)`} />;
  return <img className="artwork pattern-thumb" src={url} alt={`${pattern.name} pattern`} loading="lazy" decoding="async" />;
}
