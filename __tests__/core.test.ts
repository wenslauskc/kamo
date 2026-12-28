jest.mock('../core/storage', () => { const m = new Map(); return { disk: { get: (k: string) => m.get(k) ?? null, set: (k: string, v: string) => { m.set(k, v); } } }; });
jest.mock('expo-document-picker', () => ({})); jest.mock('expo-file-system', () => ({})); jest.mock('expo-sharing', () => ({}));
import { READY } from '../core/ready';
import * as K from '../core/data';
import { backupText, mergeBackup } from '../core/backup';
import { draw } from '../core/math';
import { page } from '../core/lesson';
import { bits, blocksOf, easy, plain } from '../core/text';
import { line } from '../core/lines';
import { calc } from '../core/calc';

const at = (h: number, m = 0) => { jest.useFakeTimers({ now: new Date(2027, 0, 11, h, m), doNotFake: ['nextTick', 'setImmediate'] }); };
beforeAll(() => { at(9); K.hydrate(); });

describe('planner', () => {
  test('plans around commitments, sleep and the day off', () => {
    const cost = K.addSub('Costing', { topics: ['Break-even', 'Overheads', 'Marginal costing'] })!; K.addSub('Economics', { conf: 1.5 });
    K.put('lec', { kind: 'fixed', t: 'Lectures', start: 480, end: 780, days: [1, 2, 3, 4, 5], made: 1 });
    K.setLife({ ready: true, off: 0 }); K.replan(); K.commit();
    const P = K.getP(); let n = 0;
    for (const d in P.days) for (const x of P.days[d]) {
      n++;
      const day = K.pday(d).getDay();
      expect(day).not.toBe(0);
      expect(x.start).toBeGreaterThanOrEqual(P.life.wake); expect(x.end).toBeLessThanOrEqual(P.life.sleep);
      if (day > 0 && day < 6) expect(x.end <= 480 || x.start >= 780).toBe(true);
    }
    expect(n).toBeGreaterThan(8);
    const mins = (id: string) => Object.values(P.days).flat().filter((x) => x.sub === id).reduce((a, x) => a + x.end - x.start, 0);
    expect(mins(P.subs[1].id)).toBeGreaterThan(mins(cost));
  });
  test('an exam brings its subject forward and never plans past it', () => {
    const id = K.saveExam(undefined, 'Costing', { date: '2027-01-18', start: 540, dur: 180, parts: [{ n: 'A', marks: 40 }, { n: 'B', marks: 60 }], topics: [{ t: 'Budgets', marks: 20 }] }); K.commit();
    const P = K.getP(), e = P.exams.find((x) => x.id === id)!;
    expect(Object.keys(P.days).filter((d) => P.days[d].some((x) => x.sub === e.sub)).every((d) => d <= '2027-01-18')).toBe(true);
    const k = K.tackle(e);
    expect(k.rows.reduce((a, r) => a + r.m, 0)).toBe(180); expect(k.rows[0].s).toBe(540);
    expect(K.sub(e.sub).topics).toContain('Budgets');
  });
  test('ticking off, missing, a tired day, undo', () => {
    const T = K.dstr(), P = K.getP(), x = K.dayOf(T)[0], b = K.snap();
    K.finish(T, x.id, -1); expect(K.getP().days[T].find((y) => y.id === x.id)!.done).toBe(true);
    K.restore(b); expect(K.getP().days[T].find((y) => y.id === x.id)!.done).toBeFalsy();
    K.change('', () => { K.light(T); K.replan(); });
    expect(K.dayOf(T).length).toBeLessThanOrEqual(1);
    K.restore(b);
    at(23, 30); expect(K.missed().length).toBeGreaterThan(0); K.refit(); expect(K.missed().length).toBe(0); at(9);
    expect(P.subs.length).toBe(2);
  });
  test('quiz answers move weak topics forward', () => {
    const s = K.getP().subs.find((x) => x.name === 'Economics')!, c0 = s.conf;
    K.put(s.id, { ...K.getS().items[s.id], topics: ['Demand', 'Supply', 'Elasticity'] }); K.replan();
    K.record(s.id, [0, 1, 2, 3, 4].map(() => ({ topic: 'Elasticity', ok: false })));
    const list = Object.keys(K.getP().days).sort().flatMap((d) => K.getP().days[d]).filter((x) => x.sub === s.id && !x.done && !x.gone);
    expect(list[0].topic).toBe('Elasticity'); expect(K.sub(s.id).conf).toBeLessThanOrEqual(c0);
  });
  test('survives closing: same data after reading the disk again', () => { const a = JSON.stringify(K.getS().items); K.hydrate(); expect(JSON.stringify(K.getS().items)).toBe(a); });
});
describe('study times the student chose', () => {
  const b0 = { v: '' }, own = (x: any) => { K.saveTime({ id: 'w1', start: 270, end: 390, days: [0, 1, 2, 3, 4, 5, 6], n: 2, subs: [], ...x }); K.replan(); K.commit(); };
  const id = (n: string) => K.getP().subs.find((s) => s.name === n)!.id, T = () => K.dstr(), next = () => K.addD(T(), 1), at2 = (d: string) => K.dayOf(d).map((x) => [x.start, x.end, K.sub(x.sub).name]);
  beforeEach(() => { at(3); b0.v = K.snap(); K.setLife({ times: [], own: false }); K.fresh(); });
  afterEach(() => { K.restore(b0.v); at(9); });
  test('their hours, their subjects, their order, and nothing outside', () => {
    own({ subs: [id('Economics'), id('Costing')] });
    expect(at2(next())).toEqual([[270, 330, 'Economics'], [330, 390, 'Costing']]);
    for (const d in K.getP().days) for (const x of K.dayOf(d)) if (d > T()) { expect(x.start).toBeGreaterThanOrEqual(270); expect(x.end).toBeLessThanOrEqual(390); }
  });
  test('how many is kept, and Kamo fills the ones not named', () => {
    own({ n: 2, subs: [id('Costing')] }); expect(at2(next()).map((x) => x[2])).toEqual(['Costing', 'Economics']);
    own({ n: 1 }); expect(new Set(at2(next()).map((x) => x[2])).size).toBe(1);
  });
  test('ignores wake time and day off, works around lectures, only on chosen days', () => {
    own({ start: 420, end: 540, days: [2], n: 1, subs: [id('Economics')] });
    expect(at2(next())).toEqual([[420, 480, 'Economics']]); expect(at2(K.addD(T(), 2))).toEqual([]);
    own({ start: 240, end: 300, days: [0], n: 1, subs: [id('Economics')] }); expect(at2(K.addD(T(), 6))).toEqual([[240, 300, 'Economics']]);
  });
  test('ticking one off or planning again during the time leaves the rest where it was', () => {
    own({ subs: [id('Economics'), id('Costing')] }); at(5, 20);
    K.finish(T(), K.dayOf(T())[0].id, 0); K.replan(); at(5, 40); K.replan();
    expect(at2(T())).toEqual([[270, 330, 'Economics'], [330, 390, 'Costing']]);
    at(3); const x = K.dayOf(next())[0]; K.saveDay(next(), K.getP().days[next()].map((y) => (y.id === x.id ? { ...y, start: 1100, end: 1160, lock: true } : y))); K.replan();
    expect(at2(next())).toEqual([[330, 390, 'Costing'], [1100, 1160, 'Economics']]);
  });
  test('set up in the middle of the time, a tired day, no times, and back to Kamo', () => {
    at(5); own({ subs: [id('Economics'), id('Costing')] }); expect(at2(T())).toEqual([[300, 345, 'Economics'], [345, 390, 'Costing']]);
    at(3); K.light(next()); K.replan(); expect(at2(next())).toEqual([[270, 295, 'Economics']]);
    K.setLife({ times: [] }); K.replan(); expect(at2(next())).toEqual([]);
    K.setLife({ own: false }); K.replan(); expect(K.dayOf(K.addD(T(), 2)).length).toBeGreaterThan(0);
  });
  test('a long time becomes several sessions, two times on one day never overlap, and the preview says the same', () => {
    own({ start: 240, end: 480, days: [6], n: 1, subs: [id('Economics')] }); K.saveTime({ id: 'w2', start: 420, end: 540, days: [6], n: 1, subs: [id('Costing')] }); K.replan();
    const l = at2(K.addD(T(), 5)) as [number, number, string][]; expect(l.length).toBe(4); l.reduce((a, x) => { expect(x[0]).toBeGreaterThanOrEqual(a[1]); return x; });
    expect(K.preview({ id: 'z', start: 240, end: 480, days: [6], n: 1, subs: [id('Economics')] }).rows).toMatchObject([{ a: 240, b: 480, name: 'Economics' }]);
    expect(K.preview({ id: 'z', start: 420, end: 540, days: [1], n: 2, subs: [] })).toMatchObject({ hit: ['Lectures'], rows: [{ a: 420, b: 450 }, { a: 450, b: 480 }] });
  });
});
describe('backup', () => {
  test('goes out and comes back, and refuses other files', () => {
    K.put('l1', { kind: 'lesson', t: 'Demand', md: 'Price up, demand down.\n## Remember\n- It slopes down', made: 1 });
    const t = backupText(), b = JSON.parse(t);
    expect(b.kamo).toBe(1); expect(b.items.l1.steps.length).toBe(2);
    expect(mergeBackup(t)).toBe(0);
    b.items.zz = { kind: 'subj', name: 'Law', conf: 3, u: 9e15, made: 2 };
    expect(mergeBackup(JSON.stringify(b))).toBe(1); expect(K.getP().subs.some((s) => s.name === 'Law')).toBe(true);
    expect(() => mergeBackup('{"a":1}')).toThrow(); expect(() => mergeBackup('no')).toThrow();
  });
});
describe('text and maths', () => {
  test('every formula in the ready lessons can be drawn', () => {
    let n = 0;
    for (const l of Object.values(READY) as any[]) for (const b of blocksOf(page(l)) as any[]) {
      if (b.k === 'math') { n++; expect(draw(b.t, true)).not.toBeNull(); }
      for (const x of b.bits || []) if (x.math) { n++; expect(easy(x.t) || draw(x.t)).toBeTruthy(); }
      expect(JSON.stringify(b)).not.toMatch(/undefined/);
    }
    expect(n).toBeGreaterThan(10);
  });
  test('no raw LaTeX reaches the reader', () => {
    expect(plain('\\frac{Cost - Salvage}{5}')).toBe('(Cost - Salvage) / (5)');
    expect(plain('6CO_2 \\rightarrow C_6H_{12}O_6')).toBe('6CO₂ → C₆H₁₂O₆');
    expect(draw('\\bad{')).toBeNull();
    expect(bits('costs $5 and $6').map((b) => b.t).join('')).toBe('costs $5 and $6');
    expect(blocksOf('Then \\[ x = \\frac{1}').at(-1)!.k).toBe('wait');
    expect(blocksOf('\\[\\text{Annual depreciation}=\\frac{C-S}{n}\\]')[0].k).toBe('math');
  });
  test('graph formulas are read, never run', () => { expect(calc('a*x^2+1')({ a: 2, x: 3 })).toBe(19); expect(calc('fetch(1)')({})).toBeNaN(); });
});

