import { useColorScheme } from 'react-native';
import { HankenGrotesk_400Regular, HankenGrotesk_500Medium, HankenGrotesk_600SemiBold, HankenGrotesk_700Bold } from '@expo-google-fonts/hanken-grotesk';
import { useKamo } from '@/core/data';
import type { Wall } from '@/core/types';

export const FONTS = { HankenGrotesk_400Regular, HankenGrotesk_500Medium, HankenGrotesk_600SemiBold, HankenGrotesk_700Bold };
export const F = { r: 'HankenGrotesk_400Regular', m: 'HankenGrotesk_500Medium', s: 'HankenGrotesk_600SemiBold', b: 'HankenGrotesk_700Bold' } as const;

/** Background by day and by night. */
export const WALLS: Record<Wall, [string, string, string]> = {
  mist: ['Mist', '#d5dbe6', '#171c28'],
  pearl: ['Pearl', '#e9e7e4', '#1c1b1d'],
  lilac: ['Lilac', '#dbd5ed', '#201b31'],
  rose: ['Rose', '#eed5d9', '#2e1a1f'],
};
/** Everything that follows the background: text, panels, the bar at the bottom, the main button and the ring. */
const DAY = {
  mist: { ink: '#10131c', mute: '#4d5568', sheet: '#f2f5fc', card: '#f0f4fd', blue: '#2148c7', free: '#98a1b5', night: '#8b94ad', open: '#c3c9d8' },
  pearl: { ink: '#1a1816', mute: '#5b554e', sheet: '#f9f5ef', card: '#faf3e9', blue: '#7a4b1e', free: '#a8a097', night: '#9d968d', open: '#d3cec7' },
  lilac: { ink: '#191329', mute: '#554d6b', sheet: '#f5f1ff', card: '#f0eaff', blue: '#5b3cc4', free: '#a197ba', night: '#978cb5', open: '#c9c1df' },
  rose: { ink: '#231216', mute: '#6a4c53', sheet: '#fff1f3', card: '#ffe8ec', blue: '#a92a4e', free: '#b99aa1', night: '#b08c95', open: '#dfc1c7' },
};
const NIGHT: typeof DAY = {
  mist: { ink: '#f3f4f9', mute: '#a9b0c2', sheet: '#20273a', card: '#262e44', blue: '#7d9bff', free: '#5c6579', night: '#3a4260', open: '#8a93ac' },
  pearl: { ink: '#f6f4f1', mute: '#b8b2ac', sheet: '#292729', card: '#343134', blue: '#e0b98a', free: '#6d6866', night: '#4b4748', open: '#9b9591' },
  lilac: { ink: '#f5f3fb', mute: '#b5adca', sheet: '#2b2443', card: '#352d51', blue: '#b3a0ff', free: '#6a6085', night: '#483e69', open: '#9a8fb9' },
  rose: { ink: '#fbf3f4', mute: '#ccb0b6', sheet: '#3c242a', card: '#492d34', blue: '#ff9db3', free: '#806068', night: '#5f3e47', open: '#b3919a' },
};
export function useTheme() {
  const dark = useColorScheme() === 'dark', { S } = useKamo(), k: Wall = WALLS[S.profile.wall as Wall] ? (S.profile.wall as Wall) : 'mist', w = WALLS[k];
  return dark
    ? { dark, bg: w[2], ...NIGHT[k], line: 'rgba(255,255,255,0.13)', soft: 'rgba(255,255,255,0.08)', field: 'rgba(255,255,255,0.07)', on: '#10131c', bad: '#ff9b86', good: '#8fd0b0' }
    : { dark, bg: w[1], ...DAY[k], line: 'rgba(16,19,28,0.13)', soft: 'rgba(255,255,255,0.45)', field: 'rgba(255,255,255,0.62)', on: '#ffffff', bad: '#b2361a', good: '#1c6b4a' };
}
export type Theme = ReturnType<typeof useTheme>;
