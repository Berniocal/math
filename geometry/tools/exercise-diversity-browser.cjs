/* Verify expanded variants in the actual desktop and phone interface. */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const URL=process.env.GEOM_URL||'http://127.0.0.1:8765/geometry/';
(async()=>{
 for(const width of (process.env.WIDTH?[Number(process.env.WIDTH)]:[1280,393])){
  const mobile=width<500,b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,args:['--no-sandbox','--disable-dev-shm-usage',...(process.env.CHROMIUM_SINGLE_PROCESS?['--single-process','--no-zygote']:[])]});
  try{
   const ctx=await b.newContext({viewport:{width,height:850},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[];
   p.on('pageerror',e=>errors.push(String(e)));p.setDefaultTimeout(7500);
   const open=async(id,seed,mode='reseni')=>{
    await p.goto(URL+'?'+mode+'='+id+'&varianta='+seed);
    await p.waitForFunction(([id,seed])=>{const c=window.GeometryExerciseBoard?.current();return c?.id===id&&c.variantSeed===seed;},[id,seed]);
   };
   const prompt=()=>p.locator(mobile?'#mobileSketchPrompt':'#plot [data-note="n1"]').textContent();
   const cases=[...['axis','cen','pos','rot','hom'].flatMap(f=>[[f+'-angle',1000001,49],[f+'-angle',1000003,112],[f+'-angle',1000006,44],[f+'-angle',1000009,124]]),...Array.from({length:8},(_,i)=>['pos-shortest-bridge',1000001+i]),['tri-sss',1000002],['quad-sq-a',1000003],['bas-midpoint',1000002],['reg-6',1000003],['circ-find-center',1000004]];
   for(const [id,seed,angle] of cases){
    await open(id,seed);
    if(angle)assert.ok((await prompt()).includes(angle+'°'),id+' '+seed);
    if(mobile)await p.locator('[data-mobile-page=sketch]').tap();
    assert.ok(await p.locator('#plot [data-sketch]').count(),id);
    if(mobile)await p.locator('[data-mobile-page=canvas]').tap();
    await p.keyboard.press('End');
    const current=await p.evaluate(()=>GeometryExerciseBoard.current());assert.equal(current.index,current.total,id);
    assert.ok(await p.locator('#plot [data-object]:not([data-sketch])').count(),id);
    if(!mobile){
     await p.locator('#shareSteps').click();const link=await p.locator('#shareUrl').inputValue();
     const decoded=await p.evaluate(async u=>GeometryAdvanced.decode(new globalThis.URL(u).hash.slice(4)),link);
     assert.ok(decoded.state?.construction?.steps?.length,id);
     await p.locator('#closeShare').click();
    }
   }
   await open('pos-angle',1);assert.ok((await prompt()).includes('49°'));
   const old=ctx.pages().length;if(mobile)await p.locator('[data-mobile-page=steps]').tap();
   await p.locator('#exerciseGenerate').click();await p.waitForFunction(()=>GeometryExerciseBoard.current()?.variantSeed>1000000);
   const seed=await p.evaluate(()=>GeometryExerciseBoard.current().variantSeed);assert.equal(ctx.pages().length,old);
   const exact=await prompt();await p.reload();await p.waitForFunction(s=>GeometryExerciseBoard.current()?.variantSeed===s,seed);assert.equal(await prompt(),exact);
   await open('pos-angle',1000003,'cviceni');assert.ok((await prompt()).includes('112°'));
   assert.deepEqual(errors,[]);
   console.log(width,cases.length,'variant sketches and full constructions, old links, same-tab regeneration, practice');
  }finally{await b.close();}
 }
})().catch(err=>{console.error(err);process.exit(1);});