describe('early mornings and what Kamo says', () => {
  test('early morning study lands before breakfast', () => {
    at(9); K.addSub('Statistics', { topics: ['Sampling'] });
    K.setLife({ ready: true, best: 'early morning', wake: 285, len: 45, max: 45 }); K.replan(); K.commit();
    const P = K.getP(), all = Object.keys(P.days).filter((d) => d > K.dstr()).flatMap((d) => P.days[d]);
    expect(all.length).toBeGreaterThan(5);
    for (const x of all) { expect(x.start).toBeGreaterThanOrEqual(300); expect(x.end).toBeLessThanOrEqual(450); }
  });
  test('lines never repeat back to back and never carry gaps', () => {
    let last = '';
    for (const h of [5, 12, 22]) { at(h); for (let i = 0; i < 60; i++) { const l = line(i); expect(l).not.toBe(last); expect(l).not.toMatch(/undefined|NaN/); last = l; } }
  });
});
test('greets by name, and without one', () => {
  at(8); K.setProfile({ name: '  ' }); expect(K.greeting()).toBe('Good morning');
  K.setProfile({ name: 'Tariro' }); expect(K.greeting()).toBe('Good morning, Tariro');
  at(19); expect(K.greeting()).toBe('Good evening, Tariro');
});

describe('backgrounds', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '../ui/theme.ts'), 'utf8') as string;
  const lum = (h: string) => { const v = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const con = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const [walls, day, night] = [src.split('const DAY')[0], src.split('const DAY')[1].split('const NIGHT')[0], src.split('const NIGHT')[1].split('export function')[0]];
  const tone = (t: string, k: string) => { const r = t.match(new RegExp(`\\n  ${k}: \\{(.*)\\}`))?.[1]; return r ? Object.fromEntries([...r.matchAll(/(\w+): '(#\w{6})'/g)].map((m) => [m[1], m[2]])) : null; };
  test.each([...walls.matchAll(/\n  (\w+): \['\w+', '(#\w{6})', '(#\w{6})'(, 'dark')?/g)].map((m) => [m[1], m[2], m[3], !!m[4]] as const))('%s is easy to read, by day and by night', (k, a, b, dark) => {
    const d = tone(day, k), n = tone(night, k)!;
    expect(!d).toBe(dark);
    for (const [t, bg, on] of [[d, a, '#ffffff'], [n, b, '#10131c']] as const) if (t) for (const [x, y] of [[t.ink, bg], [t.mute, bg], [t.mute, t.sheet], [t.blue, bg], [t.blue, on]]) expect(con(x, y)).toBeGreaterThanOrEqual(4.5);
  });
});
