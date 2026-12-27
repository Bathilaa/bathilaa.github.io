/* The interactive sky: a small solar system that works as the menu.
   Planet order everywhere: 0 About, 1 Projects, 2 Research, 3 People, 4 Contact (Voyager 1), 5 Organisations. 6 is the Tool belt.
   startSky returns {ready, open(i), light(i), pause(on)}. ready resolves once everything can be drawn without a stall. It throws if WebGL is missing, and the page then stays a normal scrolling page. */
function startSky({canvas:cv,box,labs,colors,tints,onOpen,onLight}){
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),C=h=>new THREE.Color(h);
const calm=matchMedia('(prefers-reduced-motion:reduce)');
const gl=new THREE.WebGLRenderer({canvas:cv,antialias:true});
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(35,1,.1,400);
let cur=-1,paused=false;
gl.setPixelRatio(Math.min(devicePixelRatio,2));
gl.setClearColor(getComputedStyle(document.documentElement).getPropertyValue('--bg').trim());
const NOISE=`
float h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}`;
const VS='varying vec3 O,N,W;void main(){O=normalize(position);N=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);W=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
const FS=NOISE+`
varying vec3 O,N,W;uniform vec3 a,b,c,d,L;uniform float kind,t,hot,dim;
vec3 surf(vec3 p){
 float n=fbm(p*2.2+3.);
 if(kind<.5){float y=p.y*5.+fbm(vec3(p.x*2.5,p.y*7.,p.z*2.5)+t*.05)*2.4;float s=.5+.5*sin(y*2.1);
  vec3 k=mix(a,b,smoothstep(.15,.75,s));k=mix(k,c,smoothstep(.72,.98,s)*.85);
  vec3 q=p-normalize(vec3(.62,-.28,.73));q.y*=1.9;float g=length(q);k=mix(k,d,smoothstep(.34,.2,g)*.9);return k;}
 if(kind<1.5){float e=fbm(p*1.7+9.);vec3 k=mix(a,b,smoothstep(.3,.5,e));k=mix(k,c,smoothstep(.505,.53,e));k=mix(k,d*.62,smoothstep(.6,.72,e));
  k=mix(k,vec3(.96),smoothstep(.8,.9,abs(p.y)+n*.12));float cl=fbm(vec3(p.x*2.,p.y*4.5,p.z*2.)+vec3(t*.03,4.,1.));return mix(k,vec3(1.),smoothstep(.54,.68,cl)*.88);}
 if(kind<2.5){float y=p.y*9.+n*1.1;float s=.5+.5*sin(y);vec3 k=mix(a,b,s);return mix(k,c,smoothstep(.55,.9,.5+.5*sin(y*.43+1.))*.7);}
 if(kind<4.5){float r=1.-abs(2.*fbm(p*2.3)-1.);vec3 k=mix(a,b,smoothstep(.55,.95,r));k=mix(k,c,smoothstep(.52,.7,fbm(p*4.+20.))*.7);return k;}
 return mix(a,b,n);}
void main(){
 vec3 n=normalize(N),v=normalize(cameraPosition-W),l=normalize(L);
 float nv=max(dot(n,v),0.),nl=dot(n,l),f=pow(1.-nv,3.);vec3 col=surf(normalize(O));
 float day=smoothstep(-.18,.55,nl);
  vec3 r=refract(-v,n,.72);vec3 o=normalize(O);vec3 core=mix(surf(normalize(o+r*.3)),surf(normalize(o.yzx+r*.6)),.3);
  float rim=pow(1.-nv,2.2);
  vec3 lit=core*(.42+.5*day)*(1.-rim*.45)+mix(b,c,.35)*rim*.85;
  vec3 q=normalize(mat3(viewMatrix)*n);float sp=pow(max(dot(q,normalize(vec3(-.4,.5,.77))),0.),190.);
  float win=smoothstep(.93,.96,dot(q,normalize(vec3(-.52,.62,.59))));
  lit+=vec3(1.)*(sp*.9+win*.2)+c*pow(max(dot(n,normalize(vec3(.5,.3,-.75))),0.),3.)*.55;
 lit=lit*(1.+hot*.12)*(1.-dim*.62)+mix(mix(b,c,.6),vec3(1.),.35)*hot*pow(1.-nv,2.)*.75;
 gl_FragColor=vec4(pow(lit,vec3(1./1.12)),1.);}`;
