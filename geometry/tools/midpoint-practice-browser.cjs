const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const URL=process.env.GEOM_URL||'http://127.0.0.1:8765/geometry/';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
 try{
  const open=cfg=>b.newPage({reducedMotion:'reduce',...cfg});
  const desk=await open({viewport:{width:1280,height:850}});
  const phone=await open({viewport:{width:393,height:852},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  await desk.goto(URL+'?ulohy=tri');
  await desk.locator('.exercise-choice').first().waitFor();
  await desk.getByRole('searchbox').fill('polohová');
  await desk.locator('.exercise-choice').filter({hasText:'těžnice strany a'}).first().click();
  assert.equal(await desk.locator('#exercisesContent figure').count(),0);
  assert.match(await desk.locator('.exercise-question').textContent(),/^Je dána úsečka BC dlouhá 6 cm/);
  const pop=desk.waitForEvent('popup');await desk.getByRole('link',{name:'Zkusit vyřešit sám'}).click();const practice=await pop;
  await practice.locator('#exerciseShowSolution').waitFor();
  assert.match(practice.url(),/cviceni=tri-ab-ta/);
  assert.equal(await practice.locator('#plot [data-note="n1"]').count(),1);
  assert.equal(await practice.locator('#plot [data-sketch],#plot [data-note="n2"],#plot [data-object]').count(),0);
  await phone.goto(URL+'?cviceni=tri-ab-ta');
  await phone.locator('#exerciseShowSolution').waitFor();
  await phone.getByRole('button',{name:'Zadání',exact:true}).tap();
  assert.match(await phone.locator('#mobileSketchPrompt').textContent(),/^Je dána úsečka BC/);
  assert.equal(await phone.locator('#plot [data-object],#plot [data-sketch]').count(),0);
  const pp=practice.waitForEvent('popup');await practice.locator('#exerciseShowSolution').click();const guide=await pp;
  await guide.waitForFunction(()=>window.GeometryExerciseBoard?.current()?.mode==='guide');
  const sbc=guide.locator('#constructionSteps button').filter({hasText:'střed úsečky BC'}).first();
  assert.deepEqual(await sbc.locator('sub').allTextContents(),['BC','BC']);
  await sbc.click();
  const midpointTypes=await guide.evaluate(()=>[...document.querySelectorAll('#plot text[data-label-kind=point]')].filter(n=>n.textContent==='SBC').map(n=>{
   const mark=document.querySelector('#plot [data-point="'+n.dataset.label+'"]');
   return [Boolean(mark?.dataset.sketch),n.querySelector('tspan[baseline-shift=sub]')?.textContent];
  }));
  assert.deepEqual(midpointTypes.sort((a,b)=>a[0]-b[0]),[[false,'BC'],[true,'BC']]);
  await guide.locator('#replayEnd').click();
  const identity=await guide.evaluate(()=>{
   const root=document.querySelector('#plot'),labels=[...root.querySelectorAll('text[data-label]')];
   return {
    namedSketch:labels.some(n=>n.textContent.match(/^[abc](?: |$)/)&&[...root.querySelectorAll('[data-object="'+n.dataset.label+'"]')].some(path=>path.getAttribute('stroke')==='#bd293b'||path.getAttribute('stroke')==='#233652')),
    strokes:[...root.querySelectorAll('path[data-object][stroke="#000000"]')].map(n=>n.dataset.object),
    names:labels.map(n=>[n.dataset.label,n.textContent]),
   };
  });
  assert.ok(identity.namedSketch);assert.ok(identity.strokes.length);
  assert.ok(!identity.names.some(([id,name])=>identity.strokes.includes(id)&&/^[abc](?:[₀-₉\d]*)$/.test(name)));
  const old=await guide.evaluate(()=>window.GeometryExerciseBoard.current().total);
  assert.ok(old>=4);
  for(const [id,first] of [
   ['reg-5','k; (S; 4 cm)'],['reg-10','k; (S; 4 cm)'],['tri-circum-ab','k₁; (O; 4 cm)'],
   ['tri-circum-angles','k₁; (O; 4 cm)'],['tri-r-angles','k₁; (I; 1,5 cm)'],
   ['tri-circum-a-va','k₁; (O; 4 cm)'],['quad-cyclic-rabc','k₁; (O; 5 cm)'],
  ]){
   await desk.goto(URL+'?reseni='+id);
   await desk.waitForFunction(()=>window.GeometryExerciseBoard?.current()?.mode==='guide');
   const steps=desk.locator('#constructionSteps button');
   assert.equal(await steps.first().textContent(),first,id);
   await steps.first().click();
   assert.equal(await desk.locator('#plot path[data-object][stroke="#000000"]:not([data-sketch])').count(),1,id);
   assert.equal(await desk.locator('#plot [data-point]:not([data-sketch])').count(),1,id);
   if(id.startsWith('reg-')){
    const midpoint=steps.filter({hasText:'střed úsečky SA'});
    assert.equal(await midpoint.locator('sub').first().textContent(),'SA',id);
    const before=(await steps.allTextContents()).slice(0,(await midpoint.evaluate(n=>[...n.closest('ol').children].indexOf(n.closest('li')))));
    assert.ok(!before.some(t=>t.startsWith('l')),id);
   }
  }
  console.log('Practice only shows its text; guide preserves sketch sides; midpoint indices in the SVG and construction list are real subscripts.');
 }finally{await b.close();}
})().catch(err=>{console.error(err);process.exit(1);});
