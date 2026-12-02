import { describe, expect, it } from 'vitest';
import { contrastRatio, darkColors, lightColors, type ColorScheme } from '../src';

/** Text pairs must reach WCAG AA (4.5:1). Large text / UI components at least 3:1. */
const TEXT_PAIRS: [keyof ColorScheme, keyof ColorScheme][] = [
  ['text', 'background'],
  ['text', 'surface'],
  ['text', 'surfaceMuted'],
  ['textSecondary', 'background'],
  ['textSecondary', 'surface'],
  ['onPrimary', 'primary'],
  ['onAccent', 'accent'],
  ['onBrandSurface', 'brandSurface'],
  ['accent', 'brandSurface'],
  ['warningText', 'warningSurface'],
  ['warningText', 'surface'],
  ['errorText', 'errorSurface'],
  ['errorText', 'surface'],
  ['successText', 'successSurface'],
  ['successText', 'surface'],
  ['primary', 'surface'],
  ['primary', 'background'],
  ['info', 'infoSurface'],
];

describe.each([
  ['light', lightColors],
  ['dark', darkColors],
])('%s colour scheme', (_name, colors) => {
  it.each(TEXT_PAIRS)('%s on %s meets WCAG AA (4.5:1)', (fg, bg) => {
    expect(contrastRatio(colors[fg], colors[bg])).toBeGreaterThanOrEqual(4.5);
  });
  it('border is distinguishable from surface for non-text UI only together with other cues', () => {
    // Borders are decorative; state is never conveyed by border colour alone.
    expect(contrastRatio(colors.border, colors.surface)).toBeGreaterThan(1.1);
  });
});

describe('contrast math', () => {
  it('black on white is 21:1', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 0);
  });
});