const HOT=['#7a1f3d','#e8613c','#ffc27a','#5a1036'];
const PAL=[['#123a86','#2f86c9','#7cc48c','#d8c48a'],['#0f5c56','#3fb98a','#dcf5ac','#0c4650'],HOT,['#a8386b','#ff8f9d','#ffd3b8','#ffffff'],['#9cc9ea','#ffffff','#d8f0ff','#ffffff'],['#8f7fd6','#e8dcff','#ffd9c2','#ffffff']],KIND=[1,.4,0,4,5,2];
const RAD=[.86,.86,.86,.68,.62,.7],ORB=[5.1,9.9,9.9,12.8,12.8,12.8],SPD=[.065,.045,.045,.035,.035,.035],A0=[5.75,1.75,4.1,3.2,6.72,5.15],BELT=7.5,TOOLS=6;
const ball=new THREE.SphereGeometry(1,96,64),mesh=(g,m,p)=>{const o=new THREE.Mesh(g,m);p.add(o);return o};
const pal=i=>{const o={kind:{value:KIND[i]},t:{value:0},hot:{value:0},dim:{value:0},L:{value:V(1)}};['a','b','c','d'].forEach((k,j)=>o[k]={value:C(PAL[i][j])});return o};
const P=RAD.map((r,i)=>{const g=new THREE.Group();scene.add(g);const u=pal(i),m=mesh(ball,new THREE.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:FS}),g);
  m.rotation.z=[.4,.35,.12,-.2,0,.1][i];m.userData.i=i;return{g,m,u,a:A0[i],w:0,r,s:1,h:0,hv:0,y:0}});
/* WASP-121 b is stretched towards its star */
P[2].m.scale.set(1.1,1,1);
/* rings */
const ring=mesh(new THREE.RingGeometry(1.35,2.35,160,1),new THREE.ShaderMaterial({transparent:true,side:2,depthWrite:false,uniforms:{dim:P[5].u.dim},vertexShader:'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:NOISE+'uniform float dim;varying vec2 q;void main(){float r=(length(q)-1.35),e=smoothstep(0.,.03,r)*smoothstep(1.,.96,r);float k=.35+.65*ns(vec3(r*26.,1.,2.));float gap=smoothstep(.0,.02,abs(r-.62)-.045);gl_FragColor=vec4(mix(vec3(.72,.62,.98),vec3(1.,.88,.8),ns(vec3(r*9.,4.,1.))),e*k*gap*.88*(1.-dim*.6));}'}),P[5].g);
ring.rotation.set(-1.22,.32,0);
/* moons: one for each of the five people */
const moons=[];[[1.6,.15,'#ffe0c9'],[2,.19,'#c9b8ff'],[2.45,.14,'#9fe0d8'],[2.8,.17,'#ffb0c4'],[3.15,.15,'#9ad6ff']].forEach(([d,r,c],j)=>{const u=pal(3);u.a.value=C(c).multiplyScalar(.7);u.b.value=C(c);u.c.value=C('#ffffff');moons.push({m:mesh(ball,new THREE.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:FS}),P[3].g),d,r,u,o:j*1.9})});
const gc=document.createElement('canvas');gc.width=gc.height=256;{const x=gc.getContext('2d'),g=x.createRadialGradient(128,128,20,128,128,128);g.addColorStop(0,'rgba(255,190,120,.75)');g.addColorStop(.35,'rgba(255,150,110,.2)');g.addColorStop(1,'rgba(255,140,120,0)');x.fillStyle=g;x.fillRect(0,0,256,256)}
const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(gc),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));glow.scale.setScalar(4.6);
scene.add(new THREE.AmbientLight('#a79cff',.25));const key=new THREE.DirectionalLight('#ffffff',.9);key.position.set(-5,8,7);scene.add(key);
/* Voyager 1 is by far the slowest thing to prepare, so it comes last, once the planets are up */
let sat=null,satMats=[];P[4].m.visible=false;
/* the star */
const sun=new THREE.Group();scene.add(sun);const sm=new THREE.ShaderMaterial({uniforms:{t:{value:0},dim:{value:0}},vertexShader:VS,fragmentShader:NOISE+'varying vec3 O,N,W;uniform float t,dim;void main(){float n=fbm(O*3.4+vec3(0.,t*.12,0.)),g=fbm(O*8.+n*2.);float nv=max(dot(normalize(N),normalize(cameraPosition-W)),0.);vec3 k=mix(vec3(1.,.52,.22),vec3(1.,.8,.48),smoothstep(.3,.62,n));k=mix(k,vec3(1.,.95,.8),smoothstep(.45,.75,g)*.7);k=mix(vec3(1.,.48,.32),k,smoothstep(0.,.55,nv));gl_FragColor=vec4(k*(1.-dim*.5),1.);}'});
mesh(ball,sm,sun);sun.add(glow);

