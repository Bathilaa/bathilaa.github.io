/* The interactive sky: a little solar system that works as the menu.
   Planet order everywhere: 0 About, 1 Projects, 2 Research, 3 People, 4 Contact (Voyager 1), 5 Organisations, 6 Reading. 7 is the Tool belt.
   phone is for the sky at the top of the phone page, which never opens a planet.
   startSky returns {ready, done, open(i), light(i), pause(on)}. done resolves when Voyager 1 has arrived too. ready resolves once everything can be drawn without a stall. It throws if WebGL is missing, and the page then stays a normal scrolling page. */
function startSky({canvas:cv,box,labs,colors,tints,onOpen,onLight,phone=false}){
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),C=h=>new THREE.Color(h);
const calm=matchMedia('(prefers-reduced-motion:reduce)');
const gl=new THREE.WebGLRenderer({canvas:cv,antialias:true});
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(35,1,.1,400);
let cur=-1,paused=false;
const most=Math.min(devicePixelRatio,phone?3:2),dotSize={value:most};gl.setPixelRatio(most);
const fit=sharpness(most,phone?2:1.5,r=>{gl.setPixelRatio(r);dotSize.value=r;gl.setSize(W,H,false)});
gl.setClearColor(getComputedStyle(document.documentElement).getPropertyValue('--bg').trim());
const ORB=[5.1,9.9,9.9,12.8,12.8,12.8,9.9],SPD=[.065,.045,.045,.035,.035,.035,.045],A0=[5.75,1.75,4.1,3.2,6.72,5.15,6.1],BELT=7.5,TOOLS=7;
const{P,moons,ring,glow,key,sun,sm,rocks}=bodies(scene);P.forEach((q,i)=>Object.assign(q,{a:A0[i],w:0,s:1,h:0,hv:0,y:0}));
/* Voyager 1 is by far the slowest thing to prepare, so it comes last, once the planets are up */
let sat=null,satMats=[];

/* stars */
{const n=2200,p=new Float32Array(n*3),z=new Float32Array(n),k=new Float32Array(n);for(let i=0;i<n;i++){const v=V().randomDirection().multiplyScalar(150+Math.random()*60);p.set([v.x,v.y,v.z],i*3);z[i]=.8+Math.pow(Math.random(),9)*3.6;k[i]=Math.random()}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('z',new THREE.BufferAttribute(z,1));g.setAttribute('k',new THREE.BufferAttribute(k,1));
 const o=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{d:dotSize},vertexShader:'attribute float z,k;varying float q;uniform float d;void main(){q=k;gl_PointSize=z*d*1.25;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float q;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(mix(vec3(.72,.78,1.),vec3(1.,.86,.8),q),smoothstep(.5,.15,r)*(.35+.6*q));}'}));o.frustumCulled=false;scene.add(o)}
