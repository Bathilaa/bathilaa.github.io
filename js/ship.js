/* A small spaceship on a thin line with one dot per stop: down the edge on phones, along the bottom on bigger screens.
   It shows how far you've got, and it only moves when you do. The menu does the same job for keyboards and screen readers.
   startShip returns {at(p)}, where p runs from 0 (the top) to the last stop. onDrag(p) makes it something you can pull along. */
function startShip({stops,down,go,onDrag}){
const n=stops.length-1,rail=document.createElement('div'),calm=matchMedia('(prefers-reduced-motion:reduce)');
rail.className='rail '+(down?'down':'along');rail.setAttribute('aria-hidden','true');
rail.innerHTML='<i></i><i class="trail"></i>'+stops.map(([id,name],k)=>`<a href="#${id}" tabindex="-1" style="--k:${k/n}"><span>${name}</span></a>`).join('')+
 `<b class="ship"><svg viewBox="0 0 38 24"><path class="flame" d="M11 8.4C5 9 1 12 1 12s4 3 10 3.600z" fill="#ffb07a"/><path d="M13 8 9 2.800h5.500L21 7zM13 16l-4 5.200h5.500L21 17z" fill="#ff8fae"/><path d="M10 12c0-3.600 3-6.200 9-6.200 8.400 0 14.600 3.600 18 6.200-3.400 2.600-9.600 6.200-18 6.200-6 0-9-2.600-9-6.200z" fill="#f3eeff"/><path d="M10 12h27c-3.400 2.600-9.600 6.200-18 6.200-6 0-9-2.600-9-6.200z" fill="#bba7f2"/><circle cx="24" cy="11.800" r="3.200" fill="#2f86c9" stroke="#7d69c8" stroke-width="1.400"/></svg></b><b class="tag"></b>`;
document.body.append(rail);
const ship=rail.querySelector('.ship'),trail=rail.querySelector('.trail'),tag=rail.querySelector('.tag'),dots=[...rail.querySelectorAll('a')];
let len=0,last=0,rest,drag=null,glide=0,named=-1;
const put=p=>{const x=p/n*len,s=down?`translateY(${x}px)`:`translateX(${x}px)`;ship.style.transform=s;tag.style.transform=s;trail.style.transform=`scale${down?'Y':'X'}(${Math.max(0,Math.min(1,p/n))})`};
const move=p=>{
  if(Math.abs(p-last)>.001){ship.classList.toggle('back',p<last);ship.classList.add('fly');clearTimeout(rest);rest=setTimeout(()=>ship.classList.remove('fly','back'),down?160:900)}
  last=p;put(p);const k=Math.round(p);if(k!==named){named=k;dots.forEach((d,i)=>{d.classList.toggle('was',i<=k);d.classList.toggle('here',i===k)});tag.textContent=stops[Math.max(0,Math.min(n,k))][1]}
};
new ResizeObserver(()=>{len=down?rail.clientHeight:rail.clientWidth;rail.classList.add('still');put(last);ship.offsetWidth;rail.classList.remove('still')}).observe(rail);
if(go)rail.addEventListener('click',e=>{const a=e.target.closest('a');if(a){e.preventDefault();go(dots.indexOf(a))}});
if(onDrag){
  /* 1:1 while held, softer past the ends, then it coasts on at the speed it was let go */
  const soft=p=>p<0?p*.25:p>n?n+(p-n)*.25:p,within=p=>Math.max(0,Math.min(n,p));
  const pull=p=>{move(soft(p));onDrag(within(p))};
  ship.addEventListener('pointerdown',e=>{if(drag)return;cancelAnimationFrame(glide);ship.setPointerCapture(e.pointerId);drag={id:e.pointerId,from:e.clientY-last/n*len,y:e.clientY,t:e.timeStamp,v:0};rail.classList.add('held')});
  ship.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const dt=Math.max(4,e.timeStamp-drag.t);drag.v=drag.v*.5+(e.clientY-drag.y)/dt*.5;drag.y=e.clientY;drag.t=e.timeStamp;pull((e.clientY-drag.from)/len*n)});
  const drop=e=>{if(!drag||e.pointerId!==drag.id)return;let v=e.timeStamp-drag.t<80&&!calm.matches?drag.v/len*n:0,p=within(last),t=performance.now();
    const roll=now=>{const dt=now-t;t=now;p=within(p+v*dt);v*=Math.exp(-dt/140);pull(p);if(Math.abs(v)>.0002&&p>0&&p<n)glide=requestAnimationFrame(roll);else{drag=null;glide=0;rail.classList.remove('held')}};
    drag={id:-1};pull(p);glide=requestAnimationFrame(roll)};
  ship.addEventListener('pointerup',drop);ship.addEventListener('pointercancel',drop);
  /* touching anything stops the coasting */
  addEventListener('pointerdown',()=>{if(drag?.id===-1){cancelAnimationFrame(glide);drag=null;rail.classList.remove('held')}},true);
}
put(0);move(0);
return{at(p){if(!drag)move(p)},rail};
}
