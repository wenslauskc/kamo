import { useEffect, useRef, useState } from 'react';
import { Keyboard } from 'react-native';
/** Stops a request when the student leaves or presses stop. */
export function useQuit() {
  const r = useRef<AbortController | null>(null);
  useEffect(() => () => r.current?.abort(), []);
  return useRef({ start: () => { r.current?.abort(); r.current = new AbortController(); return r.current.signal; }, stop: () => r.current?.abort(), gone: () => !!r.current?.signal.aborted }).current;
}
export function useKeyboard() {
  const [up, set] = useState(false);
  useEffect(() => { const a = Keyboard.addListener('keyboardDidShow', () => set(true)), b = Keyboard.addListener('keyboardDidHide', () => set(false)); return () => { a.remove(); b.remove(); }; }, []);
  return up;
}
export function useClock(ms = 30000) {
  const [, t] = useState(0);
  useEffect(() => { const i = setInterval(() => t((n) => n + 1), ms); return () => clearInterval(i); }, [ms]);
}
