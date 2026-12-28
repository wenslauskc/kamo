import { useEffect, useRef, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions, type StyleProp, type TextInputProps, type TextProps, type ViewStyle } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown, FadeOut, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { usePathname } from 'expo-router';
import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as Haptics from 'expo-haptics';
import { CalendarDays, Check, Clock, Undo2, X, type LucideIcon } from 'lucide-react-native';
import { dstr, hm, pday, toast, useToast, when } from '@/core/data';
import { mins } from '@/core/plan';
import { F, useTheme } from './theme';

export const buzz = {
  tick: () => { Haptics.selectionAsync().catch(() => {}); },
  tap: () => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); },
  good: () => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}); },
  bad: () => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {}); },
};

type Kind = 'hero' | 'title' | 'head' | 'body' | 'row' | 'small';
const TYPE: Record<Kind, any> = {
  hero: { fontFamily: F.s, fontSize: 38, lineHeight: 42, letterSpacing: -1.3 },
  title: { fontFamily: F.s, fontSize: 30, lineHeight: 35, letterSpacing: -0.9 },
  head: { fontFamily: F.s, fontSize: 19, lineHeight: 25, letterSpacing: -0.3 },
  body: { fontFamily: F.r, fontSize: 17, lineHeight: 26 },
  row: { fontFamily: F.m, fontSize: 17, lineHeight: 23 },
  small: { fontFamily: F.r, fontSize: 15, lineHeight: 21 },
};
export function T({ k = 'body', mute, style, ...p }: TextProps & { k?: Kind; mute?: boolean }) {
  const c = useTheme();
  return <Text maxFontSizeMultiplier={1.35} {...(k === 'hero' || k === 'title' ? { accessibilityRole: 'header' as const } : {})} {...p} style={[TYPE[k], { color: mute || k === 'small' ? c.mute : c.ink }, style]} />;
}

/** Everything you can tap gives a little and ticks. */
export function Press({ children, onPress, onLongPress, style, label, disabled, scale = 0.96, role = 'button', selected }: { children: ReactNode; onPress?: () => void; onLongPress?: () => void; style?: StyleProp<ViewStyle>; label?: string; disabled?: boolean; scale?: number; role?: any; selected?: boolean }) {
  const s = useSharedValue(1), a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <Animated.View style={[a, disabled && { opacity: 0.35 }]}>
      <Pressable accessibilityRole={role} accessibilityLabel={label} accessibilityState={{ disabled: !!disabled, selected }} disabled={disabled} onLongPress={onLongPress} style={style}
        onPressIn={() => { s.value = withSpring(scale, { damping: 18, stiffness: 420, mass: 0.6 }); }} onPressOut={() => { s.value = withSpring(1, { damping: 14, stiffness: 380, mass: 0.6 }); }}
        onPress={() => { buzz.tick(); onPress?.(); }}>{children}</Pressable>
    </Animated.View>
  );
}
/** A button that is only an icon. Hold it and Kamo says what it does. */
export function Icon({ icon: I, label, onPress, tone = 'soft', size = 48, disabled, on }: { icon: LucideIcon; label: string; onPress?: () => void; tone?: 'solid' | 'blue' | 'soft' | 'plain'; size?: number; disabled?: boolean; on?: boolean }) {
  const c = useTheme(), t = on ? 'solid' : tone, bg = t === 'solid' ? c.ink : t === 'blue' ? c.blue : t === 'soft' ? c.field : 'transparent', fg = t === 'solid' ? (c.dark ? '#10131c' : '#fff') : t === 'blue' ? c.on : c.ink;
  return (
    <Press label={label} disabled={disabled} selected={on} scale={0.9} onPress={onPress} onLongPress={() => toast(label)} style={{ width: size, height: size, borderRadius: size, alignItems: 'center', justifyContent: 'center', backgroundColor: bg }}>
      <I size={Math.round(size * (size > 60 ? 0.4 : 0.46))} color={fg} strokeWidth={2.1} {...(size > 60 && /start|resume/i.test(label) ? { fill: fg } : {})} />
    </Press>
  );
}
/** For the few actions an icon cannot say alone. */
export function Btn({ icon: I, label, onPress, tone = 'solid', busy, disabled }: { icon?: LucideIcon; label: string; onPress?: () => void; tone?: 'solid' | 'soft'; busy?: boolean; disabled?: boolean }) {
  const c = useTheme(), fg = tone === 'solid' ? (c.dark ? '#10131c' : '#fff') : c.ink;
  return (
    <Press label={label} disabled={disabled} onPress={busy ? undefined : onPress} style={{ height: 54, borderRadius: 27, paddingHorizontal: 24, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: tone === 'solid' ? c.ink : c.field }}>
      {busy ? <Dots color={fg} /> : <>{I ? <I size={20} color={fg} strokeWidth={2.2} /> : null}<T k="row" style={{ color: fg, fontFamily: F.s }}>{label}</T></>}
    </Press>
  );
}
function Dot({ d, color, size }: { d: number; color: string; size: number }) {
  const v = useSharedValue(0), a = useAnimatedStyle(() => ({ opacity: 0.35 + v.value * 0.65, transform: [{ translateY: -v.value * size * 0.6 }] }));
  useEffect(() => { v.value = withDelay(d, withRepeat(withSequence(withTiming(1, { duration: 320, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 320 }), withTiming(0, { duration: 320 })), -1)); }, [d, v]);
  return <Animated.View style={[{ width: size, height: size, borderRadius: size, backgroundColor: color }, a]} />;
}
export function Dots({ color, size = 7 }: { color?: string; size?: number }) {
  const c = useTheme();
  return <View accessibilityRole="progressbar" accessibilityLabel="Working" style={{ flexDirection: 'row', gap: size * 0.8, paddingVertical: size }}>{[0, 160, 320].map((d) => <Dot key={d} d={d} color={color || c.ink} size={size} />)}</View>;
}