/* orbits */
const line=(pts,c,o)=>{const l=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false}));return l};
const circ=r=>Array.from({length:240},(_,i)=>V(Math.cos(i/120*Math.PI)*r,0,Math.sin(i/120*Math.PI)*r));
const faint=phone?.26:.15,orbits=new THREE.Group();scene.add(orbits);new Set(ORB).forEach(r=>{const l=line(circ(r),'#cfc6ff',faint);l.userData={r,in:()=>part(FROM[ORB.indexOf(r)]+LONG*.6,1.2)};orbits.add(l)});
/* the ring of light that opens around whatever you point at */
const rc=document.createElement('canvas');rc.width=rc.height=256;{const x=rc.getContext('2d'),g=x.createRadialGradient(128,128,60,128,128,128);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.34,'rgba(255,255,255,.3)');g.addColorStop(.5,'rgba(255,255,255,.14)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,256,256);x.strokeStyle='#fff';x.lineWidth=3.5;x.beginPath();x.arc(128,128,86,0,7);x.stroke()}
const rt=new THREE.CanvasTexture(rc),rings=P.map((q,i)=>{const o=new THREE.Sprite(new THREE.SpriteMaterial({map:rt,color:C(colors[i]).lerp(C('#ffffff'),.4),transparent:true,depthWrite:false,opacity:0}));scene.add(o);return o});
/* the tool belt: a fine band of dust, tinted in five stretches, one for each group of skills */
const belt=new THREE.Group(),{m:band,mat:dust,grow}=rocks(4200,BELT,.42,.07,.009,f=>{f*=tints.length;const j=f|0,e=Math.max(0,(f-j-.8)/.2);return C(tints[j]).lerp(C(tints[(j+1)%tints.length]),e).lerp(C('#7466b4'),.15)});belt.add(band);scene.add(belt);
let beltY=-.9;
const beltAt=(a,o)=>o.set(Math.cos(a-belt.rotation.y)*BELT,0,Math.sin(a-belt.rotation.y)*BELT);

/* The opening, about eight seconds on one clock (born, in seconds): a cloud falls in and the star lights up, what's left spreads into a disc with rings,
   then each ring gathers into its planet, from the inside out. The dust that never became a planet is the tool belt. A click, a key or going to a section hurries it along. */
const LIT=2.2,LONG=1.9,FROM=[3,3.5,4,5.05,0,5.5,4.5],END=8.3,HOME=[0,1,2,3,5,6];
const part=(from,long)=>Math.max(0,Math.min(1,(born-from)/long)),ease=t=>t*t*(3-2*t);
let born=calm.matches?99:0,first=born,rate=1,arrived=1e9;
/* in full on a first visit or a refresh, quicker when coming back from another page */
try{if(sessionStorage.born&&performance.getEntriesByType('navigation')[0]?.type!=='reload')rate=2;sessionStorage.born=1}catch(e){}
let busy=0;const skip=()=>rate=14;['click','keydown'].forEach(e=>addEventListener(e,skip));['pointerdown','wheel','keydown','touchmove'].forEach(e=>addEventListener(e,()=>busy=performance.now(),{passive:true}));
const cloud=(()=>{const n=phone?10000:17000,R=Math.random,p=new Float32Array(n*3),to=new Float32Array(n*4),my=new Float32Array(n*4),bump=()=>(R()+R()+R())/1.5-1;
  /* a lumpy cloud: most of the dust starts near one of a few knots */
  const knots=Array.from({length:9},()=>V().randomDirection().multiplyScalar(4+R()*8).multiply(V(1,.55,1)));
  for(let i=0;i<n;i++){const v=V().randomDirection().multiplyScalar(R()<.6?Math.pow(R(),.6)*5:3+R()*11).multiply(V(1,.6,1));if(R()<.75)v.add(knots[i%9]);if(v.length()>14)v.setLength(9+R()*5);p.set([v.x,v.y,v.z],i*3);
    /* home: 0 to 5 a planet, 6 the tool belt, 7 the star */
    const k=R(),home=k<.62?i%6:k<.73?6:7,puff=R()<.012;
    to.set([home<6?ORB[HOME[home]]:home<7?BELT:.4,bump()*(home<6?.62:.5),(R()*2-1)*Math.PI,bump()*.16],i*4);
    my.set([home,R(),puff?2.6+R()*2.4:.035+Math.pow(R(),6)*.09,puff?1:0],i*4)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('to',new THREE.BufferAttribute(to,4));g.setAttribute('my',new THREE.BufferAttribute(my,4));
  const u={b:{value:0},px:{value:1},at:{value:[0,0,0,0,0,0]},from:{value:HOME.map(i=>FROM[i])},tint:{value:HOME.map(i=>C(colors[i]))}};
  const o=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:u,vertexShader:`
attribute vec4 to,my;uniform float b,px,at[6],from[6];uniform vec3 tint[6];varying vec4 c;varying float soft;
void main(){
 int k=int(my.x+.5);float e=my.y,fall=smoothstep(0.,1.,(b-e*.7)/${(LIT+.1).toFixed(1)}),end=4.6,A=0.,u=0.;vec3 hue=vec3(.55,.5,.85);
 for(int i=0;i<6;i++)if(i==k){end=from[i]+${LONG};A=at[i];hue=tint[i];float s=clamp((b-from[i]-e*${(LONG*.5).toFixed(3)})/${(LONG*.5).toFixed(3)},0.,1.);u=s*s*(1.6-.6*s);}
 /* everything turns the same way, faster close to the star, and slows into step with its planet */
 float g=max(0.,1.-b/end),turn=-g*g*(k==7?7.:30./to.x),far=1.-u,ang=A+to.z*far+turn;
 float R=to.x+to.y*far+(k<6?.9*(1.-smoothstep(1.6,3.,b))*sin(e*40.):0.);
 vec3 disc=vec3(cos(ang)*R,to.w*far,sin(ang)*R);
 if(k<6){float w=e*50.+b*5.;disc+=vec3(cos(w),sin(e*91.),sin(w))*u*far*2.2;}
 float q=turn*.35,cs=cos(q),sn=sin(q);vec3 p=position*(1.-.12*b);p=vec3(p.x*cs-p.z*sn,p.y,p.x*sn+p.z*cs);
 p=mix(p,disc,fall);vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=max(1.5,my.z*px/-m.z);
 float a=smoothstep(0.,.7,b-e*.4),heat=exp(-length(p)*.17)*smoothstep(.6,${LIT},b);
 vec3 mist=mix(vec3(.42,.4,.95),vec3(.95,.5,.75),smoothstep(-6.,7.,position.x+position.y));
 c.rgb=mix(mix(mist,mix(hue,vec3(1.,.85,.75),.25),fall),vec3(1.,.62,.32),heat*.85);
 a*=k==7?1.-smoothstep(.85,1.,fall):k==6?1.-smoothstep(3.3,4.8,b):1.-smoothstep(.9,1.,u);
 c.a=a*(my.w>.5?.06*(1.-smoothstep(.55,1.,fall)):.75);soft=my.w;}`,
  fragmentShader:'varying vec4 c;varying float soft;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c.rgb,c.a*(soft>.5?pow(max(0.,1.-r),2.):smoothstep(1.,.35,r)));}'}));o.frustumCulled=false;scene.add(o);return{o,u}})();
