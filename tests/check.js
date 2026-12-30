/* Checks the site in a real browser. Run: node tests/check.js (needs Playwright).
   Add part of a test's name to run only those: node tests/check.js panels */
const{chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),assert=require('assert');
const root=path.join(__dirname,'..'),types={html:'text/html',css:'text/css',js:'text/javascript',svg:'image/svg+xml',webp:'image/webp',jpg:'image/jpeg',json:'application/json'};
const file=u=>{let f=path.join(root,decodeURIComponent(u.split(/[?#]/)[0]));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');return f};
const server=http.createServer((q,s)=>{const f=file(q.url),ok=fs.existsSync(f);s.writeHead(ok?200:404,{'content-type':types[path.extname(ok?f:'.html').slice(1)]||'text/plain'});s.end(fs.readFileSync(ok?f:path.join(root,'404.html')))});
const PAGES=['/','/projects/','/research/','/404.html'],IDS=['about','projects','research','tools','organisations','people','reading','contact'];
const results=[];const only=process.argv[2]||'',test=async(n,f)=>{if(!n.includes(only))return;try{await f();results.push(1);console.log('ok   '+n)}catch(e){results.push(0);console.log('FAIL '+n+'\n     '+String(e.message).split('\n').slice(0,6).join('\n     '))}for(const x of[b,flat])for(const c of x.contexts())await c.close()};
let b,flat;
(async()=>{
  await new Promise(r=>server.listen(0,r));const base='http://localhost:'+server.address().port;
  b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});flat=await chromium.launch({args:['--disable-gpu','--disable-3d-apis']});
  const open=async(url,o={},br=b)=>{const c=await br.newContext({viewport:{width:1280,height:760},...o}),p=await c.newPage();p.bad=[];
    p.on('pageerror',e=>p.bad.push(e.message));p.on('console',m=>m.type()==='error'&&p.bad.push(m.text()));p.on('request',q=>{if(!q.url().startsWith(base)&&!q.url().startsWith('data:'))p.bad.push('off-site '+q.url())});
    await p.goto(base+url);if(url[1]!=='p')await p.waitForTimeout(300);return p};
  const ready=p=>p.waitForSelector('.ready',{timeout:30000});
  /* a click on empty sky hurries the opening along */
  const formed=async p=>{await p.mouse.click(100,640);await p.waitForFunction(()=>[...document.querySelectorAll('.lab')].filter(l=>l.style.opacity==='').length>=5,null,{timeout:15000})};
  const wide=p=>p.evaluate(()=>Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-innerWidth);

  for(const u of PAGES)await test('page '+u+' loads clean, fits 320px, has working links',async()=>{
    const p=await open(u,{viewport:{width:320,height:640}});if(u==='/')await ready(p);
    assert.deepEqual(p.bad,[]);assert(await wide(p)<=0,'scrolls sideways');
    const text=await p.evaluate(()=>document.body.textContent);assert(!/waiting for|placeholder|lorem|—/i.test(text),'leftover wording');
    const {links,imgs}=await p.evaluate(()=>({links:[...document.links].map(a=>a.href),imgs:[...document.images].filter(i=>!i.alt&&!i.hasAttribute('alt')||!i.naturalWidth).map(i=>i.src)}));
    assert.deepEqual(imgs,[]);
    for(const l of links.filter(l=>l.startsWith(base))){const x=new URL(l),f=file(x.pathname);assert(fs.existsSync(f),'dead link '+l);if(x.hash)assert(fs.readFileSync(f,'utf8').includes(`id="${x.hash.slice(1)}"`),'no target '+l)}
    await p.context().close()});

  /* browsers keep css and js for hours, so their address has to change whenever they do */
  await test('every page asks for the current css and js',async()=>{
    const dirs=['css','js','vendor'],all=dirs.flatMap(d=>fs.readdirSync(path.join(root,d)).sort().map(f=>fs.readFileSync(path.join(root,d,f)))),v=require('crypto').createHash('sha256').update(Buffer.concat(all)).digest('hex').slice(0,8);
    for(const u of PAGES){const t=fs.readFileSync(file(u),'utf8'),refs=[...t.matchAll(/(?:href|src)="[^"]*\.(?:css|js)(\?v=\w+)?"/g)];assert(refs.length);for(const r of refs)assert.equal(r[1],'?v='+v,u+' needs ?v='+v)}
    assert(fs.readFileSync(file('/'),'utf8').includes(`href:href+'?v=${v}'`),'the preloads need ?v='+v)});

  await test('old links open their section, Back closes it',async()=>{
    const p=await open('/#contact');await ready(p);assert(await p.isVisible('#contact'));assert(!await p.isVisible('#about'));
    await p.goto(base+'/');await ready(p);await p.click('nav a[href="#projects"]');await p.waitForTimeout(500);assert(await p.isVisible('#projects'));
    await p.goBack();await p.waitForSelector('#projects',{state:'hidden',timeout:5000});await p.context().close()});

  await test('keyboard: open, Escape, focus comes back, closed panels are skipped',async()=>{
    const p=await open('/');await ready(p);await p.focus('nav a[href="#about"]');await p.keyboard.press('Enter');await p.waitForTimeout(500);
    assert.equal(await p.evaluate(()=>document.activeElement.id),'about');await p.keyboard.press('ArrowRight');await p.waitForTimeout(400);assert(await p.isVisible('#projects'));
    await p.keyboard.press('Escape');await p.waitForTimeout(500);assert.equal(await p.evaluate(()=>document.activeElement.hash),'#about');
    for(let i=0;i<14;i++){await p.keyboard.press('Tab');assert(!await p.evaluate(()=>!!document.activeElement.closest('.panel,.rail')),'tabbed into a closed panel')}await p.context().close()});

  for(const[w,h]of[[1280,760],[900,700],[1024,1366]])await test(`panels at ${w}x${h} stay on screen and close`,async()=>{
    const p=await open('/',{viewport:{width:w,height:h}});await ready(p);const hid=[];
    for(const id of IDS){await p.evaluate(i=>location.hash=i,id);await p.waitForTimeout(700);
      const r=await p.evaluate(()=>{const g=document.querySelector('#panel').getBoundingClientRect(),n=document.querySelector('nav').getBoundingClientRect(),c=document.querySelector('#close').getBoundingClientRect(),s=document.querySelector('.show .scroll');
        return{fits:g.left>=0&&g.right<=innerWidth&&g.bottom<=innerHeight&&g.top>=n.bottom-1,hit:document.elementFromPoint(c.x+22,c.y+22)?.closest('#close')!=null,hidden:s.scrollHeight-s.clientHeight,seen:s.clientHeight}});
      assert(r.fits&&r.hit,id+' '+JSON.stringify(r));assert(r.seen>=60,id+' has no room '+r.seen);hid.push(id+' '+r.hidden)}
    if(w===1280)assert(hid.every(x=>+x.split(' ')[1]<=6),'hidden content: '+hid);else console.log('     hidden px: '+hid.join(', '));
    await p.context().close()});

  await test('hovering a planet lights its name and menu item, and the other way round',async()=>{
    const p=await open('/',{reducedMotion:'reduce'});await ready(p);await p.waitForTimeout(800);
    await p.hover('nav a[href="#people"]');assert.equal(await p.textContent('.lab.on'),'People');
    const q=await p.locator('.lab',{hasText:'Projects'}).boundingBox();await p.mouse.move(q.x+q.width/2,q.y-14,{steps:4});await p.waitForTimeout(300);
    assert.equal(await p.textContent('nav a.on'),'Projects');await p.mouse.down();await p.mouse.up();await p.waitForTimeout(600);assert(await p.isVisible('#projects'));await p.context().close()});

  await test('scrolling visits every planet in order, one at a time, and back',async()=>{
    const p=await open('/');await ready(p);await p.mouse.move(300,650);const at=()=>p.evaluate(()=>location.hash.slice(1)),gap=()=>p.waitForTimeout(750);
    /* a trackpad swipe: it speeds up, then coasts for over a second. Times are set by hand, as real ones come from the trackpad even when the page is busy */
    const swipe=(d,x)=>p.evaluate(async([d,x])=>{const el=document.elementFromPoint(x,380),t=performance.now();for(let i=0,v=2;i<80;i++){v=i<6?v*2:v*.95;const e=new WheelEvent('wheel',{deltaY:d*v,bubbles:true,cancelable:true});Object.defineProperty(e,'timeStamp',{value:t+i*16});el.dispatchEvent(e);await new Promise(r=>setTimeout(r,16))}},[d,x]);
    await swipe(1,300);assert.equal(await at(),IDS[0]);await gap();
    for(const id of IDS.slice(1)){await p.mouse.wheel(0,100);await gap();assert.equal(await at(),id)}
    await p.mouse.wheel(0,100);await gap();assert.equal(await at(),'contact');
    await swipe(-1,1000);assert.equal(await at(),IDS.at(-2));await gap();
    for(const id of[...IDS.slice(0,-2).reverse(),'']){await p.mouse.wheel(0,-100);await gap();assert.equal(await at(),id)}
    assert.deepEqual(p.bad,[]);await p.context().close()});

  await test('the ship follows along the bottom, its dots open sections, and it keeps clear of the panel',async()=>{
    const p=await open('/');await ready(p);const x=()=>p.evaluate(()=>document.querySelector('.ship').getBoundingClientRect().x);const from=await x();
    await p.click('nav a[href="#tools"]');await p.waitForTimeout(1300);const mid=await x();assert(mid>from+300);
    const r=await p.evaluate(()=>[document.querySelector('#panel').getBoundingClientRect().bottom,document.querySelector('.ship svg').getBoundingClientRect().top]);assert(r[0]<=r[1],r+'');
    await p.click('.rail a[href="#contact"]');await p.waitForTimeout(1300);assert(await p.isVisible('#contact'));assert(await x()>mid);
    await p.click('.rail a:first-of-type');await p.waitForTimeout(1300);assert(!await p.isVisible('#panel'));assert(Math.abs(await x()-from)<2);await p.context().close()});

  for(const[w,h]of[[320,568],[375,553],[393,660],[430,840],[844,390]])await test(`phone ${w}x${h}: scrolls normally, nothing sticks out or sits under the ship's line`,async()=>{
    const p=await open('/',{viewport:{width:w,height:h},hasTouch:true,isMobile:true});await ready(p);await p.waitForSelector('.pic img');assert(await wide(p)<=0,'scrolls sideways');
    const r=await p.evaluate(()=>{const line=document.querySelector('.rail').getBoundingClientRect().left,out=[];document.querySelectorAll('.hero h1,.hero p,.hero .go,.sec h2,.lead,.list:not(.pics) li>div,.kit h3,.full').forEach(e=>{const b=e.getBoundingClientRect();if(b.right>line+1||b.left<0)out.push(e.textContent.slice(0,20))});
      const hero=document.querySelector('.hero .go').getBoundingClientRect().bottom;if(innerHeight>=553&&hero>innerHeight-100*(innerHeight>800))out.push('buttons too low '+hero);return{out,pics:document.querySelectorAll('.pic img,.pic>svg:not(.ic)').length,heads:[...document.querySelectorAll('.sec')].map(s=>s.id)}});
    assert.deepEqual(r.out,[]);assert.equal(r.pics,7);assert.deepEqual(r.heads,IDS);
    await p.evaluate(()=>scrollTo({top:1e6,behavior:'instant'}));await p.waitForTimeout(300);const end=await p.evaluate(()=>{const s=document.querySelector('.ship').getBoundingClientRect(),r=document.querySelector('.rail').getBoundingClientRect();return Math.abs(s.top+22-r.bottom)});assert(end<2,'ship should land at the end '+end);
    assert.deepEqual(p.bad,[]);await p.context().close()});

  await test('phone: menu, dots, dragging the ship and swiping the cards',async()=>{
    const p=await open('/',{viewport:{width:393,height:660},hasTouch:true,isMobile:true});await ready(p);const c=await p.context().newCDPSession(p),y=()=>p.evaluate(()=>scrollY),top=id=>p.evaluate(i=>Math.round(document.getElementById(i).getBoundingClientRect().top),id);
    const swipe=async(x,y,dx,dy)=>{const s=(type,x,y)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});await s('touchStart',x,y);for(let i=1;i<13;i++){await s('touchMove',x+dx*i/12,y+dy*i/12);await p.waitForTimeout(16)}await s('touchEnd');await p.waitForTimeout(1200)};
    await p.tap('header>.burger');await p.waitForTimeout(400);assert(await p.isVisible('nav a[href="#people"]'));await p.tap('nav a[href="#people"]');await p.waitForTimeout(1800);assert(!await p.isVisible('nav'));assert(Math.abs(await top('people'))<3,'menu goes to People '+await top('people'));
    assert.equal(await p.getAttribute('nav a[href="#people"]','aria-current'),'true');
    await p.tap('.rail a[href="#projects"]');await p.waitForTimeout(1800);assert(Math.abs(await top('projects'))<3);
    const s=await p.locator('.ship').boundingBox(),was=await y();await swipe(s.x+22,s.y+22,0,150);assert(await y()>was+400,'dragging the ship scrolls the page');
    await p.evaluate(()=>document.querySelector('#projects .pics').scrollIntoView({block:'center',behavior:'instant'}));await p.waitForTimeout(400);
    const at=await y(),g=await p.locator('#projects .pics').boundingBox();await swipe(260,g.y+200,-200,0);
    assert(await p.evaluate(()=>document.querySelector('#projects .pics').scrollLeft)>150,'cards swipe');assert(Math.abs(await y()-at)<3,'and the page stays put');
    await swipe(200,g.y+200,0,-200);assert(await y()>at+80,'swiping up on a card still scrolls the page');
    await p.tap('header>.burger');await p.waitForTimeout(300);await p.tap('#pause');assert.equal(await p.evaluate(()=>getComputedStyle(document.querySelector('.row ul')).animationPlayState),'paused');
    assert.deepEqual(p.bad,[]);await p.context().close()});

  await test('sharpness: a steady 30 frames a second keeps every pixel, and slow devices never go blurry',async()=>{
    const p=await open('/');await ready(p);
    const r=await p.evaluate(()=>{const run=(full,least,ms)=>{let r=full;const s=sharpness(full,least,x=>r=x);for(let i=0;i<600;i++)s(ms(r));return r};
      return[run(3,2,()=>16.7),run(3,2,()=>33.4),run(3,2,()=>60),run(3,2,r=>r*r*20),run(2,1.5,()=>33.4),run(2,1.5,r=>r*r*40),run(1,1.5,()=>90)]});
    assert.deepEqual(r,[3,3,3,2,2,1.5,1]);await p.context().close();
    /* the whole page, held at 30 frames a second */
    for(const[o,least]of[[{viewport:{width:440,height:841},deviceScaleFactor:3,hasTouch:true,isMobile:true},2],[{deviceScaleFactor:2},1.5]]){
      const c=await b.newContext({viewport:{width:1280,height:760},...o}),q=await c.newPage();await q.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);let last=0;window.requestAnimationFrame=f=>raf(function go(t){if(t-last<32&&t!==last)raf(go);else{last=t;f(t)}})});
      await q.goto(base+'/');await ready(q);await q.waitForTimeout(20000);const k=await q.evaluate(()=>{const c=document.querySelector('#sky');return c.width/c.clientWidth});console.log('     drawn at '+k.toFixed(2)+'x');assert(k>=least-.01,'too few pixels '+k);await c.close()}});

  await test('phone: a shared link opens at its section, and reduced motion keeps still',async()=>{
    const p=await open('/#contact',{viewport:{width:393,height:660},hasTouch:true,isMobile:true,reducedMotion:'reduce'});await ready(p);await p.waitForSelector('.pic img');await p.waitForTimeout(300);
    const t=await p.evaluate(()=>[Math.round(document.getElementById('contact').getBoundingClientRect().top),getComputedStyle(document.querySelector('.row ul')).animationName]);assert(Math.abs(t[0])<3,'top '+t[0]);assert.equal(t[1],'none');await p.context().close()});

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
    const c=await b.newContext(),p=await c.newPage();await p.route('**/three.min.js*',r=>r.abort());await p.goto(base+'/');await p.waitForSelector('html:not(.live)');for(const id of IDS)assert(await p.isVisible('#'+id),id);
    await p.unroute('**/three.min.js*');await p.goto(base+'/?again');await ready(p);await p.evaluate(()=>document.querySelector('#sky').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
    await p.waitForSelector('html:not(.live)');assert(await p.isVisible('#contact'));await c.close()});

  await test('text at double size still fits and closes',async()=>{
    const p=await open('/',{viewport:{width:1280,height:760}});await ready(p);await p.addStyleTag({content:'html{font-size:200%}'});
    for(const id of IDS){await p.evaluate(i=>location.hash=i,id);await p.waitForTimeout(450);const r=await p.evaluate(()=>{const c=document.querySelector('#close').getBoundingClientRect(),s=document.querySelector('.show .scroll');return[document.elementFromPoint(c.x+22,c.y+22)?.closest('#close')!=null,s.clientHeight>80,innerWidth-document.querySelector('nav').getBoundingClientRect().right>=0]});assert.deepEqual(r,[true,true,true],id+r)}await p.context().close()});

  await test('the opening: planets form one at a time from the inside out, a click hurries it, and nobody waits for it with reduced motion',async()=>{
    const names=p=>p.evaluate(()=>[...document.querySelectorAll('.lab')].filter(l=>l.style.opacity==='').length);
    let p=await open('/');await ready(p);assert.equal(await names(p),0,'nothing has formed yet');
    const order=await p.evaluate(()=>new Promise(done=>{const seen=[];(function look(){document.querySelectorAll('.lab').forEach(l=>{if(l.style.opacity===''&&!seen.includes(l.textContent))seen.push(l.textContent)});seen.length>7?done(seen):requestAnimationFrame(look)})()}));
    assert.deepEqual(order.filter(x=>x!=='Tool belt'),['About','Projects','Research','Reading','People','Organisations','Contact']);assert.deepEqual(p.bad,[]);await p.close();
    p=await open('/');await ready(p);await formed(p);await p.close();
    p=await open('/',{reducedMotion:'reduce'});assert(!await p.isVisible('#birth'));await ready(p);await p.waitForTimeout(300);assert(await names(p)>=5);await p.close();
  });
  await test('asteroids: most are crumbs and only a few are big',async()=>{
    const p=await open('/');await ready(p);const r=await p.evaluate(()=>{const{m}=bodies(new THREE.Scene()).rocks(4200,7,.4,.07,1,()=>new THREE.Color()),a=m.instanceMatrix.array,z=[];for(let i=0;i<a.length;i+=16)z.push(Math.cbrt(Math.hypot(a[i],a[i+1],a[i+2])*Math.hypot(a[i+4],a[i+5],a[i+6])*Math.hypot(a[i+8],a[i+9],a[i+10])));return[1.5,3,8].map(k=>z.filter(x=>x>k).length/z.length)});
    console.log('     bigger than 1.5, 3 and 8 crumbs: '+r.map(x=>(x*100).toFixed(1)+'%').join(', '));assert(r[0]<.5&&r[1]<.12&&r[2]<.02&&r[2]>0);await p.context().close()});
  await test('quick clicking and resizing leave one open panel',async()=>{
    const p=await open('/');await ready(p);for(const id of[...IDS,...IDS])await p.evaluate(i=>location.hash=i,id);await p.setViewportSize({width:800,height:900});await p.waitForTimeout(900);
    assert.equal(await p.evaluate(()=>[...document.querySelectorAll('.sec')].filter(s=>s.checkVisibility()).map(s=>s.id).join()),'contact');
    const g=await p.locator('#panel').boundingBox();assert(g.x>=0&&g.x+g.width<=800);await p.keyboard.press('Escape');await p.waitForSelector('#panel',{state:'hidden',timeout:3000});assert.deepEqual(p.bad,[]);await p.context().close()});

  /* bits that only show when something goes wrong, or on a phone held sideways */
  await test('the backup page scrolls like any page, and its phone menu has no pause button',async()=>{
    const go=async o=>{const c=await b.newContext({viewport:{width:1280,height:800},...o}),p=await c.newPage();await p.route('**/three.min.js*',r=>r.abort());await p.goto(base+'/');await p.waitForSelector('html:not(.live):not(.phone)');return p};
    const p=await go({});await p.mouse.move(600,400);await p.mouse.wheel(0,100);await p.waitForTimeout(500);assert.deepEqual(await p.evaluate(()=>[scrollY,location.hash]),[100,'']);
    await p.click('nav a[href="#people"]');await p.waitForTimeout(900);assert(await p.evaluate(()=>scrollY)>1000,'the menu still works');assert.equal(await p.locator('.twin,.row ul+ul').count(),0,'skills are a plain list');await p.click('#home');await p.waitForTimeout(900);assert.equal(await p.evaluate(()=>scrollY),0,'the name goes back to the top');
    const q=await go({viewport:{width:390,height:844},hasTouch:true,isMobile:true});assert.equal(await q.locator('#pause').count(),0);assert.equal(await q.locator('.twin,.row ul+ul').count(),0)});

  await test('phone: sections have their final height before the scripts run, so shared links do not jump',async()=>{
    for(const w of[320,390,430]){const o={viewport:{width:w,height:844},hasTouch:true,isMobile:true},tall=p=>p.evaluate(()=>[...document.querySelectorAll('.sec')].slice(0,-1).map(s=>s.offsetHeight));
      const c=await b.newContext(o),p=await c.newPage();await p.route('**/phone.js*',()=>{});p.goto(base+'/').catch(()=>{});await p.waitForSelector('#contact');await p.waitForTimeout(500);const early=await tall(p);
      const q=await open('/',o);await q.waitForSelector('.pic img');await q.waitForTimeout(300);assert.deepEqual(early,await tall(q),'at '+w)}});

  await test('phone sideways: text keeps clear of the notch and the ship on every page',async()=>{
    for(const u of['/','/projects/','/research/','/nowhere']){const c=await b.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),p=await c.newPage(),s=await c.newCDPSession(p);await s.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:0,bottom:21,left:47,right:47}});await p.goto(base+u);await p.waitForTimeout(400);
      const out=await p.evaluate(()=>{const end=Math.min(innerWidth-47,document.querySelector('.rail')?.getBoundingClientRect().left??1e4);return[...document.querySelectorAll('h1,h2,h3,p,dd,figure,.go,.full')].filter(e=>e.checkVisibility()&&!e.closest('.pics,.row,nav')).filter(e=>{const g=e.getBoundingClientRect();return g.left<46||g.right>end+1}).map(e=>e.textContent.trim().slice(0,20))});assert.deepEqual(out,[],u)}});

  await test('printing does not reload the page, and shrinking the window still switches version',async()=>{
    const p=await open('/#about');await ready(p);let loads=0;p.on('framenavigated',()=>loads++);const m='10mm';await p.pdf({format:'A4',margin:{top:m,bottom:m,left:m,right:m}});await p.waitForTimeout(800);assert.equal(loads,0);
    await p.setViewportSize({width:700,height:800});await p.waitForSelector('html.phone')});

  await test('coming straight back to a planet carries on its spin, and a closing panel lets clicks through',async()=>{
    const c=await b.newContext({viewport:{width:1280,height:800}}),p=await c.newPage();await p.route('**/bodies.js*',async r=>{const x=await r.fetch();await r.fulfill({response:x,body:(await x.text()).replace('return{P,moons','window.P=P;return{P,moons')})});await p.goto(base+'/');await ready(p);
    /* frames are run by hand, so a slow test machine can't blur the result */
    const jump=await p.evaluate(async()=>{let frame,ms=performance.now();const raf=window.requestAnimationFrame;window.requestAnimationFrame=f=>f.name==='frame'?(frame=f,0):raf(f);while(!frame)await new Promise(r=>setTimeout(r,20));
      const run=(n,gap)=>{for(;n;n--)frame(ms+=gap)},go=id=>new Promise(r=>{addEventListener('hashchange',r,{once:true});location.hash=id});
      await go('about');run(24,50);await go('projects');run(8,50);const was=P[0].m.rotation.y;await go('about');run(1,1);const T=Math.PI*2,d=(((P[0].m.rotation.y-was)%T)+T)%T;window.requestAnimationFrame=raf;raf(frame);return Math.min(d,T-d)});
    assert(jump<.1,'it jumped by '+jump);
    assert.equal(await p.evaluate(()=>{const g=document.querySelector('#panel').getBoundingClientRect();document.querySelector('#close').click();return document.elementFromPoint(g.x+g.width/2,g.y+g.height/2).id}),'sky')});

  await test('nothing is redrawn once everything is paused or still, and it wakes up again',async()=>{
    for(const o of[{viewport:{width:1280,height:800}},{viewport:{width:390,height:844},hasTouch:true,isMobile:true}]){
      const c=await b.newContext({...o,reducedMotion:'reduce'}),p=await c.newPage();await p.addInitScript(()=>{window.n=0;for(const k of['drawElements','drawArrays']){const f=WebGL2RenderingContext.prototype[k];WebGL2RenderingContext.prototype[k]=function(...a){n++;return f.apply(this,a)}}});await p.goto(base+'/');await ready(p);
      const drawn=async()=>{const a=await p.evaluate(()=>n);await p.waitForTimeout(700);return await p.evaluate(()=>n)-a};let k=1;for(let i=0;i<30&&k;i++)k=await drawn();assert.equal(k,0,'still drawing');
      if(o.isMobile)await p.evaluate(()=>document.getElementById('research').scrollIntoView({behavior:'instant'}));else await p.evaluate(()=>location.hash='people');assert(await drawn()>0,'asleep for good')}});

  await b.close();await flat.close();server.close();const f=results.filter(x=>!x).length;console.log(f?f+' failed':'all '+results.length+' passed');process.exit(f?1:0);
})();
