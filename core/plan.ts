// @ts-nocheck
// Kamo's planner: finds the free gaps in a day and spreads subjects and topics over them.
// The same rules as the website, so a plan moves between the two unchanged.
const dstr = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const pday = (s) => {
  const [a, b, c] = s.split('-').map(Number);
  return new Date(a, b - 1, c);
};
const addD = (s, n) => {
  const d = pday(s);
  d.setDate(d.getDate() + n);
  return dstr(d);
};
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const low = (t) => String(t).trim().toLowerCase();
const mins = (t) => {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(t));
  return m && +m[1] < 25 && +m[2] < 60 ? +m[1] * 60 + +m[2] : null;
};
const hm = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(Math.round(m) % 60).padStart(2, '0')}`;
const dur = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`);
const SC = ['#2148c7', '#c23c1c', '#b97a08', '#a32658', '#14748a', '#6446c4', '#85502b', '#55606e'];
const PEAK = { 'early morning': [240, 450], morning: [360, 720], afternoon: [720, 1020], evening: [1020, 1260], night: [1200, 1440] };
const HOR = 14;
/* everything that is not study on one date, as [start, end, item] */
function busy(P, date, wd) {
  const o = [],
    prev = (wd + 6) % 7;
  for (const f of P.fixed) {
    const on = f.date ? f.date === date : f.days?.includes(wd),
      was = f.date ? addD(f.date, 1) === date : f.days?.includes(prev),
      over = f.end <= f.start;
    if (on) o.push([f.start, over ? 1440 : f.end, f]);
    if (was && over && f.end > 0) o.push([0, f.end, f]);
  }
  return o.sort((a, b) => a[0] - b[0]);
}
function awake(L) {
  return [L.wake, L.sleep <= L.wake ? 1440 : Math.min(1440, L.sleep)];
}
function gaps(P, date, wd, from = 0) {
  const L = P.life,
    [w, z] = awake(L);
  let at = Math.max(w + (L.best === 'early morning' ? 15 : 30), from);
  const end = z - 45,
    o = [];
  for (const [a, b] of busy(P, date, wd)) {
    if (a - 10 > at) o.push([at, Math.min(a - 10, end)]);
    at = Math.max(at, b + 15);
  }
  if (end > at) o.push([at, end]);
  return o.filter((g) => g[1] - g[0] >= 20);
}
const fitness = (L, s, len) => {
  const [a, b] = PEAK[L.best] || PEAK.evening,
    m = s + len / 2;
  return m >= a && m <= b ? 100 - Math.abs(m - (a + b) / 2) / 20 : 60 - Math.min(60, (m < a ? a - m : m - b) / 8);
};
const daysTo = (a, b) => Math.round((pday(b) - pday(a)) / 864e5);
function urgency(s, date) {
  if (!s.exam) return 1;
  const d = daysTo(date, s.exam);
  return d < 0 ? 0 : d === 0 ? 0 : d <= 3 ? 4 : d <= 7 ? 3 : d <= 21 ? 2 : d <= 45 ? 1.4 : 1.05;
}
/* ---- study times the student chose ---- */
const cut = (gs, a, b) => gs.flatMap(([x, y]) => (b <= x || a >= y ? [[x, y]] : [[x, a], [b, y]])).filter((g) => g[1] - g[0] >= 5);
/* share the free part of a study time evenly between n subjects, in order: [start, end, which] */
function share(free, n) {
  const all = free.reduce((a, g) => a + g[1] - g[0], 0);
  n = Math.max(1, Math.min(n, Math.floor(all / 15)));
  const each = Math.floor(all / n / 5) * 5,
    gs = free.map((g) => [...g]),
    o = [];
  for (let i = 0; i < n; i++) {
    let need = i === n - 1 ? Infinity : each;
    while (need > 0 && gs.length) {
      const g = gs[0],
        q = Math.min(need, g[1] - g[0]);
      o.push([g[0], g[0] + q, i]);
      g[0] += q;
      need -= q;
      if (g[1] - g[0] < 5) gs.shift();
    }
  }
  /* a long stretch on one subject becomes a few sessions, so it covers more than one topic */
  return o.flatMap(([a, b, i]) => {
    const k = Math.ceil((b - a) / 90),
      z = Math.floor((b - a) / k / 5) * 5;
    return Array.from({ length: k }, (_, j) => [a + j * z, j === k - 1 ? b : a + (j + 1) * z, i]);
  });
}
const onDay = (w, date, wd) => (w.date ? w.date === date : !!w.days?.includes(wd));
/* what one study time turns into on one date, before subjects are chosen */
function slotParts(P, w, date, wd, from = 0) {
  let free = [[Math.max(w.start, from), w.end]].filter((g) => g[1] > g[0]);
  for (const [a, b] of busy(P, date, wd)) free = cut(free, a, b);
  return share(free, w.n);
}
/* P: {life,fixed,subs,days:{date:[sessions]}}. Returns new days; done, moved and past sessions stay */
/* without an exam date, every other round goes back to a weak topic */
const pickT = (s, T, k) => {
  const W = weak(s);
  return W.length && k % 2 === 0 ? W[(k / 2) % W.length] : T.length ? T[k % T.length] : '';
};
function makePlan(P, today, now, H = HOR) {
  const L = P.life,
    out = {},
    count = {},
    given = {};
  P.subs.forEach((s) => {
    count[s.id] = s.n || 0;
    given[s.id] = 0;
  });
  for (let i = 0; i < H; i++) {
    const date = addD(today, i),
      wd = pday(date).getDay(),
      keep = (P.days[date] || []).filter((x) => x.done || x.lock || (i === 0 && x.start < now && !x.refit));
    const light = !!L.light?.[date],
      len = light ? Math.min(25, L.len) : L.len;
    keep.forEach((x) => {
      if (!x.done) count[x.sub] = (count[x.sub] || 0) + 1;
      given[x.sub] = (given[x.sub] || 0) + x.end - x.start;
    });
    const live = P.subs.filter((s) => urgency(s, date) > 0);
    const need = (s, used) =>
      ((6 - s.conf) *
        urgency(s, date) *
        (s.exam ? 1 + Math.min(1.5, (s.topics || []).length / 20) : 1) *
        (s.exam && daysTo(date, s.exam) === 1 ? 5 : 1)) /
      (1 + given[s.id] / 60) /
      (1 + (used[s.id] || 0) * 2.2);
    let picks;
    if (L.own) {
      picks = [];
      const used = {},
        exam = P.fixed.filter((f) => f.ex && f.date === date);
      for (const w of [...(L.times || [])].filter((w) => onDay(w, date, wd)).sort((a, b) => a.start - b.start)) {
        const mine = keep.filter((x) => x.w?.startsWith(w.id + ':')),
          from = i ? 0 : Math.ceil(now / 5) * 5,
          /* on the exam day itself, revising before the paper is still the student's call */
          can = (s) => urgency(s, date) > 0 || (s.exam === date && exam.length && exam.every((f) => w.end <= f.start)),
          chosen = w.subs.map((id) => P.subs.find((s) => s.id === id)).filter((s) => s && can(s)),
          who = {};
        const parts = slotParts(P, w, date, wd, mine.length ? 0 : from);
        parts.forEach(([a, b, k], j) => {
          const key = `${w.id}:${j}`;
          let s = who[k] || chosen[k];
          const had = keep.find((x) => x.w === key);
          if (had) {
            who[k] = P.subs.find((s) => s.id === had.sub) || s;
            return;
          }
          if (light && (keep.length || picks.length)) return;
          if (!s) {
            const taken = [...chosen, ...Object.values(who)],
              left = live.filter((s) => !taken.includes(s));
            s = (left.length ? left : live.length ? live : chosen).slice().sort((x, y) => need(y, used) - need(x, used))[0];
          }
          if (!s) return;
          who[k] = s;
          let free = [[Math.max(a, from), light ? Math.min(b, Math.max(a, from) + 25) : b]].filter((g) => g[1] > g[0]);
          for (const x of keep) if (!x.gone) free = cut(free, x.start, x.end);
          for (const x of picks) free = cut(free, x.q.s, x.q.e);
          const g = free.sort((x, y) => y[1] - y[0] - x[1] + x[0])[0];
          if (!g || g[1] - g[0] < Math.min(15, b - a)) return;
          picks.push({ q: { s: g[0], e: g[1] }, s, w: key });
          used[s.id] = (used[s.id] || 0) + 1;
          given[s.id] += g[1] - g[0];
        });
      }
      picks.sort((a, b) => a.q.s - b.q.s);
    }
    let left =
        (light ? 25 : wd === L.off ? 0 : L.max) -
        keep.filter((x) => x.lock || x.done || x.start < now).reduce((a, x) => a + x.end - x.start, 0),
      gs = gaps(P, date, wd, i ? 0 : Math.ceil((now + 5) / 5) * 5);
    for (const k of keep)
      gs = gs
        .flatMap(([a, b]) =>
          k.end + 10 <= a || k.start - 10 >= b
            ? [[a, b]]
            : [
                [a, k.start - 10],
                [k.end + 10, b],
              ],
        )
        .filter((g) => g[1] - g[0] >= 20);
    const slots = [];
    while (!L.own && live.length && left >= Math.min(20, len)) {
      let best = null;
      const n = Math.min(len, left);
      for (const [a, b] of gs) {
        const q = Math.min(n, b - a);
        if (q < Math.min(25, n)) continue;
        for (let t = Math.ceil(a / 5) * 5; t + q <= b; t += 5) {
          const f =
            fitness(L, t, q) + (q === n ? 10 : 0) - (t === Math.ceil(a / 5) * 5 || t + q > b - 5 ? 0 : 3) - (t % 15 ? 2 : 0);
          if (!best || f > best.f) best = { f, s: t, e: t + q };
        }
      }
      if (!best) break;
      slots.push(best);
      left -= best.e - best.s;
      gs = gs
        .flatMap(([a, b]) =>
          best.s >= a && best.e <= b
            ? [
                [a, best.s - 10],
                [best.e + 10, b],
              ]
            : [[a, b]],
        )
        .filter((g) => g[1] - g[0] >= 20);
    }
    // the hardest subject gets the freshest hour
    const day = [...keep],
      used = {};
    keep.forEach((x) => (used[x.sub] = (used[x.sub] || 0) + 1));
    const chosen = [];
    for (const _ of slots) {
      const c = live
        .map((s) => ({ s, w: need(s, used) }))
        .sort((a, b) => b.w - a.w)[0];
      if (!c) break;
      chosen.push(c.s);
      used[c.s.id] = (used[c.s.id] || 0) + 1;
      given[c.s.id] += len;
    }
    const hard = chosen.sort((a, b) => a.conf - b.conf),
      fresh = slots.sort((a, b) => b.f - a.f);
    picks ||= fresh
      .slice(0, hard.length)
      .map((q, j) => ({ q, s: hard[j] }))
      .sort((a, b) => a.q.s - b.q.s);
    for (const { q, s, w } of picks) {
      const c = count[s.id]++,
        T = s.topics || [],
        eve = s.exam && daysTo(date, s.exam) <= 2,
        kind = eve ? 'Review' : ['Learn', 'Practise', 'Review'][c % 3];
      day.push({
        id: uid(),
        sub: s.id,
        start: q.s,
        end: q.e,
        kind,
        topic: eve
          ? ''
          : kind === 'Practise' && s.parts?.length && s.exam && daysTo(date, s.exam) <= 14
            ? 'Past paper, ' + s.parts[Math.floor(c / 3) % s.parts.length].n
            : pickT(s, T, Math.floor(c / 3)),
        done: false,
        ...(w ? { w } : {}),
      });
    }
    out[date] = day.sort((a, b) => a.start - b.start);
  }
  return arrange(P, out, today, H);
}
/* spread each subject's topics over the days left: cover everything first, then past papers and review */
/* quiz scores: newer rounds count for more than older ones */
const mark0 = (s, t) => (s.sc || []).find((q) => low(q.t) === low(t)),
  weakT = (s, t) => {
    const q = mark0(s, t);
    return !!q && q.n >= 1.5 && q.r / q.n < 0.6;
  },
  strongT = (s, t) => {
    const q = mark0(s, t);
    return !!q && q.n >= 3 && q.r / q.n >= 0.8;
  };
