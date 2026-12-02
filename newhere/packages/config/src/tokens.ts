/**
 * Design tokens – "Colorful Future".
 * Platform-agnostic values consumed by the mobile app (React Native) and the admin app (CSS variables).
 * Change colours here only; components never hard-code hex values.
 */
export const palette = {
  midnight: '#19182D',
  electricLime: '#C9FA75',
  cloudWhite: '#F6F5FC',
  digitalLavender: '#C9B9FF',
  sunsetPeach: '#FFB18A',
  freshMint: '#A4E8DE',
  sunnyYellow: '#FDE68A',
  skyBlue: '#91B8FF',
  softPink: '#FFA9CB',
  pureWhite: '#FFFFFF',
  textPrimary: '#19182D',
  textSecondary: '#68677C',
  subtleBorder: '#E5E3ED',
  success: '#16803C',
  warning: '#B45309',
  error: '#C62828',
  information: '#2457C5',
} as const;

/** Life areas – each has a colour, but always also an icon and a label (never colour alone). */
export const AREAS = [
  'journey',
  'ai',
  'bureaucracy',
  'education',
  'work',
  'community',
  'housing',
  'finance',
  'family',
  'language',
  'health',
  'emergency',
] as const;
export type Area = (typeof AREAS)[number];

export const areaColors: Record<Area, string> = {
  journey: palette.electricLime,
  ai: palette.digitalLavender,
  bureaucracy: palette.skyBlue,
  education: palette.sunnyYellow,
  work: palette.sunsetPeach,
  community: palette.softPink,
  housing: palette.freshMint,
  finance: palette.digitalLavender,
  family: palette.sunsetPeach,
  language: palette.skyBlue,
  health: palette.freshMint,
  emergency: palette.softPink,
};
/** Text/icon colour on any area surface (all area colours are light pastels). */
export const onArea = palette.midnight;

export interface ColorScheme {
  background: string;
  surface: string;
  surfaceMuted: string;
  surfaceRaised: string;
  text: string;
  textSecondary: string;
  border: string;
  /** Primary action (pill buttons). */
  primary: string;
  onPrimary: string;
  /** Interactive text (links, ghost buttons). */
  link: string;
  accent: string;
  onAccent: string;
  brandSurface: string;
  onBrandSurface: string;
  onBrandSecondary: string;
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
  shadow: string;
  tabBar: string;
}

export const lightColors: ColorScheme = {
  background: palette.cloudWhite,
  surface: palette.pureWhite,
  surfaceMuted: '#EDEBF5',
  surfaceRaised: palette.pureWhite,
  text: palette.textPrimary,
  textSecondary: palette.textSecondary,
  border: palette.subtleBorder,
  primary: palette.midnight,
  onPrimary: palette.pureWhite,
  link: palette.information,
  accent: palette.electricLime,
  onAccent: palette.midnight,
  brandSurface: palette.midnight,
  onBrandSurface: palette.pureWhite,
  onBrandSecondary: '#C8C7D9',
  warning: '#D97706',
  warningText: palette.warning,
  warningSurface: '#FEF3C7',
  error: palette.error,
  errorText: palette.error,
  errorSurface: '#FDE7E7',
  success: palette.success,
  successText: '#126B32',
  successSurface: '#E1F7E7',
  info: palette.information,
  infoSurface: '#E6EDFC',
  overlay: 'rgba(25, 24, 45, 0.5)',
  shadow: '#19182D',
  tabBar: palette.pureWhite,
};

/** Dark mode: Midnight base with violet-tinted surfaces – designed, not inverted. */
export const darkColors: ColorScheme = {
  background: palette.midnight,
  surface: '#23223B',
  surfaceMuted: '#2C2B48',
  surfaceRaised: '#2F2E4D',
  text: palette.cloudWhite,
  textSecondary: '#B4B3C9',
  border: '#3A395C',
  primary: palette.electricLime,
  onPrimary: palette.midnight,
  link: '#A9C4FF',
  accent: palette.electricLime,
  onAccent: palette.midnight,
  brandSurface: '#0F0E1F',
  onBrandSurface: palette.pureWhite,
  onBrandSecondary: '#C8C7D9',
  warning: '#F59E0B',
  warningText: '#FCD34D',
  warningSurface: '#3B2C10',
  error: '#FF8A80',
  errorText: '#FF9F97',
  errorSurface: '#3E1C24',
  success: '#6EE7A0',
  successText: '#86EFAC',
  successSurface: '#15352A',
  info: '#A9C4FF',
  infoSurface: '#22305A',
  overlay: 'rgba(5, 5, 15, 0.65)',
  shadow: '#000000',
  tabBar: '#2A2946',
};

/** 4/8-point spacing scale. */
export const spacing = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;
export const radius = { sm: 12, md: 18, lg: 24, xl: 32, hero: 36, pill: 999 } as const;

/** Minimum touch target in density-independent pixels (WCAG 2.5.5 / platform guidelines). */
export const MIN_TOUCH_TARGET = 48;

export const fontFamily = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  displayBold: 'PlusJakartaSans_700Bold',
  displayExtraBold: 'PlusJakartaSans_800ExtraBold',
} as const;

/** Editorial headlines in Plus Jakarta Sans, functional text in Inter. */
export const typography = {
  hero: { fontSize: 40, lineHeight: 44, fontFamily: fontFamily.displayExtraBold, letterSpacing: -1.2 },
  display: { fontSize: 34, lineHeight: 40, fontFamily: fontFamily.displayExtraBold, letterSpacing: -0.9 },
  title: { fontSize: 28, lineHeight: 34, fontFamily: fontFamily.displayExtraBold, letterSpacing: -0.6 },
  heading: { fontSize: 21, lineHeight: 27, fontFamily: fontFamily.displayBold, letterSpacing: -0.3 },
  cardTitle: { fontSize: 18, lineHeight: 24, fontFamily: fontFamily.displayBold, letterSpacing: -0.2 },
  body: { fontSize: 16, lineHeight: 24, fontFamily: fontFamily.regular },
  bodyStrong: { fontSize: 16, lineHeight: 24, fontFamily: fontFamily.semibold },
  label: { fontSize: 14, lineHeight: 20, fontFamily: fontFamily.medium },
  caption: { fontSize: 13, lineHeight: 18, fontFamily: fontFamily.regular },
  number: { fontSize: 44, lineHeight: 48, fontFamily: fontFamily.displayExtraBold, letterSpacing: -1.5 },
} as const;

/** Durations in ms: micro 100–180, standard 200–300, screen 300–450. */
export const motion = { micro: 140, standard: 250, screen: 380, stagger: 60 } as const;

/** Soft elevation, used sparingly (hero cards, floating tab bar). */
export const shadows = {
  soft: { shadowOpacity: 0.08, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 3 },
  floating: { shadowOpacity: 0.14, shadowRadius: 24, shadowOffset: { width: 0, height: 10 }, elevation: 8 },
} as const;