/* camera on critically damped springs: px py pz lx ly lz ox oy */
const now=new Float64Array(8),vel=new Float64Array(8),to=new Float64Array(8);
let sunR=2.25,az=.5,el=.56,vaz=0,W=1,H=1,asp=1,time=0,flow=1;
/* how much of its arrival spin each one still has to turn, in radians */
const turn=[0,0,0,0,0,0,0,0];
let hov=-1,beltHot=0,dimB=0,held=-1,down=null;
const up=V(0,1,0),tmp=V(),tp=V();
function target(){
  const T=Math.tan(17.5*Math.PI/180),p=V(),l=V();let ox=0,oy=0;
  if(cur<0){const e=phone?Math.min(1.35,el+.4):el,hr=Math.max(20,W*.05)+(W<1100?320:390),far=Math.max(phone?15.6/(T*asp)*W/(W-44):17/(T*asp)*(W<1100?.95:.83)*W/(W-hr),(phone?14:12)/T)*(1-(phone?.12:.3)*(1-ease(part(.6,5.2))));
    p.set(Math.sin(az)*Math.cos(e),Math.sin(e),Math.cos(az)*Math.cos(e)).multiplyScalar(far);
    ox=phone?-22/W:hr/2/W;oy=phone?-.035:.03;
  }else if(cur===TOOLS){const d=16.3/(T*asp);p.set(Math.sin(az)*.62,.78,Math.cos(az)*.62).multiplyScalar(d);ox=-.24;oy=0;
  }else{const q=P[cur];l.copy(q.g.position);const r=q.r*q.s*(cur===4?2.3:cur===3||cur===5?1.45:1);
    const s=l.clone().negate().normalize(),side=V().crossVectors(up,s).normalize();
    p.copy(s).multiplyScalar(.5).addScaledVector(side,.8).addScaledVector(up,.28).normalize().multiplyScalar(r*6.6).add(l);
    ox=cur===4?-.27:-.24;oy=0}
  to.set([p.x,p.y,p.z,l.x,l.y,l.z,ox,oy]);
}
function look(){cam.position.set(now[0],now[1],now[2]);cam.lookAt(now[3],now[4],now[5]);cam.setViewOffset(W,H,-now[6]*W,-now[7]*H,W,H);cam.updateMatrixWorld()}
function step(dt){const w=5.2;for(let n=Math.ceil(dt/.008),h=dt/n;n>0;n--)for(let i=0;i<8;i++){vel[i]+=((to[i]-now[i])*w*w-2*w*vel[i])*h;now[i]+=vel[i]*h}}
const snap=()=>{target();now.set(to);vel.fill(0)};
function size(){W=box.clientWidth;H=box.clientHeight;if(!W||!H)return;asp=W/H;gl.setSize(W,H,false);cam.aspect=asp;place(0);snap();wake()}
function place(dt){
  const still=paused||calm.matches;flow+=((still||cur>=0?0:1)-flow)*Math.min(1,dt*4);
  for(let i=0;i<turn.length;i++)turn[i]*=Math.exp(-dt*1.7);
  dust.userData.in=ease(part(3.3,1.5));band.visible=born>3.3;cloud.o.visible=!on||born<END;cloud.u.b.value=born;cloud.u.px.value=H*gl.getPixelRatio()/.63*(phone?1.7:1.1);HOME.forEach((i,k)=>cloud.u.at.value[k]=P[i].a);
  beltY-=dt*(.02*flow+turn[TOOLS]*.35);orbits.visible=cur!==TOOLS;belt.rotation.y=beltY;
  P.forEach((q,i)=>{
    if(held!==i){q.a+=(SPD[i]*flow*(hov===i&&cur<0?0:1)+q.w)*dt;q.w*=Math.exp(-dt*1.1)}
    /* a quick spring, so the planet pops up and settles */
    const on=hov===i&&cur<0?1:0;if(calm.matches){q.h=on;q.hv=0}else for(let n=0;n<4;n++){q.hv+=((on-q.h)*260-q.hv*21)*dt/4;q.h+=q.hv*dt/4}
    const k=Math.max(0,Math.min(1,q.h)),dm=q.u.dim;q.u.hot.value=k;dm.value+=((hov>=0&&cur<0&&!on?1:0)-dm.value)*(1-Math.exp(-dt*9));
    q.s=(phone?1.5:1.15)*(1+q.h*.36);
    /* a planet gathers dust as a lump of hot rock, then clears into glass. Voyager 1 isn't made of dust, so it flies in */
    const fly=i===4?1-Math.pow(1-part(arrived,1.8),4):1,z=i===4?ease(part(arrived,.9)):Math.pow(ease(part(FROM[i]+LONG*.3,LONG*.75)),.7),a=q.a-(1-fly)*1.2,R=ORB[i]*(1+.35*(1-fly));
    q.u.raw.value=1-part(FROM[i]+LONG*.85,.9);q.in=i===4?part(arrived+.8,.6):part(FROM[i]+LONG,.4);
    q.g.position.set(Math.cos(a)*R,0,Math.sin(a)*R);q.g.scale.setScalar(Math.max(.001,q.r*q.s*z));q.g.visible=z>0&&(cur<0||cur===i||cur!==TOOLS);
    const o=rings[i];o.visible=k>.01&&cur<0;o.material.opacity=k*.95;o.position.copy(q.g.position);o.scale.setScalar(q.r*q.s*2/.67*(i===5?2.3:i===4?1.9:1.2)*(.72+.28*q.h));
    if(i===4){key.intensity=.9*(1-dm.value*.6)+k*.1;satMats.forEach(m=>m.envMapIntensity=m.userData.e*(1-dm.value*.6+k*.12))}
    q.u.t.value=time;q.u.L.value.copy(q.g.position).negate().setY(1);
    if(!still)q.y+=dt*.07;
    q.m.rotation.y=(i===2?-q.a:q.y)-turn[i];
  });
  moons.forEach(o=>{const a=o.o+time*.5/o.d,u=P[3].u;o.m.position.set(Math.cos(a)*o.d,Math.sin(a+o.o)*.35,Math.sin(a)*o.d);o.m.scale.setScalar(Math.max(.001,o.r*ease(part(FROM[3]+LONG+o.o*.05,.7))));o.u.dim.value=u.dim.value;o.u.hot.value=u.hot.value;o.u.L.value.copy(u.L.value)});
  sunR+=((cur<0||cur===TOOLS?2.25:1.2)-sunR)*(1-Math.exp(-dt*5));ring.material.uniforms.on.value=ease(part(FROM[5]+LONG-.2,1));
  /* before the star lights up there is only a warm glow, then a soft flash */
  const lit=ease(part(LIT-.1,1.1)),flash=born<LIT?0:Math.exp((LIT-born)*2)*part(LIT,.25);sun.scale.setScalar(Math.max(.001,sunR*(.08+.92*lit)));sun.visible=born>LIT-.1;glow.scale.setScalar(4.6+7*flash);
  const pre=ease(part(.3,LIT-.3));glow.visible=true;
  if(sat){sat.lookAt(cam.position);sat.rotateZ(-.5);sat.rotateY(-.95+Math.sin(time*.3)*.14-turn[4]/3);sat.rotateX(.1)}
  beltHot+=((hov===TOOLS&&cur<0?1:0)-beltHot)*(1-Math.exp(-dt*11));dimB+=((hov>=0&&hov!==TOOLS&&cur<0?1:0)-dimB)*(1-Math.exp(-dt*9));
  dust.color.setScalar(1+beltHot*.06);dust.opacity=(.8+beltHot*.2-dimB*.5)*dust.userData.in;grow.value=1+beltHot*1.5;beltY-=dt*beltHot*.16*(still?0:1);
  sm.uniforms.t.value=time;sm.uniforms.dim.value=cur<0?Math.max(dimB,beltHot):0;glow.material.opacity=(1-sm.uniforms.dim.value*.55)*lit+(1-lit)*pre*.8;
  orbits.children.forEach(l=>{const h=hov>=0&&hov<TOOLS&&cur<0&&ORB[hov]===l.userData.r;l.material.opacity+=((h?.7:hov>=0&&cur<0?.07:faint*l.userData.in())-l.material.opacity)*(1-Math.exp(-dt*9))});
}
const light=i=>{if(i===hov)return;hov=i;wake();onLight(i)};
/* paused or with reduced motion, drawing stops once everything has settled, and any of these starts it again */
let woke=0;const wake=()=>woke=performance.now();['pointerdown','pointermove','pointerup','pointercancel'].forEach(e=>cv.addEventListener(e,wake));
cv.addEventListener('pointerleave',()=>light(-1));

