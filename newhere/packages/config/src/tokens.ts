/**
 * Design tokens. Platform-agnostic numbers and hex colours, consumed by the
 * mobile app (React Native StyleSheet) and the admin app (CSS variables).
 */
export const palette = {
  primaryDark: '#142C25',
  primaryGreen: '#236B50',
  accentMint: '#A3F5BC',
  backgroundLight: '#F7F9F6',
  surface: '#FFFFFF',
  textPrimary: '#17231E',
  textSecondary: '#64736B',
  border: '#E1E8E3',
  warning: '#D97706',
  error: '#DC2626',
  success: '#15803D',
} as const;

export interface ColorScheme {
  background: string;
  surface: string;
  surfaceMuted: string;
  text: string;
  textSecondary: string;
  border: string;
  primary: string;
  onPrimary: string;
  accent: string;
  onAccent: string;
  brandSurface: string;
  onBrandSurface: string;
  warning: string;
  warningText: string;
  warningSurface: string;
  error: string;
  errorText: string;
  errorSurface: string;
  success: string;
  successText: string;
  successSurface: string;
  info: string;
  infoSurface: string;
  overlay: string;
}

export const lightColors: ColorScheme = {
  background: palette.backgroundLight,
  surface: palette.surface,
  surfaceMuted: '#EEF3EF',
  text: palette.textPrimary,
  textSecondary: palette.textSecondary,
  border: palette.border,
  primary: palette.primaryGreen,
  onPrimary: '#FFFFFF',
  accent: palette.accentMint,
  onAccent: palette.primaryDark,
  brandSurface: palette.primaryDark,
  onBrandSurface: '#FFFFFF',
  warning: palette.warning,
  warningText: '#92400E',
  warningSurface: '#FEF3C7',
  error: palette.error,
  errorText: '#B91C1C',
  errorSurface: '#FEE2E2',
  success: palette.success,
  successText: palette.success,
  successSurface: '#DCFCE7',
  info: palette.primaryGreen,
  infoSurface: '#E3F1EA',
  overlay: 'rgba(20, 44, 37, 0.45)',
};

export const darkColors: ColorScheme = {
  background: '#0D1814',
  surface: '#15241F',
  surfaceMuted: '#1C2E27',
  text: '#EAF2EC',
  textSecondary: '#A6B6AD',
  border: '#2A3D35',
  primary: palette.accentMint,
  onPrimary: palette.primaryDark,
  accent: palette.accentMint,
  onAccent: palette.primaryDark,
  brandSurface: palette.primaryDark,
  onBrandSurface: '#FFFFFF',
  warning: '#F59E0B',
  warningText: '#FCD34D',
  warningSurface: '#3A2A0C',
  error: '#F87171',
  errorText: '#FCA5A5',
  errorSurface: '#3B1616',
  success: '#4ADE80',
  successText: '#86EFAC',
  successSurface: '#12301E',
  info: palette.accentMint,
  infoSurface: '#16352A',
  overlay: 'rgba(0, 0, 0, 0.6)',
};

export const spacing = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;
export const radius = { sm: 8, md: 12, lg: 16, xl: 24, pill: 999 } as const;

/** Minimum touch target in density-independent pixels (WCAG 2.5.5 / platform guidelines). */
export const MIN_TOUCH_TARGET = 48;

export const fontFamily = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

export const typography = {
  display: { fontSize: 32, lineHeight: 38, fontFamily: fontFamily.bold, letterSpacing: -0.5 },
  title: { fontSize: 24, lineHeight: 30, fontFamily: fontFamily.bold, letterSpacing: -0.3 },
  heading: { fontSize: 19, lineHeight: 26, fontFamily: fontFamily.semibold },
  body: { fontSize: 16, lineHeight: 24, fontFamily: fontFamily.regular },
  bodyStrong: { fontSize: 16, lineHeight: 24, fontFamily: fontFamily.semibold },
  label: { fontSize: 14, lineHeight: 20, fontFamily: fontFamily.medium },
  caption: { fontSize: 13, lineHeight: 18, fontFamily: fontFamily.regular },
} as const;

export const motion = { fast: 150, normal: 250, slow: 400 } as const;
