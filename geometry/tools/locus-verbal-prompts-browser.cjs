const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const B=require('../basic-exercises');
const origin=process.env.GEOM_URL||'http://127.0.0.1:8805/geometry/';
const pretty=s=>s.replace(/<\/?(?:i|sub)>/g,'').replace(/\s+/g,' ').trim();
const boardPrompt=s=>pretty(s).replace(/^\d+\. /,'');
const tests=['locus-parallel-distances','locus-parallel-point-tangent','locus-crossing-point-tangent','locus-point-line-circle-tangent','locus-point-two-circles-tangent'];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const width of [1240,393]){
   const mobile=width<500,p=await browser.newPage({viewport:{width,height:820},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'}),errors=[];
   p.on('pageerror',e=>errors.push(String(e)));p.setDefaultTimeout(7500);
   for(const key of tests){
    const row=B.find('bas-'+key),expected=pretty(row.prompt);
    await p.goto(origin+'?ulohy=loci');
    await p.locator('.exercise-choice strong').filter({hasText:row.title}).click();
    assert.equal(pretty(await p.locator('.exercise-question').innerText()),expected,key+' list');
    await p.goto(origin+'?cviceni='+row.id);
    await p.waitForFunction(()=>window.GeometryExerciseBoard?.current()?.mode==='practice');
    const onBoard=p.locator('#plot [data-note="n1"]');
    assert.equal(boardPrompt(await onBoard.getAttribute('aria-label')),expected,key+' practice');
    assert.equal(await p.locator('#plot [data-object]').count(),0,key+' practice does not give the drawing away');
    await p.goto(origin+'?reseni='+row.id);
    await p.waitForFunction(()=>window.GeometryExerciseBoard?.current()?.mode==='guide');
    if(mobile){
     await p.locator('#mobileNav [data-mobile-page=sketch]').click();
     assert.equal(boardPrompt(await p.locator('#mobileSketchPrompt').innerText()),expected,key+' mobile sketch');
    }else{
     assert.equal(boardPrompt(await onBoard.getAttribute('aria-label')),expected,key+' guide');
     await p.keyboard.press('End');
     assert.ok(await p.locator('#plot [data-exercise-result]').count(),key+' unchanged result');
    }
   }
   assert.deepEqual(errors,[]);
   console.log(width+' px: verbal statements in the list, practice and solution');
   await p.close();
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1);});
