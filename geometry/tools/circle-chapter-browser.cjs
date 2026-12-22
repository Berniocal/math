const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const B=require('../basic-exercises'),catalogue=B.circleCatalogue();
const base=process.env.GEOM_URL||'http://127.0.0.1:8805/geometry/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const width of [1240,393]){
   const mobile=width<500,context=await browser.newContext({viewport:{width,height:873},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'}),p=await context.newPage(),errors=[];
   context.on('page',pg=>pg.on('pageerror',e=>errors.push(String(e))));
   p.on('pageerror',e=>errors.push(String(e)));p.setDefaultTimeout(7500);
   const accent=pg=>pg.locator('#plot [data-exercise-result]');
   const current=async(pg,id,mode)=>pg.waitForFunction(([id,mode])=>{const b=window.GeometryExerciseBoard?.current();return b?.id===id&&b.mode===mode;},[id,mode]);
   await p.goto(base+'?ulohy=circ');
   const choices=p.locator('.exercise-choice');
   await choices.first().waitFor();
   assert.deepEqual(await choices.evaluateAll(bs=>bs.map(b=>Number(b.dataset.exerciseNumber))),catalogue.map((_,i)=>i+1));
   await choices.filter({hasText:'Úsečka viděná pod ostrým úhlem'}).click();
   const open=async(pg,selector)=>{const [tab]=await Promise.all([pg.waitForEvent('popup'),locator(pg,selector).click()]);return tab;};
   const locator=(pg,selector)=>typeof selector==='string'?pg.locator(selector):pg.getByRole('link',selector);
   const practice=await open(p,{name:'Zkusit vyřešit sám'});
   await current(practice,'circ-chord-acute','practice');
   assert.equal(await practice.locator('#plot [data-sketch=true],#constructionSteps button').count(),0);
   assert.match(await practice.locator('#plot [data-note="n1"]').textContent(),/55°/);
   if(mobile&&!(await practice.locator('#exerciseShowSolution').isVisible())){
    await practice.getByRole('button',{name:'Nabídka',exact:true}).tap();
   }
   const guide=await open(practice,'#exerciseShowSolution');
   await current(guide,'circ-chord-acute','guide');
   await current(practice,'circ-chord-acute','practice');
   assert.match(await p.locator('.exercise-statement h3').textContent(),/^4\. Úsečka/);
   await practice.close();
   for(const e of catalogue){
    await guide.goto(base+'?reseni='+e.id);
    await current(guide,e.id,'guide');
    const steps=guide.locator('#constructionSteps button');
    assert.equal(await steps.last().textContent(),'Zvýraznění výsledku');
    assert.equal(await accent(guide).count(),0);
    if(mobile)await guide.getByRole('button',{name:'Postup',exact:true}).tap();
    await steps.last().click();
    if(mobile)await guide.getByRole('button',{name:'Výkres',exact:true}).tap();
    const results=accent(guide).locator('[data-result-object]');
    if(e.key==='common-nested')assert.equal(await results.count(),0);
    else if(e.key==='find-center')assert.equal(await accent(guide).locator('[data-result-role=point]').count(),1);
    else assert.ok(await results.count(),e.id);
    for(const obj of await results.evaluateAll(ns=>ns.map(n=>n.getAttribute('d')||'')))assert.doesNotMatch(obj,/NaN|Infinity/,e.id);
    if(e.key.startsWith('chord-'))assert.equal(await accent(guide).locator('[data-result-role=excluded]').count(),2);
    if(e.key==='central-inscribed')assert.equal(await results.count(),3);
    if(!mobile&&e.key==='common-separated'){
     const overlaps=await guide.locator('#plot [data-note="n1"] text').evaluateAll(ns=>ns.slice(0,-1).map((n,i)=>{
      const a=n.getBBox(),b=ns[i+1].getBBox();
      return Math.abs(Number(n.getAttribute('y'))-Number(ns[i+1].getAttribute('y')))<1&&a.x+a.width>b.x+2;
     }));
     assert.ok(!overlaps.some(Boolean),'styled prompt fragments must not overlap');
    }
    if(!mobile&&e.key==='secant-point-length'){
     const labels=await guide.locator('#plot [data-label]').allTextContents();
     assert.equal(labels.filter(x=>x==='4 cm').length,2);
     assert.ok(!labels.some(x=>/^4 cm[₁₂]$/.test(x)));
    }
    if(mobile)await guide.getByRole('button',{name:'Postup',exact:true}).tap();
    await steps.nth(await steps.count()-2).click();
    if(mobile)await guide.getByRole('button',{name:'Výkres',exact:true}).tap();
    assert.equal(await accent(guide).count(),0,e.id);
   }
   if(!mobile){
    await guide.goto(base+'?reseni=circ-chord-obtuse');
    await current(guide,'circ-chord-obtuse','guide');
    await guide.locator('#shareSteps').click();
    const link=await guide.locator('#shareUrl').inputValue();
    assert.ok(new URL(link).hash.startsWith('#g2='));
    const shared=await context.newPage();await shared.goto(link);
    await shared.locator('#replayEnd').click();
    assert.equal(await accent(shared).locator('[data-result-role=excluded]').count(),2);
    await shared.close();
    const animated=await browser.newPage({viewport:{width,height:873},reducedMotion:'no-preference'});
    await animated.goto(base+'?reseni=circ-chord-obtuse');
    await current(animated,'circ-chord-obtuse','guide');
    await animated.locator('#constructionSteps button').first().click();
    await animated.waitForFunction(()=>window.GeometryExerciseBoard.current().index===1);
    await animated.locator('#replayNext').click();
    await animated.locator('[data-replay-preview=protractorMark] [data-protractor-reading]').filter({hasText:/^120°$/}).waitFor();
    await animated.waitForFunction(()=>window.GeometryExerciseBoard.current().index===2);
    assert.equal(await animated.locator('#plot [data-protractor-tick]').count(),1);
    await animated.locator('#replayNext').click();
    await animated.locator('[data-replay-stroke=ray]').waitFor();
    await animated.waitForFunction(()=>window.GeometryExerciseBoard.current().index===3);
    assert.equal(await animated.locator('#plot [data-protractor-tick]').count(),0);
    await animated.close();
   }
   assert.deepEqual(errors,[]);
   console.log(width+' px: twenty native solutions, final highlights, practice and solution in separate tabs');
   await context.close();
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1);});
