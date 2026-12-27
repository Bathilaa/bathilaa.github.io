/* Checks the site in a real browser. Run: node tests/check.js (needs Playwright).
   Add part of a test's name to run only those: node tests/check.js panels */
const{chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),assert=require('assert');
const root=path.join(__dirname,'..'),types={html:'text/html',css:'text/css',js:'text/javascript',svg:'image/svg+xml',webp:'image/webp',jpg:'image/jpeg',json:'application/json'};
const file=u=>{let f=path.join(root,decodeURIComponent(u.split(/[?#]/)[0]));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');return f};
const server=http.createServer((q,s)=>{const f=file(q.url),ok=fs.existsSync(f);s.writeHead(ok?200:404,{'content-type':types[path.extname(ok?f:'.html').slice(1)]||'text/plain'});s.end(fs.readFileSync(ok?f:path.join(root,'404.html')))});
const PAGES=['/','/projects/','/research/','/404.html'],IDS=['about','projects','research','tools','organisations','people','contact'];
const results=[];const only=process.argv[2]||'',test=async(n,f)=>{if(!n.includes(only))return;try{await f();results.push(1);console.log('ok   '+n)}catch(e){results.push(0);console.log('FAIL '+n+'\n     '+String(e.message).split('\n').slice(0,6).join('\n     '))}};
(async()=>{
  await new Promise(r=>server.listen(0,r));const base='http://localhost:'+server.address().port;
  const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']}),flat=await chromium.launch({args:['--disable-gpu','--disable-3d-apis']});
  const open=async(url,o={},br=b)=>{const c=await br.newContext({viewport:{width:1280,height:760},...o}),p=await c.newPage();p.bad=[];
    p.on('pageerror',e=>p.bad.push(e.message));p.on('console',m=>m.type()==='error'&&p.bad.push(m.text()));p.on('request',q=>{if(!q.url().startsWith(base)&&!q.url().startsWith('data:'))p.bad.push('off-site '+q.url())});
    await p.goto(base+url);if(url[1]!=='p')await p.waitForTimeout(300);return p};
  const ready=p=>p.waitForSelector('.ready',{timeout:30000});
  const wide=p=>p.evaluate(()=>Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-innerWidth);

  for(const u of PAGES)await test('page '+u+' loads clean, fits 320px, has working links',async()=>{
    const p=await open(u,{viewport:{width:320,height:640}});if(u==='/')await ready(p);
    assert.deepEqual(p.bad,[]);assert(await wide(p)<=0,'scrolls sideways');
    const text=await p.evaluate(()=>document.body.textContent);assert(!/waiting for|placeholder|lorem|—/i.test(text),'leftover wording');
    const {links,imgs}=await p.evaluate(()=>({links:[...document.links].map(a=>a.href),imgs:[...document.images].filter(i=>!i.alt&&!i.hasAttribute('alt')||!i.naturalWidth).map(i=>i.src)}));
    assert.deepEqual(imgs,[]);
    for(const l of links.filter(l=>l.startsWith(base))){const x=new URL(l),f=file(x.pathname);assert(fs.existsSync(f),'dead link '+l);if(x.hash)assert(fs.readFileSync(f,'utf8').includes(`id="${x.hash.slice(1)}"`),'no target '+l)}
    await p.context().close()});

  await test('old links open their section, Back closes it',async()=>{
    const p=await open('/#contact');await ready(p);assert(await p.isVisible('#contact'));assert(!await p.isVisible('#about'));
    await p.goto(base+'/');await ready(p);await p.click('nav a[href="#projects"]');await p.waitForTimeout(500);assert(await p.isVisible('#projects'));
    await p.goBack();await p.waitForSelector('#projects',{state:'hidden',timeout:5000});await p.context().close()});

  await test('keyboard: open, Escape, focus comes back, closed panels are skipped',async()=>{
    const p=await open('/');await ready(p);await p.focus('nav a[href="#about"]');await p.keyboard.press('Enter');await p.waitForTimeout(500);
    assert.equal(await p.evaluate(()=>document.activeElement.id),'about');await p.keyboard.press('ArrowRight');await p.waitForTimeout(400);assert(await p.isVisible('#projects'));
    await p.keyboard.press('Escape');await p.waitForTimeout(500);assert.equal(await p.evaluate(()=>document.activeElement.hash),'#about');
    for(let i=0;i<14;i++){await p.keyboard.press('Tab');assert(!await p.evaluate(()=>!!document.activeElement.closest('.panel')),'tabbed into a closed panel')}await p.context().close()});

  for(const[w,h]of[[1280,760],[900,700],[390,844],[700,460],[320,568]])await test(`panels at ${w}x${h} stay on screen and close`,async()=>{
    const p=await open('/',{viewport:{width:w,height:h}});await ready(p);const hid=[];
    for(const id of IDS){await p.evaluate(i=>location.hash=i,id);await p.waitForTimeout(700);
      const r=await p.evaluate(()=>{const g=document.querySelector('#panel').getBoundingClientRect(),n=document.querySelector('nav').getBoundingClientRect(),c=document.querySelector('#close').getBoundingClientRect(),s=document.querySelector('.show .scroll');
        return{fits:g.left>=0&&g.right<=innerWidth&&g.bottom<=innerHeight&&g.top>=n.bottom-1,hit:document.elementFromPoint(c.x+22,c.y+22)?.closest('#close')!=null,hidden:s.scrollHeight-s.clientHeight,seen:s.clientHeight}});
      assert(r.fits&&r.hit,id+' '+JSON.stringify(r));assert(r.seen>=60,id+' has no room '+r.seen);hid.push(id+' '+r.hidden)}
    if(w===1280)assert(hid.every(x=>+x.split(' ')[1]<=6),'hidden content: '+hid);else console.log('     hidden px: '+hid.join(', '));
    await p.context().close()});

  await test('hovering a planet lights its name and menu item, and the other way round',async()=>{
    const p=await open('/');await ready(p);await p.waitForTimeout(800);
    await p.hover('nav a[href="#people"]');assert.equal(await p.textContent('.lab.on'),'People');
    const q=await p.locator('.lab',{hasText:'Projects'}).boundingBox();await p.mouse.move(q.x+q.width/2,q.y-14,{steps:4});await p.waitForTimeout(300);
    assert.equal(await p.textContent('nav a.on'),'Projects');await p.mouse.down();await p.mouse.up();await p.waitForTimeout(600);assert(await p.isVisible('#projects'));await p.context().close()});

  await test('scrolling visits every planet in order, one at a time, and back',async()=>{
    const p=await open('/');await ready(p);await p.mouse.move(300,650);const at=()=>p.evaluate(()=>location.hash.slice(1)),gap=()=>p.waitForTimeout(750);
    /* a trackpad swipe: it speeds up, then coasts for over a second */
    const swipe=(d,x)=>p.evaluate(async([d,x])=>{const el=document.elementFromPoint(x,380);for(let i=0,v=2;i<80;i++){v=i<6?v*2:v*.95;el.dispatchEvent(new WheelEvent('wheel',{deltaY:d*v,bubbles:true,cancelable:true}));await new Promise(r=>setTimeout(r,16))}},[d,x]);
    await swipe(1,300);assert.equal(await at(),IDS[0]);await gap();
    for(const id of IDS.slice(1)){await p.mouse.wheel(0,100);await gap();assert.equal(await at(),id)}
    await p.mouse.wheel(0,100);await gap();assert.equal(await at(),'contact');
    await swipe(-1,1000);assert.equal(await at(),'people');await gap();
    for(const id of[...IDS.slice(0,5).reverse(),'']){await p.mouse.wheel(0,-100);await gap();assert.equal(await at(),id)}
    assert.deepEqual(p.bad,[]);await p.context().close()});

  await test('scrolling on a phone reads the panel first, then moves on',async()=>{
    const p=await open('/',{viewport:{width:390,height:844},hasTouch:true,isMobile:true});await ready(p);const c=await p.context().newCDPSession(p),at=()=>p.evaluate(()=>location.hash.slice(1));
    const swipe=async(x,y,dy)=>{const s=(type,y)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});await s('touchStart',y);for(let i=1;i<9;i++){await s('touchMove',y+dy*i/8);await p.waitForTimeout(16)}await s('touchEnd');await p.waitForTimeout(900)};
    await swipe(200,330,-160);assert.equal(await at(),'about');await swipe(200,260,-120);assert.equal(await at(),'projects');
    await swipe(200,700,-120);assert.equal(await at(),'projects');for(let i=0;i<8&&await at()==='projects';i++)await swipe(200,700,-200);assert.equal(await at(),'research');
    await swipe(200,200,120);await swipe(200,200,120);await swipe(200,200,120);assert.equal(await at(),'');assert.deepEqual(p.bad,[]);await p.context().close()});

  await test('GitHub activity: a square per day up to today, and nothing at all if the file is missing',async()=>{
    const p=await open('/#contact');await p.waitForSelector('#activity svg');const r=await p.evaluate(async()=>{const d=await(await fetch('data/github.json')).json(),n=[...document.querySelectorAll('#activity rect')],from=new Date(Date.now()-864e5*364).toISOString().slice(0,10);
      return{cells:n.length,lit:n.filter(c=>c.getAttribute('opacity')>.2).length,want:Object.keys(d.days).filter(k=>k>=from&&k<=new Date().toISOString().slice(0,10)).length,text:document.querySelector('#activity p').textContent,total:d.total}});
    assert(r.cells>364&&r.cells<=371);assert(r.lit>=r.want&&r.lit<=r.want+7);assert(r.text.startsWith(r.total+' contribution'));await p.context().close();
    const c=await b.newContext(),q=await c.newPage();await q.route('**/github.json',x=>x.fulfill({status:404,body:''}));await q.goto(base+'/#contact');await q.waitForTimeout(800);assert(!await q.isVisible('#activity'));await c.close()});

  await test('reduced motion: skills stand still and nothing is doubled',async()=>{
    const p=await open('/#tools',{reducedMotion:'reduce'});await ready(p);const r=await p.evaluate(()=>[getComputedStyle(document.querySelector('.row ul')).animationName,getComputedStyle(document.querySelector('.row ul+ul')).display]);assert.deepEqual(r,['none','none']);await p.context().close()});

  for(const[n,o,br]of[['no WebGL',{},flat],['no JavaScript',{javaScriptEnabled:false},b]])await test(n+': every section is readable on a normal page',async()=>{
    const p=await open('/',o,br);assert(!await p.isVisible('#sky'));let y=0;for(const id of IDS){assert(await p.isVisible('#'+id),id);const g=await p.locator('#'+id).boundingBox();assert(g.y>=y,'overlap at '+id);y=g.y+g.height-1}await p.context().close()});

  await test('if the 3D files or the graphics fail, the page becomes a normal one',async()=>{
    const c=await b.newContext(),p=await c.newPage();await p.route('**/three.min.js',r=>r.abort());await p.goto(base+'/');await p.waitForSelector('html:not(.live)');for(const id of IDS)assert(await p.isVisible('#'+id),id);
    await p.unroute('**/three.min.js');await p.goto(base+'/?again');await ready(p);await p.evaluate(()=>document.querySelector('#sky').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
    await p.waitForSelector('html:not(.live)');assert(await p.isVisible('#contact'));await c.close()});

  await test('text at double size still fits and closes',async()=>{
    const p=await open('/',{viewport:{width:1280,height:760}});await ready(p);await p.addStyleTag({content:'html{font-size:200%}'});
    for(const id of IDS){await p.evaluate(i=>location.hash=i,id);await p.waitForTimeout(450);const r=await p.evaluate(()=>{const c=document.querySelector('#close').getBoundingClientRect(),s=document.querySelector('.show .scroll');return[document.elementFromPoint(c.x+22,c.y+22)?.closest('#close')!=null,s.clientHeight>80,innerWidth-document.querySelector('nav').getBoundingClientRect().right>=0]});assert.deepEqual(r,[true,true,true],id+r)}await p.context().close()});

  await test('small phone held sideways: names stay off the text',async()=>{
    const p=await open('/',{viewport:{width:667,height:375}});await ready(p);await p.waitForTimeout(900);
    const hit=await p.evaluate(()=>{const bs=[...document.querySelectorAll('.hero h1,.hero p,.hero .go')].map(e=>e.getBoundingClientRect());return[...document.querySelectorAll('.lab')].filter(l=>{const g=l.getBoundingClientRect();return bs.some(b=>g.left<b.right&&g.right>b.left&&g.top<b.bottom&&g.bottom>b.top)}).map(l=>l.textContent)});
    assert.deepEqual(hit,[]);const h=await p.locator('h1').boundingBox(),n=await p.locator('nav').boundingBox();assert(h.y>=n.y+n.height);await p.context().close()});

  await test('quick clicking and resizing leave one open panel',async()=>{
    const p=await open('/');await ready(p);for(const id of[...IDS,...IDS])await p.evaluate(i=>location.hash=i,id);await p.setViewportSize({width:390,height:800});await p.waitForTimeout(900);
    assert.equal(await p.evaluate(()=>[...document.querySelectorAll('.sec')].filter(s=>s.checkVisibility()).map(s=>s.id).join()),'contact');
    const g=await p.locator('#panel').boundingBox();assert(g.x>=0&&g.x+g.width<=390);await p.keyboard.press('Escape');await p.waitForTimeout(400);assert(!await p.isVisible('#panel'));assert.deepEqual(p.bad,[]);await p.context().close()});

  await b.close();await flat.close();server.close();const f=results.filter(x=>!x).length;console.log(f?f+' failed':'all '+results.length+' passed');process.exit(f?1:0);
})();
