import { items, put, uid, level, low } from './data';
import { READY } from './ready';
import type { Lesson } from './types';

/** Older lessons, and the ones that ship with the app, are lists of steps. Turn the teaching parts into one page. */
export function page(l: Pick<Lesson, 'md' | 'steps'>): string {
  if (l.md) return l.md;
  return (l.steps || []).map((s: any) => {
    if (s.type === 'idea') return `## ${s.title}\n${s.text}${s.flow ? '\n' + s.flow.map((f: string, i: number) => `${i + 1}. ${f}`).join('\n') : ''}${s.bars ? '\n' + s.bars.map((b: any) => `- ${b.label}: ${b.value}`).join('\n') : ''}`;
    if (s.type === 'formula') return `## ${s.title}\n\\[${s.tex}\\]\n${s.parts.map((p: any) => `- \\(${p.tex}\\): ${p.means}`).join('\n')}`;
    if (s.type === 'graph') return `## ${s.title || 'Try it'}\n${s.text || ''}\n\`\`\`graph\n${JSON.stringify({ expr: s.expr, x: s.x, xlabel: s.xlabel, ylabel: s.ylabel, params: s.params })}\n\`\`\``;
    if (s.type === 'recap') return `## Remember\n${s.points.map((p: string) => '- ' + p).join('\n')}`;
    return '';
  }).filter(Boolean).join('\n\n');
}
/** The website plays lessons as steps, so a page is cut at its headings before it goes into a backup. */
export const steps = (t: string, md: string) => md.split(/^## /m).filter((x) => x.trim()).map((x, i) => {
  const [head, ...rest] = i || md.startsWith('## ') ? x.split('\n') : [t, x];
  return { type: 'idea', title: head.trim(), text: rest.join('\n').replace(/```graph[\s\S]*?```/g, '').trim() || head.trim() };
});
export const findLesson = (t: string): Lesson | undefined => items('lesson').find((l) => low(l.t) === low(t));
export const readyLesson = (t: string) => (READY as any)[Object.keys(READY).find((k) => low(k) === low(t)) || ''];
export function saveLesson(t: string, md: string) {
  const id = findLesson(t)?.id || uid();
  put(id, { kind: 'lesson', t: t.slice(0, 120), level: level(), made: Date.now(), md, full: true, at: 0, done: true });
  return id;
}
