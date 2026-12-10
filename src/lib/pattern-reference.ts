import { z } from 'zod';

export const patternReferenceSchema = z.string().regex(/^APOD-\d{3}$/, 'Use APOD- followed by three digits, for example APOD-001.');

/** Keep the assigned number intact when resolving previously shared studio links. */
export function normalizePatternReference(code: string): string {
  return code.toUpperCase().replace(/^APOD-GEO-(\d{3})$/, 'APOD-$1');
}