/* Exercise entrypoint, replay, mobile sketch and exact share round-trip. */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const B=require('../basic-exercises'),V=require('../exercise-variants');
const URL=process.env.GEOM_URL||'http://127.0.0.1:8765/geometry/';
const entries=[...B.catalogue,...['axis','cen','pos','rot','hom'].flatMap(B.symmetryCatalogue)].filter(p=>/^(axis|cen|pos|rot|hom)-(triangle|quadrilateral|triangle-target)$|^bas-(altitude|median|midline|incircle|circumcircle(?:-right|-obtuse)?)$/.test(p.id));
(async()=>{
 for(const width of (process.env.WIDTH?[Number(process.env.WIDTH)]:[1280,393])){
  const mobile=width<500,b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,args:['--no-sandbox','--disable-gpu',...(process.env.CHROMIUM_SINGLE_PROCESS?['--single-process','--no-zygote']:[])]});
  try{
   const context=await b.newContext({viewport:{width,height:850},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'}),p=await context.newPage(),errors=[];p.setDefaultTimeout(7500);p.on('pageerror',e=>errors.push(String(e)));
   const open=async(id,seed,mode='reseni')=>{await p.goto(URL+'?'+mode+'='+id+'&varianta='+seed);await p.waitForFunction(([id,seed,mode])=>{const c=GeometryExerciseBoard?.current();return c?.id===id&&c.variantSeed===seed&&c.mode===(mode==='reseni'?'guide':'practice');},[id,seed,mode]);};
   let n=0;
   for(const original of entries){
    const seeds=original.id==='pos-triangle'||original.id==='pos-quadrilateral'||original.id==='bas-altitude'?[1,2,3,4,5,6,7]:[1,3,12];
    for(const i of seeds){
     const seed=2000000+i,q=V.prepare(original,seed,B);await open(q.id,seed);
     const prompt=await p.locator(mobile?'#mobileSketchPrompt':'#plot [data-note="n1"]').textContent();
     if(!q.id.startsWith('bas-circumcircle'))assert.ok(prompt.includes(q.shapeType),q.id+' '+seed+' '+prompt);
     if(mobile)await p.locator('[data-mobile-page=sketch]').tap();
     assert.ok(await p.locator('#plot [data-object]').count(),q.id+' sketch');
     if([2,3,5].includes(i)&&['bas-altitude','pos-triangle','pos-quadrilateral'].includes(q.id))await p.screenshot({path:`/tmp/polygon-${width}-${q.id}-${i}-sketch.png`});
     if(mobile)await p.locator('[data-mobile-page=canvas]').tap();
     await p.keyboard.press('End');const state=await p.evaluate(()=>GeometryExerciseBoard.current());assert.equal(state.index,state.total,q.id);
     if(!mobile){
      await p.locator('#shareSteps').click();const link=await p.locator('#shareUrl').inputValue(),decoded=await p.evaluate(async u=>GeometryAdvanced.decode(new globalThis.URL(u).hash.slice(4)),link);
      assert.ok(decoded.state?.construction?.steps?.length,q.id+' shared');
      assert.ok(decoded.state.points.some(e=>!e.sketch&&e.label===V.label('A',q.variantSpec)),q.id+' name');
      await p.locator('#closeShare').click();
     }
     if([2,3,5].includes(i)&&['bas-altitude','pos-triangle','pos-quadrilateral'].includes(q.id))await p.screenshot({path:`/tmp/polygon-${width}-${q.id}-${i}-end.png`});
     n++;
    }
   }
   await open('pos-triangle',2000001);if(mobile)await p.locator('[data-mobile-page=steps]').tap();const tabs=context.pages().length;
   await p.locator('#exerciseGenerate').click();await p.waitForFunction(()=>GeometryExerciseBoard.current()?.variantSeed!==2000001);const seed=await p.evaluate(()=>GeometryExerciseBoard.current().variantSeed);
   assert.ok(seed>2000000&&context.pages().length===tabs);await p.reload();await p.waitForFunction(s=>GeometryExerciseBoard.current()?.variantSeed===s,seed);
   await open('pos-triangle',2000005,'cviceni');assert.ok((await p.locator(mobile?'#mobileSketchPrompt':'#plot [data-note="n1"]').textContent()).includes('rovnostranný'));
   assert.deepEqual(errors,[]);console.log(width,n,'polygon variants rendered and replayed; same-tab generation and practice verified');
  }finally{await b.close();}
 }
})().catch(err=>{console.error(err);process.exit(1);});
