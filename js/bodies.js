/* The planets, moons, rings and star, shared by the solar system (js/scene.js) and the big planets on phones (js/phone.js).
   Order: 0 About, 1 Projects, 2 Research, 3 People, 4 Contact (Voyager 1, from js/voyager.js), 5 Organisations, 6 Reading. */
function bodies(scene){
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),C=h=>new THREE.Color(h);
const NOISE=`
float h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}`;
/* raw is 1 while a planet is still a lump of hot rock, and 0 once it is finished */
const VS=NOISE+'uniform float raw;varying vec3 O,N,W;void main(){O=normalize(position);N=normalize(mat3(modelMatrix)*normal);vec3 q=position;if(raw>0.)q*=1.+raw*(ns(O*1.7+5.)-.55)*.6;vec4 w=modelMatrix*vec4(q,1.);W=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
const FS=NOISE+`
varying vec3 O,N,W;uniform vec3 a,b,c,d,L;uniform float kind,t,hot,dim,raw;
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
 if(raw>0.){float k=fbm(O*3.+2.),e=ns(O*8.+1.);vec3 rock=mix(mix(a,vec3(.2,.13,.2),.6),mix(b,vec3(.75,.55,.5),.5),k)*(.3+.95*day)*(.55+.8*e);
  rock+=vec3(1.,.42,.16)*smoothstep(.1,.0,abs(k-.47))*(.35+.75*raw);
  lit=mix(lit,rock,smoothstep(0.,.35,raw-.65*(1.-k)));}
 gl_FragColor=vec4(pow(lit,vec3(1./1.12)),1.);}`;
const HOT=['#7a1f3d','#e8613c','#ffc27a','#5a1036'];
const PAL=[['#123a86','#2f86c9','#7cc48c','#d8c48a'],['#0f5c56','#3fb98a','#dcf5ac','#0c4650'],HOT,['#a8386b','#ff8f9d','#ffd3b8','#ffffff'],['#9cc9ea','#ffffff','#d8f0ff','#ffffff'],['#8f7fd6','#e8dcff','#ffd9c2','#ffffff'],['#9a5f1c','#f5bd52','#fff2cf','#ffffff']],KIND=[1,.4,0,4,5,2,2];
const RAD=[.86,.86,.86,.68,.62,.7,.78];
const ball=new THREE.SphereGeometry(1,96,64),mesh=(g,m,p)=>{const o=new THREE.Mesh(g,m);p.add(o);return o};
const pal=i=>{const o={kind:{value:KIND[i]},t:{value:0},hot:{value:0},dim:{value:0},raw:{value:0},L:{value:V(1)}};['a','b','c','d'].forEach((k,j)=>o[k]={value:C(PAL[i][j])});return o};
const P=RAD.map((r,i)=>{const g=new THREE.Group();scene.add(g);const u=pal(i),m=mesh(ball,new THREE.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:FS}),g);
  m.rotation.z=[.4,.35,.12,-.2,0,.1,-.45][i];m.userData.i=i;return{g,m,u,r}});
