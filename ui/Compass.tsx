import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Pressable, View, useWindowDimensions } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import app from '@/app.json';
import { awake, blocks, dstr, getP, now } from '@/core/data';
import { line } from '@/core/lines';
import { disk } from '@/core/storage';
import { Kamo } from './Kamo';
import { T, useEnter } from './kit';
import { openSheet } from './nav';
import Scene, { type SceneMsg } from './Scene';
import { useTheme } from './theme';

/* If the phone's web engine brings the app down while the scene opens, the mark is still there at the next start:
   Kamo is then a picture, and the scene is tried again after an app update or a week. */
const MARK = 'kamo-scene', VER = app.expo.version;
// Leaving the app while the scene opens (or a permission question on top of it) is no proof, so that counts only the second time.
let doubt = false;
const fell = () => { const [v, t, away] = (disk.get(MARK) || '').split('|'), hit = v === VER && Date.now() - +t < 7 * 864e5; doubt = hit && !!away; return hit && !doubt; };
const mark = (away = false) => disk.set(MARK, `${VER}|${Date.now()}${away && !doubt ? '|away' : ''}`);
let broken: boolean | null = null;
/** Kamo on the compass of your day: drag to turn it, tap a block to open it, tap Kamo to hear something. */
export function Compass({ day }: { day: string }) {
  const c = useTheme(), { width, height } = useWindowDimensions(), [state, setState] = useState<'wait' | 'on' | 'flat'>(() => ((broken ??= fell()) ? 'flat' : 'wait')), [here, setHere] = useState(true), [awakeApp, setApp] = useState(true);
  const n = useRef(0), [say, setSay] = useState(() => line(0)), enter = useEnter(FadeInDown.duration(260));
  const next = useCallback(() => setSay(line(++n.current)), []);
  useFocusEffect(useCallback(() => { setHere(true); return () => setHere(false); }, []));
  const wait = state === 'wait';
  useEffect(() => { if (wait) mark(); return () => { if (wait) disk.set(MARK, ''); }; }, [wait]);
  useEffect(() => { const s = AppState.addEventListener('change', (a) => { setApp(a === 'active'); if (disk.get(MARK) && !broken) mark(a !== 'active'); if (a === 'active') next(); }); return () => s.remove(); }, [next]);
  const L = getP().life, today = day === dstr(), m = now(), [w, z] = awake(L) as [number, number], night = c.night, free = c.open;
  const list = blocks(day), first = list.find((b) => b.x && !b.x.done && (!today || b.end > m));
  const ring = [
    ...(L.sleep <= L.wake ? [[L.sleep, w]] : [[0, w], [z, 1440]]).map(([start, end], i) => ({ id: 'z' + i, start, end, color: night, h: 0.05 })),
    ...list.map((b) => ({ id: b.id, start: b.start, end: b.end, color: b.color || free, h: b.x ? (b.x.done ? 0.12 : 0.52) : b.f?.ex ? 0.34 : 0.16 })),
  ].filter((b) => b.end > b.start);
  const msg = (o: SceneMsg) => {
    if (o.no3d) setState('flat'); if (o.ready) setTimeout(() => setState('on'), 250); if (o.kamo) next();
    const b = o.block && list.find((x) => x.id === o.block);
    if (b) b.x ? openSheet('session', { d: day, id: b.x.id }) : b.f?.ex ? router.push(`/exam/${b.f.ex}`) : openSheet('event', { id: b.f!.id });
  };
  const H = Math.min(330, Math.max(230, height * 0.33), width * 0.86);
  return (
    <View style={{ marginHorizontal: -22 }}>
      <Pressable onPress={next} accessibilityRole="button" accessibilityLabel={`Kamo says: ${say}`} accessibilityHint="Hear another" style={{ minHeight: 73, paddingHorizontal: 22, alignItems: 'center', justifyContent: 'flex-end' }}>
        <Animated.View key={say} entering={enter} style={{ maxWidth: 330 }}>
          <View style={{ backgroundColor: c.ink, borderRadius: 20, paddingHorizontal: 17, paddingVertical: 10 }}><T k="row" style={{ color: c.dark ? '#10131c' : '#fff', fontSize: 16, lineHeight: 22, textAlign: 'center' }}>{say}</T></View>
          <View style={{ alignSelf: 'center', marginLeft: 46, marginTop: -7, width: 14, height: 14, borderRadius: 3, backgroundColor: c.ink, transform: [{ rotate: '45deg' }] }} />
        </Animated.View>
      </Pressable>
      <View style={{ height: H, marginTop: -22, zIndex: -1 }}>
        {state === 'flat' ? null : <Scene data={{ blocks: ring, now: today ? m : null, mid: first ? first.start + 20 : today ? Math.max(m, L.wake) : 900, dark: c.dark, pause: !here || !awakeApp }} onMsg={msg} onLost={() => setState('flat')} />}
        {state === 'on' ? null : <Pressable onPress={next} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}><Kamo width={236} /></Pressable>}
      </View>
    </View>
  );
}
