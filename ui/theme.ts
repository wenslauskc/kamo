import { HankenGrotesk_400Regular, HankenGrotesk_500Medium, HankenGrotesk_600SemiBold, HankenGrotesk_700Bold } from '@expo-google-fonts/hanken-grotesk';
import { useKamo } from '@/core/data';
import type { Wall } from '@/core/types';

export const FONTS = { HankenGrotesk_400Regular, HankenGrotesk_500Medium, HankenGrotesk_600SemiBold, HankenGrotesk_700Bold };
export const F = { r: 'HankenGrotesk_400Regular', m: 'HankenGrotesk_500Medium', s: 'HankenGrotesk_600SemiBold', b: 'HankenGrotesk_700Bold' } as const;

/** The colour you pick is the colour you get, whatever the phone's own light or dark setting is. */
export const WALLS: Record<Wall, { name: string; bg: string; dark?: true }> = {
  mist: { name: 'Mist', bg: '#d5dbe6' },
  pearl: { name: 'Pearl', bg: '#e9e7e4' },
  lilac: { name: 'Lilac', bg: '#dbd5ed' },
  rose: { name: 'Rose', bg: '#eed5d9' },
  snow: { name: 'Snow', bg: '#ffffff' },
  sky: { name: 'Sky', bg: '#c5dcf1' },
  sand: { name: 'Sand', bg: '#f1dcc8' },
  peach: { name: 'Peach', bg: '#f5d3c0' },
  black: { name: 'Black', bg: '#0b0b0d', dark: true },
  midnight: { name: 'Midnight', bg: '#101b3f', dark: true },
  plum: { name: 'Plum', bg: '#2f1238', dark: true },
  cocoa: { name: 'Cocoa', bg: '#2f1d16', dark: true },
};
/** Everything that follows the background: text, panels, the bar at the bottom, the main button and the ring. */
const TONES: Record<Wall, { ink: string; mute: string; sheet: string; card: string; blue: string; free: string; night: string; open: string }> = {
  mist: { ink: '#10131c', mute: '#4d5568', sheet: '#f2f5fc', card: '#f0f4fd', blue: '#2148c7', free: '#98a1b5', night: '#8b94ad', open: '#c3c9d8' },
  pearl: { ink: '#1a1816', mute: '#5b554e', sheet: '#f9f5ef', card: '#faf3e9', blue: '#7a4b1e', free: '#a8a097', night: '#9d968d', open: '#d3cec7' },
  lilac: { ink: '#191329', mute: '#554d6b', sheet: '#f5f1ff', card: '#f0eaff', blue: '#5b3cc4', free: '#a197ba', night: '#978cb5', open: '#c9c1df' },
  rose: { ink: '#231216', mute: '#6a4c53', sheet: '#fff1f3', card: '#ffe8ec', blue: '#a92a4e', free: '#b99aa1', night: '#b08c95', open: '#dfc1c7' },
  snow: { ink: '#121316', mute: '#5a5d66', sheet: '#f3f4f6', card: '#f3f4f7', blue: '#2f3440', free: '#a6a9b2', night: '#9a9da8', open: '#d9dae0' },
  sky: { ink: '#0c1a28', mute: '#40566b', sheet: '#eef6fe', card: '#e8f3fe', blue: '#0b5aa8', free: '#8ba5bd', night: '#7c98b3', open: '#b0cae2' },
  sand: { ink: '#221a0f', mute: '#62543f', sheet: '#fbf4e8', card: '#fcf2e0', blue: '#8c4513', free: '#b3a185', night: '#a89575', open: '#d9c8ab' },
  peach: { ink: '#2a1510', mute: '#70493b', sheet: '#fff2ea', card: '#ffece1', blue: '#a83414', free: '#c09a87', night: '#b68c78', open: '#e6bfaa' },
  black: { ink: '#f5f5f6', mute: '#a6a7ad', sheet: '#1a1a1d', card: '#242428', blue: '#e9c08a', free: '#5b5c63', night: '#38393f', open: '#8a8b93' },
  midnight: { ink: '#f2f4fd', mute: '#a9b4dc', sheet: '#1b2854', card: '#243365', blue: '#8fb0ff', free: '#566499', night: '#35427a', open: '#8592c4' },
  plum: { ink: '#faf1fc', mute: '#ccaed4', sheet: '#411d4c', card: '#50275d', blue: '#f0a0e0', free: '#7d5588', night: '#5f3a6b', open: '#ae88b8' },
  cocoa: { ink: '#faf3ee', mute: '#ceb3a5', sheet: '#412a20', card: '#50352a', blue: '#f2b384', free: '#7f6152', night: '#5f4538', open: '#b09282' },
};
export function useTheme() {
  const { S } = useKamo(), k: Wall = WALLS[S.profile.wall as Wall] ? (S.profile.wall as Wall) : 'mist', { bg, dark = false } = WALLS[k];
  return dark
    ? { dark, bg, ...TONES[k], line: 'rgba(255,255,255,0.13)', soft: 'rgba(255,255,255,0.08)', field: 'rgba(255,255,255,0.07)', on: '#10131c', bad: '#ff9b86', good: '#8fd0b0' }
    : { dark, bg, ...TONES[k], line: 'rgba(16,19,28,0.13)', soft: 'rgba(255,255,255,0.45)', field: k === 'snow' ? '#eff0f3' : 'rgba(255,255,255,0.62)', on: '#ffffff', bad: '#a32f16', good: '#1c6b4a' };
}
export type Theme = ReturnType<typeof useTheme>;
