/** Turns Claude's Markdown and maths into pieces a phone can draw. */

// JSON turns a badly escaped \frac into a form feed plus "rac". Put it back.
export const mend = (s: any) => String(s ?? '').replace(/\f(?=[a-z])/g, '\\f').replace(/\t(?=(ext|imes|heta|an\b|au|o\b|ilde|riangle|frac))/g, '\\t').replace(/\r(?=(ight|ho|angle|m\{))/g, '\\r').replace(/[\b](?=[a-z])/g, '\\b').replace(/\n(?=(eq\b|abla|otin|eg\b))/g, '\\n');
const SYM: Record<string, string> = { times: '×', div: '÷', cdot: '·', rightarrow: '→', to: '→', Rightarrow: '⇒', leftrightarrow: '↔', pi: 'π', theta: 'θ', alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', Delta: 'Δ', lambda: 'λ', mu: 'μ', sigma: 'σ', Sigma: 'Σ', omega: 'ω', Omega: 'Ω', rho: 'ρ', phi: 'φ', epsilon: 'ε', pm: '±', leq: '≤', le: '≤', geq: '≥', ge: '≥', neq: '≠', ne: '≠', approx: '≈', infty: '∞', degree: '°', circ: '°', ldots: '…', dots: '…', quad: ' ', qquad: '  ' };
const SUP: any = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '+': '⁺', '-': '⁻', n: 'ⁿ', x: 'ˣ' }, SUB: any = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉', '+': '₊', '-': '₋', n: 'ₙ', x: 'ₓ', t: 'ₜ', i: 'ᵢ' };
const small = (s: string, m: any) => ([...s].every((c) => m[c]) ? [...s].map((c) => m[c]).join('') : null);
/** Readable words for a formula: spoken, copied, or used when it is simple enough to type. */
export function plain(t: string) {
  let s = mend(t).replace(/\\(text|mathrm|textbf|mathbf|operatorname)\{([^{}]*)\}/g, '$2').replace(/\\(left|right|displaystyle)\b/g, '').replace(/\^\{?\\circ\}?/g, '°');
  s = s.replace(/\^(?:\{([^{}]{1,4})\}|([\w+-]))/g, (a, b, c) => small(b ?? c, SUP) ?? a).replace(/_(?:\{([^{}]{1,4})\}|([\w+-]))/g, (a, b, c) => small(b ?? c, SUB) ?? a);
  for (let i = 0; i < 3; i++) s = s.replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, '($1) / ($2)').replace(/\\sqrt\{([^{}]*)\}/g, '√($1)');
  return s.replace(/\\[,;:! ]/g, ' ').replace(/\\([%$&#_])/g, '$1').replace(/\\([a-zA-Z]+)/g, (_, w) => SYM[w] ?? w).replace(/-(?=\d|[a-z(])/gi, '−').replace(/[{}\\]/g, '').trim();
}
export const words = (t: string) => mend(t).replace(/\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)/g, (_, a, b) => plain(a || b));
/** Simple enough to sit in a line of text as ordinary letters? */
export const easy = (t: string) => !/\\[dt]?frac|\\sqrt|\\sum|\\int|\\lim|\\prod|\\begin|\\hat|\\bar|\\vec|\\overline|\\binom|\\log_/.test(t) && !/[\^_]/.test(plain(t));

export type Bit = { t: string; b?: boolean; i?: boolean; code?: boolean; math?: boolean };
export type Block = { k: 'p' | 'h' | 'math' | 'code' | 'quote'; bits?: Bit[]; t?: string } | { k: 'li'; bits: Bit[]; n?: string } | { k: 'graph'; g: any } | { k: 'table'; rows: Bit[][][] } | { k: 'wait' };

export function bits(s: string): Bit[] {
  const o: Bit[] = [], re = /\\{1,2}\(([\s\S]+?)\\{1,2}\)|`([^`\n]+)`|\*\*(.+?)\*\*|(?<![\w*])\*([^*\n]+)\*(?!\w)|\$([^$\n]{1,200}?)\$/g;
  let at = 0, m;
  const text = (t: string, x = {}) => { t = t.replace(/\\[a-zA-Z]{2,}(?:\{[^{}]*\})*/g, (w) => plain(w)); if (t) o.push({ t, ...x }); };
  while ((m = re.exec(s))) {
    if (m[5] != null && !/[\\^_=]/.test(m[5])) { re.lastIndex = m.index + 1; continue; }
    text(s.slice(at, m.index));
    if (m[1] ?? m[5]) o.push({ t: (m[1] ?? m[5]).trim(), math: true });
    else if (m[2]) o.push({ t: m[2], code: true });
    else if (m[3]) o.push(...bits(m[3]).map((b) => ({ ...b, b: true })));
    else o.push(...bits(m[4]).map((b) => ({ ...b, i: true })));
    at = re.lastIndex;
  }
  text(s.slice(at).replace(/\\\([\s\S]*$/, '…'));
  return o;
}
export function blocksOf(md: string): Block[] {
  const o: Block[] = [], keep: Block[] = [], hold = (b: Block) => `\n\u0001${keep.push(b) - 1}\u0001\n`;
  const src = mend(md).replace(/\u0001/g, '')
    .replace(/```(\w*)[ \t]*\n?([\s\S]*?)(```|$)/g, (_, l, c, end) => {
      if (l !== 'graph') return hold({ k: 'code', t: c.trimEnd() });
      if (!end) return hold({ k: 'wait' });
      try { return hold({ k: 'graph', g: JSON.parse(c) }); } catch { return ''; }
    })
    .replace(/\\{1,2}\[([\s\S]+?)\\{1,2}\]/g, (_, t) => hold({ k: 'math', t: t.trim() })).replace(/\$\$([\s\S]+?)\$\$/g, (_, t) => hold({ k: 'math', t: t.trim() }))
    .replace(/\\\[[\s\S]*$/, () => hold({ k: 'wait' }));
  const L = src.split('\n');
  for (let i = 0; i < L.length; i++) {
    const l = L[i]; let m;
    if ((m = l.match(/^\u0001(\d+)\u0001$/))) o.push(keep[+m[1]]);
    else if (/^\s*\|.*\|\s*$/.test(l)) {
      const r: string[] = []; while (i < L.length && /^\s*\|.*\|\s*$/.test(L[i])) r.push(L[i++]); i--;
      o.push({ k: 'table', rows: r.filter((w) => !/^[\s|:-]+$/.test(w)).map((w) => w.trim().slice(1, -1).split('|').map((c) => bits(c.trim()))) });
    } else if ((m = l.match(/^#{1,5}\s+(.*)/))) o.push({ k: 'h', bits: bits(m[1].replace(/\*\*/g, '')) });
    else if ((m = l.match(/^\s*[-*•]\s+(.*)/))) o.push({ k: 'li', bits: bits(m[1]) });
    else if ((m = l.match(/^\s*(\d+)[.)]\s+(.*)/))) o.push({ k: 'li', n: m[1], bits: bits(m[2]) });
    else if ((m = l.match(/^>\s?(.*)/))) { if (m[1].trim()) o.push({ k: 'quote', bits: bits(m[1]) }); }
    else if (l.trim() && !/^\s*-{3,}\s*$/.test(l)) o.push({ k: 'p', bits: bits(l.trim()) });
  }
  return o;
}
