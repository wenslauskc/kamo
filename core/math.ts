import { mathjax } from 'mathjax-full/js/mathjax';
import { TeX } from 'mathjax-full/js/input/tex';
import { SVG } from 'mathjax-full/js/output/svg';
import { liteAdaptor } from 'mathjax-full/js/adaptors/liteAdaptor';
import { RegisterHTMLHandler } from 'mathjax-full/js/handlers/html';
import 'mathjax-full/js/input/tex/base/BaseConfiguration';
import 'mathjax-full/js/input/tex/ams/AmsConfiguration';
import 'mathjax-full/js/input/tex/newcommand/NewcommandConfiguration';
import 'mathjax-full/js/input/tex/mhchem/MhchemConfiguration';
import { mend } from './text';

let doc: any, ad: any;
const seen = new Map<string, Drawn | null>();
/** A formula drawn as vector shapes. Sizes are in em, so they scale with the text around them. */
export interface Drawn { xml: string; w: number; h: number; drop: number }
export function draw(tex: string, display = false): Drawn | null {
  const key = (display ? 'd' : 'i') + tex;
  if (seen.has(key)) return seen.get(key)!;
  let r: Drawn | null = null;
  try {
    if (!doc) {
      ad = liteAdaptor(); RegisterHTMLHandler(ad);
      doc = mathjax.document('', { InputJax: new TeX({ packages: ['base', 'ams', 'newcommand', 'mhchem'] }), OutputJax: new SVG({ fontCache: 'none' }) });
    }
    const s: string = ad.innerHTML(doc.convert(mend(tex), { display }));
    const svg = s.match(/<svg[\s\S]*<\/svg>/)?.[0], v = svg?.match(/viewBox="([-\d.]+) ([-\d.]+) ([-\d.]+) ([-\d.]+)"/);
    if (svg && v && !/data-mjx-error|merror/.test(svg)) r = { xml: svg.replace(/ data-[\w-]+="[^"]*"/g, '').replace(/ style="[^"]*"/, ''), w: +v[3] / 1000, h: +v[4] / 1000, drop: (+v[2] + +v[4]) / 1000 };
  } catch {}
  if (seen.size > 300) seen.clear();
  seen.set(key, r);
  return r;
}
