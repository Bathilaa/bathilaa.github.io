/* Home: the address decides which section is open (bathila.com/#projects), so links, Back and sharing all work.
   Without WebGL the inline script in index.html never adds "live", and the page just scrolls. */
if(document.documentElement.classList.contains('live')){
const $=i=>document.getElementById(i),site=$('site'),panel=$('panel');
const secs=[...panel.querySelectorAll('.sec')].sort((a,b)=>a.dataset.i-b.dataset.i),order=[...$('nav').children].map(a=>a.hash.slice(1));
const calm=matchMedia('(prefers-reduced-motion:reduce)');
let sky=null,cur=-1,back=null,keys=false,paused=false;
const plain=()=>document.documentElement.classList.remove('live');

$('labels').innerHTML=secs.map((s,i)=>`<button class="lab" data-i="${i}" tabindex="-1">${s.querySelector('h2').textContent}</button>`).join('');
const labs=[...$('labels').children],links=[...$('nav').children],idx=id=>secs.findIndex(s=>s.id===id);
/* each row holds the same skills twice, so it can loop without a gap */
document.querySelectorAll('.row').forEach(r=>{const c=r.firstChild.cloneNode(true);c.setAttribute('aria-hidden','true');r.append(c)});

/* fade the last line and show an arrow only while something is still hidden below */
function ends(){if(cur<0)return;const b=secs[cur].querySelector('.scroll');panel.classList.toggle('below',b.scrollHeight-b.clientHeight-b.scrollTop>6);
  if(b.scrollHeight>b.clientHeight+6)b.tabIndex=0;else b.removeAttribute('tabindex')}
secs.forEach(s=>s.querySelector('.scroll').addEventListener('scroll',ends,{passive:true}));
new ResizeObserver(ends).observe(panel);

function show(){
  const i=idx(location.hash.slice(1)),was=cur;
  if(i===cur)return;
  if(i>=0&&was<0)back=document.activeElement;
  cur=i;site.classList.toggle('open',i>=0);sky?.open(i);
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
addEventListener('hashchange',show);addEventListener('popstate',show);

$('close').onclick=close;$('home').onclick=e=>{if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();close()};
$('more').onclick=()=>{const b=secs[cur].querySelector('.scroll');b.scrollBy({top:b.clientHeight*.75,behavior:calm.matches?'auto':'smooth'})};
$('pause').onclick=()=>{paused=!paused;sky?.pause(paused);site.classList.toggle('still',paused);$('pause').setAttribute('aria-label',paused?'Play the planets':'Pause the planets')};
$('labels').onclick=e=>{const b=e.target.closest('.lab');if(b)open(+b.dataset.i)};
addEventListener('pointerdown',()=>keys=false,true);
addEventListener('keydown',e=>{keys=true;if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.key==='Escape')close();
  const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0,to=cur>=0&&d&&order[order.indexOf(secs[cur].id)+d];
  if(to)location.replace('#'+to)});

/* one highlight for a planet, its name and its menu item, wherever the pointer is */
const mark=i=>{labs.forEach((b,k)=>b.classList.toggle('on',k===i));links.forEach(a=>a.classList.toggle('on',i>=0&&a.hash.slice(1)===secs[i].id))};
const from=e=>{const b=e.target.closest('.lab,nav a');return!b?-1:b.dataset.i?+b.dataset.i:idx(b.hash.slice(1))};
for(const box of[$('labels'),$('nav')]){
  box.addEventListener('pointerover',e=>{if(e.pointerType!=='touch')sky?.light(from(e))});box.addEventListener('pointerleave',()=>sky?.light(-1));
  box.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))sky?.light(from(e))});box.addEventListener('focusout',()=>sky?.light(-1))}

show();
const load=src=>new Promise((ok,no)=>document.head.append(Object.assign(document.createElement('script'),{src,async:false,onload:ok,onerror:no})));
Promise.all(['vendor/three.min.js','js/voyager.js','js/scene.js'].map(load)).then(()=>{
  const tint=e=>e.style.getPropertyValue('--c').trim();
  sky=startSky({canvas:$('sky'),box:site,labs,colors:secs.map(tint),tints:[...document.querySelectorAll('.kit')].map(tint),onOpen:open,onLight:mark});
  sky.open(cur);sky.pause(paused);site.classList.add('ready');
  $('sky').addEventListener('webglcontextlost',plain);
}).catch(e=>{console.warn('The planets could not start, showing the plain page.',e);plain()});
}
