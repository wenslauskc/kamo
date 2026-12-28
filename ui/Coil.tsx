import { useEffect } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import Animated, { Easing, useAnimatedProps, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useTheme } from './theme';

const Line = Animated.createAnimatedComponent(Path);
/** The coiled tail from Kamo's icon, as one line, and how long that line is. */
const [TAIL, LONG] = (() => {
  let d = '', long = 0, px = 0, py = 0;
  for (let i = 0; i <= 120; i++) {
    const k = i / 120, a = ((60 + 1.8 * 360 * k) * Math.PI) / 180, r = 6 + 36 * k, x = 50 + r * Math.cos(a), y = 50 + r * Math.sin(a);
    if (i) long += Math.hypot(x - px, y - py);
    d += `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`; px = x; py = y;
  }
  return [d, long];
})();
/** Shown while Kamo works: the tail uncurls, then curls away again. */
export function Coil({ size = 64, label = 'Working' }: { size?: number; label?: string }) {
  const c = useTheme(), calm = useReducedMotion(), v = useSharedValue(calm ? 0 : 0.8);
  useEffect(() => { if (!calm) v.value = withRepeat(withTiming(-0.8, { duration: 1700, easing: Easing.inOut(Easing.cubic) }), -1, true); }, [calm, v]);
  const move = useAnimatedProps(() => ({ strokeDashoffset: v.value * LONG }));
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={label} style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
        <Path d={TAIL} stroke={c.line} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
        <Line animatedProps={move} d={TAIL} stroke={c.blue} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={[LONG, LONG * 2]} />
      </Svg>
    </View>
  );
}