/* stars */
{const n=2200,p=new Float32Array(n*3),z=new Float32Array(n),k=new Float32Array(n);for(let i=0;i<n;i++){const v=V().randomDirection().multiplyScalar(150+Math.random()*60);p.set([v.x,v.y,v.z],i*3);z[i]=.8+Math.pow(Math.random(),9)*3.6;k[i]=Math.random()}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('z',new THREE.BufferAttribute(z,1));g.setAttribute('k',new THREE.BufferAttribute(k,1));
 const o=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{d:{value:gl.getPixelRatio()}},vertexShader:'attribute float z,k;varying float q;uniform float d;void main(){q=k;gl_PointSize=z*d*1.25;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float q;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(mix(vec3(.72,.78,1.),vec3(1.,.86,.8),q),smoothstep(.5,.15,r)*(.35+.6*q));}'}));o.frustumCulled=false;scene.add(o)}
/* orbits */
const line=(pts,c,o)=>{const l=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false}));return l};
const circ=r=>Array.from({length:240},(_,i)=>V(Math.cos(i/120*Math.PI)*r,0,Math.sin(i/120*Math.PI)*r));
const orbits=new THREE.Group();scene.add(orbits);new Set(ORB).forEach(r=>{const l=line(circ(r),'#cfc6ff',.15);l.userData.r=r;orbits.add(l)});
/* the ring of light that opens around whatever you point at */
const rc=document.createElement('canvas');rc.width=rc.height=256;{const x=rc.getContext('2d'),g=x.createRadialGradient(128,128,60,128,128,128);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.34,'rgba(255,255,255,.3)');g.addColorStop(.5,'rgba(255,255,255,.14)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,256,256);x.strokeStyle='#fff';x.lineWidth=3.5;x.beginPath();x.arc(128,128,86,0,7);x.stroke()}
const rt=new THREE.CanvasTexture(rc),rings=P.map((q,i)=>{const o=new THREE.Sprite(new THREE.SpriteMaterial({map:rt,color:C(colors[i]).lerp(C('#ffffff'),.4),transparent:true,depthWrite:false,opacity:0}));scene.add(o);return o});
/* the tool belt: a fine band of dust, tinted in five stretches, one for each group of skills */
const belt=new THREE.Group(),dust=new THREE.MeshBasicMaterial({transparent:true,opacity:.8}),grow={value:1};
dust.onBeforeCompile=q=>{q.uniforms.grow=grow;q.vertexShader='uniform float grow;\n'+q.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position*grow;')};scene.add(belt);
{const n=3200,m=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),dust,n),o=new THREE.Object3D(),k=C('#7466b4'),g=()=>(Math.random()+Math.random()+Math.random())/1.5-1;
 for(let i=0;i<n;i++){const a=i/n*6.2832,q=BELT+g()*.42;o.position.set(Math.cos(a)*q,g()*.07,Math.sin(a)*q);o.scale.setScalar(.009+Math.random()*.015);o.updateMatrix();m.setMatrixAt(i,o.matrix);
  const f=i/n*tints.length,j=f|0,e=Math.max(0,(f-j-.8)/.2);m.setColorAt(i,C(tints[j]).lerp(C(tints[(j+1)%tints.length]),e).lerp(k,.15))}m.frustumCulled=false;belt.add(m)}
