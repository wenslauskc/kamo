// The 3D stage: Kamo, the 24-hour ring, the camera, and small effects drawn over the page.
const $=i=>document.getElementById(i),$$=q=>[...document.querySelectorAll(q)];
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const BUG=()=>'';
let slow=0;const T3=window.THREE,lerp=(a,b,k)=>a+(b-a)*k,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),ease=k=>k*k*(3-2*k);
/* one finish per subject: the wall by day, the wall by night, then Kamo's back, flank, belly and trim */
const SETS={any:['#eab594','#3b2018','#1d3a8f','#4a6fd6','#c9b8dc','#d9a066'],maths:['#a9c1ea','#1c2947','#c4511f','#e98a45','#f5d2ae','#e8c48a'],science:['#cbb8e6','#2b2142','#b9771a','#e2ab4a','#f3e0b4','#caa15e'],languages:['#eeb0b4','#45191f','#7d1836','#bb4664','#efc3c4','#dcae8a'],humanities:['#e4c586','#3a2a10','#6d2417','#b0573a','#e8c3a0','#c99a56'],computing:['#c3c1c6','#26252b','#2c2a3a','#6a5fa8','#b9b2cf','#bdb7c4'],business:['#a5cbe0','#152f3d','#8a3f2a','#cf8353','#f0d3b5','#d8b27c'],tired:['#c9bdb6','#2c2725','#77706f','#a39a97','#d2cac5','#b5a79c']};
/* the wall is the student's choice: day colour, night colour. 'subject' lets each subject bring its own */
const WALLS={mist:['Mist','#d5dbe6','#171c28'],pearl:['Pearl','#e6e4e1','#1d1c1e'],lilac:['Lilac','#d8d1ec','#211b33'],rose:['Rose','#ecced2','#331a20'],sand:['Sand','#e9bd95','#3b2018'],subject:['By subject','','']};
let wallKey='mist';const wallOf=n=>{const w=WALLS[wallKey];return w[1]?w.slice(1):n==='any'?['#e9bd95','#3b2018']:SETS[n].slice(0,2)};
function wall(k){if(!WALLS[k])k='mist';if(k===wallKey&&document.documentElement.style.getPropertyValue('--wl'))return;wallKey=k;const H=document.documentElement.style,w=wallOf(skinName||'any');H.setProperty('--wl',w[0]);H.setProperty('--wd',w[1]);if(K3.ok){K3.wallOn=0;theme3()}window.KamoNative?.bars?.(...w)}
const SKINS=Object.fromEntries(Object.entries(SETS).map(([k,v])=>[k,v.slice(2)]));
const K3={ok:false,view:'today',sleep:false,think:false,yaw:0,vy:0,look:null,blocks:[],pick:null};
const VIEW={ // where the camera stands: azimuth, height angle, distance, aim height, how much of the ring shows
 today:{a:.3,e:.4,d:9.6,y:-.2,ring:1},setup:{a:.5,e:.5,d:10.4,y:-.3,ring:1},week:{a:-.45,e:.12,d:5.6,y:.05,ring:0},learn:{a:.8,e:.09,d:5,y:.1,x:.3,ring:0},play:{a:.7,e:.08,d:5.4,y:.1,ring:0},practise:{a:.35,e:.12,d:5.2,y:.05,ring:0},exams:{a:.55,e:.1,d:5.2,y:.05,ring:0},talk:{a:.98,e:.05,d:3.9,y:.3,x:.7,ring:0},focus:{a:-.32,e:.36,d:7.6,y:-.2,ring:.8}};
let world,pool,spot,trim=[],R3,scene3,cam,kamo,skinMesh=[],eyes=[],ringG,blockG,hand,headG,wave=null,sun3,floor3,lidK=0,hop=0,shake=0;
const v3=(x,y,z)=>new T3.Vector3(x,y,z);

/* sweep an uneven cross-section along a curve. shape(k) gives half-width, height above, depth below, ridge */
function sweep(curve,shape,L=90,N=28,flat,ref){
 const P=[],U=[],I=[],K=[];const Z=v3(0,0,1);
 for(let i=0;i<=L;i++){const k=i/L,c=curve.getPointAt(k),t=curve.getTangentAt(k),[w,up,dn,rg=0]=shape(k);
  let side=flat?Z.clone():(ref?ref.clone():v3(0,1,0)).cross(t).normalize();if(side.lengthSq()<.1)side=Z.clone();const n=t.clone().cross(side).normalize();
  if(flat&&n.y<0&&k<flat)n.negate();
  for(let j=0;j<=N;j++){const th=j/N*Math.PI*2,s=Math.sin(th),co=Math.cos(th),x=co*w*(1-rg*Math.max(0,s)**1.5),y=s*(s>0?up:dn);
   P.push(c.x+side.x*x+n.x*y,c.y+side.y*x+n.y*y,c.z+side.z*x+n.z*y);U.push(k*curve.getLength()*9,j/N*12);K.push(k,th)}}
 for(let i=0;i<L;i++)for(let j=0;j<N;j++){const a=i*(N+1)+j,b=a+N+1;I.push(a,b,a+1,b,b+1,a+1)}
 const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(P,3));g.setAttribute('uv',new T3.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();
 // smooth the seam where the loop closes
 const nm=g.attributes.normal;for(let i=0;i<=L;i++){const a=i*(N+1),b=a+N,m=v3(nm.getX(a)+nm.getX(b),nm.getY(a)+nm.getY(b),nm.getZ(a)+nm.getZ(b)).normalize();nm.setXYZ(a,m.x,m.y,m.z);nm.setXYZ(b,m.x,m.y,m.z)}
 g.userData={K,flip:0};return g}
