import { describe, expect, it } from 'vitest';
import { areaColors, contrastRatio, darkColors, lightColors, onArea, palette, type ColorScheme } from '../src';

/** Text pairs must reach WCAG AA (4.5:1). */
const TEXT_PAIRS: [keyof ColorScheme, keyof ColorScheme][] = [
  ['text', 'background'],
  ['text', 'surface'],
  ['text', 'surfaceMuted'],
  ['text', 'surfaceRaised'],
  ['textSecondary', 'background'],
  ['textSecondary', 'surface'],
  ['onPrimary', 'primary'],
  ['onAccent', 'accent'],
  ['onBrandSurface', 'brandSurface'],
  ['onBrandSecondary', 'brandSurface'],
  ['accent', 'brandSurface'],
  ['link', 'surface'],
  ['link', 'background'],
  ['warningText', 'warningSurface'],
  ['warningText', 'surface'],
  ['errorText', 'errorSurface'],
  ['errorText', 'surface'],
  ['successText', 'successSurface'],
  ['successText', 'surface'],
  ['info', 'infoSurface'],
  ['text', 'tabBar'],
  ['textSecondary', 'tabBar'],
];

describe.each([
  ['light', lightColors],
  ['dark', darkColors],
])('%s colour scheme', (_name, colors) => {
  it.each(TEXT_PAIRS)('%s on %s meets WCAG AA (4.5:1)', (fg, bg) => {
    expect(contrastRatio(colors[fg], colors[bg])).toBeGreaterThanOrEqual(4.5);
  });
});

describe('area colours', () => {
  it.each(Object.entries(areaColors))('Midnight text on %s area meets WCAG AA', (_area, color) => {
    expect(contrastRatio(onArea, color)).toBeGreaterThanOrEqual(4.5);
  });
  it('secondary text on area surfaces (Midnight at 75% is approximated by #3A3950) stays readable', () => {
    for (const color of Object.values(areaColors)) expect(contrastRatio('#3A3950', color)).toBeGreaterThanOrEqual(4.5);
  });
  it('lime accent on midnight (brand dot, hero) is highly visible', () => {
    expect(contrastRatio(palette.electricLime, palette.midnight)).toBeGreaterThan(10);
  });
});

describe('contrast math', () => {
  it('black on white is 21:1', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 0);
  });
});
