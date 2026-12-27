/* Voyager 1 in glass: a clear dish, frosted body, warm light inside and the golden record.
   Returns the model and the materials whose reflections dim and brighten with the rest of the scene. */
function voyager(gl,glow){
 const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),C=h=>new THREE.Color(h),mesh=(g,m,p)=>{const o=new THREE.Mesh(g,m);p.add(o);return o};
 const sat=new THREE.Group(),satMats=[];
 /* a small studio of soft lights, only there to be reflected in the glass */
 const st=new THREE.Scene(),box=(c,k,w,h,x,y,z)=>{const o=mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:C(c).multiplyScalar(k),side:2}),st);o.position.set(x,y,z);o.lookAt(0,0,0)};
 mesh(new THREE.SphereGeometry(30,24,16),new THREE.MeshBasicMaterial({color:'#2b1a6e',side:1}),st);
 box('#ffffff',7,9,4,-5,11,7);box('#ffffff',4,1.6,16,-13,1,5);box('#9fd8ff',3.5,3,14,13,3,2);box('#ff9fd0',3,12,3,3,-11,4);box('#ffc27a',4,8,5,2,2,-13);box('#c9b8ff',2,14,2,0,4,14);
 const pm=new THREE.PMREMGenerator(gl),env=pm.fromScene(st,.02).texture;pm.dispose();
 const keep=m=>{m.envMap=env;m.userData.e=m.envMapIntensity;satMats.push(m);return m};
 /* glass gets denser at its edges and wherever it catches light, which plain opacity can't do */
 const glass=(c,o,rough,edge,x)=>{const m=keep(new THREE.MeshPhysicalMaterial({color:c,transparent:true,opacity:o,roughness:rough,metalness:0,clearcoat:1,clearcoatRoughness:.04,iridescence:.75,iridescenceIOR:1.5,iridescenceThicknessRange:[180,420],envMapIntensity:1.15,depthWrite:false,...x}));
  m.onBeforeCompile=q=>{q.fragmentShader=q.fragmentShader.replace('#include <output_fragment>',`float fz=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.2);outgoingLight=outgoingLight*vec3(.84,.8,1.12)+vec3(.78,.72,1.)*fz*${edge.toFixed(2)};diffuseColor.a=clamp(diffuseColor.a+fz*.75+dot(totalSpecular,vec3(.333))*.55,0.,1.);
#include <output_fragment>`)};m.customProgramCacheKey=()=>'g'+edge;return m};
 const clear=glass('#a7a2ff',.24,.06,.6,{side:2}),frost=glass('#b9a6ff',.46,.42,.5),lens=glass('#4aa8ff',.7,.03,.7),smoke=glass('#7a62d8',.38,.28,.5);
 const steel=keep(new THREE.MeshPhysicalMaterial({color:'#efeaff',metalness:1,roughness:.16,envMapIntensity:1.3})),gold=keep(new THREE.MeshPhysicalMaterial({color:'#ffd06a',metalness:.75,roughness:.2,envMapIntensity:1.5,clearcoat:1,emissive:'#6b3d00'}));
 const warm=new THREE.MeshBasicMaterial({color:'#ffcf8a'});
 const add=(g,m,x=0,y=0,z=0)=>{const o=mesh(g,m,sat);o.position.set(x,y,z);return o};
 const rod=(a,b,w,m=steel)=>{const p=V(...a),q=V(...b),o=add(new THREE.CapsuleGeometry(w,p.distanceTo(q),6,12),m);o.position.copy(p).lerp(q,.5);o.quaternion.setFromUnitVectors(V(0,1,0),q.sub(p).normalize());return o};
 const soft=(w,h,d,b)=>{const p=new THREE.Shape(),x=w/2-b,y=h/2-b,k=b*.9;p.moveTo(-x+k,-y);p.lineTo(x-k,-y);p.quadraticCurveTo(x,-y,x,-y+k);p.lineTo(x,y-k);p.quadraticCurveTo(x,y,x-k,y);p.lineTo(-x+k,y);p.quadraticCurveTo(-x,y,-x,y-k);p.lineTo(-x,-y+k);p.quadraticCurveTo(-x,-y,-x+k,-y);return new THREE.ExtrudeGeometry(p,{depth:d-2*b,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:8,curveSegments:12}).translate(0,0,-d/2+b)};
 const halo=(k,x,y,z)=>{const o=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.8}));o.scale.setScalar(k);o.position.set(x,y,z);sat.add(o)};
 /* dish: one thick pane of glass with a rounded lip, etched rings and ribs */
 const R=1.38,dz=q=>.46*q*q/(R*R)-.3,pr=[];for(let i=0;i<=28;i++){const q=R*i/28;pr.push(new THREE.Vector2(q,dz(q)))}for(let i=1;i<8;i++){const a=i/8*Math.PI;pr.push(new THREE.Vector2(R+Math.sin(a)*.045,dz(R)-.045+Math.cos(a)*.045))}for(let i=28;i>=0;i--){const q=R*i/28;pr.push(new THREE.Vector2(q,dz(q)-.09))}
 add(new THREE.LatheGeometry(pr,96).rotateX(Math.PI/2),clear);
 add(new THREE.TorusGeometry(R+.01,.03,14,120),steel,0,0,dz(R)-.04);
 const etch=new THREE.MeshBasicMaterial({color:'#e9e4ff',transparent:true,opacity:.38,depthWrite:false});
 [.46,.78,1.09].forEach(q=>add(new THREE.TorusGeometry(q,.006,6,90),etch,0,0,dz(q)+.012));
 for(let i=0;i<16;i++){const a=i/16*6.2832,pts=[];for(let k=0;k<8;k++){const q=.3+(R-.34)*k/7;pts.push(V(Math.cos(a)*q,Math.sin(a)*q,dz(q)+.01))}add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),12,.004,5),etch)}
 /* feed horn and the small mirror it faces */
 add(new THREE.CylinderGeometry(.1,.2,.34,40).rotateX(Math.PI/2),gold,0,0,-.13);add(new THREE.SphereGeometry(.07,24,16),warm,0,0,.06);halo(.7,0,0,.08);
 add(new THREE.SphereGeometry(.27,48,24,0,6.2832,0,1.15).rotateX(Math.PI/2),frost,0,0,.86);add(new THREE.TorusGeometry(.246,.018,10,60),steel,0,0,.97);
 [0,1,2].forEach(i=>{const a=i*2.0944+.5;rod([Math.cos(a)*1.05,Math.sin(a)*1.05,dz(1.05)],[Math.cos(a)*.24,Math.sin(a)*.24,.96],.014)});
 /* body: ten-sided frosted ring around a warm light */
 const deca=new THREE.Shape();for(let i=0;i<10;i++){const a=(i+.5)*.62832;deca[i?'lineTo':'moveTo'](Math.cos(a)*.74,Math.sin(a)*.74)}deca.closePath();
 add(new THREE.ExtrudeGeometry(deca,{depth:.36,bevelEnabled:true,bevelSize:.07,bevelThickness:.07,bevelSegments:6}).translate(0,0,-1.02),frost);
 [-1.09,-.59].forEach(z=>add(new THREE.TorusGeometry(.7,.016,10,80),steel,0,0,z));
 add(new THREE.SphereGeometry(.24,32,24),warm,0,0,-.84);halo(1.9,0,0,-.84);
 add(new THREE.CylinderGeometry(.3,.52,.3,48).rotateX(Math.PI/2),smoke,0,0,-.44);
 /* the golden record, held off the side that faces you */
 const c=document.createElement('canvas');c.width=c.height=512;const k=c.getContext('2d');k.fillStyle='#ffd58a';k.fillRect(0,0,512,512);for(let q=74;q<246;q+=5){k.strokeStyle=q%3?'#c98a2c':'#fff0c4';k.lineWidth=q%4?1.3:2.4;k.beginPath();k.arc(256,256,q,0,7);k.stroke()}k.fillStyle='#fff3cf';k.beginPath();k.arc(256,256,62,0,7);k.fill();k.strokeStyle='#9a6418';k.lineWidth=4;k.stroke();
 k.lineWidth=5;for(let i=0;i<14;i++){const a=i*.4488+(i%3)*.12,L=26+i*7%30;k.beginPath();k.moveTo(256,256);k.lineTo(256+Math.cos(a)*L,256+Math.sin(a)*L);k.stroke()}
 const map=new THREE.CanvasTexture(c);map.anisotropy=8;const rec=add(new THREE.CircleGeometry(.56,72),keep(new THREE.MeshPhysicalMaterial({map,metalness:.35,roughness:.25,envMapIntensity:1.1,clearcoat:1,emissive:'#ffc24d',emissiveMap:map,emissiveIntensity:.6})),.9,0,-.84);rec.rotation.y=Math.PI/2;
 add(new THREE.CylinderGeometry(.56,.56,.035,72).rotateZ(Math.PI/2),gold,.88,0,-.84);add(new THREE.TorusGeometry(.56,.024,12,72).rotateY(Math.PI/2),gold,.89,0,-.84);
 /* magnetometer boom: three straight rails with a fine twist around them */
 const A=V(-.05,.62,-.9),B=V(-.45,2.85,-1.1),D=B.clone().sub(A),u=V(1,0,0).cross(D).normalize(),w=D.clone().cross(u).normalize(),on=(q,a)=>A.clone().addScaledVector(D,q).addScaledVector(u,Math.cos(a)*.075).addScaledVector(w,Math.sin(a)*.075);
 for(let i=0;i<3;i++){const a=i*2.0944;rod(on(0,a).toArray(),on(1,a).toArray(),.011);add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({length:49},(_,n)=>on(n/48,a+n/48*18.85))),160,.007,5),steel)}
 add(new THREE.SphereGeometry(.13,32,24),clear,...B.toArray());add(new THREE.SphereGeometry(.06,20,16),warm,...B.toArray());halo(.6,...B.toArray());
 /* power sources: frosted capsules with a warm rod inside */
 rod([-.45,-.5,-.86],[-1.15,-1.2,-1],.026);const ax=V(-1,-.85,-.15).normalize();[0,1,2].forEach(i=>{const p=V(-1.12,-1.17,-1).addScaledVector(ax,.24+i*.5),o=add(new THREE.CapsuleGeometry(.17,.2,12,32),smoke),n=add(new THREE.CapsuleGeometry(.05,.2,6,14),warm);[o,n].forEach(e=>{e.position.copy(p);e.quaternion.setFromUnitVectors(V(0,1,0),ax)});halo(.5,...p.toArray())});
 /* cameras */
 rod([.4,-.5,-.86],[1.05,-1.75,-1.05],.026);add(soft(.62,.42,.46,.1),frost,1.1,-1.95,-1.05);
 [[.96,.13],[1.26,.09]].forEach(([x,q])=>{add(new THREE.CylinderGeometry(q,q,.3,36,1,true).rotateX(Math.PI/2),steel,x,-1.95,-.74);add(new THREE.SphereGeometry(q*.94,32,20),lens,x,-1.95,-.62)});
 rod([.1,-.5,-1.05],[1.1,.9,-2.7],.009);rod([-.1,-.5,-1.05],[-.9,.9,-2.7],.009)
 return{model:sat,materials:satMats};
}