/** One line in a list. Lists are plain: no boxes, just space and a hairline. */
export function Row({ title, note, left, right, onPress, faded, struck, last, label }: { title: string; note?: string; left?: ReactNode; right?: ReactNode; onPress?: () => void; faded?: boolean; struck?: boolean; last?: boolean; label?: string }) {
  const c = useTheme();
  const body = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 62, paddingVertical: 11 }}>
      {left}
      <View style={{ flex: 1, opacity: faded ? 0.6 : 1 }}>
        <T k="row" style={struck ? { textDecorationLine: 'line-through' } : null}>{title}</T>
        {note ? <T k="small">{note}</T> : null}
      </View>
    </View>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth, borderColor: c.line }}>
      <View style={{ flex: 1 }}>{onPress ? <Press scale={0.985} label={label || [title, note].filter(Boolean).join(', ')} onPress={onPress}>{body}</Press> : body}</View>
      {right}
    </View>
  );
}
export const Swatch = ({ color, size = 12 }: { color?: string; size?: number }) => { const c = useTheme(); return <View style={{ width: size, height: size, borderRadius: size * 0.36, backgroundColor: color || c.free }} />; };

/** A screen that scrolls, with room for the dock. */
export function Page({ children, dock, head }: { children: ReactNode; dock?: boolean; head?: ReactNode }) {
  const c = useTheme(), i = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: i.top }}>
      {head}
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 22, paddingBottom: i.bottom + (dock ? 118 : 40), maxWidth: 640, width: '100%', alignSelf: 'center' }}>{children}</ScrollView>
    </View>
  );
}
export const Bar = ({ left, right }: { left?: ReactNode; right?: ReactNode }) => <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 56, paddingHorizontal: 16 }}><View style={{ flexDirection: 'row', gap: 8 }}>{left}</View><View style={{ flexDirection: 'row', gap: 8 }}>{right}</View></View>;

