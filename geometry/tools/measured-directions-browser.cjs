/* Check the published entrypoint, serialized replay physics and the actual tool sequence. */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const B=require('../basic-exercises'),A=require('../advanced'),D=require('../replay-demo'),R=require('../exercise-replay'),Reg=require('../regular-exercises');
const URL=process.env.GEOM_URL||'http://127.0.0.1:8765/geometry/';
const rows=[...B.catalogue,...B.circleCatalogue(false),...B.circleCatalogue(true),...['axis','cen','pos','rot','hom'].flatMap(B.symmetryCatalogue),...Reg.catalogue,...['tri','quad'].flatMap(kind=>require('../exercises/'+kind+'.json').exercises)];
const changed=p=>/^(rot-|bas-locus-two-line-distances|pos-equilateral-height|hom-triangle-height|axis-line-circle|bas-angle-bisector|bas-angle-\d+|reg-)/.test(p.id);
const recipes=p=>{
 if(/^(tri|quad)-/.test(p.id)){const r=require('../replays/'+p.id.split('-')[0]+'.json').replays[p.id];return R.build(Array.isArray(r)?p:{...p,steps:r.steps},Array.isArray(r)?r:r.frames,{points:[],objects:[]},A.diff,1,A.angleObject);}
 return (p.id.startsWith('reg-')?Reg.build:B.build)(p,{points:[],objects:[]},1);
};
function plans(c){let old=c.base;return c.steps.map(s=>{const out=[];for(const patch of A.microPatches(s)){const next=A.apply(A.scene(old),patch);out.push(...D.plan(old,next));old=next;}return out;});}
const degrees=items=>items.filter(x=>x.type==='protractorMark').map(x=>Math.round(x.sweep*180/Math.PI));
(async()=>{
 for(const width of (process.env.WIDTH?[Number(process.env.WIDTH)]:[1280,393])){
  const mobile=width<500,b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,args:['--no-sandbox','--disable-gpu','--single-process','--no-zygote']});
  try{
   const context=await b.newContext({viewport:{width,height:850},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'}),p=await context.newPage(),errors=[];p.setDefaultTimeout(10000);p.on('pageerror',e=>errors.push(String(e)));
   const open=async id=>{await p.goto(URL+'?reseni='+id);await p.waitForFunction(id=>GeometryExerciseBoard?.current()?.id===id,id);};
   let checked=0;
   if(!process.env.TIMED_ONLY)for(const e of (mobile?rows.filter(changed):rows)){
    await open(e.id);const wanted=degrees(plans(recipes(e).construction).flat());
    if(!mobile){
     await p.locator('#shareSteps').click();const link=await p.locator('#shareUrl').inputValue();const shared=await p.evaluate(async u=>GeometryAdvanced.decode(new globalThis.URL(u).hash.slice(4)),link);
     assert.deepEqual(degrees(plans(shared.state.construction).flat()),wanted,e.id+' measured angles in real shared solution');
     await p.locator('#closeShare').click();
    }
    await p.keyboard.press('End');const state=await p.evaluate(()=>GeometryExerciseBoard.current());assert.equal(state.index,state.total,e.id);
    assert.ok(!(await p.locator('#plot path[d]').evaluateAll(ns=>ns.some(n=>/NaN|Infinity/.test(n.getAttribute('d'))))),e.id+' finite strokes');checked++;
   }
   console.log(width,checked,'catalogue solutions checked');
   await p.emulateMedia({reducedMotion:'no-preference'});await p.addInitScript(()=>{const real=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>real(t=>cb(t*5));});
   for(const id of ['rot-point','rot-point-negative','rot-equilateral-lines','pos-equilateral-height','hom-triangle-height','axis-line-circle','bas-locus-two-line-distances','bas-angle-bisector','bas-angle-60','reg-6']){
    await open(id);
    // Get actual guide steps, including their micro-patches, from the source
    // (the visible share is the exact native version on desktop).
    const e=rows.find(p=>p.id===id),original=recipes(e),items=plans(original.construction);
    const desired=items.findIndex(x=>degrees(x).length>0);
    if(desired<0){assert.ok(['bas-angle-60','reg-6'].includes(id));continue;}
    await p.keyboard.press('End');
    const previous=desired;
    if(previous===0)await p.keyboard.press('Home');else{
     if(mobile)await p.locator('[data-mobile-page=steps]').tap();
     await p.locator('#constructionSteps button').nth(previous-1).click();
    }
    await p.waitForFunction(i=>GeometryExerciseBoard.current().index===i,previous);
    if(mobile&&!(await p.locator('#mobileNext').isVisible()))await p.locator('[data-mobile-page=canvas]').tap();
    const seen=await p.evaluate(async({i,mobile})=>{
     const seq=[],readings=new Set(),plot=document.getElementById('plot'),get=()=>GeometryExerciseBoard.current();
     const watch=new MutationObserver(records=>{
      for(const r of records)for(const n of r.addedNodes)if(n.nodeType===1&&n.hasAttribute('data-replay-preview')){
       const type=n.getAttribute('data-replay-preview');if(seq.at(-1)!==type)seq.push(type);
       for(const el of n.querySelectorAll('[data-protractor-reading]'))readings.add(el.textContent);
      }
     });watch.observe(plot,{childList:true});
     document.getElementById(mobile?'mobileNext':'replayNext').click();
     for(let k=0;k<2000&&get().index<i;k++)await new Promise(r=>requestAnimationFrame(r));
     watch.disconnect();return {seq,readings:[...readings],index:get().index};
    },{i:previous+1,mobile});
    assert.equal(seen.index,previous+1,id);assert.ok(seen.seq.includes('protractorMark'),id+' missing actual protractor '+JSON.stringify(seen));
    assert.ok(seen.readings.includes(Math.abs(degrees(items[desired])[0])+'°'),id+' wrong display '+JSON.stringify(seen));
    const after=seen.seq.slice(seen.seq.indexOf('protractorMark')+1);
    if(original.construction.steps[desired].microsteps)assert.ok(after.includes('ray')&&after.includes('arc'),id+' grouped ruler/compass order');
    else{
     await p.keyboard.press('ArrowRight');await p.locator('[data-replay-preview]:is([data-replay-preview="ray"],[data-replay-preview="line"],[data-replay-preview="segment"])').waitFor({state:'attached'});
     assert.equal(await p.locator('[data-replay-preview] [data-protractor]').count(),0,id+' still measuring while drawing');
    }
    console.log(width,id,seen.readings.join(','),seen.seq.join(' → '));
   }
   assert.deepEqual(errors,[]);
  }finally{await b.close();}
 }
})().catch(err=>{console.error(err);process.exit(1);});
