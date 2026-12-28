import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import Svg, { G, Path } from 'react-native-svg';
import Animated, { runOnJS, useAnimatedProps, useAnimatedStyle, useFrameCallback, useReducedMotion, useSharedValue } from 'react-native-reanimated';

const Moving = Animated.createAnimatedComponent(Path);
const CX = 492, CY = 560, N = 84;
const step = (a: number, b: number, x: number) => { 'worklet'; const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The body in Kamo's icon. `cut` is how much of the tail is drawn in: 0 is the icon exactly. */
function body(cut: number) {
  'worklet';
  const p: number[][] = [], wide = (k: number) => 13 + 75 * Math.pow(k, 1.25), thin = 13 / wide(cut);
  for (let i = 0; i <= N; i++) {
    const q = i / N, k = cut + (1 - cut) * q, a = ((60 + 583.2 * k) * Math.PI) / 180, r = 40 + 228 * Math.pow(k, 1.04);
    p.push([CX + r * Math.cos(a), CY + r * Math.sin(a), wide(k) * (thin + (1 - thin) * step(0, 0.7, q))]);
  }
  let left = '', right = '';
  for (let i = 0; i <= N; i++) {
    const [x, y, w] = p[i], a = p[Math.max(0, i - 1)], b = p[Math.min(N, i + 1)], m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = ((b[1] - a[1]) / m) * w, ny = (-(b[0] - a[0]) / m) * w;
    left += `L${(x + nx).toFixed(1)} ${(y + ny).toFixed(1)}`; right = `L${(x - nx).toFixed(1)} ${(y - ny).toFixed(1)}` + right;
  }
  // The arc rounds off the tip.
  return 'M' + left.slice(1) + right + `A13 13 0 0 1 ${left.slice(1, left.indexOf('L', 1))}Z`;
}
/** An oval as a path, so the eye moves the same way the tail does. */
const oval = (x: number, y: number, rx: number, ry: number) => { 'worklet'; return `M${x - rx} ${y}A${rx} ${ry} 0 1 1 ${x + rx} ${y}A${rx} ${ry} 0 1 1 ${x - rx} ${y}Z`; };
const END = ((60 + 583.2) * Math.PI) / 180, HX = CX + 268 * Math.cos(END), HY = CY + 268 * Math.sin(END), TURN = 583.2 + 60 + 90 - 6;
const HEAD = 'M-90 84 C-10 92 74 94 142 76 C196 58 236 32 234 4 C232 -22 196 -40 152 -60 C104 -82 62 -118 6 -178 C-20 -206 -58 -204 -70 -170 C-84 -128 -124 -88 -232 14 L-120 40 Z';

// Looks forward, then back at its tail, and blinks as the tail settles.
const look = (x: number) => { 'worklet'; return 17 * step(0.04, 0.16, x) - 34 * step(0.4, 0.52, x) + 17 * step(0.8, 0.9, x); };
const open = (x: number) => { 'worklet'; return 1 - 0.94 * (step(0.3, 0.34, x) - step(0.35, 0.4, x) + step(0.84, 0.88, x) - step(0.89, 0.95, x)); };
/** Starts as the phone's own opening screen, comes alive, then opens into the app. */
export function Launch({ onDone }: { onDone: () => void }) {
  const calm = useReducedMotion(), t = useSharedValue(0), out = useSharedValue(0);
  const seen = useSharedValue(false), still = useSharedValue(0);
  // The clock starts once the phone's own picture has gone, and a slow frame never skips part of the show.
  const clock = useFrameCallback(({ timeSincePreviousFrame: d }) => {
    if (!seen.value || d == null) return;
    if (still.value < 4) { still.value = d < 120 ? still.value + 1 : 0; return; }
    if (t.value < 1 && !calm) t.value = Math.min(1, t.value + Math.min(d, 60) / 1550);
    else if (out.value < 1) { out.value = Math.min(1, out.value + Math.min(d, 60) / 360); if (out.value === 1) runOnJS(onDone)(); }
  });
  const show = () => requestAnimationFrame(() => requestAnimationFrame(() => { SplashScreen.hide(); setTimeout(() => { seen.value = true; }, 140); }));
  // Whatever happens, the app opens.
  useEffect(() => { const x = setTimeout(onDone, 20000); return () => { clearTimeout(x); clock.setActive(false); }; }, [clock, onDone]);
  const tail = useAnimatedProps(() => ({ d: body(0.66 * (step(0.03, 0.42, t.value) - step(0.46, 0.88, t.value))) }));
  const ring = useAnimatedProps(() => ({ d: oval(40, -30, 62, 62 * open(t.value)) })), eye = useAnimatedProps(() => ({ d: oval(40 + look(t.value), -30, 42, 42 * open(t.value)) })), glint = useAnimatedProps(() => ({ d: oval(50 + look(t.value) * 1.15, -30 - 8 * open(t.value), 13, 13 * open(t.value)) }));
  const back = useAnimatedStyle(() => ({ opacity: 1 - out.value * out.value })), grow = useAnimatedStyle(() => ({ transform: [{ scale: 1 + out.value * out.value * 0.35 }] }));
  return (
    <Animated.View pointerEvents="none" onLayout={show} style={[StyleSheet.absoluteFill, { backgroundColor: '#0b0b0d', alignItems: 'center', justifyContent: 'center' }, back]}>
      <Animated.View accessibilityLabel="Kamo" style={grow}>
        <Svg width={172} height={172} viewBox="0 0 1024 1024">
          <G transform="translate(-51.9 5.3) scale(1.06)"><G transform="translate(-12 -34) scale(1.12)">
            <Moving animatedProps={tail} d={body(0)} fill="#fff" />
            <G transform={`translate(${HX.toFixed(1)} ${HY.toFixed(1)}) rotate(${TURN.toFixed(1)})`}>
              <Path d={HEAD} fill="#fff" />
              <Path d="M226 18 C186 44 130 50 84 44" fill="none" stroke="#0b0b0d" strokeWidth={11} strokeLinecap="round" />
              <Moving animatedProps={ring} d={oval(40, -30, 62, 62)} fill="#e9b27a" />
              <Moving animatedProps={eye} d={oval(40, -30, 42, 42)} fill="#10131c" />
              <Moving animatedProps={glint} d={oval(50, -38, 13, 13)} fill="#fff" />
            </G>
          </G></G>
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}
