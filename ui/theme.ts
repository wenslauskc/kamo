import { useColorScheme } from 'react-native';
import { HankenGrotesk_400Regular, HankenGrotesk_500Medium, HankenGrotesk_600SemiBold, HankenGrotesk_700Bold } from '@expo-google-fonts/hanken-grotesk';
import { useKamo } from '@/core/data';
import type { Wall } from '@/core/types';

export const FONTS = { HankenGrotesk_400Regular, HankenGrotesk_500Medium, HankenGrotesk_600SemiBold, HankenGrotesk_700Bold };
export const F = { r: 'HankenGrotesk_400Regular', m: 'HankenGrotesk_500Medium', s: 'HankenGrotesk_600SemiBold', b: 'HankenGrotesk_700Bold' } as const;

/** Background by day and by night. The ones marked dark stay dark whatever the phone is set to. */
export const WALLS: Record<Wall, [string, string, string, 'dark'?]> = {
  mist: ['Mist', '#d5dbe6', '#171c28'],
  pearl: ['Pearl', '#e9e7e4', '#1c1b1d'],
  lilac: ['Lilac', '#dbd5ed', '#201b31'],
  rose: ['Rose', '#eed5d9', '#2e1a1f'],
  snow: ['Snow', '#f6f6f7', '#16171a'],
  sky: ['Sky', '#c5dcf1', '#0f2233'],
  sand: ['Sand', '#f1dcc8', '#262018'],
  peach: ['Peach', '#f5d3c0', '#311c15'],
  black: ['Black', '#0b0b0d', '#0b0b0d', 'dark'],
  midnight: ['Midnight', '#101b3f', '#101b3f', 'dark'],
  plum: ['Plum', '#2f1238', '#2f1238', 'dark'],
  cocoa: ['Cocoa', '#2f1d16', '#2f1d16', 'dark'],
};
/** Everything that follows the background: text, panels, the bar at the bottom, the main button and the ring. */
type Tone = { ink: string; mute: string; sheet: string; card: string; blue: string; free: string; night: string; open: string };
const DAY: Partial<Record<Wall, Tone>> = {
  mist: { ink: '#10131c', mute: '#4d5568', sheet: '#f2f5fc', card: '#f0f4fd', blue: '#2148c7', free: '#98a1b5', night: '#8b94ad', open: '#c3c9d8' },
  pearl: { ink: '#1a1816', mute: '#5b554e', sheet: '#f9f5ef', card: '#faf3e9', blue: '#7a4b1e', free: '#a8a097', night: '#9d968d', open: '#d3cec7' },
  lilac: { ink: '#191329', mute: '#554d6b', sheet: '#f5f1ff', card: '#f0eaff', blue: '#5b3cc4', free: '#a197ba', night: '#978cb5', open: '#c9c1df' },
  rose: { ink: '#231216', mute: '#6a4c53', sheet: '#fff1f3', card: '#ffe8ec', blue: '#a92a4e', free: '#b99aa1', night: '#b08c95', open: '#dfc1c7' },
  snow: { ink: '#121316', mute: '#5a5d66', sheet: '#ffffff', card: '#ffffff', blue: '#2f3440', free: '#a6a9b2', night: '#9a9da8', open: '#d9dae0' },
  sky: { ink: '#0c1a28', mute: '#40566b', sheet: '#eef6fe', card: '#e8f3fe', blue: '#0b5aa8', free: '#8ba5bd', night: '#7c98b3', open: '#b0cae2' },
  sand: { ink: '#221a0f', mute: '#62543f', sheet: '#fbf4e8', card: '#fcf2e0', blue: '#8c4513', free: '#b3a185', night: '#a89575', open: '#d9c8ab' },
  peach: { ink: '#2a1510', mute: '#70493b', sheet: '#fff2ea', card: '#ffece1', blue: '#a83414', free: '#c09a87', night: '#b68c78', open: '#e6bfaa' },
};
const NIGHT: Record<Wall, Tone> = {
  mist: { ink: '#f3f4f9', mute: '#a9b0c2', sheet: '#20273a', card: '#262e44', blue: '#7d9bff', free: '#5c6579', night: '#3a4260', open: '#8a93ac' },
  pearl: { ink: '#f6f4f1', mute: '#b8b2ac', sheet: '#292729', card: '#343134', blue: '#e0b98a', free: '#6d6866', night: '#4b4748', open: '#9b9591' },
  lilac: { ink: '#f5f3fb', mute: '#b5adca', sheet: '#2b2443', card: '#352d51', blue: '#b3a0ff', free: '#6a6085', night: '#483e69', open: '#9a8fb9' },
  rose: { ink: '#fbf3f4', mute: '#ccb0b6', sheet: '#3c242a', card: '#492d34', blue: '#ff9db3', free: '#806068', night: '#5f3e47', open: '#b3919a' },
  snow: { ink: '#f5f5f7', mute: '#adb0b8', sheet: '#222327', card: '#2c2e33', blue: '#d5d9e4', free: '#60636c', night: '#3f4249', open: '#8f929c' },
  sky: { ink: '#f0f6fc', mute: '#9fb6ca', sheet: '#1a3146', card: '#223c54', blue: '#7cc0ff', free: '#526c84', night: '#33506a', open: '#7f9bb4' },
  sand: { ink: '#f9f4ea', mute: '#c3b59f', sheet: '#352d22', card: '#42382a', blue: '#f0bd78', free: '#776a55', night: '#554a39', open: '#a89a82' },
  peach: { ink: '#fcf3ef', mute: '#d2b0a2', sheet: '#43291f', card: '#523327', blue: '#ffa683', free: '#855f50', night: '#64432f', open: '#b8917f' },
  black: { ink: '#f5f5f6', mute: '#a6a7ad', sheet: '#1a1a1d', card: '#242428', blue: '#e9c08a', free: '#5b5c63', night: '#38393f', open: '#8a8b93' },
  midnight: { ink: '#f2f4fd', mute: '#a9b4dc', sheet: '#1b2854', card: '#243365', blue: '#8fb0ff', free: '#566499', night: '#35427a', open: '#8592c4' },
  plum: { ink: '#faf1fc', mute: '#ccaed4', sheet: '#411d4c', card: '#50275d', blue: '#f0a0e0', free: '#7d5588', night: '#5f3a6b', open: '#ae88b8' },
  cocoa: { ink: '#faf3ee', mute: '#ceb3a5', sheet: '#412a20', card: '#50352a', blue: '#f2b384', free: '#7f6152', night: '#5f4538', open: '#b09282' },
};
export function useTheme() {
  const phone = useColorScheme() === 'dark', { S } = useKamo(), k: Wall = WALLS[S.profile.wall as Wall] ? (S.profile.wall as Wall) : 'mist', w = WALLS[k], day = DAY[k], dark = phone || !day;
  return dark || !day
    ? { dark: true, phone, bg: w[2], ...NIGHT[k], line: 'rgba(255,255,255,0.13)', soft: 'rgba(255,255,255,0.08)', field: 'rgba(255,255,255,0.07)', on: '#10131c', bad: '#ff9b86', good: '#8fd0b0' }
    : { dark: false, phone, bg: w[1], ...day, line: 'rgba(16,19,28,0.13)', soft: 'rgba(255,255,255,0.45)', field: k === 'snow' ? '#e7e8ec' : 'rgba(255,255,255,0.62)', on: '#ffffff', bad: '#a32f16', good: '#1c6b4a' };
}
export type Theme = ReturnType<typeof useTheme>;