/* read a value along a list of stops */
const along=(S,k)=>{const x=clamp(k,0,1)*(S.length-1),i=Math.min(S.length-2,Math.floor(x)),f=x-i,g=(a,b,c,d)=>{const m=(c-a)/2,n=(d-b)/2,f2=f*f,f3=f2*f;return(2*f3-3*f2+1)*b+(f3-2*f2+f)*m+(-2*f3+3*f2)*c+(f3-f2)*n};return S[i].map((_,q)=>g((S[i-1]||S[i])[q],S[i][q],S[i+1][q],(S[i+2]||S[i+1])[q]))};
function scaleTex(){const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#555';x.fillRect(0,0,256,256);const n=8,s=256/n;for(let r=-1;r<=n;r++)for(let q=-1;q<=n;q++){const cx=(q+(r&1?.5:0)+.5)*s,cy=(r+.5)*s,g=x.createRadialGradient(cx,cy,1,cx,cy,s*.56);g.addColorStop(0,'#fff');g.addColorStop(.65,'#b5b5b5');g.addColorStop(1,'#333');x.fillStyle=g;x.beginPath();x.arc(cx,cy,s*.55,0,7);x.fill()}const t=new T3.CanvasTexture(c);t.wrapS=t.wrapT=T3.RepeatWrapping;t.anisotropy=4;return t}
function paint(g,pal,part){const K=g.userData.K,p=g.attributes.position,C=pal.map(c=>new T3.Color(c)),o=new Float32Array(p.count*3),c=new T3.Color();
 for(let i=0;i<p.count;i++){const k=K[i*2],s=Math.sin(K[i*2+1]),x=p.getX(i),y=p.getY(i);c.copy(C[0]);let f=0,b=0,q=0;const w=Math.sin(x*2.6+y*1.9)*.5;
  if(part==='body'){f=clamp(.5-s*.55,0,1)*.8+clamp((k-.35)*1.1,0,.5);b=clamp((-s-.45)*2,0,1)*(k<.36?1:.3);q=clamp(Math.sin(k*40+w+s*.7)*1.6-.5,0,1)*.3*clamp(1-k*.8,.2,1)}
  if(part==='head'){f=clamp(.45-s*.6,0,1)*.8+k*.15;b=clamp((-s-.25)*2.2,0,1)}
  if(part==='leg'){f=.35+k*.45;b=k*.12}if(part==='eye'){f=.75-k*.35;q=clamp(Math.sin(k*30),0,1)*.2}
  c.lerp(C[1],clamp(f+q,0,1));c.lerp(C[2],b*.8);o[i*3]=c.r;o[i*3+1]=c.g;o[i*3+2]=c.b}return o}
let skinName='any';
function skin(name){if(!SETS[name])name='any';const H=document.documentElement.style;const w=wallOf(name);H.setProperty('--wl',w[0]);H.setProperty('--wd',w[1]);window.KamoNative?.bars?.(...w);if(!K3.ok){skinName=name;return}if(name===skinName&&wave!==0)return;skinName=name;theme3();for(const m of skinMesh){const a=m.geometry.attributes.color;m.from=a.array.slice();m.to=paint(m.geometry,SKINS[name],m.part)}wave=calm?1:0;if(calm)waveTo(1)}
function waveTo(q){for(const m of skinMesh){const a=m.geometry.attributes.color,p=m.geometry.attributes.position;for(let i=0;i<p.count;i++){const s=(1.7-(p.getX(i)+m.ox))/3.7,k=ease(clamp(q*2.1-s*1.1,0,1));for(let j=0;j<3;j++)a.array[i*3+j]=lerp(m.from[i*3+j],m.to[i*3+j],k)}a.needsUpdate=true}}

function initStage(){
 const cv=$('stage3');try{R3=new T3.WebGLRenderer({canvas:cv,antialias:true,alpha:true,powerPreference:'high-performance'})}catch{document.documentElement.classList.add('no3d');return}
 R3.outputColorSpace=T3.SRGBColorSpace;R3.toneMapping=T3.ACESFilmicToneMapping;R3.toneMappingExposure=1.12;R3.shadowMap.enabled=true;R3.shadowMap.type=T3.PCFSoftShadowMap;
 // no graphics chip: start in the light mode straight away
 try{const g=R3.getContext(),i=g.getExtension('WEBGL_debug_renderer_info');if(!window.fullStage&&i&&/swiftshader|llvmpipe|software|basic render/i.test(g.getParameter(i.UNMASKED_RENDERER_WEBGL)))slow=3}catch{}
 scene3=new T3.Scene();cam=new T3.PerspectiveCamera(32,1,.5,120);
 // a photo studio: big soft boxes for the skin to reflect
 const env=new T3.Scene();env.add(new T3.Mesh(new T3.SphereGeometry(20,24,16),new T3.MeshBasicMaterial({color:0x6e6460,side:T3.BackSide})));const box=(x,y,z,w,h,c,i)=>{const m=new T3.Mesh(new T3.PlaneGeometry(w,h),new T3.MeshBasicMaterial({color:new T3.Color(c).multiplyScalar(i),side:T3.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);env.add(m)};box(2,12,3,16,5,'#ffffff',9);box(-12,5,5,2.5,14,'#ffe9d6',11);box(13,3,1,2.2,14,'#eaf0ff',9);box(0,4,-14,22,2,'#ffffff',4);box(0,-9,0,30,30,'#6b4a3c',.7);
 const pm=new T3.PMREMGenerator(R3);scene3.environment=pm.fromScene(env,.03).texture;pm.dispose();
 sun3=new T3.DirectionalLight(0xfff6f6,2.3);sun3.position.set(4.5,8,4);sun3.castShadow=true;sun3.shadow.mapSize.set(slow?1024:2048,slow?1024:2048);Object.assign(sun3.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:1,far:24});sun3.shadow.radius=9;sun3.shadow.bias=-.0004;sun3.shadow.normalBias=.02;scene3.add(sun3);
 // the room: floor and wall in one seamless sweep. The side nearest the camera is never drawn
 const pr=[];for(let i=0;i<=8;i++)pr.push(new T3.Vector2(.001+i/8*30,-1.62));for(let i=1;i<=22;i++){const a=i/22*Math.PI/2;pr.push(new T3.Vector2(30+14*Math.sin(a),-1.62+14*(1-Math.cos(a))))}pr.push(new T3.Vector2(44,80));
 floor3=new T3.Mesh(new T3.LatheGeometry(pr,96),new T3.MeshStandardMaterial({roughness:.82,envMapIntensity:.42,transparent:true,opacity:.86,side:T3.BackSide}));floor3.receiveShadow=true;scene3.add(floor3);
 // light through a window, thrown across the room
 const g=document.createElement('canvas');g.width=g.height=512;const x=g.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,512,512);x.filter='blur(9px)';x.fillStyle='#fff';for(let c=0;c<3;c++)for(let q=0;q<4;q++)x.fillRect(70+c*132,46+q*108,108,86);const gt=new T3.CanvasTexture(g);gt.colorSpace=T3.SRGBColorSpace;
 spot=new T3.SpotLight(0xffe6dd,900,0,.42,.6,2);spot.position.set(9,11,7);spot.target.position.set(-3.4,-1,-5);spot.castShadow=!slow;spot.shadow.mapSize.set(1024,1024);spot.shadow.radius=6;spot.shadow.bias=-.0006;if(!slow)spot.map=gt;else spot.intensity=0;scene3.add(spot,spot.target);
 world=new T3.Group();scene3.add(world);
 buildKamo();buildRing();K3.ok=true;if(slow)document.documentElement.classList.add('lite');if(slow)R3.shadowMap.autoUpdate=false,R3.shadowMap.needsUpdate=true;const z=new ResizeObserver(size);z.observe(cv);size();cv.addEventListener('webglcontextlost',e=>{e.preventDefault()});
 let px=null,moved=0;cv.addEventListener('pointerdown',e=>{px=e.clientX;moved=0;cv.setPointerCapture(e.pointerId)});
 cv.addEventListener('pointermove',e=>{if(px!=null){const d=e.clientX-px;px=e.clientX;moved+=Math.abs(d);K3.yaw+=d*.007;K3.vy=d*.007}else if(e.pointerType==='mouse'&&K3.view==='today')cv.style.cursor=hit(e)?'pointer':'grab'});
 const up=e=>{if(px!=null&&moved<6){const h=hit(e);if(h==='kamo'){hop=1;snd('tap');K3.onKamo?.()}else if(h)K3.onBlock?.(h)}px=null};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',()=>px=null);
 requestAnimationFrame(frame)}
const ray=T3&&new T3.Raycaster;
function hit(e){const r=$('stage3').getBoundingClientRect();ray.setFromCamera(new T3.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),cam);if(ray.intersectObjects(skinMesh,false)[0])return'kamo';if(ringG.scale.x<.5)return null;return ray.intersectObjects(blockG.children,false)[0]?.object.userData.b||null}

