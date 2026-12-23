const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const origin=process.env.GEOM_URL||'http://127.0.0.1:8805/geometry/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const width of [1240,393]){
   const mobile=width<500,p=await browser.newPage({viewport:{width,height:820},isMobile:mobile,hasTouch:mobile,reducedMotion:'no-preference'});
   p.setDefaultTimeout(7500);const errors=[];p.on('pageerror',e=>errors.push(String(e)));
   await p.goto(origin+'?reseni=bas-angle-bisector-72');
   await p.waitForFunction(()=>window.GeometryExerciseBoard?.current()?.id==='bas-angle-bisector-72');
   const counter=mobile?'#mobilePosition':'#replayPosition', next=()=>p.locator(mobile?'#mobileNext':'#replayNext').click();
   const step=n=>p.waitForFunction(([selector,n])=>document.querySelector(selector)?.textContent.startsWith(n+' /'),[counter,n]);
   await next();await step(1);
   const nameB=p.locator('#plot text[data-label-kind="point"]').filter({hasText:/^B$/}).filter({visible:true});
   const actualB=()=>nameB.evaluateAll(nn=>nn.filter(n=>document.querySelector('[data-point="'+n.getAttribute('data-label')+'"]:not([data-sketch])')).map(n=>n.getAttribute('data-label')));
   const count=()=>p.locator('#plot [data-object]:not([data-sketch]):not([stroke="transparent"])').count();
   const initialCount=await count();
   assert.deepEqual(await actualB(),[]);
   await next();
   await p.locator('[data-replay-preview="protractorMark"] [data-protractor]').waitFor();
   assert.equal(await p.locator('[data-replay-stroke="ray"]').count(),0);
   await p.locator('[data-replay-preview="protractorMark"] [data-protractor-reading]').filter({hasText:/^72°$/}).waitFor();
   assert.equal(await count(),initialCount);
   await step(2);
   assert.ok(await p.locator('#plot [data-protractor-tick]').count());
   assert.deepEqual(await actualB(),[]);
   assert.equal(await count(),initialCount);
   await next();
   await p.locator('[data-replay-preview="ray"] [data-replay-stroke="ray"]').waitFor();
   assert.equal(await p.locator('[data-protractor]').count(),0);
   await step(3);
   assert.ok(await count()>initialCount);
   assert.equal(await p.locator('#plot [data-protractor-tick]').count(),0);
   assert.ok((await actualB()).length>0);
   if(!mobile){
    await p.goto(origin);
    const open=()=>p.locator('#exerciseList').click(),close=()=>p.locator('#exercisesClose').click();
    const choose=name=>p.locator('.exercise-choice strong').filter({hasText:name}).click();
    const data=async name=>{
     await open();await choose(name);
     const prompt=await p.locator('.exercise-question').innerText();
     const guide=await p.getByRole('link',{name:'Postup krok po kroku'}).getAttribute('href');
     await close();return {prompt,guide};
    };
    for(const [name,value,id] of [[/^[0-9]+\. Osa úhlu$/,/\b(4\d|5\d|6\d|7\d|80)°/,/bas-angle-bisector(?:[&#]|$)/],
      [/^[0-9]+\. Osa a střed úsečky$/,/\b[4-8] cm/,/bas-midpoint(?:[&#]|$)/],
      [/^[0-9]+\. Dělení úsečky v daném poměru$/,/\d+ : \d+/,/bas-ratio(?:[&#]|$)/],
      [/^[0-9]+\. Prodloužení úsečky v daném poměru$/,/\d+ : \d+/,/bas-extend(?:[&#]|$)/]]){
     const x=await data(name),y=await data(name);
     assert.match(x.prompt,value);assert.match(x.guide,id);
     assert.equal(x.prompt,y.prompt);
     const url=new URL(x.guide,origin);
     await p.goto(url.href);
     await p.waitForFunction(id=>window.GeometryExerciseBoard?.current()?.id===id,url.searchParams.get('reseni'));
     assert.match(await p.locator('#plot [data-note="n1"]').textContent(),value);
     await p.goto(origin);
    }
   }
   assert.deepEqual(errors,[]);
   console.log(width+' px: first arm, protractor mark at 72°, ruler, then point B');
   await p.close();
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1);});