/* ---- fields ---- */
export function Field({ label, style, ...p }: TextInputProps & { label?: string }) {
  const c = useTheme(), [on, setOn] = useState(false);
  return (
    <View style={{ gap: 7, flex: p.multiline ? undefined : 1 }}>
      {label ? <T k="small" style={{ fontFamily: F.m }}>{label}</T> : null}
      <TextInput accessibilityLabel={label || p.placeholder} placeholderTextColor={c.mute} maxFontSizeMultiplier={1.35} {...p} onFocus={(e) => { setOn(true); p.onFocus?.(e); }} onBlur={(e) => { setOn(false); p.onBlur?.(e); }}
        style={[{ minHeight: 54, borderRadius: 16, borderWidth: 1.5, borderColor: on ? c.ink : 'transparent', backgroundColor: c.field, color: c.ink, paddingHorizontal: 16, paddingVertical: 12, fontFamily: F.r, fontSize: 17 }, p.multiline && { minHeight: 96, textAlignVertical: 'top' }, Platform.OS === 'web' && ({ outlineStyle: 'none' } as any), style]} />
    </View>
  );
}
function Pick({ label, text, icon: I, mode, value, onChange, min }: { label: string; text: string; icon: LucideIcon; mode: 'date' | 'time'; value: Date; onChange: (d: Date) => void; min?: Date }) {
  const c = useTheme(), [open, setOpen] = useState(false);
  return (
    <View style={{ gap: 7, flex: 1 }}>
      <T k="small" style={{ fontFamily: F.m }}>{label}</T>
      <Press label={`${label}, ${text}`} onPress={() => setOpen(true)} style={{ height: 54, borderRadius: 16, backgroundColor: c.field, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 }}>
        <T k="row" numberOfLines={1} style={{ flexShrink: 1 }}>{text}</T><I size={18} color={c.mute} />
      </Press>
      {open ? <DateTimePicker value={value} mode={mode} is24Hour minimumDate={min} display={Platform.OS === 'ios' ? 'spinner' : 'default'} onChange={(e: any, d?: Date) => { if (Platform.OS !== 'ios') setOpen(false); if (e.type === 'set' && d) onChange(d); }} /> : null}
    </View>
  );
}
export function TimeField({ label, value, onChange }: { label: string; value: number; onChange: (m: number) => void }) {
  const d = new Date(2020, 0, 1, Math.floor((value % 1440) / 60), value % 60);
  if (Platform.OS === 'web') return <Field label={label} defaultValue={hm(value)} onChangeText={(v) => { const m = mins(v); if (m != null) onChange(m); }} />;
  return <Pick label={label} text={hm(value)} icon={Clock} mode="time" value={d} onChange={(x) => onChange(x.getHours() * 60 + x.getMinutes())} />;
}
export function DateField({ label, value, onChange, empty = 'Choose' }: { label: string; value: string; onChange: (d: string) => void; empty?: string }) {
  if (Platform.OS === 'web') return <Field label={label} defaultValue={value} placeholder={empty} onChangeText={(v) => { if (/^\d{4}-\d\d-\d\d$/.test(v)) onChange(v); }} />;
  return <Pick label={label} text={value ? (value <= dstr(new Date(Date.now() + 864e5)) ? when(value) : pday(value).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })) : empty} icon={CalendarDays} mode="date" min={pday(dstr())} value={value ? pday(value) : new Date()} onChange={(x) => onChange(dstr(x))} />;
}
/** Choices side by side; the picked one is dark. */
export function Choice<V extends string | number>({ label, options, value, onChange }: { label?: string; options: [V, string][]; value: V | V[]; onChange: (v: V) => void }) {
  const c = useTheme(), has = (v: V) => (Array.isArray(value) ? value.includes(v) : value === v);
  return (
    <View style={{ gap: 9 }}>
      {label ? <T k="small" style={{ fontFamily: F.m }}>{label}</T> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: options.length > 3 ? 6 : 8 }}>
        {options.map(([v, t]) => <Press key={String(v)} selected={has(v)} label={t} onPress={() => onChange(v)} style={{ height: 44, minWidth: 44, paddingHorizontal: options.length > 3 ? 13 : 17, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: has(v) ? c.ink : c.field }}><T k="row" style={{ fontSize: 16, color: has(v) ? (c.dark ? '#10131c' : '#fff') : c.ink }}>{t}</T></Press>)}
      </View>
    </View>
  );
}

