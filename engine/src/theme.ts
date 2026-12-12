import { ThemeName } from './types';

export interface ThemeTokens {
  bgBase: string;
  orb1: string;
  orb2: string;
  orb3: string;
  gridColor: string;
  surface: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  accentSecondary: string;
  accentGlow: string;
  codeBg: string;
  isLight?: boolean;
}

export const THEMES: Record<ThemeName, ThemeTokens> = {
  'saas-dark': {
    bgBase: '#050814',
    orb1: 'rgba(99, 102, 241, 0.34)',
    orb2: 'rgba(34, 197, 94, 0.22)',
    orb3: 'rgba(56, 189, 248, 0.24)',
    gridColor: 'rgba(148, 163, 184, 0.08)',
    surface: 'rgba(15, 23, 42, 0.78)',
    border: 'rgba(148, 163, 184, 0.2)',
    text: '#F8FAFC',
    muted: '#94A3B8',
    accent: '#22C55E',
    accentSecondary: '#6366F1',
    accentGlow: 'rgba(34, 197, 94, 0.32)',
    codeBg: '#0B1120',
  },
  'cyber-neon': {
    bgBase: '#030712',
    orb1: 'rgba(16, 185, 129, 0.34)',
    orb2: 'rgba(14, 165, 233, 0.26)',
    orb3: 'rgba(168, 85, 247, 0.22)',
    gridColor: 'rgba(16, 185, 129, 0.09)',
    surface: 'rgba(15, 23, 42, 0.82)',
    border: 'rgba(16, 185, 129, 0.3)',
    text: '#F8FAFC',
    muted: '#94A3B8',
    accent: '#10B981',
    accentSecondary: '#06B6D4',
    accentGlow: 'rgba(16, 185, 129, 0.35)',
    codeBg: '#070D19',
  },
  'editorial-light': {
    bgBase: '#F8FAFC',
    orb1: 'rgba(37, 99, 235, 0.16)',
    orb2: 'rgba(16, 185, 129, 0.14)',
    orb3: 'rgba(99, 102, 241, 0.14)',
    gridColor: 'rgba(15, 23, 42, 0.06)',
    surface: 'rgba(255, 255, 255, 0.88)',
    border: 'rgba(15, 23, 42, 0.12)',
    text: '#0F172A',
    muted: '#475569',
    accent: '#2563EB',
    accentSecondary: '#10B981',
    accentGlow: 'rgba(37, 99, 235, 0.22)',
    codeBg: '#0F172A',
    isLight: true,
  },
  blueprint: {
    bgBase: '#081B38',
    orb1: 'rgba(56, 189, 248, 0.26)',
    orb2: 'rgba(14, 165, 233, 0.18)',
    orb3: 'rgba(245, 158, 11, 0.14)',
    gridColor: 'rgba(125, 211, 252, 0.14)',
    surface: 'rgba(11, 37, 74, 0.88)',
    border: 'rgba(125, 211, 252, 0.34)',
    text: '#F0F9FF',
    muted: '#BAE6FD',
    accent: '#38BDF8',
    accentSecondary: '#F59E0B',
    accentGlow: 'rgba(56, 189, 248, 0.35)',
    codeBg: '#06142B',
  },
  whiteboard: {
    bgBase: '#FAF8F5',
    orb1: 'rgba(37, 99, 235, 0.10)',
    orb2: 'rgba(239, 68, 68, 0.08)',
    orb3: 'rgba(16, 185, 129, 0.08)',
    gridColor: 'rgba(24, 24, 27, 0.07)',
    surface: 'rgba(255, 255, 255, 0.94)',
    border: 'rgba(24, 24, 27, 0.16)',
    text: '#18181B',
    muted: '#52525B',
    accent: '#2563EB',
    accentSecondary: '#EF4444',
    accentGlow: 'rgba(37, 99, 235, 0.20)',
    codeBg: '#18181B',
    isLight: true,
  },
  'swiss-bold': {
    bgBase: '#050505',
    orb1: 'rgba(215, 255, 0, 0.18)',
    orb2: 'rgba(255, 59, 48, 0.16)',
    orb3: 'rgba(244, 244, 240, 0.08)',
    gridColor: 'rgba(244, 244, 240, 0.09)',
    surface: 'rgba(18, 18, 18, 0.90)',
    border: 'rgba(244, 244, 240, 0.24)',
    text: '#F4F4F0',
    muted: '#A1A1AA',
    accent: '#D7FF00',
    accentSecondary: '#FF3B30',
    accentGlow: 'rgba(215, 255, 0, 0.28)',
    codeBg: '#0D0D0D',
  },
};
