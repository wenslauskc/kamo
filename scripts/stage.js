// Packs the website's 3D scene (website/stage.js) and three.js into one page the app can show offline: node scripts/stage.js
const fs = require('fs'), path = require('path'), here = (f) => path.join(__dirname, f), read = (f) => fs.readFileSync(here(f), 'utf8');
const glue = String.raw`
// The app's own background shows through; only shadows fall on the floor.
floor3.material=new T3.ShadowMaterial({opacity:.2,side:T3.BackSide,transparent:true});K3.wall=null;
const post=m=>window.ReactNativeWebView?ReactNativeWebView.postMessage(JSON.stringify(m)):parent.postMessage(m,'*');
K3.onKamo=()=>post({kamo:1});K3.onBlock=b=>post({block:b.id});
function set(o){document.documentElement.dataset.theme=o.dark?'dark':'light';theme3();K3.wall=null;floor3.material.opacity=o.dark?.42:.2;now3(o.now,o.mid);ring3(o.blocks);K3.sleep=!!o.sleep;pause(!!o.pause)}
addEventListener('message',e=>{if(e.data&&e.data.scene)set(e.data.scene)});
post({ready:1});`;
const page = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,user-scalable=no"><style>html,body{margin:0;height:100%;overflow:hidden;background:transparent;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}canvas{position:fixed;inset:0;width:100%;height:100%;touch-action:pan-y;outline:0}i{display:none}</style></head><body><canvas id="stage3"></canvas><div class="view on"><div data-free style="position:fixed;inset:0 16px;pointer-events:none"></div></div><i id="bub"></i><i id="pins"></i><i id="fx"></i>
<script>${read('three.min.js')}</script>
<script>var held=null,still=false;const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>still?(held=f,0):raf(f);function pause(p){still=p;if(!p&&held){const f=held;held=null;raf(f)}}
${read('../website/stage.js')}
if(!K3.ok){(window.ReactNativeWebView||{postMessage(){}}).postMessage('{"no3d":1}')}else{${glue}}</script></body></html>`;
fs.writeFileSync(here('../ui/scene.ts'), `// Made by scripts/stage.js. Do not edit.\n// eslint-disable-next-line\nexport default ${JSON.stringify(page)};\n`);
console.log(page.length);