function buildKamo(){kamo=new T3.Group();const tex=scaleTex();
 const mat=()=>new T3.MeshPhysicalMaterial({vertexColors:true,roughness:.34,metalness:.38,clearcoat:.9,clearcoatRoughness:.16,iridescence:.75,iridescenceIOR:1.6,iridescenceThicknessRange:[260,430],bumpMap:tex,bumpScale:.55,side:T3.DoubleSide});
 const add=(g,part,to=kamo,ox=0)=>{g.setAttribute('color',new T3.Float32BufferAttribute(paint(g,SKINS[skinName]||SKINS.any,part),3));const m=new T3.Mesh(g,mat());m.part=part;m.ox=ox;m.castShadow=m.receiveShadow=true;to.add(m);skinMesh.push(m);return m};
 // neck, back, rump, then the tail curling into a spiral
 const pts=[v3(.95,.3,0),v3(.7,.27,0),v3(.35,.25,0),v3(-.1,.24,0),v3(-.55,.14,0),v3(-.92,-.02,0)],c=[-1.16,-.74],r0=.6;for(let i=0;i<=44;i++){const k=i/44,a=(98+k*690)*Math.PI/180,r=r0*(1-k)**.8+.07;pts.push(v3(c[0]+r*Math.cos(a),c[1]+r*Math.sin(a),.02+k*.34))}
 const cv=new T3.CatmullRomCurve3(pts,false,'centripetal');
 const BS=[[.19,.24,.23,.2],[.25,.35,.3,.3],[.28,.42,.37,.35],[.27,.42,.37,.35],[.215,.31,.27,.25],[.17,.2,.19,.2],[.145,.16,.15,.1],[.13,.135,.13,0],[.118,.12,.12,0],[.106,.108,.108,0],[.095,.097,.097,0],[.085,.086,.086,0],[.075,.076,.076,0],[.065,.066,.066,0],[.056,.056,.056,0],[.047,.047,.047,0],[.039,.039,.039,0],[.03,.03,.03,0],[.004,.004,.004,0]];
 const body=add(sweep(cv,k=>along(BS,k),260,30,.3),'body');
 // the ridge of small points along the spine
 const cone=new T3.SphereGeometry(.026,10,8),cm=new T3.MeshPhysicalMaterial({color:'#d9a066',roughness:.25,metalness:.9}),ridge=new T3.InstancedMesh(cone,cm,30),o=new T3.Object3D;for(let i=0;i<30;i++){const k=.012+i/30*.29,p=cv.getPointAt(k),t=cv.getTangentAt(k),s=along(BS,k),n=v3(-t.y,t.x,0);if(n.y<0)n.negate();o.position.copy(p).addScaledVector(n,s[1]-.004);o.quaternion.setFromUnitVectors(v3(0,1,0),n);const q=1-Math.abs(i/30-.4)*.8;o.scale.set(q,q,q);o.updateMatrix();ridge.setMatrixAt(i,o.matrix)}ridge.castShadow=true;kamo.add(ridge);trim.push(cm);
 // head, with its tall casque
 headG=new T3.Group();headG.position.set(.86,.3,0);const hc=new T3.CatmullRomCurve3([v3(-.16,-.01,0),v3(.06,.03,0),v3(.28,.05,0),v3(.5,.03,0),v3(.68,-.02,0),v3(.8,-.05,0)]);
 const HS=[[.17,.2,.2,.15],[.235,.5,.26,.55],[.27,.43,.275,.42],[.262,.335,.262,.25],[.228,.245,.22,.1],[.19,.195,.185,0],[.15,.15,.15,0]],hs=k=>{const q=along(HS,k),f=k>.82?Math.sqrt(Math.max(.0004,1-((k-.82)/.18)**2)):1;return[q[0]*f,q[1]*f,q[2]*f,q[3]]};
 add(sweep(hc,hs,70,40,1),'head',headG,.86);
 const surf=(k,th,off=0)=>{const p=hc.getPointAt(k),t=hc.getTangentAt(k),[w,u,d,g]=hs(k),s=Math.sin(th),z=Math.cos(th)*w*(1-g*Math.max(0,s)**1.5),y=s*(s>0?u:d);return v3(p.x-t.y*y,p.y+t.x*y,p.z+z+Math.sign(z)*off)};
 const dark=new T3.MeshStandardMaterial({color:'#1a1013',roughness:.6});
 for(const s of[0,1]){const q=[];for(let i=0;i<=26;i++){const k=.36+i/26*.632,b=-.2-.34*Math.sin((1-i/26)*1.5)*.55+(i<9?((9-i)/9)**2*.16:0);q.push(surf(k,s?Math.PI-b:b,.003))}const m=new T3.Mesh(new T3.TubeGeometry(new T3.CatmullRomCurve3(q),50,.0095,6),dark);headG.add(m);const n=new T3.Mesh(new T3.SphereGeometry(.011,8,8),dark);n.position.copy(surf(.87,s?Math.PI-.62:.62));headG.add(n)}
 K3.mouth=v3(.82,-.08,0);
 // independent turret eyes
 for(const s of[1,-1]){const g=new T3.Group();g.position.set(.33,.13,s*.175);const tg=new T3.SphereGeometry(.15,34,24);const K=[];const p=tg.attributes.position;for(let i=0;i<p.count;i++){const z=p.getZ(i);K.push(clamp((z+.15)/.3,0,1),Math.atan2(p.getY(i),p.getX(i)))}tg.userData.K=K;const m=add(tg,'eye',g,1.2);m.scale.set(1,1,.92);
  const lm=new T3.MeshPhysicalMaterial({color:'#d9a066',roughness:.22,metalness:.95});trim.push(lm);const lid=new T3.Mesh(new T3.TorusGeometry(.06,.011,12,40),lm);lid.position.z=.118;g.add(lid);const ball=new T3.Mesh(new T3.SphereGeometry(.06,26,20),new T3.MeshPhysicalMaterial({color:'#0a0708',roughness:.03,clearcoat:1,clearcoatRoughness:.02}));ball.position.z=.103;g.add(ball);const gl=new T3.Mesh(new T3.SphereGeometry(.012,10,8),new T3.MeshBasicMaterial({color:'#fff'}));gl.position.set(.018,.024,.156);g.add(gl);
  headG.add(g);eyes.push({g,s,ball,gl,q:new T3.Quaternion,w:v3(0,0,s),t:0})}
 kamo.add(headG);
 // legs and mitten feet around the perch
 const LS=[[.11,.11,.11],[.095,.092,.092],[.066,.066,.066],[.056,.056,.056],[.052,.052,.052]];
 for(const s of[1,-1])for(const[a,b,c]of[[[.5,.12,.2],[.72,-.17,.4],[.5,-.5,.1]],[[-.52,.05,.15],[-.3,-.24,.36],[-.55,-.5,.1]]]){const d=s<0?.16:0,q=new T3.CubicBezierCurve3(v3(a[0]-d,a[1]+.03,a[2]*s),v3(b[0]*1.05-d,b[1]+.12,b[2]*1.12*s),v3(b[0]*1.05-d,b[1]-.12,b[2]*1.05*s),v3(c[0]-d,c[1],c[2]*s));add(sweep(q,k=>along(LS,k),44,18,0,v3(1,0,0)),'leg');
  for(const e of[-1,1]){const tg=new T3.TorusGeometry(.105,.034,12,24,3.7);const K=[];for(let i=0;i<tg.attributes.position.count;i++)K.push(.5,0);tg.userData.K=K;const m=add(tg,'leg');m.position.set(c[0]-d+e*.052,-.6,0);m.rotation.set(0,Math.PI/2+e*.22,0);m.rotation.z=s>0?-.35:.3}}
 // the perch: one bent steel rod
 const rod=new T3.CatmullRomCurve3([v3(1.25,-.6,0),v3(.7,-.6,0),v3(0,-.6,0),v3(-.7,-.6,0),v3(-1.3,-.62,-.05),v3(-1.72,-.8,-.18),v3(-1.86,-1.15,-.26),v3(-1.86,-1.62,-.26)]);
 const steel=new T3.MeshStandardMaterial({color:'#d9a066',roughness:.2,metalness:1});const rm=new T3.Mesh(new T3.TubeGeometry(rod,120,.062,20),steel);rm.castShadow=rm.receiveShadow=true;kamo.add(rm);const cap=new T3.Mesh(new T3.SphereGeometry(.062,18,14),steel);cap.position.set(1.25,-.6,0);kamo.add(cap);const foot=new T3.Mesh(new T3.CylinderGeometry(.36,.36,.09,64),steel);foot.position.set(-1.86,-1.585,-.26);foot.castShadow=true;kamo.add(foot);
 kamo.position.set(.3,0,0);kamo.scale.setScalar(1.22);kamo.position.y=.36;world.add(kamo);kamo.body=body;trim.push(steel)}

