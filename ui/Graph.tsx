import { useMemo, useState } from 'react';
import { PanResponder, View } from 'react-native';
import Svg, { Circle, Line as L, Path, Text as St } from 'react-native-svg';
import { calc, nice, ticks } from '@/core/calc';
import { words } from '@/core/text';
import { T, buzz } from './kit';
import { F, useTheme } from './theme';

function Slider({ label, min, max, step, value, onChange, width }: { label: string; min: number; max: number; step: number; value: number; onChange: (v: number) => void; width: number }) {
  const c = useTheme(), K = 28, span = Math.max(1, width - K);
  const to = (x: number) => { const v = Math.min(max, Math.max(min, min + Math.round((((x - K / 2) / span) * (max - min)) / step) * step)); return +v.toFixed(6); };
  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true, onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (e) => { buzz.tick(); onChange(to(e.nativeEvent.locationX)); }, onPanResponderMove: (e) => onChange(to(e.nativeEvent.locationX)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [width, min, max, step]);
  const x = ((value - min) / (max - min)) * span;
  return (
    <View style={{ gap: 2 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T k="small">{label}</T><T k="small" style={{ fontFamily: F.s, color: c.ink }}>{nice(value)}</T></View>
      <View {...pan.panHandlers} accessible accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ min, max, now: value }} accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => onChange(Math.min(max, Math.max(min, value + (e.nativeEvent.actionName === 'increment' ? 1 : -1) * Math.max(step, (max - min) / 10))))} style={{ height: 44, justifyContent: 'center' }}>
        <View pointerEvents="none" style={{ height: 5, borderRadius: 5, marginHorizontal: K / 2, backgroundColor: c.line }}><View style={{ height: 5, borderRadius: 5, width: x, backgroundColor: c.blue }} /></View>
        <View pointerEvents="none" style={{ position: 'absolute', left: x, width: K, height: K, borderRadius: K, backgroundColor: c.blue, borderWidth: 5, borderColor: c.dark ? c.sheet : '#fff' }} />
      </View>
    </View>
  );
}
/** A curve you can bend. Formulas are read by a small calculator, never run as code. */
export function Graph({ g, width }: { g: any; width: number }) {
  const c = useTheme();
  const m = useMemo(() => {
    try {
      const f = calc(g.expr), x0 = +g.x[0], x1 = +g.x[1], P = (g.params || []).filter((p: any) => p?.name && +p.max > +p.min && isFinite(+p.value)).slice(0, 3);
      if (!(x1 > x0)) return null;
      const xs = Array.from({ length: 121 }, (_, i) => x0 + ((x1 - x0) * i) / 120), v0 = Object.fromEntries(P.map((p: any) => [p.name, +p.value])), all: number[] = [];
      for (const p of [null, ...P]) for (const e of p ? [p.min, p.max] : [0]) for (const x of xs) { const y = f({ ...v0, ...(p ? { [p.name]: +e } : {}), x }); if (isFinite(y)) all.push(y); }
      all.sort((a, b) => a - b);
      if (!all.length) return null;
      let lo = Math.min(0, all[Math.floor(all.length * 0.02)]), hi = Math.max(0, all[Math.ceil(all.length * 0.98) - 1]);
      if (hi - lo < 1e-9) hi = lo + 1;
      return { f, x0, x1, xs, P, v0, lo, hi: hi + (hi - lo) * 0.06 };
    } catch { return null; }
  }, [g]);
  const [v, setV] = useState<any>(m?.v0 || {});
  if (!m || !width) return null;
  const W = width, H = 230, l = 46, b = 28, X = (x: number) => l + ((x - m.x0) / (m.x1 - m.x0)) * (W - l - 10), Y = (y: number) => H - b - ((y - m.lo) / (m.hi - m.lo)) * (H - b - 14);
  const path = (vals: any) => { let d = '', on = false; for (const x of m.xs) { const y = m.f({ ...vals, x }); if (!isFinite(y) || y > m.hi + (m.hi - m.lo) || y < m.lo - (m.hi - m.lo)) { on = false; continue; } d += (on ? 'L' : 'M') + X(x).toFixed(1) + ' ' + Y(y).toFixed(1); on = true; } return d; };
  const mx = m.x0 + (m.x1 - m.x0) * 0.6, my = m.f({ ...v, x: mx }), moved = m.P.some((p: any) => v[p.name] !== m.v0[p.name]);
  return (
    <View style={{ gap: 8, marginVertical: 8 }}>
      {g.title ? <T k="row" style={{ fontFamily: F.s }}>{words(g.title)}</T> : null}
      <T k="small">{words(g.ylabel || 'y')}{isFinite(my) ? ` is ${nice(my)} when ${words(g.xlabel || 'x').toLowerCase()} is ${nice(mx)}` : ''}</T>
      <View accessible accessibilityRole="image" accessibilityLabel={`Graph of ${words(g.ylabel || 'y')} against ${words(g.xlabel || 'x')}`}>
        <Svg width={W} height={H}>
          {ticks(m.lo, m.hi, 4).map((t) => <L key={'l' + t} x1={l} x2={W - 10} y1={Y(t)} y2={Y(t)} stroke={c.line} strokeWidth={1} />)}
          {ticks(m.lo, m.hi, 4).map((t) => <St key={'y' + t} x={l - 8} y={Y(t) + 4} fontSize={12} fontFamily={F.r} fill={c.mute} textAnchor="end">{nice(t)}</St>)}
          {ticks(m.x0, m.x1, 5).map((t) => <St key={'x' + t} x={X(t)} y={H - 8} fontSize={12} fontFamily={F.r} fill={c.mute} textAnchor="middle">{nice(t)}</St>)}
          {moved ? <Path d={path(m.v0)} stroke={c.free} strokeWidth={2} strokeDasharray="5 6" fill="none" /> : null}
          <Path d={path(v)} stroke={c.blue} strokeWidth={3.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          {isFinite(my) && my >= m.lo && my <= m.hi ? <Circle cx={X(mx)} cy={Y(my)} r={7} fill={c.blue} stroke={c.dark ? c.bg : '#fff'} strokeWidth={3} /> : null}
        </Svg>
      </View>
      {m.P.map((p: any) => <Slider key={p.name} label={words(p.label || p.name)} min={+p.min} max={+p.max} step={+p.step || (+p.max - +p.min) / 100} value={v[p.name]} width={W} onChange={(n) => setV((o: any) => ({ ...o, [p.name]: n }))} />)}
    </View>
  );
}