let beltY=-.9;
const beltAt=(a,o)=>o.set(Math.cos(a-belt.rotation.y)*BELT,0,Math.sin(a-belt.rotation.y)*BELT);

/* the opening: the star lights up, then the dust and the planets spiral out from it. born counts seconds; any press, scroll or key ends it */
let born=calm.matches?99:0,first=born,rate=1;const RANK=[0,1,2,3,0,4];let arrived=1e9;
try{if(sessionStorage.born)rate=2.6;sessionStorage.born=1}catch(e){}
const grown=(from,long)=>{const t=Math.max(0,Math.min(1,(born-from)/long));return 1-Math.pow(1-t,4)},pop=t=>{const u=t-1;return t<=0?0:1+2.2*u*u*u+1.2*u*u};
const skip=()=>{born=first=99};['pointerdown','wheel','keydown','touchmove'].forEach(e=>addEventListener(e,skip,{passive:true}));
/* camera on critically damped springs: px py pz lx ly lz ox oy */
const now=new Float64Array(8),vel=new Float64Array(8),to=new Float64Array(8);
let sunR=2.25,az=.5,el=.56,vaz=0,W=1,H=1,asp=1,small=false,time=0,flow=1;
/* how much of its arrival spin each one still has to turn, in radians */
const turn=[0,0,0,0,0,0,0];
let hov=-1,beltHot=0,dimB=0,held=-1,down=null;
const up=V(0,1,0),tmp=V(),tp=V();
function target(){
  const T=Math.tan(17.5*Math.PI/180),p=V(),l=V();let ox=0,oy=0;
  if(cur<0){const e=small?Math.min(1.35,el+.45):el,hr=Math.max(20,W*.05)+(W<=760?276:W<1100?320:390),fit=Math.max(17/(T*asp)*(small?1:(W<1100?.95:.83)*W/(W-hr)),12/T);
    p.set(Math.sin(az)*Math.cos(e),Math.sin(e),Math.cos(az)*Math.cos(e)).multiplyScalar(fit);
    ox=small?0:hr/2/W;oy=small?.17:.03;
  }else if(cur===TOOLS){const d=8.6/(T*asp)*(small?1:1.9);p.set(Math.sin(az)*.62,.78,Math.cos(az)*.62).multiplyScalar(d);ox=small?0:-.24;oy=small?-.24:0;
  }else{const q=P[cur];l.copy(q.g.position);const r=q.r*q.s*(cur===4?2.3:cur===3||cur===5?1.45:1);
    const s=l.clone().negate().normalize(),side=V().crossVectors(up,s).normalize();
    p.copy(s).multiplyScalar(.5).addScaledVector(side,.8).addScaledVector(up,.28).normalize().multiplyScalar(r*(small?9.5:6.6)).add(l);
    ox=small?0:cur===4?-.27:-.24;oy=small?-.24:0}
  to.set([p.x,p.y,p.z,l.x,l.y,l.z,ox,oy]);
}
function look(){cam.position.set(now[0],now[1],now[2]);cam.lookAt(now[3],now[4],now[5]);cam.setViewOffset(W,H,-now[6]*W,-now[7]*H,W,H);cam.updateMatrixWorld()}
function step(dt){const w=5.2;for(let n=Math.ceil(dt/.008),h=dt/n;n>0;n--)for(let i=0;i<8;i++){vel[i]+=((to[i]-now[i])*w*w-2*w*vel[i])*h;now[i]+=vel[i]*h}}
const snap=()=>{target();now.set(to);vel.fill(0)};
function size(){W=box.clientWidth;H=box.clientHeight;if(!W||!H)return;asp=W/H;small=W<=760&&H>=500;gl.setSize(W,H,false);cam.aspect=asp;place(0);snap()}
function place(dt){
  const still=paused||calm.matches;flow+=((still||cur>=0?0:1)-flow)*Math.min(1,dt*4);
  for(let i=0;i<turn.length;i++)turn[i]*=Math.exp(-dt*1.7);
  {const e=grown(.25,1.7);belt.scale.setScalar(.1+.9*e);dust.userData.in=e;orbits.scale.setScalar(Math.max(.01,grown(.3,1.5)))}
  beltY-=dt*(.02*flow+turn[TOOLS]*.35);orbits.visible=cur!==TOOLS;belt.rotation.y=beltY+(1-grown(.25,1.7))*3;
  P.forEach((q,i)=>{
    if(held!==i){q.a+=(SPD[i]*flow*(hov===i&&cur<0?0:1)+q.w)*dt;q.w*=Math.exp(-dt*1.1)}
    /* a quick spring, so the planet pops up and settles */
    const on=hov===i&&cur<0?1:0;if(calm.matches){q.h=on;q.hv=0}else for(let n=0;n<4;n++){q.hv+=((on-q.h)*260-q.hv*21)*dt/4;q.h+=q.hv*dt/4}
    const k=Math.max(0,Math.min(1,q.h)),dm=q.u.dim;q.u.hot.value=k;dm.value+=((hov>=0&&cur<0&&!on?1:0)-dm.value)*(1-Math.exp(-dt*9));
    q.s=(small?1.5:1.15)*(1+q.h*.36);
    const at=i===4?arrived:.45+RANK[i]*.14,e=q.in=grown(at,1.3),a=q.a-(1-e)*2,R=ORB[i]*(.2+.8*e),z=pop(Math.max(0,Math.min(1,(born-at)/.9)));
    q.g.position.set(Math.cos(a)*R,0,Math.sin(a)*R);q.g.scale.setScalar(Math.max(.001,q.r*q.s*z));q.g.visible=z>0&&(cur<0||cur===i||cur!==TOOLS&&!small);
    const o=rings[i];o.visible=k>.01&&cur<0;o.material.opacity=k*.95;o.position.copy(q.g.position);o.scale.setScalar(q.r*q.s*2/.67*(i===5?2.3:i===4?1.9:1.2)*(.72+.28*q.h));
    if(i===4){key.intensity=.9*(1-dm.value*.6)+k*.1;satMats.forEach(m=>m.envMapIntensity=m.userData.e*(1-dm.value*.6+k*.12))}
    q.u.t.value=time;q.u.L.value.copy(q.g.position).negate().setY(1);
    if(!still)q.y+=dt*.07;
    q.m.rotation.y=(i===2?-q.a:q.y)-turn[i];
  });
  moons.forEach(o=>{const a=o.o+time*.5/o.d,u=P[3].u;o.m.position.set(Math.cos(a)*o.d,Math.sin(a+o.o)*.35,Math.sin(a)*o.d);o.m.scale.setScalar(o.r);o.u.dim.value=u.dim.value;o.u.hot.value=u.hot.value;o.u.L.value.copy(u.L.value)});
  sunR+=((cur<0||cur===TOOLS?2.25:small?.01:1.2)-sunR)*(1-Math.exp(-dt*5));sun.scale.setScalar(Math.max(.001,sunR*pop(Math.min(1,born/.8))));glow.scale.setScalar(4.6+3*Math.max(0,1-born/1.4));
  if(sat){sat.lookAt(cam.position);sat.rotateZ(-.5);sat.rotateY(-.95+Math.sin(time*.3)*.14-turn[4]/3);sat.rotateX(.1)}
  beltHot+=((hov===TOOLS&&cur<0?1:0)-beltHot)*(1-Math.exp(-dt*11));dimB+=((hov>=0&&hov!==TOOLS&&cur<0?1:0)-dimB)*(1-Math.exp(-dt*9));
  dust.color.setScalar(1+beltHot*.06);dust.opacity=(.8+beltHot*.2-dimB*.5)*dust.userData.in;grow.value=1+beltHot*1.5;beltY-=dt*beltHot*.16*(still?0:1);
  sm.uniforms.t.value=time;sm.uniforms.dim.value=cur<0?Math.max(dimB,beltHot):0;glow.material.opacity=1-sm.uniforms.dim.value*.55;
  orbits.children.forEach(l=>{const h=hov>=0&&hov<TOOLS&&cur<0&&ORB[hov]===l.userData.r;l.material.opacity+=((h?.7:hov>=0&&cur<0?.07:.15)-l.material.opacity)*(1-Math.exp(-dt*9))});
}
const light=i=>{if(i===hov)return;hov=i;onLight(i)};
cv.addEventListener('pointerleave',()=>light(-1));