/* ---------- the ring: 24 hours, midnight at the back ---------- */
const RI=2.75,RO=3.55,ang=m=>-(m/1440)*Math.PI*2+Math.PI/2;
let base,ticks3=[],labels=[];
function arc(m0,m1,h,r0,r1){const s=new T3.Shape(),a=ang(m0),b=ang(m1);s.absarc(0,0,r1,a,b,true);s.absarc(0,0,r0,b,a,false);const g=new T3.ExtrudeGeometry(s,{depth:h,bevelEnabled:true,bevelThickness:.035,bevelSize:.035,bevelSegments:5,curveSegments:Math.max(4,Math.ceil((m1-m0)/9))});g.rotateX(-Math.PI/2);return g}
function label(t){const c=document.createElement('canvas');c.width=160;c.height=80;const x=c.getContext('2d');x.font='500 46px "Hanken Grotesk","Segoe UI",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';x.fillText(t,80,42);const s=new T3.Sprite(new T3.SpriteMaterial({map:new T3.CanvasTexture(c),transparent:true,depthWrite:false}));s.scale.set(.72,.36,1);s.renderOrder=3;return s}
function buildRing(){ringG=new T3.Group();ringG.position.y=-1.6;base=new T3.Mesh(arc(0,1439.9,.06,RI-.12,RO+.12),new T3.MeshStandardMaterial({color:'#fff',roughness:.34,metalness:.55}));base.receiveShadow=base.castShadow=true;ringG.add(base);blockG=new T3.Group();blockG.position.y=.07;ringG.add(blockG);
 for(let h=0;h<24;h++){const a=ang(h*60),l=h%6?.07:.16,m=new T3.Mesh(new T3.BoxGeometry(l,.012,.018),new T3.MeshBasicMaterial({color:'#000'}));m.position.set((RO+.24+l/2)*Math.cos(a),.02,-(RO+.24+l/2)*Math.sin(a));m.rotation.y=a;ringG.add(m);ticks3.push(m);if(h%6===0){const s=label(['0:00','6:00','12:00','18:00'][h/6]);s.position.set((RO+.72)*Math.cos(a),.16,-(RO+.72)*Math.sin(a));ringG.add(s);labels.push(s)}}
 hand=new T3.Group();const hm=new T3.MeshStandardMaterial({color:'#17110f',roughness:.25,metalness:.6});const n=new T3.Mesh(new T3.BoxGeometry(RO-RI+.5,.035,.04),hm);n.position.set((RI+RO)/2,.5,0);const p=new T3.Mesh(new T3.SphereGeometry(.11,24,18),hm);p.position.set(RO+.27,.5,0);n.castShadow=p.castShadow=true;hand.add(n,p);ringG.add(hand);world.add(ringG)}