const weak = (s) =>
  (s.topics || [])
    .filter((t) => weakT(s, t))
    .sort((a, b) => {
      const x = mark0(s, a),
        y = mark0(s, b);
      return x.r / x.n - y.r / y.n;
    });
function arrange(P, out, today, H) {
  const old = new Set(
      Object.values(P.days)
        .flat()
        .map((x) => x.id),
    ),
    of = (x) => x.ts || (x.topic ? [x.topic] : []);
  for (const s of P.subs) {
    if (!s.exam || !s.topics?.length || daysTo(today, s.exam) >= H || daysTo(today, s.exam) < 1) continue;
    const had = new Set(
        Object.values(P.days)
          .flat()
          .filter((x) => x.sub === s.id && x.done && !x.gone && x.kind === 'Learn')
          .flatMap((x) => of(x).filter((t) => !weakT(s, t) || (x.at || 0) > mark0(s, t).at)),
      ),
      L = [],
      W = weak(s);
    s.topics.forEach((t) => strongT(s, t) && had.add(t));
    for (const d of Object.keys(out).sort())
      if (d < s.exam)
        for (const x of out[d])
          if (x.sub === s.id && !x.done) {
            if (old.has(x.id)) {
              if (x.kind === 'Learn') of(x).forEach((t) => had.add(t));
            } else L.push({ d, x });
          }
    const W1 = W.filter((t) => !had.has(t)),
      T = [...W1, ...s.topics.filter((t) => !had.has(t) && !W1.includes(t))],
      n = L.length;
    if (!n) continue;
    const R = T.length ? (n > 2 ? Math.max(1, Math.round(n * 0.28)) : 0) : n,
      A = n - R,
      Q = [];
    if (A >= T.length * 2) for (const t of T) Q.push(['Learn', [t]], ['Practise', [t]]);
    else if (A >= T.length)
      T.forEach((t, i) => {
        Q.push(['Learn', [t]]);
        if (i < A - T.length) Q.push(['Practise', [t]]);
      });
    else {
      const k = W1.length < A ? W1.length : 0,
        B = T.slice(k),
        C = A - k;
      for (let i = 0; i < k; i++) Q.push(['Learn', [T[i]]]);
      for (let i = 0; i < C; i++)
        Q.push(['Learn', B.slice(Math.round((i * B.length) / C), Math.round(((i + 1) * B.length) / C))]);
    }
    let r = 0;
    const ok = s.topics.filter((t) => strongT(s, t)),
      N = [...W, ...s.topics.filter((t) => !W.includes(t) && !ok.includes(t)), ...W, ...ok],
      Z = s.parts || [];
    while (Q.length < n) {
      const i = r++,
        left = n - Q.length;
      if (left === 1 && n > 1) Q.push(['Review', []]);
      else if (Z.length && i % 2 === 0) Q.push(['Practise', null, 'Past paper, ' + Z[(i / 2) % Z.length].n]);
      else Q.push([i % 2 ? 'Review' : 'Practise', [N[i % N.length]]]);
    }
    L.forEach(({ x }, i) => {
      const [k, ts, t] = Q[i];
      x.kind = k;
      x.topic = t || (ts.length > 2 ? `${ts[0]} and ${ts.length - 1} more` : ts.join(' and '));
      if (ts?.length) x.ts = ts;
      else delete x.ts;
    });
  }
  return out;
}
/* say why a session sits where it does */
export {
  HOR,
  SC,
  PEAK,
  uid,
  low,
  dstr,
  pday,
  addD,
  mins,
  hm,
  dur,
  busy,
  awake,
  daysTo,
  urgency,
  slotParts,
  makePlan,
  mark0,
  weakT,
  strongT,
  weak,
};
