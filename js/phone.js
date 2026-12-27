/* Phones: one normal scrolling page. The solar system is at the top, then a big planet for each section, with a spaceship keeping your place.
   index.html adds "phone" to the page when the screen is small and WebGL works. If anything here fails, "phone" goes and a plain page is left. */
if(document.documentElement.classList.contains('phone')){
const $=i=>document.getElementById(i),root=document.documentElement,calm=matchMedia('(prefers-reduced-motion:reduce)');
const plain=()=>root.classList.remove('phone');
const secs=[...document.querySelectorAll('.sec')],byIndex=[...secs].sort((a,b)=>a.dataset.i-b.dataset.i),name=s=>s.querySelector('h2').textContent,tint=e=>e.style.getPropertyValue('--c').trim();
const tints=[...document.querySelectorAll('.kit')].map(tint);

$('labels').innerHTML=byIndex.map((s,i)=>`<button class="lab" data-i="${i}" tabindex="-1">${name(s)}</button>`).join('');
const labs=[...$('labels').children],visit=s=>location.hash===`#${s.id}`?s.scrollIntoView():location.hash=s.id;
$('labels').onclick=e=>{const b=e.target.closest('.lab');if(b)visit(byIndex[b.dataset.i])};
secs.forEach(s=>s.prepend(Object.assign(document.createElement('canvas'),{className:'planet'})));
document.querySelectorAll('.row').forEach(r=>{const c=r.firstChild.cloneNode(true);c.setAttribute('aria-hidden','true');r.append(c);r.classList.add('twin')});

/* projects and research become cards you swipe sideways, with the pictures from their own pages */
for(const s of['projects','research'].map($)){
  const list=s.querySelector('.list');list.classList.add('pics');
  for(const li of list.children){const box=document.createElement('div');box.className='pic';box.append(li.querySelector('.ic').cloneNode(true));li.prepend(box)}
  const url=s.querySelector('.full').href;
  fetch(url).then(r=>r.ok?r.text():Promise.reject(r.status)).then(t=>{const page=new DOMParser().parseFromString(t,'text/html');
    for(const li of list.children){const fig=page.getElementById(li.querySelector('a').hash.slice(1))?.querySelector('figure'),art=fig?.querySelector('img,svg');if(!art)continue;
      if(art.tagName==='IMG'){art.src=new URL(art.getAttribute('src'),url).href;art.alt=''}else{art.removeAttribute('role');art.setAttribute('aria-hidden','true')}
      const box=li.querySelector('.pic');box.replaceChildren(document.importNode(art,true));if(/^Illustration/.test(fig.querySelector('figcaption')?.textContent))box.insertAdjacentHTML('beforeend','<span>Illustration</span>')}
  }).catch(e=>console.warn('The card pictures could not be loaded.',e));
}

/* the pause button lives in the menu here */
let sky,big,paused=false;const pause=$('pause');pause.append(document.createElement('span'));$('nav').append(pause);
const label=()=>pause.lastChild.textContent=paused?'Play movement':'Pause movement';label();pause.removeAttribute('aria-label');
pause.onclick=()=>{paused=!paused;sky?.pause(paused);big?.pause(paused);root.classList.toggle('still',paused);label()};

/* the ship: each dot is where a section's name reaches the upper part of the screen */
const stops=[$('hero'),...secs],links=[...$('nav').querySelectorAll('a')];let tops=[];
const measure=()=>{const max=root.scrollHeight-innerHeight;tops=stops.map((s,i)=>i?Math.min(max,s.getBoundingClientRect().top+scrollY):0);follow()};
const ship=startShip({down:true,stops:stops.map((s,i)=>[s.id,i?name(s):'Start']),onDrag:p=>{const k=Math.min(tops.length-2,Math.floor(p));scrollTo({top:tops[k]+(tops[k+1]-tops[k])*(p-k),behavior:'instant'})}});
function follow(){const y=Math.max(0,scrollY);let k=0;while(k<tops.length-2&&y>=tops[k+1])k++;const p=k+Math.max(0,Math.min(1,(y-tops[k])/Math.max(1,tops[k+1]-tops[k])));ship.at(p);
  const here=stops[Math.round(p)].id;links.forEach(a=>a.hash==='#'+here?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'))}
let due=false;addEventListener('scroll',()=>{if(!due){due=true;requestAnimationFrame(()=>{due=false;follow()})}},{passive:true});
new ResizeObserver(measure).observe(document.body);addEventListener('resize',measure);measure();
if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:'instant'});

const load=src=>new Promise((ok,no)=>document.head.append(Object.assign(document.createElement('script'),{src,async:false,onload:ok,onerror:no})));
Promise.all(['vendor/three.min.js','js/voyager.js','js/bodies.js','js/scene.js'].map(load)).then(async()=>{
  sky=startSky({phone:true,canvas:$('sky'),box:$('system'),labs,colors:byIndex.map(tint),tints,onOpen:i=>{if(i>=0)visit(byIndex[i])},onLight:i=>labs.forEach((b,k)=>b.classList.toggle('on',k===i))});
  $('sky').addEventListener('webglcontextlost',plain);
  await sky.ready;$('site').classList.add('ready');
  big=bigPlanets(byIndex.map(s=>s.querySelector('.planet')),tints);sky.pause(paused);big.pause(paused);
  await sky.done;big.voyager();
}).catch(e=>{console.warn('The planets could not start, showing the plain page.',e);plain()});

/* one renderer draws every big planet that is on screen into its own canvas. A sideways drag spins it, up and down still scrolls */
function bigPlanets(canvases,tints){
  const gl=new THREE.WebGLRenderer({antialias:true,alpha:true}),scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(24,1,.1,100);gl.setClearColor(0,0);gl.setPixelRatio(1);
  const{P,moons,glow,sun,sm}=bodies(scene),belt=new THREE.Group(),FAR=[5.6,5.6,5.8,13.6,12.8,11.4,12];scene.add(belt);sun.scale.setScalar(.95);
  {const n=1500,m=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshBasicMaterial(),n),o=new THREE.Object3D(),g=()=>(Math.random()+Math.random()+Math.random())/1.5-1;
    for(let i=0;i<n;i++){const a=i/n*Math.PI*2,q=2.35+g()*.2;o.position.set(Math.cos(a)*q,g()*.05,Math.sin(a)*q);o.scale.setScalar(.007+Math.random()*.014);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,new THREE.Color(tints[i/n*tints.length|0]))}
    m.frustumCulled=false;belt.add(m)}
  let sat=null,paused=false,last=0,time=0,size=0,lost=false,px=Math.min(devicePixelRatio,3);const fit=sharpness(px,2,r=>px=r);
  const its=canvases.map((cv,i)=>({cv,i,x:cv.getContext('2d'),on:false,spin:0,y:0,drag:null}));
  const see=new IntersectionObserver(es=>es.forEach(e=>{const o=its.find(o=>o.cv===e.target);if(e.isIntersecting&&!o.on&&!calm.matches&&!paused&&o.i!==4)o.spin=5;o.on=e.isIntersecting}),{threshold:.05});
  its.forEach(o=>{see.observe(o.cv);
    o.cv.addEventListener('pointerdown',e=>{if(o.drag)return;o.drag={id:e.pointerId,x:e.clientX,v:0,t:e.timeStamp};o.spin=0;o.cv.setPointerCapture(e.pointerId)});
    o.cv.addEventListener('pointermove',e=>{const d=o.drag;if(d?.id!==e.pointerId)return;const turn=(e.clientX-d.x)*.011;o.y+=turn;d.v=d.v*.5+turn/Math.max(.004,(e.timeStamp-d.t)/1000)*.5;d.x=e.clientX;d.t=e.timeStamp});
    const up=e=>{if(o.drag?.id!==e.pointerId)return;o.spin=calm.matches||e.timeStamp-o.drag.t>90?0:Math.max(-9,Math.min(9,o.drag.v));o.drag=null};o.cv.addEventListener('pointerup',up);o.cv.addEventListener('pointercancel',up)});
  gl.domElement.addEventListener('webglcontextlost',()=>{lost=true;plain()});
  (function frame(ms){
    if(lost)return;requestAnimationFrame(frame);const gap=ms-last,dt=Math.min(.05,gap/1000||0),rest=paused||calm.matches;last=ms;if(!rest)time+=dt;if(sat&&its.some(o=>o.on))fit(gap);
    for(const o of its){if(!o.on||o.i===4&&!sat)continue;const s=Math.round(o.cv.clientWidth*px);if(!s)continue;
      if(o.cv.width!==s)o.cv.width=o.cv.height=s;if(size!==s)gl.setSize(size=s,s,false);
      if(!o.drag){o.y+=((rest||o.i===4?0:.09)+o.spin)*dt;o.spin*=Math.exp(-dt*1.5)}
      const i=o.i,q=P[i];P.forEach((p,k)=>p.g.visible=k===i);sun.visible=belt.visible=i===6;
      cam.position.set(0,i===6?FAR[i]*.42:i===5?1.2:.5,FAR[i]);cam.lookAt(0,0,0);cam.updateMatrixWorld();
      if(q){q.u.t.value=time;q.u.L.value.set(-.75,.65,.7);q.m.rotation.y=o.y}
      if(i===3)moons.forEach(m=>{const a=m.o+time*.5/m.d+o.y*.3;m.m.position.set(Math.cos(a)*m.d*.8,Math.sin(a+m.o)*.3,Math.sin(a)*m.d*.8);m.m.scale.setScalar(m.r);m.u.L.value.copy(q.u.L.value)});
      if(i===4){sat.lookAt(cam.position);sat.rotateZ(-.5);sat.rotateY(-.95+Math.sin(time*.3)*.14+o.y*.6);sat.rotateX(.1)}
      if(i===6){belt.rotation.y=-o.y*.35;sm.uniforms.t.value=time}
      gl.render(scene,cam);o.x.clearRect(0,0,s,s);o.x.drawImage(gl.domElement,0,0);o.cv.classList.add('up');
    }
  })(0);
  return{pause(on){paused=on},voyager(){({model:sat}=voyager(gl,glow.material.map));P[4].g.add(sat)}};
}
}