/* pointer: tap opens, drag turns the sky, dragging a planet flings it */
const ray=new THREE.Raycaster(),pt=new THREE.Vector2(),plane=new THREE.Plane(up,0);
const aim=e=>{const r=cv.getBoundingClientRect();pt.set((e.clientX-r.left)/W*2-1,1-(e.clientY-r.top)/H*2);ray.setFromCamera(pt,cam)};
const hit=e=>{aim(e);let best=-1,bd=1e9;P.forEach((q,i)=>{if(q.in<.5)return;const d=ray.ray.distanceToPoint(q.g.position),z=q.g.position.distanceTo(cam.position);if(d<Math.max(q.r*q.s*1.15,z*(phone?.035:.018))&&z<bd){bd=z;best=i}});return best};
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

let last=0,on=false,inView=true;new IntersectionObserver(e=>inView=e[0].isIntersecting).observe(cv);
function frame(ms){
  requestAnimationFrame(frame);if(!inView){if(on&&born<END)skip(),born+=.05;return}
  const gap=ms-last,dt=Math.min(.05,gap/1000||0);last=ms;if(!paused&&!calm.matches)time+=dt;
  if((paused||calm.matches)&&sat&&!down&&performance.now()-woke>6000)return;
  if(sat)fit(gap);
  if(vaz&&!down){az+=vaz*dt;vaz*=Math.exp(-dt*2.2);if(Math.abs(vaz)<.002)vaz=0}
  if(on)born+=Math.min(.1,gap/1000||0)*rate;else return;
  if(!down)el+=(Math.max(.1,Math.min(1.35,el))-el)*(1-Math.exp(-dt*10));
  place(dt);target();if(calm.matches){now.set(to);vel.fill(0)}else step(dt);
  look();gl.render(scene,cam);
  const put=[];if(cur<0)[...P,0].forEach((q,i)=>{if(q)tp.copy(q.g.position);else beltAt(0,tp);const z=tp.distanceTo(cam.position);tp.project(cam);const r=(q?q.r*(phone?1.5:1.15)*(i===4?2.35:i===5?1.95:1.06):.3)/z/.315*H/2,b=labs[i];
    const x=(tp.x+1)/2*W,cy=(1-tp.y)/2*H,y=cy+r>H-(phone?28:76)?cy-r*.8-40:cy+r;const w=b.offsetWidth;b.style.translate=`${Math.round(Math.max(4,Math.min(W-w-(phone?40:4),x-w/2))*10)/10}px ${Math.round(y*10)/10}px`;
    /* two labels never sit on top of each other: the later one steps aside */
    const cx=x-w/2,clash=hov!==i&&put.some(o=>Math.abs(o.y-y)<26&&cx<o.x+o.w+4&&o.x<cx+w+4);const off=clash||(q?q.in:part(4.4,.4))<.93;b.style.opacity=off?0:'';b.style.pointerEvents=off?'none':'';if(!clash)put.push({x:cx,y,w})});
}
born=99;new ResizeObserver(size).observe(box);size();look();
/* prepare one material at a time, so the page keeps answering while the graphics card gets ready */
const nap=(ms=0)=>new Promise(r=>setTimeout(r,ms)),known=new Set();
async function warm(root,gap){const all=[];scene.traverse(o=>{if(o.material)all.push(o)});const mine=[];root.traverse(o=>{if(o.material&&!known.has(o.material.fragmentShader||o.material)){known.add(o.material.fragmentShader||o.material);mine.push(o)}});
  for(const o of mine){const shown=root.visible,cull=o.frustumCulled;all.forEach(x=>x.layers.set(1));o.layers.set(0);o.frustumCulled=false;root.visible=true;gl.render(scene,cam);all.forEach(x=>x.layers.set(0));o.frustumCulled=cull;root.visible=shown;if(on)gl.render(scene,cam);await nap(gap)}}
let start;const ready=new Promise(r=>start=r),done=(async()=>{await warm(scene,0);on=true;born=first;size();gl.render(scene,cam);await nap();requestAnimationFrame(frame);start();
  /* it takes a moment to build, so not in the middle of someone's scroll */
  while(cur!==4&&(born<END||performance.now()-busy<900))await nap(100);
  const v=voyager(gl,glow.material.map);P[4].g.add(v.model);P[4].g.visible=false;await nap(60);await warm(P[4].g,cur===4?0:60);
  ({model:sat,materials:satMats}=v);arrived=calm.matches?-9:born;wake();
})().catch(e=>console.warn("Part of the sky could not be drawn.",e));
return{ready,done,open(i){if(i>=0)skip();if(i!==cur&&i>=0&&!paused&&!calm.matches)turn[i]=turn[i]%(Math.PI*6)+Math.PI*6;cur=i;wake();light(-1)},light,pause(on){paused=on;wake()}};
}
