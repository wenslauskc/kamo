import { memo, useMemo, useState } from 'react';
import { PixelRatio, ScrollView, Text, View, type LayoutChangeEvent } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { draw } from '@/core/math';
import { blocksOf, easy, plain, type Bit } from '@/core/text';
import { Dots, T } from './kit';
import { Graph } from './Graph';
import { F, useTheme } from './theme';

function Formula({ t, size, display, max }: { t: string; size: number; display?: boolean; max?: number }) {
  const c = useTheme(), d = useMemo(() => draw(t, display), [t, display]);
  if (!d) return <T style={{ fontSize: size }}>{plain(t)}</T>;
  // A wide formula shrinks to fit; past half size it scrolls instead.
  const fit = max ? Math.max(0.55, Math.min(1, max / (d.w * size))) : 1, w = d.w * size * fit, h = d.h * size * fit;
  return <View accessible accessibilityLabel={plain(t)} style={{ width: w, height: h }}><SvgXml xml={d.xml} width={w} height={h} color={c.ink} /></View>;
}
function face(b: Bit) { return b.b ? { fontFamily: F.b } : b.i ? { fontStyle: 'italic' as const } : null; }

/** A paragraph. Lines with real formulas are laid out word by word so tall fractions get the room they need. */
function Line({ bits, size = 17, lead = 26, color, font }: { bits: Bit[]; size?: number; lead?: number; color?: string; font?: string }) {
  const c = useTheme(), k = Math.min(1.35, PixelRatio.getFontScale()), base = { fontSize: size, lineHeight: lead, color: color || c.ink, fontFamily: font || F.r };
  if (!bits.some((b) => b.math && !easy(b.t)))
    return <T style={base}>{bits.map((b, i) => (b.math ? <Text key={i} style={[/[a-z]/i.test(b.t) && { fontStyle: 'italic' }, face(b)]}>{plain(b.t)}</Text> : b.code ? <Text key={i} style={{ fontFamily: 'monospace', fontSize: size - 1.5, color: c.blue }}>{b.t}</Text> : <Text key={i} style={face(b)}>{b.t}</Text>))}</T>;
  const o: any[] = [];
  bits.forEach((b, i) => {
    if (b.math && !easy(b.t)) o.push(<View key={i} style={{ paddingVertical: 3 }}><Formula t={b.t} size={size * k} /></View>);
    else (b.math ? plain(b.t) : b.t).split(/(?<=\s)/).forEach((w, j) => o.push(<T key={i + '-' + j} style={[base, face(b), b.math && { fontStyle: 'italic' }]}>{w}</T>));
  });
  return <View accessible accessibilityLabel={bits.map((b) => (b.math ? plain(b.t) : b.t)).join('')} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' }}>{o}</View>;
}
export const Inline = memo(function Inline({ children, size, lead, color, font }: { children: string; size?: number; lead?: number; color?: string; font?: string }) {
  const b = useMemo(() => blocksOf(children), [children]), k = Math.min(1.35, PixelRatio.getFontScale());
  return <View style={{ gap: 6 }}>{b.map((x: any, i) => (x.k === 'math' ? <Formula key={i} t={x.t} size={(size || 17) * 1.1 * k} display /> : x.bits ? <Line key={i} bits={x.bits} size={size} lead={lead} color={color} font={font} /> : null))}</View>;
});

export const Md = memo(function Md({ children, busy }: { children: string; busy?: boolean }) {
  const c = useTheme(), list = useMemo(() => blocksOf(children), [children]), [w, setW] = useState(0), k = Math.min(1.35, PixelRatio.getFontScale());
  return (
    <View onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)} style={{ gap: 13 }}>
      {list.map((b, i) => {
        if (b.k === 'h') return <View key={i} style={{ marginTop: i ? 14 : 0 }}><Line bits={b.bits!} size={21} lead={27} font={F.s} /></View>;
        if (b.k === 'li') return <View key={i} style={{ flexDirection: 'row', gap: 12, marginTop: -4 }}><T style={{ width: b.n ? 22 : 12, color: c.blue, fontFamily: F.b }}>{b.n || '•'}</T><View style={{ flex: 1 }}><Line bits={b.bits} /></View></View>;
        if (b.k === 'math') return <ScrollView key={i} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 8, minWidth: w }}>{w ? <Formula t={b.t!} size={20 * k} display max={w} /> : null}</ScrollView>;
        if (b.k === 'code') return <ScrollView key={i} horizontal style={{ backgroundColor: c.field, borderRadius: 14 }} contentContainerStyle={{ padding: 14 }}><Text style={{ fontFamily: 'monospace', fontSize: 14, lineHeight: 21, color: c.ink }}>{b.t}</Text></ScrollView>;
        if (b.k === 'table') return (
          <ScrollView key={i} horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ minWidth: w }}>{b.rows.map((r, j) => <View key={j} style={{ flexDirection: 'row', borderBottomWidth: 1, borderColor: c.line }}>{r.map((x, n) => <View key={n} style={{ width: Math.max(104, w / r.length), paddingVertical: 9, paddingRight: 12 }}><Line bits={x} size={15.5} lead={22} font={j ? F.r : F.s} /></View>)}</View>)}</View>
          </ScrollView>
        );
        if (b.k === 'graph') return <Graph key={i} g={b.g} width={w} />;
        if (b.k === 'wait') return <Dots key={i} color={c.mute} />;
        if (b.k === 'quote') return <T key={i} mute style={{ fontStyle: 'italic' }}>{b.bits!.map((x) => (x.math ? plain(x.t) : x.t)).join('')}</T>;
        return <Line key={i} bits={(b as any).bits} />;
      })}
      {busy ? <Dots color={c.mute} /> : null}
    </View>
  );
});