/* pointer: tap opens, drag turns the sky, dragging a planet flings it */
const ray=new THREE.Raycaster(),pt=new THREE.Vector2(),plane=new THREE.Plane(up,0);
const aim=e=>{const r=cv.getBoundingClientRect();pt.set((e.clientX-r.left)/W*2-1,1-(e.clientY-r.top)/H*2);ray.setFromCamera(pt,cam)};
const hit=e=>{aim(e);let best=-1,bd=1e9;P.forEach((q,i)=>{if(q.in<.5)return;const d=ray.ray.distanceToPoint(q.g.position),z=q.g.position.distanceTo(cam.position);if(d<Math.max(q.r*q.s*1.15,z*(small?.035:.018))&&z<bd){bd=z;best=i}});return best};
const onBelt=e=>{aim(e);return cur<0&&ray.ray.intersectPlane(plane,tmp)&&Math.abs(Math.hypot(tmp.x,tmp.z)-BELT)<.85};
const angAt=e=>{aim(e);return ray.ray.intersectPlane(plane,tmp)?Math.atan2(tmp.z,tmp.x):0};
cv.addEventListener('pointerdown',e=>{if(down||e.button)return;cv.setPointerCapture(e.pointerId);const i=hit(e);down={id:e.pointerId,x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,t:e.timeStamp,i,moved:false,v:0};vaz=0;
  if(cur<0&&i>=0){held=i;P[i].w=0;down.off=P[i].a-angAt(e)}
  /* fingers can't hover, so a planet lights up as soon as it's pressed */
  if(cur<0&&e.pointerType==='touch')light(i>=0?i:onBelt(e)?TOOLS:-1);cv.classList.add('grab')});