/* blocks: {id,start,end,color,h,kind} in minutes */
function ring3(list){K3.blocks=list;if(!K3.ok)return;const old=new Map(blockG.children.map(m=>[m.userData.key,m]));const keepK=new Set;
 for(const b of list){const key=[b.id,b.start,b.end,b.color,b.h].join();keepK.add(key);const o=old.get(key);if(o){o.userData.b=b;continue}if(b.end-b.start<4)continue;const m=new T3.Mesh(arc(b.start+3,b.end-3,b.h,RI,RO),new T3.MeshPhysicalMaterial({color:b.color,roughness:b.h>.3?.22:.6,metalness:b.h>.3?.25:0,clearcoat:b.h>.3?1:.2,clearcoatRoughness:.08}));m.castShadow=m.receiveShadow=true;m.userData={key,b,k:calm||b.still?1:0,d:Math.random()*.25};m.scale.y=calm||b.still?1:.001;blockG.add(m)}
 for(const m of[...blockG.children])if(!keepK.has(m.userData.key)){if(calm||m.userData.b.still){blockG.remove(m);m.geometry.dispose()}else m.userData.out=true}}
function now3(m,mid){const w=-1.95-ang(mid??m??780);K3.want=K3.want==null?w:K3.want+Math.atan2(Math.sin(w-K3.want),Math.cos(w-K3.want));if(!K3.ok)return;hand.visible=m!=null;if(m!=null)hand.rotation.y=ang(m)}
function theme3(){if(!K3.ok)return;const h=document.documentElement.dataset.theme,d=h?h==='dark':matchMedia('(prefers-color-scheme:dark)').matches,s=SETS[skinName]||SETS.any;K3.wall=new T3.Color(wallOf(SETS[skinName]?skinName:'any')[d?1:0]).multiplyScalar(d?1.1:.84);K3.wall.offsetHSL(0,WALLS[wallKey][1]&&wallKey!=='sand'?0:d?.05:.22,0);if(!K3.wallOn||calm){floor3.material.color.copy(K3.wall);K3.wallOn=1}trim.forEach(m=>m.color.set(s[5]));base.material.color.set(d?'#6c7080':'#f1f2f6');hand.children.forEach(m=>m.material.color.set(d?'#fff':'#17110f'));ticks3.forEach(t=>t.material.color.set(d?'#c8ccd8':'#3a3f50'));labels.forEach(l=>l.material.color.set(d?'#f4f5fa':'#1a1d28'));spot.intensity=slow>2?0:d?620:1050;sun3.intensity=d?1.5:1.75;R3.toneMappingExposure=d?.95:1.06}
/* ---------- camera ---------- */
let W=1,H=1,pos={...VIEW.today,x:0},off={x:0,y:0},prevT=0;
function size(){const c=$('stage3'),r=c.getBoundingClientRect();if(!r.width)return;W=r.width;H=r.height;R3.setPixelRatio(Math.min(devicePixelRatio||1,W*H>1.6e6?1.4:1.8)*[1,.8,.65,.65][slow]);R3.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix()}
/* keep Kamo in the part of the screen that the page leaves free */
function free(){const f=document.querySelector('.view.on [data-free]');if(!f)return{x:0,y:0,w:W,h:H};const r=f.getBoundingClientRect();return r.width?{x:r.left+r.width/2-W/2,y:r.top+r.height/2-H/2,w:r.width,h:r.height}:{x:0,y:0,w:W,h:H,none:1}}
/* on a slow machine, draw less so the page itself stays quick */
var avg=16,cnt=0;
function frame(t){requestAnimationFrame(frame);if(document.hidden||!W||(slow>2&&t-prevT<140))return;const gap=t-prevT;if(slow<3&&gap<1000){avg+=(Math.min(gap,110)-avg)*.12;if(++cnt>12&&avg>42){slow++;cnt=0;if(slow>1){R3.shadowMap.autoUpdate=false;document.documentElement.classList.add('lite')}size()}}const dt=Math.min(slow>2?.16:.05,gap/1000||.016);prevT=t;const s=t/1000,k=calm?1:1-Math.exp(-dt*3.6),V=VIEW[K3.view]||VIEW.today;
 const f=free();R3.domElement.style.opacity=f.none?0:1;if(f.none)return;for(const q of['a','e','y','ring'])pos[q]=lerp(pos[q],V[q],k);pos.x=lerp(pos.x,V.x??(V.ring?0:.35),k);
 // the stage must fit the free space, whatever its shape
 const need=V.ring>.5?8.7*V.ring:4.7,fit=Math.max(need/(2*Math.tan(.2793)*(f.w/H)),(V.ring>.5?5:3.3)/(2*Math.tan(.2793)*(f.h/H)))*(K3.view==='talk'?.8:1);pos.d=lerp(pos.d,Math.max(V.d*.55,fit),k);off.x=lerp(off.x,f.x,k);off.y=lerp(off.y,f.y,k);
 cam.setViewOffset(W,H,-off.x,-off.y,W,H);const a=pos.a+(calm?0:Math.sin(s*.18)*.045),ce=Math.cos(pos.e);const tx=pos.x,ty=pos.y-(V.ring>.5?.55:0);cam.position.set(tx+Math.sin(a)*ce*pos.d,ty+Math.sin(pos.e)*pos.d,Math.cos(a)*ce*pos.d);cam.lookAt(tx,ty,0);
 K3.yaw+=K3.vy*.92;K3.vy*=.92;K3.yaw=lerp(K3.yaw,0,V.ring>.5?.004:.06);ringG.rotation.y=K3.yaw+(K3.base=lerp(K3.base??K3.want??0,K3.want||0,k));kamo.rotation.y=K3.yaw;
 ringG.scale.setScalar(Math.max(.001,pos.ring>.02?pos.ring:.001));ringG.visible=pos.ring>.03;labels.forEach(l=>l.visible=K3.view!=='focus');if(K3.wall)floor3.material.color.lerp(K3.wall,k*.7);
 for(const m of[...blockG.children]){const u=m.userData;if(u.out){m.scale.y-=dt*5;if(m.scale.y<=.02){blockG.remove(m);m.geometry.dispose();m.material.dispose()}continue}u.k=Math.min(1,u.k+dt*1.5);const q=clamp(u.k*1.3-u.d,0,1),g=1+(K3.pick===u.b.id?.55+Math.sin(s*4)*.08:0),back=q<1?1+2.2*(q-1)**3+1.2*(q-1)**2:1;m.scale.y=Math.max(.001,lerp(m.scale.y,back*g,q<1?1:.15))}
 if(wave!=null&&wave<1){wave=Math.min(1,wave+dt*.75);waveTo(wave);if(wave>=1)wave=null}
 if(!calm){const br=1+Math.sin(s*1.7)*.012;kamo.body.scale.set(1,br,1+Math.sin(s*1.7)*.02);headG.rotation.z=Math.sin(s*.7)*.035+(K3.sleep?-.16:0);headG.rotation.y=Math.sin(s*.43)*.07;hop=Math.max(0,hop-dt*1.8);shake=Math.max(0,shake-dt*2);kamo.position.y=.36+Math.sin((1-hop)*Math.PI)*(hop>0?.16:0);headG.rotation.y+=Math.sin(s*34)*.16*shake;kamo.rotation.z=hop>0?Math.sin((1-hop)*Math.PI*2)*.05:0}
 for(const e of eyes){let tg=null;if(e.s>0&&K3.look&&t-K3.look.t<2600)tg=v3((K3.look.x/W*2-1),1-K3.look.y/H*2,.5).unproject(cam).sub(cam.position).normalize().multiplyScalar(pos.d*.72).add(cam.position);
  if(tg){const p=e.g.getWorldPosition(v3());const d=headG.worldToLocal(tg).sub(e.g.position).normalize();e.w.copy(d)}else if(s>e.t){e.t=s+.7+Math.random()*2.2;e.w.set(Math.random()*1.1-.35,Math.random()*.9-.35,e.s)}
  if(K3.think)e.w.set(Math.cos(s*3+e.s)*.6,Math.sin(s*3)*.6,e.s);const d=e.w.clone();d.z=e.s*Math.max(.45,Math.abs(d.z));e.q.setFromUnitVectors(v3(0,0,1),d.normalize());e.g.quaternion.slerp(e.q,calm?1:.13);const bl=K3.sleep?.06:!calm&&s%4.3<.13?.08:1;e.ball.scale.y=lerp(e.ball.scale.y,bl,.5);e.gl.visible=e.ball.scale.y>.5}
 if(slow>1&&(Math.abs(pos.ring-V.ring)>.01||++cnt%40===0||blockG.children.some(m=>m.userData.k<1||m.userData.out)))R3.shadowMap.needsUpdate=true;
 // polished floor: draw the scene upside down first, then the floor over it
 R3.autoClear=false;R3.clear();if(!slow&&W>760){const a=R3.shadowMap.autoUpdate;R3.shadowMap.autoUpdate=false;floor3.visible=false;const lv=labels[0].visible;labels.forEach(l=>l.visible=false);world.scale.y=-1;world.position.y=-3.24;R3.render(scene3,cam);world.scale.y=1;world.position.y=0;floor3.visible=true;labels.forEach(l=>l.visible=lv);R3.shadowMap.autoUpdate=a;R3.clearDepth()}R3.render(scene3,cam);placePins(k)}
