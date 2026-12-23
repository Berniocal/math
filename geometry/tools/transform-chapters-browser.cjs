const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const B=require('../basic-exercises'),R=require('../exercise-results');
const base=process.env.GEOM_URL||'http://127.0.0.1:8805/geometry/';
const groups=['pos','rot'];
const selectedWidth=Number(process.env.GEOM_TEST_WIDTH||0),animateOnly=process.env.GEOM_TEST_ANIMATE==='1';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--single-process','--no-zygote']});
 try{
  for(const width of animateOnly?[]:selectedWidth?[selectedWidth]:[1240,393]){
   const mobile=width<500,context=await browser.newContext({viewport:{width,height:873},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'}),p=await context.newPage(),errors=[];
   context.on('page',pg=>pg.on('pageerror',e=>errors.push(String(e))));p.on('pageerror',e=>errors.push(String(e)));
   p.setDefaultTimeout(9000);
   const current=async(pg,id,mode)=>pg.waitForFunction(([id,mode])=>{const b=window.GeometryExerciseBoard?.current();return b?.id===id&&b.mode===mode},[id,mode]);
   const open=async(pg,selector)=>{const [tab]=await Promise.all([pg.waitForEvent('popup'),(typeof selector==='string'?pg.locator(selector):pg.getByRole('link',selector)).click()]);return tab;};
   for(const kind of groups){
    const cat=B.symmetryCatalogue(kind);
    await p.goto(base+'?ulohy='+kind);
    const choices=p.locator('.exercise-choice');await choices.first().waitFor();
    assert.deepEqual(await choices.evaluateAll(bs=>bs.map(b=>Number(b.dataset.exerciseNumber))),cat.map((_,i)=>i+1));
    await choices.first().click();
    const practice=await open(p,{name:'Zkusit vyřešit sám'});
    await current(practice,cat[0].id,'practice');
    assert.equal(await practice.locator('#plot [data-sketch=true],#constructionSteps button').count(),0);
    if(mobile&&!(await practice.locator('#exerciseShowSolution').isVisible()))await practice.getByRole('button',{name:'Nabídka',exact:true}).tap();
    const guide=await open(practice,'#exerciseShowSolution');
    await current(guide,cat[0].id,'guide');await current(practice,cat[0].id,'practice');
    await practice.close();
    for(const e of cat){
     await guide.goto(base+'?reseni='+e.id);
     await current(guide,e.id,'guide');
     if(mobile)await guide.getByRole('button',{name:'Náčrtek',exact:true}).tap();
     if(mobile)assert.ok((await guide.locator('#mobileSketchPrompt').textContent()).trim(),e.id+' prompt');
     else assert.ok(await guide.locator('#plot [data-note="n1"]').count(),e.id+' prompt');
     if(mobile)await guide.getByRole('button',{name:'Výkres',exact:true}).tap();
     const steps=guide.locator('#constructionSteps button');
     assert.equal(await steps.last().textContent(),'Zvýraznění výsledku',e.id);
     if(mobile)await guide.getByRole('button',{name:'Postup',exact:true}).tap();
     await steps.last().click();
     if(mobile)await guide.getByRole('button',{name:'Výkres',exact:true}).tap();
     const final=guide.locator('#plot [data-result-object],#plot [data-result-point]');
     assert.ok(await final.count(),e.id);
     const bad=await guide.locator('#plot path[d]').evaluateAll(ns=>ns.some(n=>/NaN|Infinity/.test(n.getAttribute('d'))));
     assert.equal(bad,false,e.id+' finite paths');
     if(kind==='pos'&&e.key==='point'){
      assert.ok(await guide.locator('#plot [data-vector-arrow]').count(),e.id+' vector arrow');
     }
     if(mobile)await guide.getByRole('button',{name:'Postup',exact:true}).tap();
     await steps.nth(await steps.count()-2).click();
     if(mobile)await guide.getByRole('button',{name:'Výkres',exact:true}).tap();
     assert.equal(await final.count(),0,e.id);
    }
    await guide.close(); console.log(width+' px: '+kind+' '+cat.length+' tasks, clean practice, visible solutions, final highlight/reverse');
   }
   assert.deepEqual(errors,[]);
   await context.close();
  }
  if(!animateOnly)return;
  // Real timing (not reduced motion): each advanced symbolic group runs a sequence of tools.
  const ctx=await browser.newContext({viewport:{width:1280,height:850},reducedMotion:'no-preference'});
  const tab=await ctx.newPage();
  await tab.addInitScript(()=>{const real=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>real(t=>cb(t*8))});
  for(const [id,sign] of [['pos-endpoints-two-lines','T('],['rot-endpoints-two-lines','R(']]){
   await tab.goto(base+'?reseni='+id);await tab.locator('#replayAnimate').waitFor();
   const detail=await tab.evaluate(async sign=>{
     const get=()=>window.GeometryExerciseBoard.current(),rows=[...document.querySelectorAll('#constructionSteps button')];
     let types=[];
     for(let i=1;i<=get().total;i++){
      const label=rows[i-1].textContent,seen=new Set();
      const watch=new MutationObserver(records=>{for(const r of records)for(const n of r.addedNodes)if(n.nodeType===1&&n.hasAttribute('data-replay-preview'))seen.add(n.getAttribute('data-replay-preview'))});
      watch.observe(document.getElementById('plot'),{childList:true});
      document.getElementById('replayNext').click();
      for(let k=0;k<1000&&get().index<i;k++)await new Promise(r=>requestAnimationFrame(r));
      watch.disconnect();
      if(get().index!==i)throw Error('Step '+i+' '+label+' did not finish');
      if(label.includes(sign)&&seen.size>=2)types.push({label,seen:[...seen]});
     }
     return types;
   },sign);
   assert.ok(detail.length,id+' group must animate multiple tools');
   assert.ok(detail.some(x=>x.seen.includes('arc')),id+' compass animation');
   assert.ok(detail.some(x=>x.seen.includes('parallel')||x.seen.includes('segment')||x.seen.includes('ray')||x.seen.includes('line')),id+' ruler animation');
   console.log(id,JSON.stringify(detail));
   await tab.locator('#shareSteps').click();const link=await tab.locator('#shareUrl').inputValue();assert.ok(new URL(link).hash.startsWith('#g2='));
   const shared=await ctx.newPage();await shared.goto(link);await shared.locator('#replayEnd').click();await shared.waitForFunction(()=>!!document.querySelector('#plot [data-result-object],#plot [data-result-point]'));
   assert.ok(await shared.locator('#plot [data-result-object],#plot [data-result-point]').count());await shared.close();
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exit(1)});