cv.addEventListener('pointermove',e=>{
  if(!down){const h=hit(e),b=h<0&&onBelt(e);cv.classList.toggle('hot',cur<0&&(h>=0||b));if(e.pointerType!=='touch')light(cur<0?(b?TOOLS:h):-1);return}
  if(e.pointerId!==down.id)return;
  const dx=e.clientX-down.lx,dy=e.clientY-down.ly,dt=Math.max(.004,(e.timeStamp-down.t)/1000);
  if(!down.moved&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<7)return;
  down.moved=true;down.lx=e.clientX;down.ly=e.clientY;down.t=e.timeStamp;
  if(held>=0){const n=angAt(e)+down.off,q=P[held],da=Math.atan2(Math.sin(n-q.a),Math.cos(n-q.a));q.a+=da;down.v=down.v*.6+da/dt*.4}
  else if(cur<0){az-=dx*.0055;
    /* up and down is a scroll on a touch screen */
    if(e.pointerType!=='touch')el=Math.max(-.05,Math.min(1.5,el+dy*.004*(el<.1&&dy<0||el>1.35&&dy>0?.3:1)));down.v=-dx*.0055/dt;snap()}
});
const lift=e=>{if(!down||e.pointerId!==down.id)return;const d=down,was=held,fresh=e.timeStamp-d.t<90&&!calm.matches;down=null;held=-1;cv.classList.remove('grab');if(e.pointerType==='touch')light(-1);
  if(!d.moved){if(e.type==='pointerup')onOpen(d.i>=0?d.i:onBelt(e)?TOOLS:-1)}
  else if(!fresh)return;
  else if(was>=0)P[was].w=Math.max(-7,Math.min(7,d.v));
  else if(cur<0)vaz=Math.max(-4,Math.min(4,d.v))};
