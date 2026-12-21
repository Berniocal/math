const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const url=process.env.GEOM_URL||'http://127.0.0.1:8809/geometry/';
const groups=[
 require('../exercises/tri.json').exercises,require('../exercises/quad.json').exercises,
 require('../basic-exercises').catalogue,require('../regular-exercises').catalogue,
].flat();
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const c=await browser.newContext({viewport:{width:1366,height:900},reducedMotion:'reduce'}),p=await c.newPage(),errors=[];
  p.on('pageerror',err=>errors.push(String(err)));
  const show=async(page,id,mode='reseni')=>{
   await page.goto(url+'?'+mode+'='+id);
   await page.waitForFunction(id=>window.GeometryExerciseBoard?.current()?.id===id,id);
  };
  const accent=page=>page.locator('#plot [data-exercise-result]');
  for(const a of groups){
   await show(p,a.id);
   assert.equal(await accent(p).count(),0,a.id);
   assert.equal(await p.locator('#constructionSteps button').last().textContent(),'Zvýraznění výsledku',a.id);
   await p.locator('#replayEnd').click();
   assert.ok(await accent(p).locator('[data-result-object],[data-result-point]').count(),a.id);
   if(a.id==='tri-bc-va')assert.ok(await accent(p).locator('[data-result-object]').count()>=5,'both inequivalent triangle solutions');
   if(a.id==='bas-angle-135'){
    assert.equal(await accent(p).locator('[data-result-part=arc]').count(),1);
    assert.equal(await accent(p).locator('[data-result-part=dot]').count(),0);
   }
   if(a.id==='bas-locus-thales')assert.equal(await accent(p).locator('[data-result-role=excluded]').count(),2);
   await p.locator('#replayPrev').click();
   assert.equal(await accent(p).count(),0,a.id);
  }
  await show(p,'tri-sss','cviceni');
  assert.equal(await accent(p).count(),0);
  assert.ok(!await p.getByText('Zvýraznění výsledku',{exact:true}).count());
  const phone=await browser.newPage({viewport:{width:393,height:873},isMobile:true,hasTouch:true,deviceScaleFactor:2,reducedMotion:'reduce'});
  await show(phone,'bas-midpoint');
  await phone.getByRole('button',{name:'Postup',exact:true}).tap();
  await phone.locator('#constructionSteps button').last().tap();
  await phone.getByRole('button',{name:'Výkres',exact:true}).tap();
  assert.ok(await accent(phone).locator('[data-result-object]').count());
  const motion=await browser.newPage({viewport:{width:1366,height:900}});
  await show(motion,'bas-angle-135');
  const steps=motion.locator('#constructionSteps button');
  await steps.nth(await steps.count()-2).click();
  assert.equal(await accent(motion).count(),0);
  await motion.locator('#replayNext').click();
  await motion.locator('#plot [data-replay-preview="result"] [data-exercise-result]').waitFor();
  await motion.waitForFunction(()=>{const q=window.GeometryExerciseBoard.current();return q.index===q.total;});
  assert.equal(await accent(motion).locator('[data-result-part=arc]').count(),1);
  assert.deepEqual(errors,[]);
  console.log(groups.length,'worksheets highlight only on the final step; exercise-only view and mobile work.');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1);});
