// Text, maths and the interactive pieces that lessons are made of.
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* JSON turns a badly escaped \frac into a form feed plus "rac". Put it back. */
const mend=s=>String(s??'').replace(/\f(?=[a-z])/g,'\\f').replace(/\t(?=(ext|imes|heta|an\b|au|o\b|ilde|riangle|frac))/g,'\\t').replace(/\r(?=(ight|ho|angle|m\{))/g,'\\r').replace(/[\b](?=[a-z])/g,'\\b').replace(/\n(?=(eq\b|abla|otin|eg\b))/g,'\\n');
/* readable words when a formula cannot be drawn, copied or spoken */
const plainTex=t=>{let s=t.replace(/\\(text|mathrm|textbf|mathbf)\{([^{}]*)\}/g,'$2');for(let i=0;i<3;i++)s=s.replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g,'($1) / ($2)').replace(/\\sqrt\{([^{}]*)\}/g,'√($1)');return s.replace(/\\times/g,'×').replace(/\\div/g,'÷').replace(/\\cdot/g,'·').replace(/\\(rightarrow|to)/g,'→').replace(/\\pi/g,'π').replace(/\\pm/g,'±').replace(/\\leq?/g,'≤').replace(/\\geq?/g,'≥').replace(/\\[,;! ]/g,' ').replace(/\\([a-zA-Z]+)/g,'$1').replace(/[{}\\]/g,'')};
const words=t=>mend(t).replace(/\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)/g,(_,a,b)=>plainTex(a||b));
const tex=(s,d)=>{try{return katex.renderToString(s,{displayMode:!!d,throwOnError:true,strict:false})}catch{return `<span>${esc(plainTex(s))}</span>`}};
function rich(t){const hold=[],h=x=>`\u0001${hold.push(x)-1}\u0001`;
 t=mend(t).replace(/\u0001/g,'').replace(/```\w*\n?([\s\S]*?)(```|$)/g,(_,c)=>h(`<pre><code>${esc(c)}</code></pre>`)).replace(/`([^`\n]+)`/g,(_,c)=>h(`<code>${esc(c)}</code>`))
 .replace(/\\{1,2}\[([\s\S]+?)\\{1,2}\]/g,(_,s)=>h(tex(s,1))).replace(/\$\$([\s\S]+?)\$\$/g,(_,s)=>h(tex(s,1))).replace(/\\{1,2}\(([\s\S]+?)\\{1,2}\)/g,(_,s)=>h(tex(s)))
 .replace(/\$([^$\n]{1,200}?)\$/g,(a,s)=>/[\\^_=]/.test(s)?h(tex(s)):a)
 .replace(/\\[[(][\s\S]*$/,'…') /* a formula still arriving */
 .split('\n').map(l=>/\\(frac|text|sqrt|times|sum|int|cdot|begin)\b/.test(l)&&!l.includes('\u0001')?h(tex(l.trim(),1)):l.replace(/\\[a-zA-Z]{2,}(?:\{[^{}]*\})*/g,x=>h(tex(x)))).join('\n');
 return{t:esc(t).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/(^|[\s(])\*([^*\n]+)\*/g,'$1<i>$2</i>'),un:s=>s.replace(/\u0001(\d+)\u0001/g,(_,i)=>hold[i])}}
const inl=t=>{const r=rich(t);return r.un(r.t.replace(/\n/g,'<br>'))};
function md(t){const r=rich(t),out=[];let list='';const end=()=>{if(list){out.push(`</${list}>`);list=''}};const L=r.t.split('\n');
 for(let i=0;i<L.length;i++){const l=L[i];let x;
  if(/^\s*\|.*\|\s*$/.test(l)){end();const rows=[];while(i<L.length&&/^\s*\|.*\|\s*$/.test(L[i]))rows.push(L[i++]);i--;out.push('<div class="scroll"><table>'+rows.filter(w=>!/^[\s|:-]+$/.test(w)).map((w,j)=>'<tr>'+w.trim().slice(1,-1).split('|').map(c=>j?`<td>${c.trim()}</td>`:`<th>${c.trim()}</th>`).join('')+'</tr>').join('')+'</table></div>')}
  else if(x=l.match(/^#{1,5}\s+(.*)/)){end();out.push(`<h3>${x[1]}</h3>`)}
  else if(x=l.match(/^\s*[-*•]\s+(.*)/)){if(list!=='ul'){end();out.push('<ul>');list='ul'}out.push(`<li>${x[1]}</li>`)}
  else if(x=l.match(/^\s*(\d+)[.)]\s+(.*)/)){if(list!=='ol'){end();out.push(`<ol start="${x[1]}">`);list='ol'}out.push(`<li>${x[2]}</li>`)}
  else if(/^\s*-{3,}\s*$/.test(l)||!l.trim()){if(!/^\s*(\d+[.)]|[-*•])\s/.test(L[i+1]||''))end()}
  else{end();out.push(`<div>${l}</div>`)}}
 end();return r.un(out.join(''))}
/* shrink a wide formula so it fits instead of scrolling */
function fit(root){root.querySelectorAll('.katex-display').forEach(d=>{const k=d.querySelector('.katex');if(!k)return;k.style.fontSize='';const w=d.clientWidth;if(w&&d.scrollWidth>w+1)k.style.fontSize=Math.max(.62,1.16*w/d.scrollWidth*.97)+'em'})}

/* a small, safe calculator for graph formulas: no eval */
const FN={sin:Math.sin,cos:Math.cos,tan:Math.tan,exp:Math.exp,ln:Math.log,log:Math.log10,sqrt:Math.sqrt,abs:Math.abs,max:Math.max,min:Math.min};
function calc(src){const T=String(src).match(/\d+\.?\d*(?:e-?\d+)?|\.\d+|[a-zA-Z_]\w*|[-+*/^(),]/g)||[];let i=0;const eat=x=>T[i]===x&&++i;
 const add=()=>{let a=mul();for(;;){if(eat('+')){const l=a,r=mul();a=v=>l(v)+r(v)}else if(eat('-')){const l=a,r=mul();a=v=>l(v)-r(v)}else return a}};
 const mul=()=>{let a=neg();for(;;){if(eat('*')){const l=a,r=neg();a=v=>l(v)*r(v)}else if(eat('/')){const l=a,r=neg();a=v=>l(v)/r(v)}else if(T[i]&&/^[\w(.]/.test(T[i])){const l=a,r=pow();a=v=>l(v)*r(v)}else return a}};
 const neg=()=>{if(eat('-')){const r=neg();return v=>-r(v)}eat('+');return pow()};
 const pow=()=>{const a=atom();if(eat('^')){const r=neg();return v=>a(v)**r(v)}return a};
 const atom=()=>{const t=T[i++];if(t==='('){const r=add();if(!eat(')'))throw Error('bracket');return r}if(/^[\d.]/.test(t||'')){const n=+t;return()=>n}
  if(Object.hasOwn(FN,t)&&T[i]==='('){i++;const a=[add()];while(eat(','))a.push(add());if(!eat(')'))throw Error('bracket');return v=>FN[t](...a.map(f=>f(v)))}
  if(/^[a-zA-Z_]/.test(t||''))return v=>t==='pi'?Math.PI:Object.hasOwn(v,t)?v[t]:t==='e'?Math.E:NaN;throw Error('formula')};
 const f=add();if(i<T.length)throw Error('formula');return f}
const nice=n=>Math.abs(n)>=1e6?n.toExponential(1):(Math.round(n*100)/100).toLocaleString();
function ticks(a,b,n=5){const r=(b-a)/n,p=10**Math.floor(Math.log10(r)),s=[1,2,5,10].find(k=>k*p>=r)*p,o=[];for(let v=Math.ceil(a/s)*s;v<=b+s/1e6;v+=s)o.push(Math.abs(v)<s/1e6?0:v);return o}
function graph(box,s){const f=calc(s.expr),[x0,x1]=s.x.map(Number),v={};s.params.forEach(p=>v[p.name]=+p.value);const v0={...v},N=140,xs=Array.from({length:N+1},(_,i)=>x0+(x1-x0)*i/N);
 let all=[];for(const p of[null,...s.params])for(const e of p?[p.min,p.max]:[0]){const w={...v0,...(p?{[p.name]:+e}:{})};for(const x of xs){const y=f({...w,x});if(isFinite(y))all.push(y)}}all.sort((a,b)=>a-b);if(!all.length)throw Error('empty');
 let lo=Math.min(0,all[Math.floor(all.length*.02)]),hi=Math.max(0,all[Math.ceil(all.length*.98)-1]);if(hi-lo<1e-9)hi=lo+1;hi+=(hi-lo)*.06;
 box.innerHTML=`<p class="read" aria-live="off"></p><svg role="img" aria-label="${esc(s.ylabel)} against ${esc(s.xlabel)}"></svg><div class="sl">${s.params.map((p,i)=>`<label>${inl(p.label||p.name)}<output></output><input type="range" data-i="${i}" min="${+p.min}" max="${+p.max}" step="${+p.step||(p.max-p.min)/100}" value="${+p.value}"></label>`).join('')}</div>`;
 const g=box.querySelector('svg'),rd=box.querySelector('.read');let mark=x0+(x1-x0)*.6;
 const draw=()=>{const W=g.clientWidth,H=250,L=62,B=44,X=x=>L+(x-x0)/(x1-x0)*(W-L-14),Y=y=>H-B-(y-lo)/(hi-lo)*(H-B-26);if(!W)return;
  const path=w=>{let d='',on=false;for(const x of xs){const y=f({...w,x});if(!isFinite(y)||y>hi+(hi-lo)||y<lo-(hi-lo)){on=false;continue}d+=(on?'L':'M')+X(x).toFixed(1)+' '+Y(y).toFixed(1);on=true}return d};
  const my=f({...v,x:mark}),d=path(v),vis=isFinite(my)&&my<=hi&&my>=lo;
  g.innerHTML=`<defs><clipPath id="gc"><rect x="${L}" y="14" width="${W-L}" height="${H-B-12}"/></clipPath></defs>`+ticks(lo,hi).map(t=>`<path d="M${L} ${Y(t)}H${W-14}" stroke="var(--line)" stroke-width="${t?1:2.5}"/><text x="${L-9}" y="${Y(t)+5}" text-anchor="end">${nice(t)}</text>`).join('')+ticks(x0,x1,Math.min(6,W/90)).map(t=>`<text x="${X(t)}" y="${H-B+20}" text-anchor="middle">${nice(t)}</text>`).join('')+`<text x="${L}" y="10" text-anchor="start">${esc(s.ylabel)}</text><text x="${W-14}" y="${H-3}" text-anchor="end">${esc(s.xlabel)}</text><g clip-path="url(#gc)"><path d="${path(v0)}" fill="none" stroke="var(--mute)" stroke-width="2" stroke-dasharray="5 6" opacity=".6"/><path d="${d}" fill="none" stroke="var(--p)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g>${vis?`<path d="M${X(mark)} ${Y(my)}V${Y(Math.max(lo,Math.min(hi,0)))}" stroke="var(--p)" stroke-width="2" stroke-dasharray="3 5"/><circle cx="${X(mark)}" cy="${Y(my)}" r="11" fill="var(--s)" stroke="var(--p)" stroke-width="4"/>`:''}`;
  rd.textContent=`${s.xlabel} ${nice(mark)}: ${s.ylabel} ${isFinite(my)?nice(my):'undefined'}`;box.querySelectorAll('output').forEach((o,i)=>o.textContent=nice(v[s.params[i].name]))};
 const mv=e=>{const r=g.getBoundingClientRect();mark=Math.min(x1,Math.max(x0,x0+(e.clientX-r.left-62)/(r.width-76)*(x1-x0)));draw()};g.onpointermove=e=>{if(e.pointerType==='mouse'||e.buttons)mv(e)};g.onpointerdown=mv;
 box.oninput=e=>{const i=e.target.dataset.i;if(i!=null){v[s.params[i].name]=+e.target.value;draw()}};const gro=new ResizeObserver(draw);gro.observe(g);draw()}
