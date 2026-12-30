/* Home: the address decides which section is open (bathila.com/#projects), so links, Back and sharing all work.
   Without WebGL the inline script in index.html never adds "live", and the page just scrolls. */
if(document.documentElement.classList.contains('live')){
const $=i=>document.getElementById(i),site=$('site'),panel=$('panel');
const secs=[...panel.querySelectorAll('.sec')].sort((a,b)=>a.dataset.i-b.dataset.i),order=[...$('nav').querySelectorAll('a')].map(a=>a.hash.slice(1));
const calm=matchMedia('(prefers-reduced-motion:reduce)');
let sky=null,cur=-1,back=null,keys=false,paused=false;
const off=new AbortController(),signal=off.signal;
/* back to a normal page: no planet-to-planet scrolling, no doubled skills */
const plain=()=>{document.documentElement.classList.remove('live');off.abort();$('home').onclick=null;links.forEach(a=>a.removeAttribute('aria-current'));document.querySelectorAll('.twin').forEach(r=>{r.classList.remove('twin');r.lastChild.remove()})};

$('labels').innerHTML=secs.map((s,i)=>`<button class="lab" data-i="${i}" tabindex="-1">${s.querySelector('h2').textContent}</button>`).join('');
const labs=[...$('labels').children],links=[...$('nav').querySelectorAll('a')],idx=id=>secs.findIndex(s=>s.id===id);
/* each row holds the same skills twice, so it can loop without a gap */
document.querySelectorAll('.row').forEach(r=>{const c=r.firstChild.cloneNode(true);c.setAttribute('aria-hidden','true');r.append(c);r.classList.add('twin')});

/* fade the last line and show an arrow only while something is still hidden below */
function ends(){if(cur<0)return;const b=secs[cur].querySelector('.scroll');panel.classList.toggle('below',b.scrollHeight-b.clientHeight-b.scrollTop>6);
  if(b.scrollHeight>b.clientHeight+6)b.tabIndex=0;else b.removeAttribute('tabindex')}
secs.forEach(s=>s.querySelector('.scroll').addEventListener('scroll',ends,{passive:true}));
new ResizeObserver(ends).observe(panel);

/* the ship waits beside the hint, and its line is drawn on the first move */
const ship=startShip({stops:[['','Start'],...order.map(id=>[id,secs[idx(id)].querySelector('h2').textContent])],go:k=>k?open(idx(order[k-1])):close()});

function show(){
  const i=idx(location.hash.slice(1)),was=cur;
  if(i===cur)return;
  if(i>=0&&was<0)back=document.activeElement;
  cur=i;site.classList.toggle('open',i>=0);sky?.open(i);ship.at(i<0?0:order.indexOf(secs[i].id)+1);if(i>=0)document.body.classList.add('flying');
  links.forEach(a=>a.hash.slice(1)===secs[i]?.id?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'));
  if(i>=0){
    secs.forEach((s,k)=>s.classList.toggle('show',k===i));
    const s=secs[i];s.querySelector('.scroll').scrollTop=0;
    s.querySelectorAll('.row').forEach(r=>r.style.setProperty('--t',r.firstChild.offsetWidth/13+'s'));
    ends();s.focus({preventScroll:true});
    links.find(a=>a.hash===location.hash)?.scrollIntoView({block:'nearest',inline:'center'});
  }else if(keys&&back?.isConnected)back.focus({preventScroll:true});
}
const open=i=>{if(i<0)close();else if(i!==cur)location.hash=secs[i].id};
function close(){if(cur<0)return;history.pushState(null,'',location.pathname+location.search);show()}
addEventListener('hashchange',show,{signal});addEventListener('popstate',show,{signal});

$('close').onclick=close;$('home').onclick=e=>{if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();close()};
const read=d=>{const b=secs[cur].querySelector('.scroll');b.scrollBy({top:d*b.clientHeight*.75,behavior:calm.matches?'auto':'smooth'})};
$('more').onclick=()=>read(1);
$('pause').onclick=()=>{paused=!paused;sky?.pause(paused);site.classList.toggle('still',paused);$('pause').setAttribute('aria-label',paused?'Play the planets':'Pause the planets')};
$('labels').onclick=e=>{const b=e.target.closest('.lab');if(b)open(+b.dataset.i)};
addEventListener('pointerdown',()=>keys=false,true);

/* one scroll, one stop: home, then each planet in menu order. A panel with more to read scrolls first. */
function step(d){
  const at=cur<0?-1:order.indexOf(secs[cur].id),to=at+d;
  if(to<-1||to>=order.length)return;
  if(to<0)close();else if(at<0)location.hash=order[to];else location.replace('#'+order[to]);
}
const more=d=>{if(cur<0)return false;const b=secs[cur].querySelector('.scroll');return d>0?b.scrollHeight-b.clientHeight-b.scrollTop>2:b.scrollTop>2};
/* a trackpad keeps sending events after the fingers lift, so only a pause or a clear push counts as a new scroll */
let fresh=true,sum=0,lastWheel=0,lastStep=-1e4,low=0;
site.addEventListener('wheel',e=>{
  if(e.ctrlKey||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
  const y=e.deltaY*(e.deltaMode?30:1),size=Math.abs(y),wait=e.timeStamp-lastStep<650,gap=e.timeStamp-lastWheel;
  if(!wait&&(gap>400||gap>140&&size>=low||size>low*2+10)){fresh=true;sum=0}
  low=wait?size:Math.min(low,size);lastWheel=e.timeStamp;
  if(more(Math.sign(y))&&e.target.closest('.panel')){fresh=false;low=size;if(!e.target.closest('.scroll'))secs[cur].querySelector('.scroll').scrollTop+=y;return}
  e.preventDefault();
  if(!fresh)return;
  sum+=y;
  if(wait||Math.abs(sum)<20)return;
  fresh=false;lastStep=e.timeStamp;step(Math.sign(sum));sum=0;
},{passive:false,signal});
/* a swipe up or down does the same, unless it started on a planet, which it flings */
let touch=null;
site.addEventListener('touchstart',e=>{const t=e.touches[0],inPanel=e.target.closest('.panel');
  touch=e.touches.length>1||e.target.closest('nav')||labs.some(b=>b.classList.contains('on')&&secs[b.dataset.i].id!=='tools')?null:{x:t.clientX,y:t.clientY,up:inPanel&&more(-1),down:inPanel&&more(1),text:e.target.closest('.scroll')}},{passive:true,signal});
site.addEventListener('touchend',e=>{if(!touch)return;const t=e.changedTouches[0],y=touch.y-t.clientY,go=Math.abs(y)>50&&Math.abs(y)>1.5*Math.abs(t.clientX-touch.x),stay=y>0?touch.down:touch.up,text=touch.text;
  touch=null;if(go&&!stay)step(Math.sign(y));else if(go&&!text)read(Math.sign(y))},{signal});

addEventListener('keydown',e=>{keys=true;if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.key==='Escape')close();
  const d={ArrowRight:1,ArrowDown:1,PageDown:1,ArrowLeft:-1,ArrowUp:-1,PageUp:-1}[e.key];
  if(d&&!e.repeat&&(/Left|Right/.test(e.key)||!more(d))){e.preventDefault();step(d)}},{signal});

/* one highlight for a planet, its name and its menu item, wherever the pointer is */
const mark=i=>{labs.forEach((b,k)=>b.classList.toggle('on',k===i));links.forEach(a=>a.classList.toggle('on',i>=0&&a.hash.slice(1)===secs[i].id))};
const from=e=>{const b=e.target.closest('.lab,nav a');return!b?-1:b.dataset.i?+b.dataset.i:idx(b.hash.slice(1))};
for(const box of[$('labels'),$('nav')]){
  box.addEventListener('pointerover',e=>{if(e.pointerType!=='touch')sky?.light(from(e))});box.addEventListener('pointerleave',()=>sky?.light(-1));
  box.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))sky?.light(from(e))});box.addEventListener('focusout',()=>sky?.light(-1))}

show();
/* the same ?v= as this file, so a new version never mixes with files a browser kept from the last one */
const v=new URL(document.currentScript.src).search,load=src=>new Promise((ok,no)=>document.head.append(Object.assign(document.createElement('script'),{src:src+v,async:false,onload:ok,onerror:no})));
Promise.all(['vendor/three.min.js','js/voyager.js','js/bodies.js','js/scene.js'].map(load)).then(()=>{
  const tint=e=>e.style.getPropertyValue('--c').trim();
  sky=startSky({canvas:$('sky'),box:site,labs,colors:secs.map(tint),tints:[...document.querySelectorAll('.kit')].map(tint),onOpen:open,onLight:mark});
  sky.open(cur);sky.pause(paused);sky.ready.then(()=>site.classList.add('ready'));
  $('sky').addEventListener('webglcontextlost',plain);
}).catch(e=>{console.warn('The planets could not start, showing the plain page.',e);plain()});
}