/* WASP-121 b is stretched towards its star */
P[2].m.scale.set(1.1,1,1);
/* rings */
const ring=mesh(new THREE.RingGeometry(1.35,2.35,160,1),new THREE.ShaderMaterial({transparent:true,side:2,depthWrite:false,uniforms:{dim:P[5].u.dim,on:{value:1}},vertexShader:'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:NOISE+'uniform float dim,on;varying vec2 q;void main(){float r=(length(q)-1.35),e=smoothstep(0.,.03,r)*smoothstep(1.,.96,r);float k=.35+.65*ns(vec3(r*26.,1.,2.));float gap=smoothstep(.0,.02,abs(r-.62)-.045);gl_FragColor=vec4(mix(vec3(.72,.62,.98),vec3(1.,.88,.8),ns(vec3(r*9.,4.,1.))),e*k*gap*.88*(1.-dim*.6)*smoothstep(0.,.25,on*1.25-r));}'}),P[5].g);
ring.rotation.set(-1.22,.32,0);
/* moons: one for each of the six people */
const moons=[];[[1.6,.15,'#ffe0c9'],[2,.19,'#c9b8ff'],[2.45,.14,'#9fe0d8'],[2.8,.17,'#ffb0c4'],[3.15,.15,'#9ad6ff'],[3.5,.16,'#ffe08a']].forEach(([d,r,c],j)=>{const u=pal(3);u.a.value=C(c).multiplyScalar(.7);u.b.value=C(c);u.c.value=C('#ffffff');moons.push({m:mesh(ball,new THREE.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:FS}),P[3].g),d,r,u,o:j*1.9})});
const gc=document.createElement('canvas');gc.width=gc.height=256;{const x=gc.getContext('2d'),g=x.createRadialGradient(128,128,20,128,128,128);g.addColorStop(0,'rgba(255,190,120,.75)');g.addColorStop(.35,'rgba(255,150,110,.2)');g.addColorStop(1,'rgba(255,140,120,0)');x.fillStyle=g;x.fillRect(0,0,256,256)}
const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(gc),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));glow.scale.setScalar(4.6);
scene.add(new THREE.AmbientLight('#a79cff',.25));const key=new THREE.DirectionalLight('#ffffff',.9);key.position.set(-5,8,7);scene.add(key);
/* the star */
const sun=new THREE.Group();scene.add(sun);const sm=new THREE.ShaderMaterial({uniforms:{t:{value:0},dim:{value:0}},vertexShader:VS,fragmentShader:NOISE+'varying vec3 O,N,W;uniform float t,dim;void main(){float n=fbm(O*3.4+vec3(0.,t*.12,0.)),g=fbm(O*8.+n*2.);float nv=max(dot(normalize(N),normalize(cameraPosition-W)),0.);vec3 k=mix(vec3(1.,.52,.22),vec3(1.,.8,.48),smoothstep(.3,.62,n));k=mix(k,vec3(1.,.95,.8),smoothstep(.45,.75,g)*.7);k=mix(vec3(1.,.48,.32),k,smoothstep(0.,.55,nv));gl_FragColor=vec4(k*(1.-dim*.5),1.);}'});
mesh(ball,sm,sun);sun.add(glow);
P[4].m.visible=false;
/* the asteroid belt. Sizes follow the real thing: a great many crumbs, some pebbles and only a handful of big rocks, each lit from the star's side */
const rocks=(n,R,wide,thick,unit,tint)=>{const grow={value:1},mat=new THREE.MeshBasicMaterial({transparent:true}),m=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),mat,n),o=new THREE.Object3D(),g=()=>(Math.random()+Math.random()+Math.random())/1.5-1,any=()=>.6+Math.random()*.75;
 mat.onBeforeCompile=q=>{q.uniforms.grow=grow;q.vertexShader='uniform float grow;\n'+q.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position*grow;vColor.rgb*=.5+.75*max(0.,dot(normalize(mat3(instanceMatrix)*normal),-normalize(instanceMatrix[3].xyz)));')};
 for(let i=0;i<n;i++){const a=i/n*Math.PI*2,q=R+g()*wide,z=unit*Math.min(14,Math.pow(1-Math.random(),-.45));o.position.set(Math.cos(a)*q,g()*thick,Math.sin(a)*q);o.rotation.set(Math.random()*6,Math.random()*6,0);o.scale.set(z*any(),z*any(),z*any());o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,tint(i/n).multiplyScalar(.8+Math.random()*.35))}
 m.frustumCulled=false;return{m,mat,grow}};
return{P,moons,ring,glow,key,sun,sm,rocks};
}
/* How many pixels to draw. It starts at full sharpness and only gives some up when frames are truly slow (under 25 a second) and doing so helps.
   A phone saving battery holds every page at 30 a second, which is fine, and there fewer pixels would only make it blurry. */
function sharpness(full,least,set){
let n=0,sum=0,before=0,done=full<=least;
return gap=>{
  if(done||gap>250)return;sum+=gap;if(++n<45)return;const mean=sum/n;n=sum=0;
  if(before){done=true;if(mean>before*.85)set(full)}else if(mean>40){before=mean;set(least)}
};
}
