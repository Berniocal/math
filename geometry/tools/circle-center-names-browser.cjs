const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const origin=process.env.GEOM_URL||'http://127.0.0.1:8805/geometry/';
const setups=[
 ['bas-locus-circle-limit','S','O'],
 ['bas-locus-two-circles','Sk','O'],
 ['bas-circumcircle','SO','O'],
 ['tri-circum-ab','S','O'],
 ['tri-r-angles','SV','I'],
 ['quad-cyclic-rabc','S','O'],
 ['quad-quad-mnop','O',null],
];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const width of [1240,393]){
   const mobile=width<500,p=await browser.newPage({viewport:{width,height:820},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'}),errors=[];
   p.on('pageerror',e=>errors.push(String(e)));p.setDefaultTimeout(7500);
   const getPoints=()=>p.locator('#plot text[data-label-kind="point"]').allTextContents();
   const checks=mobile?setups.slice(0,4):setups;
   for(const [id,center,old] of checks){
    await p.goto(origin+'?reseni='+id);
    await p.waitForFunction(id=>window.GeometryExerciseBoard?.current()?.id===id,id);
    if(mobile)await p.locator('#mobileNav [data-mobile-page=sketch]').click();
    let names=await getPoints();
    assert.ok(names.includes(center),id+' centre in sketch '+names.join(','));
    if(old)assert.ok(!names.includes(old),id+' obsolete sketch name');
    if(mobile){
     await p.locator('#mobileNav [data-mobile-page=steps]').click();
     await p.locator('#constructionSteps button').last().click();
     await p.locator('#mobileNav [data-mobile-page=canvas]').click();
    }else await p.locator('#replayEnd').click();
    names=await getPoints();
    assert.ok(names.includes(center),id+' centre in solution '+names.join(','));
    if(old)assert.ok(!names.includes(old),id+' obsolete solution name');
    if(id==='bas-locus-circle-limit'){
     assert.ok((await p.locator('#constructionSteps').textContent()).includes('k₁ ∪ {S}'));
     assert.ok(await p.locator('#plot [data-result-point]').count(),'S is highlighted');
    }
   }
   assert.deepEqual(errors,[]);
   console.log(width+' px: consistent S notation in sketches and solved guides');
   await p.close();
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1);});