/* names that stand over the blocks in the ring */
function pins3(list){const h=$('pins');h.innerHTML=list.map(b=>`<button class="pin ${b.x?'':'q'}" data-blk="${esc(b.id)}"><b>${esc(b.t)}</b><span>${hm3(b.start)}</span></button>`).join('');K3.pins=list.map((b,i)=>({b,el:h.children[i],l:0,o:0}))}
const hm3=m=>`${String(Math.floor(m/60)%24).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;
function placePins(k){const L=K3.pins;if(!L?.length)return;const on=K3.view==='today'&&innerWidth>1000;$('pins').hidden=!on;if(!on)return;const A=L.map(p=>{const a=ang((p.b.start+p.b.end)/2),r=(RI+RO)/2,q=ringG.localToWorld(v3(r*Math.cos(a),.12+p.b.h,-r*Math.sin(a)));const back=q.z<.2&&Math.abs(q.x-.2)<2.5;q.project(cam);return{p,back,x:(q.x+1)/2*W,y:(1-q.y)/2*H,w:p.w||(p.w=p.el.offsetWidth)}}).sort((a,b)=>a.x-b.x),done=[];
 for(const q of A){let l=0;while(!q.back&&l<5&&done.some(d=>Math.abs(d.x-q.x)<(d.w+q.w)/2+6&&Math.abs(d.y-d.l*52-(q.y-l*52))<49))l++;q.l=l;if(!q.back)done.push(q);q.p.l=q.p.o?lerp(q.p.l,l,k):l;q.p.o=1;q.p.el.style.cssText=`transform:translate(${q.x.toFixed(1)}px,${(q.y-q.p.l*52).toFixed(1)}px);--st:${(14+q.p.l*52).toFixed(0)}px;opacity:${q.back?0:1};pointer-events:${q.back?'none':''}`}}
addEventListener('pointermove',e=>{if(!calm&&e.pointerType==='mouse'){const h=document.documentElement.style;h.setProperty('--tx',(e.clientX/innerWidth-.5).toFixed(3));h.setProperty('--ty',(e.clientY/innerHeight-.5).toFixed(3))}K3.look={x:e.clientX,y:e.clientY,t:performance.now()}},{passive:true});

/* ---------- the names the rest of the page uses ---------- */
const cham={classList:{add(){},remove(){},toggle(c,on){if(c==='sleep')K3.sleep=!!on}}};
function camera(v){K3.view=VIEW[v]?v:'today'}
const react=c=>{if(c==='yes')hop=1;else shake=1};
const think=on=>{K3.think=on;document.documentElement.classList.toggle('thinking',on)};
let bt;function say(t,ms=5000){const b=$('bub');clearTimeout(bt);b.hidden=true;void b.offsetWidth;b.textContent=t;b.hidden=!t;if(t){const f=free(),n=innerWidth<760;b.style.left=clamp(W/2+f.x-(n?90:120),12,innerWidth-250)+'px';b.style.top=clamp(H/2+f.y+f.h*(n?.1:-.4),70,innerHeight-160)+'px';const up=n&&K3.view==='today';b.classList.toggle('up',up);if(up){b.style.top=Math.max(66,H/2+f.y-f.h/2+8-b.offsetHeight)+'px';ms=0}}if(ms)bt=setTimeout(()=>b.hidden=true,ms)}
const mouth=()=>{if(!K3.ok)return{x:innerWidth/2,y:90};const p=headG.localToWorld(K3.mouth.clone()).project(cam),r=$('stage3').getBoundingClientRect();return{x:r.left+(p.x+1)/2*r.width,y:r.top+(1-p.y)/2*r.height}};
const NS='http://www.w3.org/2000/svg',fx=$('fx');
function lick(el,done){if(!el||calm||!K3.ok){done?.();return}const r=el.getBoundingClientRect(),to={x:r.left+r.width/2,y:r.top+r.height/2},g=document.createElementNS(NS,'g');g.innerHTML='<path fill="none" stroke="#8f1f3d" stroke-width="13" stroke-linecap="round"/><path fill="none" stroke="#f0728e" stroke-width="6" stroke-linecap="round"/><circle r="14" fill="#e0506f"/><circle r="5" fill="#ffc3cf"/>';fx.append(g);const[p,p2,c,c2]=g.children,t0=performance.now();let got=false;
 const f=t=>{const k=Math.max(0,t-t0)/1000,a=mouth(),e=k<.16?1-(1-k/.16)**3:k<.24?1:Math.max(0,1-((k-.24)/.27)**2),x=a.x+(to.x-a.x)*e,y=a.y+(to.y-a.y)*e,w=Math.sin(k*40)*22*e*(k<.2?0:1),d=`M${a.x} ${a.y}Q${(a.x+x)/2} ${(a.y+y)/2+w} ${x} ${y}`;p.setAttribute('d',d);p2.setAttribute('d',d);for(const q of[c,c2]){q.setAttribute('cx',x);q.setAttribute('cy',y-(q===c2?4:0))}
  if(k>=.16&&!got){got=true;done?.();burst(to.x,to.y,10)}if(k<.51)requestAnimationFrame(f);else{g.remove();react('yes')}};requestAnimationFrame(f)}
function burst(x,y,n,pow=1){if(calm)return;const C=SKINS[skinName]||SKINS.any;for(let i=0;i<n;i++){const e=document.createElementNS(NS,'circle');e.setAttribute('r',3+Math.random()*4);e.setAttribute('fill',C[i%4]);fx.append(e);const a=Math.random()*6.28,d=(40+Math.random()*90)*pow,dx=Math.cos(a)*d,dy=Math.sin(a)*d;e.animate([{transform:`translate(${x}px,${y}px)`},{transform:`translate(${x+dx}px,${y+dy-30*pow}px)`,offset:.5,easing:'ease-in'},{transform:`translate(${x+dx*1.2}px,${y+dy+160*pow}px)`,opacity:0}],{duration:800+Math.random()*600*pow,easing:'ease-out'}).onfinish=()=>e.remove()}}
const party=()=>{burst(innerWidth*.3,innerHeight*.45,40,2.4);setTimeout(()=>burst(innerWidth*.7,innerHeight*.35,40,2.4),180)};
let ac=null,quiet=false;function snd(k){if(quiet)return;try{ac=ac||new AudioContext;ac.resume();({ok:[660,990],no:[240,190],win:[523,659,784,1047],tap:[440]})[k].forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*.09;o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(k==='tap'?.04:.12,t);g.gain.exponentialRampToValueAtTime(.001,t+.3);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.32)})}catch{}}
function spiral(cx,cy,r0,r1,a0,turns,n=90){return Array.from({length:n+1},(_,i)=>{const k=i/n,a=a0+turns*2*Math.PI*k,r=r0+(r1-r0)*Math.pow(k,.85);return[cx+r*Math.cos(a),cy+r*Math.sin(a),a]})}
const line=p=>'M'+p.map(q=>q[0].toFixed(1)+' '+q[1].toFixed(1)).join('L');
if(T3)initStage();else document.documentElement.classList.add('no3d');