/* ---- a sheet from the bottom: cross to leave, tick to save ---- */
export function Sheet({ open, onClose, title, note, onSave, saveLabel = 'Save', extra, children }: { open: boolean; onClose: () => void; title: string; note?: string; onSave?: () => void; saveLabel?: string; extra?: ReactNode; children?: ReactNode }) {
  const { height } = useWindowDimensions(), i = useSafeAreaInsets(), c = useTheme();
  const [up, setUp] = useState(open), y = useSharedValue(height), dim = useSharedValue(0);
  useEffect(() => {
    if (open) { setUp(true); y.value = height; y.value = withSpring(0, { damping: 28, stiffness: 280, mass: 0.9 }); dim.value = withTiming(1, { duration: 200 }); }
    else if (up) { dim.value = withTiming(0, { duration: 160 }); y.value = withTiming(height, { duration: 200, easing: Easing.in(Easing.cubic) }, (ok) => { if (ok) runOnJS(setUp)(false); }); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const pan = usePanGesture({
    activeOffsetY: [-8, 8],
    onUpdate: (e) => { 'worklet'; y.value = Math.max(0, e.translationY); },
    onDeactivate: (e) => { 'worklet'; if (e.translationY > 110 || e.velocityY > 900) runOnJS(onClose)(); else y.value = withSpring(0, { damping: 28, stiffness: 280 }); },
  });
  const a = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] })), b = useAnimatedStyle(() => ({ opacity: dim.value }));
  if (!up) return null;
  return (
    <Modal visible transparent animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(8,11,20,0.42)' }, b]}><Pressable accessibilityLabel="Close" style={{ flex: 1 }} onPress={onClose} /></Animated.View>
        <KeyboardAvoidingView behavior="padding" style={{ flex: 1, justifyContent: 'flex-end' }} pointerEvents="box-none">
          <Animated.View style={[{ backgroundColor: c.dark ? c.sheet : c.bg, borderTopLeftRadius: 30, borderTopRightRadius: 30, maxHeight: height - i.top - 20, paddingBottom: Math.max(i.bottom, 18), width: '100%', maxWidth: 640, alignSelf: 'center' }, a]}>
            <GestureDetector gesture={pan}>
              <View style={{ paddingHorizontal: 18, paddingTop: 10, paddingBottom: 6 }}>
                <View style={{ alignSelf: 'center', width: 38, height: 4, borderRadius: 4, backgroundColor: c.line, marginBottom: 12 }} />
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={{ flex: 1, paddingLeft: 4 }}><T k="title" style={{ fontSize: 25, lineHeight: 30 }}>{title}</T>{note ? <T k="small" style={{ marginTop: 2 }}>{note}</T> : null}</View>
                  {extra}<Icon icon={X} label="Close" onPress={onClose} size={46} />{onSave ? <Icon icon={Check} label={saveLabel} tone="solid" onPress={onSave} size={46} /> : null}
                </View>
              </View>
            </GestureDetector>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 10, paddingBottom: 10, gap: 18 }}>{children}</ScrollView>
            <Toasts inSheet />
          </Animated.View>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}

/** A short message, with a way back when something changed. */
export function Toasts({ inSheet }: { inSheet?: boolean }) {
  const at = usePathname(), { text, undo, n } = useToast(), c = useTheme(), i = useSafeAreaInsets(), [seen, setSeen] = useState(inSheet ? n : 0), t = useRef<any>(null), enter = useEnter(FadeInDown.duration(220)), exit = useEnter(FadeOut.duration(150));
  useEffect(() => { clearTimeout(t.current); if (n > seen) t.current = setTimeout(() => setSeen(n), undo ? 6000 : 3200); return () => clearTimeout(t.current); }, [n, seen, undo]);
  if (!text || n <= seen) return null;
  return (
    <Animated.View key={n} entering={enter} exiting={exit} pointerEvents="box-none" style={inSheet ? { alignItems: 'center', paddingTop: 6 } : { position: 'absolute', left: 16, right: 16, bottom: i.bottom + (at === '/ask' ? 168 : /^\/(plan|learn)?$/.test(at) ? 100 : 30), alignItems: 'center' }}>
      <View accessibilityLiveRegion="polite" style={{ backgroundColor: c.ink, borderRadius: 26, minHeight: 50, paddingLeft: 20, paddingRight: undo ? 6 : 20, flexDirection: 'row', alignItems: 'center', gap: 10, maxWidth: 460 }}>
        <T k="row" style={{ color: c.dark ? '#10131c' : '#fff', fontSize: 16, flexShrink: 1, paddingVertical: 10 }}>{text}</T>
        {undo ? <Pressable accessibilityRole="button" accessibilityLabel="Undo" onPress={() => { buzz.tap(); undo(); setSeen(n); }} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Undo2 size={21} color={c.dark ? '#10131c' : '#fff'} /></Pressable> : null}
      </View>
    </Animated.View>
  );
}
export { FadeIn, Animated };
/** Entry animations never finish when the phone's animations are off, which would leave the content invisible. */
export const useEnter = <A,>(a: A): A | undefined => (useReducedMotion() ? undefined : a);