const INKS=['light-dark(#c0311a,#ff9a7d)','light-dark(#1d4bc6,#8fb4ff)','light-dark(#0b7a45,#6fe0a4)','light-dark(#90286b,#f59ad6)','light-dark(#8a5000,#ffc565)'];
/* colour each named part inside the formula by wrapping it in a class KaTeX is allowed to add */
function formula(s,only){let t=mend(s.tex),keys=s.parts.map((p,i)=>({k:mend(p.tex),i})).sort((a,b)=>b.k.length-a.k.length),n=0;const mapd={};
 for(const{k,i}of keys){const at=t.indexOf(k);if(at<0||(k.length===1&&/[a-zA-Z]/.test(k)&&/[a-zA-Z\\]/.test(t[at-1]||'')))continue;const m=String.fromCharCode(0xE000+n++);mapd[m]=[k,i];t=t.slice(0,at)+m+t.slice(at+k.length)}
 t=t.replace(/[\uE000-\uE0FF]/g,m=>`\\htmlClass{pt${mapd[m][1]}}{${mapd[m][0]}}`);
 try{return katex.renderToString(t,{displayMode:true,throwOnError:true,strict:false,trust:c=>c.command==='\\htmlClass'})}catch{return tex(mend(s.tex),1)}}

/* keep only steps that can really be shown and answered */
function clean(s){const S=x=>typeof x==='string'&&x.trim(),n=x=>x!=null&&x!==''&&isFinite(+x);if(!s||typeof s!=='object')return null;
 switch(s.type){
 case'idea':return S(s.text)?{type:'idea',title:String(s.title||''),text:s.text,...(Array.isArray(s.flow)&&s.flow.length>1?{flow:s.flow.slice(0,5).map(String)}:{}),...(Array.isArray(s.bars)&&s.bars.length>1&&s.bars.every(b=>n(b?.value)&&+b.value>=0)?{bars:s.bars.slice(0,6).map(b=>({label:String(b.label),value:+b.value}))}:{})}:null;
 case'formula':return S(s.tex)&&Array.isArray(s.parts)?{type:'formula',title:String(s.title||''),tex:s.tex.replace(/^\s*(\\\[|\$\$|\\\()|(\\\]|\$\$|\\\))\s*$/g,''),parts:s.parts.filter(p=>p?.tex&&p.means).slice(0,5).map(p=>({tex:String(p.tex).replace(/\\[()[\]]|\$/g,''),means:String(p.means)}))}:null;
 case'graph':try{const g={type:'graph',title:String(s.title||''),text:String(s.text||''),expr:String(s.expr),x:s.x.map(Number),xlabel:String(s.xlabel||'x'),ylabel:String(s.ylabel||'y'),params:(s.params||[]).filter(p=>/^[a-zA-Z]\w*$/.test(p?.name)&&n(p.min)&&n(p.max)&&+p.max>+p.min).slice(0,3).map(p=>({name:p.name,label:String(p.label||p.name),min:+p.min,max:+p.max,value:n(p.value)?+p.value:+p.min,step:n(p.step)&&+p.step>0?+p.step:0}))};const v={x:(g.x[0]+g.x[1])/2+.0123};g.params.forEach(p=>v[p.name]=p.value);return g.x.length===2&&g.x[1]>g.x[0]&&isFinite(calc(g.expr)(v))?g:null}catch{return null}
 case'choice':{const o=(s.options||[]).map(String);if(!S(s.q)||o.length<2||new Set(o).size!==o.length||o[s.answer]==null)return null;const p=pack4(s.q,o[s.answer],o.filter((_,i)=>i!==+s.answer),String(s.why||''));return{type:'choice',q:p.q,options:p.o,answer:p.a,why:p.why}}
 case'number':return S(s.q)&&n(s.answer)?{type:'number',q:s.q,answer:+s.answer,unit:String(s.unit||''),tol:n(s.tol)?+s.tol:0,why:String(s.why||'')}:null;
 case'order':{const i=(s.items||[]).map(String);return S(s.q)&&i.length>2&&i.length<8&&new Set(i).size===i.length?{type:'order',q:s.q,items:i,why:String(s.why||'')}:null}
 case'match':{const p=(s.pairs||[]).filter(x=>Array.isArray(x)&&x.length===2).slice(0,5).map(x=>x.map(String));return p.length>2&&new Set(p.map(x=>x[1])).size===p.length?{type:'match',q:String(s.q||'Match the pairs.'),pairs:p,why:String(s.why||'')}:null}
 case'shade':return n(s.num)&&n(s.den)&&s.den>1&&s.den<=12&&+s.num<=+s.den&&s.num>0?{type:'shade',q:String(s.q),num:+s.num,den:+s.den,why:String(s.why||'')}:null;
 case'teach':return S(s.q)?{type:'teach',q:s.q}:null;
 case'recap':return Array.isArray(s.points)?{type:'recap',points:s.points.slice(0,5).map(String),cards:(s.cards||[]).filter(c=>c?.f&&c?.b).slice(0,8).map(c=>({f:mend(c.f),b:mend(c.b)}))}:null}
 return null}
/* read steps from an answer that is still arriving, one JSON object per line */
function readSteps(text,end){const L=text.split('\n');if(!end)L.pop();const o=[];for(let l of L){l=l.trim().replace(/^```\w*|,$/g,'').trim();if(l[0]!=='{')continue;let j=null;try{j=JSON.parse(l)}catch{try{j=JSON.parse(l.replace(/\\\\|\\(?!["\\/bfnrtu])/g,m=>m==='\\\\'?m:'\\\\'))}catch{}}const c=clean(j);if(c)o.push(c)}return o}
