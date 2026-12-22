import type { ServiceType } from '../data/gtfs/types';

/** CalCAT palette: Caltrain red on warm paper, with a friendly navy ink. */
export const colors = {
  bg: '#FBF7F1',
  card: '#FFFFFF',
  ink: '#1C2340',
  inkMuted: '#6B7087',
  line: '#ECE6DC',
  brand: '#E31837',
  brandSoft: '#FDE8EB',
  route: '#2F7CF6', // ridden segment on the trip timeline (Apple Maps blue)
  onTime: '#1F9D55',
  onTimeSoft: '#E3F5EA',
  late: '#D9480F',
  lateSoft: '#FFF0E6',
  canceled: '#8A8FA3',
  sampleBanner: '#FFF4D6',
  sampleBannerInk: '#7A5B00',
} as const;

export const serviceColors: Record<ServiceType, { bg: string; fg: string }> = {
  Local: { bg: '#E8F3EE', fg: '#2E6B4F' },
  Limited: { bg: '#E3F1FA', fg: '#1E6A8F' },
  Express: { bg: '#FFF1DB', fg: '#9A5B00' },
  Other: { bg: '#EEEEF3', fg: '#4A4E63' },
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 8, md: 14, lg: 20, pill: 999 } as const;

export const typography = {
  title: { fontSize: 28, fontWeight: '800' as const, color: colors.ink, letterSpacing: -0.5 },
  heading: { fontSize: 17, fontWeight: '700' as const, color: colors.ink },
  body: { fontSize: 15, color: colors.ink },
  label: { fontSize: 13, fontWeight: '600' as const, color: colors.inkMuted },
  time: { fontSize: 20, fontWeight: '700' as const, color: colors.ink, fontVariant: ['tabular-nums' as const] },
  small: { fontSize: 12, color: colors.inkMuted },
};
