export const colors = {
  bg: '#0B0B12',
  surface: '#14141E',
  surface2: '#1C1C29',
  border: '#272738',
  text: '#F4F4F8',
  muted: '#9A9AB2',
  faint: '#5E5E75',
  accent: '#8B5CFF',
  accent2: '#FF4D8D',
  success: '#2BD69B',
  danger: '#FF5C6C',
  warning: '#FFB547',
} as const;

export const gradient = [colors.accent, colors.accent2] as const;

export const radius = { sm: 10, md: 14, lg: 20, pill: 999 } as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const font = {
  title: { fontSize: 26, fontWeight: '800' as const, letterSpacing: -0.5 },
  h2: { fontSize: 17, fontWeight: '700' as const },
  body: { fontSize: 15, fontWeight: '500' as const },
  small: { fontSize: 13, fontWeight: '500' as const },
  tiny: { fontSize: 11, fontWeight: '600' as const, letterSpacing: 0.4 },
};
