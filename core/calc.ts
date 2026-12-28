// @ts-nocheck
// A small, safe calculator for the graphs in lessons: it reads a formula and never runs code.
const FN = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  exp: Math.exp,
  ln: Math.log,
  log: Math.log10,
  sqrt: Math.sqrt,
  abs: Math.abs,
  max: Math.max,
  min: Math.min,
};
function calc(src) {
  const T = String(src).match(/\d+\.?\d*(?:e-?\d+)?|\.\d+|[a-zA-Z_]\w*|[-+*/^(),]/g) || [];
  let i = 0;
  const eat = (x) => T[i] === x && ++i;
  const add = () => {
    let a = mul();
    for (;;) {
      if (eat('+')) {
        const l = a,
          r = mul();
        a = (v) => l(v) + r(v);
      } else if (eat('-')) {
        const l = a,
          r = mul();
        a = (v) => l(v) - r(v);
      } else return a;
    }
  };
  const mul = () => {
    let a = neg();
    for (;;) {
      if (eat('*')) {
        const l = a,
          r = neg();
        a = (v) => l(v) * r(v);
      } else if (eat('/')) {
        const l = a,
          r = neg();
        a = (v) => l(v) / r(v);
      } else if (T[i] && /^[\w(.]/.test(T[i])) {
        const l = a,
          r = pow();
        a = (v) => l(v) * r(v);
      } else return a;
    }
  };
  const neg = () => {
    if (eat('-')) {
      const r = neg();
      return (v) => -r(v);
    }
    eat('+');
    return pow();
  };
  const pow = () => {
    const a = atom();
    if (eat('^')) {
      const r = neg();
      return (v) => a(v) ** r(v);
    }
    return a;
  };
  const atom = () => {
    const t = T[i++];
    if (t === '(') {
      const r = add();
      if (!eat(')')) throw Error('bracket');
      return r;
    }
    if (/^[\d.]/.test(t || '')) {
      const n = +t;
      return () => n;
    }
    if (Object.hasOwn(FN, t) && T[i] === '(') {
      i++;
      const a = [add()];
      while (eat(',')) a.push(add());
      if (!eat(')')) throw Error('bracket');
      return (v) => FN[t](...a.map((f) => f(v)));
    }
    if (/^[a-zA-Z_]/.test(t || '')) return (v) => (t === 'pi' ? Math.PI : Object.hasOwn(v, t) ? v[t] : t === 'e' ? Math.E : NaN);
    throw Error('formula');
  };
  const f = add();
  if (i < T.length) throw Error('formula');
  return f;
}
const nice = (n) => (Math.abs(n) >= 1e6 ? n.toExponential(1) : (Math.round(n * 100) / 100).toLocaleString());
function ticks(a, b, n = 5) {
  const r = (b - a) / n,
    p = 10 ** Math.floor(Math.log10(r)),
    s = [1, 2, 5, 10].find((k) => k * p >= r) * p,
    o = [];
  for (let v = Math.ceil(a / s) * s; v <= b + s / 1e6; v += s) o.push(Math.abs(v) < s / 1e6 ? 0 : v);
  return o;
}
export { calc, nice, ticks };
