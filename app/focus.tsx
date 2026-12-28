import { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { router } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { BookOpen, Check, ChevronDown, Pause, Play, Square, TimerReset } from 'lucide-react-native';
import { finish, sub, toast } from '@/core/data';
import { more, pause, resume, stop, useLeft } from '@/core/focus';
import { Kamo } from '@/ui/Kamo';
import { Bar, Icon, T, buzz } from '@/ui/kit';
import { Feel } from '@/ui/sheets';
import { F, useTheme } from '@/ui/theme';
import { mmss } from './(tabs)/index';

const Awake = () => { useKeepAwake(); return null; };
export default function Focus() {
  const { f, left } = useLeft(), c = useTheme(), i = useSafeAreaInsets(), back = () => (router.canGoBack() ? router.back() : router.replace('/')), over = !!f && left <= 0;
  useEffect(() => { if (over) buzz.good(); }, [over]);
  useEffect(() => { if (!f) back(); /* nothing on the clock */ }, [f]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!f) return <View style={{ flex: 1, backgroundColor: c.bg }} />;
  const R = 142, W = 9, len = 2 * Math.PI * R, part = Math.min(1, left / f.total), size = 2 * R + W;
  const end = (n?: number) => { const m = stop(); if (n != null && f.d && f.sid) finish(f.d, f.sid, n); else if (m) toast(`${m} min counted`); };
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: i.top, paddingBottom: i.bottom + 26 }}>
      {f.end && !over && Platform.OS !== 'web' ? <Awake /> : null}
      <Bar left={<Icon icon={ChevronDown} label="Hide the timer" tone="plain" onPress={back} />} right={f.topic ? <Icon icon={BookOpen} label="Read about this" tone="plain" onPress={() => router.push({ pathname: '/lesson', params: { t: f.topic, s: f.sub } })} /> : null} />
      <View style={{ alignItems: 'center', paddingHorizontal: 24, marginTop: 6 }}><T k="title" style={{ textAlign: 'center' }}>{sub(f.sub).name}</T><T mute style={{ textAlign: 'center', marginTop: 4 }}>{f.topic}</T></View>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
            <Circle cx={size / 2} cy={size / 2} r={R} stroke={c.line} strokeWidth={W} fill="none" />
            <Circle cx={size / 2} cy={size / 2} r={R} stroke={c.blue} strokeWidth={W} strokeLinecap="round" fill="none" strokeDasharray={`${len}`} strokeDashoffset={len * (1 - part)} />
          </Svg>
          <Kamo pose={f.end && !over ? 'sleep' : 'idle'} width={196} />
          <T accessibilityLiveRegion="none" style={{ fontFamily: F.s, fontSize: 52, lineHeight: 60, letterSpacing: -2, fontVariant: ['tabular-nums'] }}>{mmss(left)}</T>
        </View>
      </View>
      {over && f.sid ? <View style={{ paddingHorizontal: 24, gap: 14 }}><T k="head" style={{ textAlign: 'center' }}>Done. How did it go?</T><Feel onPick={end} /></View> : (
        <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 26 }}>
          <Icon icon={Square} label="Stop" size={58} onPress={() => end()} />
          {over ? <Icon icon={Check} label="Finish" tone="blue" size={86} onPress={() => end()} /> : <Icon icon={f.end ? Pause : Play} label={f.end ? 'Pause' : 'Resume'} tone="blue" size={86} onPress={f.end ? pause : resume} />}
          <Icon icon={TimerReset} label="Add 5 minutes" size={58} onPress={() => { more(5); toast('5 minutes added'); }} />
        </View>
      )}
    </View>
  );
}
