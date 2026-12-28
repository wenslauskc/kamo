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
export function useTheme() {
  const dark = useColorScheme() === 'dark', { S } = useKamo(), w = WALLS[S.profile.wall as Wall] || WALLS.mist;
  return dark
    ? { dark, bg: w[2], ink: '#f3f4f9', mute: '#a9b0c2', line: 'rgba(255,255,255,0.13)', soft: 'rgba(255,255,255,0.08)', sheet: '#20273a', field: 'rgba(255,255,255,0.07)', blue: '#7d9bff', on: '#10131c', bad: '#ff9b86', good: '#8fd0b0', free: '#5c6579' }
    : { dark, bg: w[1], ink: '#10131c', mute: '#4d5568', line: 'rgba(16,19,28,0.13)', soft: 'rgba(255,255,255,0.45)', sheet: '#f6f7fb', field: 'rgba(255,255,255,0.62)', blue: '#2148c7', on: '#ffffff', bad: '#b2361a', good: '#1c6b4a', free: '#98a1b5' };
}
export type Theme = ReturnType<typeof useTheme>;
