import { colord, extend } from 'colord';
import harmoniesPlugin from 'colord/plugins/harmonies';
import { toCMYK, type CMYK } from './apod';

extend([harmoniesPlugin]);

export const generatorThemes = [
  { id: 'random', name: 'Full Random' },
  { id: 'japandi', name: 'Japandi' },
  { id: 'mid-century', name: 'Mid-Century Modern' },
  { id: 'nordic', name: 'Nordic Minimal' },
  { id: 'luxury', name: 'Luxury Dark' },
  { id: 'monochrome', name: 'Monochrome' },
] as const;
export type GeneratorTheme = typeof generatorThemes[number]['id'];
export function isGeneratorTheme(value: string): value is GeneratorTheme {
  return generatorThemes.some(theme => theme.id === value);
}

// Colour data, not UI styling: a shared hue structure plus varied tonal roles.
const profiles = {
  japandi: { hues: [28, 42, 78], saturation: [8, 28], lightness: [90, 22, 68, 45, 80] },
  'mid-century': { hues: [30, 48, 165, 205], saturation: [35, 65], lightness: [85, 20, 48, 62, 38] },
  nordic: { hues: [35, 155, 205], saturation: [5, 24], lightness: [95, 28, 79, 60, 88] },
  luxury: { hues: [35, 150, 220, 325], saturation: [15, 44], lightness: [15, 72, 25, 42, 20] },
  monochrome: { hues: [0], saturation: [0, 0], lightness: [94, 12, 72, 36, 55] },
};

export function generatePalette(
  current: string[], values: CMYK[], locked: boolean[], theme: GeneratorTheme,
  random: () => number = Math.random,
): { colors: string[]; values: CMYK[] } {
  const between = (min: number, max: number) => min + random() * (max - min);
  const profile = theme === 'random' ? null : profiles[theme];
  const anchor = current.find((_, i) => locked[i]);
  const baseHue = theme === 'random' && anchor ? colord(anchor).toHsl().h : between(0, 360);
  const harmony = colord({ h: baseHue, s: between(30, 70), l: 50 })
    .harmonies(random() < 0.5 ? 'analogous' : 'split-complementary');
  const shift = between(-9, 9);
  const colors = current.map((previous, i) => {
    if (locked[i]) return previous;
    const tone = i % 5;
    const h = profile
      ? (profile.hues[i % profile.hues.length] ?? 0) + shift
      : (harmony[i % harmony.length]?.toHsl().h ?? baseHue);
    const s = profile ? between(profile.saturation[0] ?? 0, profile.saturation[1] ?? 0) : between(25, 65);
    const l = Math.max(5, Math.min(97, (profile?.lightness[tone] ?? [88, 18, 62, 42, 75][tone] ?? 50) + between(-5, 5)));
    let next = colord({ h, s, l }).toHex();
    // Even a repeated random seed must not leave an unlocked area unchanged.
    if (next.toLowerCase() === previous.toLowerCase()) next = colord(next).lighten(l > 90 ? -0.02 : 0.02).toHex();
    return next;
  });
  return { colors, values: colors.map((color, i) => locked[i] ? [...(values[i] ?? toCMYK(color))] as CMYK : toCMYK(color)) };
}