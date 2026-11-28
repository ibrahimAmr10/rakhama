import React, { createContext, useContext, useMemo } from 'react';
import type { ThemeId } from './types';

interface ThemeDef {
  isDark: boolean;
  gradient: string[];
  locations: number[];
  start: { x: number; y: number };
  end: { x: number; y: number };
  blobs: { style: object; color: string; opacity: number }[];
  text: string;
  textDim: string;
  textFaint: string;
  line: string;
  overlay: string;
  fallbackGlass: string;
}

export const THEMES: Record<ThemeId, ThemeDef> = {
  dawn: {
    isDark: true,
    gradient: ['#080C26', '#1B1458', '#5A2A7A', '#C8505A'],
    locations: [0, 0.45, 0.8, 1],
    start: { x: 0.25, y: 0 },
    end: { x: 0.75, y: 1 },
    blobs: [
      { style: { top: -110, right: -100, width: 330, height: 330 }, color: '#FF7A45', opacity: 0.28 },
      { style: { bottom: -230, alignSelf: 'center', width: 460, height: 460 }, color: '#FFD27A', opacity: 0.8 },
    ],
    text: '#FFFFFF',
    textDim: 'rgba(255,255,255,0.70)',
    textFaint: 'rgba(255,255,255,0.45)',
    line: 'rgba(255,255,255,0.16)',
    overlay: 'rgba(4,6,20,0.55)',
    fallbackGlass: 'rgba(255,255,255,0.12)',
  },
  black: {
    isDark: true,
    gradient: ['#000000', '#000000', '#08080C'],
    locations: [0, 0.6, 1],
    start: { x: 0.5, y: 0 },
    end: { x: 0.5, y: 1 },
    blobs: [{ style: { bottom: -260, alignSelf: 'center', width: 520, height: 520 }, color: '#FFFFFF', opacity: 0.10 }],
    text: '#FFFFFF',
    textDim: 'rgba(255,255,255,0.70)',
    textFaint: 'rgba(255,255,255,0.42)',
    line: 'rgba(255,255,255,0.14)',
    overlay: 'rgba(0,0,0,0.65)',
    fallbackGlass: 'rgba(255,255,255,0.09)',
  },
  white: {
    isDark: false,
    gradient: ['#F6F8FF', '#E9EDFF', '#FFE9F1'],
    locations: [0, 0.55, 1],
    start: { x: 0.2, y: 0 },
    end: { x: 0.8, y: 1 },
    blobs: [
      { style: { top: -120, right: -110, width: 340, height: 340 }, color: '#9AB4FF', opacity: 0.45 },
      { style: { bottom: -200, left: -120, width: 420, height: 420 }, color: '#FFB3CC', opacity: 0.45 },
    ],
    text: '#14172B',
    textDim: 'rgba(20,23,43,0.68)',
    textFaint: 'rgba(20,23,43,0.45)',
    line: 'rgba(20,23,43,0.14)',
    overlay: 'rgba(20,23,43,0.35)',
    fallbackGlass: 'rgba(255,255,255,0.65)',
  },
  neon: {
    isDark: true,
    gradient: ['#12002E', '#5B0FFF', '#FF2E93', '#00E5FF'],
    locations: [0, 0.4, 0.75, 1],
    start: { x: 0.1, y: 0 },
    end: { x: 0.9, y: 1 },
    blobs: [
      { style: { top: -100, left: -120, width: 360, height: 360 }, color: '#00E5FF', opacity: 0.35 },
      { style: { bottom: -150, right: -130, width: 400, height: 400 }, color: '#FFEA00', opacity: 0.35 },
    ],
    text: '#FFFFFF',
    textDim: 'rgba(255,255,255,0.80)',
    textFaint: 'rgba(255,255,255,0.55)',
    line: 'rgba(255,255,255,0.25)',
    overlay: 'rgba(10,0,30,0.55)',
    fallbackGlass: 'rgba(255,255,255,0.16)',
  },
};

export const ACCENTS = ['#FFD27A', '#FF8A4C', '#FF6FA8', '#A98BFF', '#6CC7FF', '#5CF2C0', '#C6F23C'];

function luminance(hex: string): number {
  const h = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const f = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

export function withAlpha(hex: string, a: number): string {
  const h = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return `rgba(${r},${g},${b},${a})`;
}

export interface Colors extends ThemeDef {
  id: ThemeId;
  accent: string;
  /** لون الكتابة فوق لون التمييز */
  onAccent: string;
  accentTint: string;
  ok: string;
  bad: string;
}

export function buildColors(id: ThemeId, accent: string): Colors {
  const t = THEMES[id];
  return {
    ...t,
    id,
    accent,
    onAccent: luminance(accent) > 0.45 ? '#16112B' : '#FFFFFF',
    accentTint: withAlpha(accent, t.isDark ? 0.55 : 0.7),
    ok: t.isDark ? '#7CF2B0' : '#0E9F5B',
    bad: t.isDark ? '#FF7B7B' : '#D93636',
  };
}

const Ctx = createContext<Colors>(buildColors('dawn', '#FFD27A'));

export function ThemeProvider({ theme, accent, children }: { theme: ThemeId; accent: string; children: React.ReactNode }) {
  const value = useMemo(() => buildColors(theme, accent), [theme, accent]);
  return React.createElement(Ctx.Provider, { value }, children);
}

export const useColors = (): Colors => useContext(Ctx);
