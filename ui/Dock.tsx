import { View } from 'react-native';
import { BookOpen, CalendarDays, House, MessageCircle, Plus, type LucideIcon } from 'lucide-react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Press, useEnter } from './kit';
import { useKeyboard } from './hooks';
import { openSheet } from './nav';
import { F, useTheme } from './theme';

const TABS: Record<string, [string, LucideIcon]> = { index: ['Today', House], plan: ['Plan', CalendarDays], learn: ['Learn', BookOpen], ask: ['Ask', MessageCircle] };
const SPRING = LinearTransition.springify().damping(20).stiffness(240).mass(0.8);

/** Four places and one plus. The place you are in shows its name. */
export function Dock({ state, navigateToTab, insets }: BottomTabBarProps) {
  const c = useTheme(), up = useKeyboard(), here = state.routes[state.index]?.key, glass = c.dark ? '#262e44' : '#f7f9fd', spring = useEnter(SPRING), fade = useEnter(FadeIn.duration(200).delay(60));
  if (up) return null;
  const lift = { shadowColor: '#0c1430', shadowOpacity: 0.18, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 8 };
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
      <LinearGradient pointerEvents="none" colors={[c.bg + '00', c.bg, c.bg]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: Math.max(insets.bottom + 8, 14) + 92 }} />
      <View pointerEvents="box-none" style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10, paddingBottom: Math.max(insets.bottom + 8, 14) }}>
        <Animated.View layout={spring} style={[{ flexDirection: 'row', padding: 6, gap: 2, borderRadius: 40, backgroundColor: glass }, lift]}>
          {state.routes.filter((r) => TABS[r.name]).map((r) => {
            const [label, I] = TABS[r.name], on = r.key === here;
            return (
              <Press key={r.key} role="tab" label={label} selected={on} onPress={() => { if (!on) navigateToTab(r.key); }}>
                <Animated.View layout={spring} style={{ height: 50, minWidth: 50, paddingHorizontal: on ? 17 : 14, borderRadius: 30, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: on ? c.ink : 'transparent' }}>
                  <I size={22} color={on ? (c.dark ? '#10131c' : '#fff') : c.mute} strokeWidth={on ? 2.3 : 2} />
                  {on ? <Animated.Text entering={fade} numberOfLines={1} maxFontSizeMultiplier={1.15} style={{ color: c.dark ? '#10131c' : '#fff', fontFamily: F.s, fontSize: 16 }}>{label}</Animated.Text> : null}
                </Animated.View>
              </Press>
            );
          })}
        </Animated.View>
        <Press label="Add" scale={0.9} onPress={() => openSheet('add')} style={[{ width: 62, height: 62, borderRadius: 31, alignItems: 'center', justifyContent: 'center', backgroundColor: c.blue }, lift]}><Plus size={27} color={c.on} strokeWidth={2.5} /></Press>
      </View>
    </View>
  );
}
