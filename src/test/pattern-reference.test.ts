import { describe, expect, it } from 'vitest';
import { normalizePatternReference, patternReferenceSchema } from '@/lib/pattern-reference';
import { sampleMessage, type Pattern } from '@/lib/apod';

describe('APOD reference numbering', () => {
  it('removes GEO without changing existing three-digit numbers or gaps', () => {
    const numbers = ['001', '002', '003', '004', '005', '006', '008', '009'];
    expect(numbers.map(n => normalizePatternReference(`APOD-GEO-${n}`)))
      .toEqual(['APOD-001', 'APOD-002', 'APOD-003', 'APOD-004', 'APOD-005', 'APOD-006', 'APOD-008', 'APOD-009']);
  });
  it('requires the new three-digit reference format for new patterns', () => {
    expect(patternReferenceSchema.safeParse('APOD-001').success).toBe(true);
    for (const invalid of ['APOD-GEO-001', 'APOD-1', 'APOD-0001', 'APOD-ABC']) {
      expect(patternReferenceSchema.safeParse(invalid).success).toBe(false);
    }
  });
  it('keeps new and lowercase references resolvable', () => {
    expect(normalizePatternReference('APOD-009')).toBe('APOD-009');
    expect(normalizePatternReference('apod-geo-009')).toBe('APOD-009');
  });
  it('uses the assigned new reference in sample requests', () => {
    const pattern = { name: 'Floral Grid', code: 'APOD-001', layers: [] } as unknown as Pattern;
    expect(sampleMessage(pattern, 'actual', [])).toContain('Reference: APOD-001\n');
  });
});