cv.addEventListener('pointerup',lift);cv.addEventListener('pointercancel',lift);

let last=0,slow=0,seen=0,on=false;
function frame(ms){
  requestAnimationFrame(frame);
  const gap=ms-last,dt=Math.min(.05,gap/1000||0);last=ms;if(!paused&&!calm.matches)time+=dt;
  /* on a device that can't keep up, draw fewer pixels rather than stutter */
  if(gap<250&&++seen){slow+=gap;if(seen===50){const r=gl.getPixelRatio();if(slow/seen>26&&r>.8){gl.setPixelRatio(Math.max(.75,r*.75));gl.setSize(W,H,false)}slow=seen=0}}
  if(vaz&&!down){az+=vaz*dt;vaz*=Math.exp(-dt*2.2);if(Math.abs(vaz)<.002)vaz=0}
  if(on)born+=dt*rate;else return;
  if(!down)el+=(Math.max(.1,Math.min(1.35,el))-el)*(1-Math.exp(-dt*10));
  place(dt);target();if(calm.matches){now.set(to);vel.fill(0)}else step(dt);
  look();gl.render(scene,cam);
  const put=[];if(cur<0)[...P,0].forEach((q,i)=>{if(q)tp.copy(q.g.position);else beltAt(0,tp);const z=tp.distanceTo(cam.position);tp.project(cam);const r=(q?q.r*(small?1.5:1.15)*(i===4?2.35:i===5?1.95:1.06):.3)/z/.315*H/2,b=labs[i];
    const x=(tp.x+1)/2*W,cy=(1-tp.y)/2*H,y=cy+r>H-46?cy-r*.8-40:cy+r;const w=b.offsetWidth;b.style.translate=`${Math.round(Math.max(4,Math.min(W-w-4,x-w/2))*10)/10}px ${Math.round(y*10)/10}px`;
    /* two labels never sit on top of each other: the later one steps aside */
    const cx=x-w/2,clash=hov!==i&&put.some(o=>Math.abs(o.y-y)<26&&cx<o.x+o.w+4&&o.x<cx+w+4);const off=clash||(q?q.in:grown(.25,1.7))<.93;b.style.opacity=off?0:'';b.style.pointerEvents=off?'none':'';if(!clash)put.push({x:cx,y,w})});
}
born=99;new ResizeObserver(size).observe(box);size();look();
/* prepare one material at a time, so the page keeps answering while the graphics card gets ready */
const nap=(ms=0)=>new Promise(r=>setTimeout(r,ms)),known=new Set();
async function warm(root,gap){const all=[];scene.traverse(o=>{if(o.material)all.push(o)});const mine=[];root.traverse(o=>{if(o.material&&!known.has(o.material.fragmentShader||o.material)){known.add(o.material.fragmentShader||o.material);mine.push(o)}});
  for(const o of mine){const shown=root.visible,cull=o.frustumCulled;all.forEach(x=>x.layers.set(1));o.layers.set(0);o.frustumCulled=false;root.visible=true;gl.render(scene,cam);all.forEach(x=>x.layers.set(0));o.frustumCulled=cull;root.visible=shown;if(on)gl.render(scene,cam);await nap(gap)}}
let start;const ready=new Promise(r=>start=r);(async()=>{await warm(scene,0);on=true;born=first;place(0);gl.render(scene,cam);await nap();requestAnimationFrame(frame);start();
  while(born<2.6&&cur<0)await nap(100);
  const v=voyager(gl,glow.material.map);P[4].g.add(v.model);P[4].g.visible=false;await nap(60);await warm(P[4].g,cur===4?0:60);
  ({model:sat,materials:satMats}=v);arrived=calm.matches?-9:born;
})().catch(e=>console.warn("Part of the sky could not be drawn.",e));
return{ready,open(i){if(i>=0)skip();if(i!==cur&&i>=0&&!paused&&!calm.matches)turn[i]=Math.PI*6;cur=i;light(-1)},light,pause(on){paused=on}};
}
