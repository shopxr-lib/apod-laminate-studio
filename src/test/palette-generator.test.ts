import { describe, expect, it } from 'vitest';
import { colord } from 'colord';
import { generatePalette, generatorThemes } from '@/lib/palette-generator';
import { sampleMessage, toCMYK, type CMYK, type Pattern } from '@/lib/apod';

const colors = ['#F2E9DC', '#51483F', '#B7BCA0', '#7899A5', '#6D3F46'];
const values = colors.map(toCMYK);
function seeded(seed: number) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }
describe('Smart palette generation', () => {
  it('preserves locked screen colours and exact manually entered CMYK', () => {
    const exact: CMYK = [41, 22, 13, 4];
    const result = generatePalette(colors, [exact, ...values.slice(1)], [true, false, false, false, false], 'random', seeded(1));
    expect(result.colors[0]).toBe('#F2E9DC');
    expect(result.values[0]).toEqual([41, 22, 13, 4]);
    for (let i = 1; i < 5; i++) expect(result.colors[i]).not.toBe(colors[i]);
  });
  it('generates fresh combinations in every architectural theme and full random mode', () => {
    for (const theme of generatorThemes) {
      const first = generatePalette(colors, values, [], theme.id, seeded(1));
      const second = generatePalette(colors, values, [], theme.id, seeded(2));
      expect(first.colors).not.toEqual(second.colors);
      first.colors.forEach((color, i) => { expect(colord(color).isValid()).toBe(true); expect(first.values[i]).toEqual(toCMYK(color)); });
    }
  });
  it('supports patterns with 1–10 layers', () => {
    for (let n = 1; n <= 10; n++) {
      const result = generatePalette(Array(n).fill('#FFFFFF'), Array.from({ length: n }, (): CMYK => [0, 0, 0, 0]), [], 'japandi', seeded(n));
      expect(result.colors).toHaveLength(n); expect(result.values).toHaveLength(n);
    }
  });
  it('keeps monochrome combinations achromatic', () => {
    generatePalette(colors, values, [], 'monochrome', seeded(4)).colors.forEach(color => expect(colord(color).toHsl().s).toBe(0));
  });
  it('leaves all locked layers unchanged without mutating inputs', () => {
    const before = JSON.stringify(values);
    const result = generatePalette(colors, values, colors.map(() => true), 'luxury', seeded(1));
    expect(result.colors).toEqual(colors); expect(result.values).toEqual(values); expect(JSON.stringify(values)).toBe(before);
  });
  it('sends generated CMYK and the selected physical sample origin in requests', () => {
    const result = generatePalette(colors, values, [], 'nordic', seeded(1));
    const pattern: Pattern = { id: 'test', slug: 'test', name: 'Floral Grid', code: 'APOD-GEO-001', description: '', layers: colors.map((color, i) => ({ name: `Area ${i}`, color })), published: true, display_url: null, display_svg: null };
    const message = sampleMessage(pattern, 'actual', result.values, { x: 450, y: 1050 });
    expect(message).toContain('1200 mm × 2400 mm'); expect(message).toContain('300 mm × 300 mm');
    expect(message).toContain('450 mm from left / 1050 mm from top');
    expect(message).toContain(`Area 0: C ${result.values[0]?.[0]}%`); expect(message).not.toContain('#');
  });
});