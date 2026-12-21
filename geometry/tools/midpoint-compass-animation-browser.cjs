const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const origin=process.env.GEOM_URL||'http://127.0.0.1:8805/geometry/';
const moving='[data-replay-preview="rulerTick"]';
const Basics=require('../basic-exercises.js');
const before=(id,pred)=>Basics.build(Basics.find(id),{points:[],objects:[]},1).construction.steps.findIndex(pred);
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const width of [1240,393]){
   const mobile=width<500,tab=await browser.newPage({viewport:{width,height:850},isMobile:mobile,hasTouch:mobile,reducedMotion:'no-preference'});
   const errors=[];tab.on('pageerror',e=>errors.push(String(e)));tab.setDefaultTimeout(7500);
   async function load(id){
    await tab.goto(origin+'?reseni='+id);
    await tab.waitForFunction(()=>window.GeometryExerciseBoard?.current()?.total>0);
   }
   const next=()=>tab.locator(mobile?'#mobileNext':'#replayNext').click();
   async function jump(n){
    if(mobile)await tab.locator('#mobileNav [data-mobile-page=steps]').click();
    await tab.locator('#constructionSteps button').nth(n-1).click();
    await tab.waitForFunction(([n,m])=>document.getElementById(m?'mobilePosition':'replayPosition').textContent.startsWith(n+' /'),[n,mobile]);
   }
   await load('bas-median');
   await jump(before('bas-median',s=>s.patch.p.some(p=>p.rulerGuide?.arcs)));
   await next();
   const peg=await (await tab.waitForFunction(selector=>{
    const node=document.querySelector(selector);
    if(!node?.querySelector('[data-replay-pencil] circle'))return false;
    const ref=node.querySelector('path[data-set-square-guide]'),d=node.querySelector('path[data-replay-stroke="rulerTick"]');
    const pencil=node.querySelector('[data-replay-pencil] circle');
    const g=ref.getCTM(),pro=(path,at,m)=>path.getPointAtLength(at).matrixTransform(m);
    const refA=pro(ref,0,g),refB=pro(ref,ref.getTotalLength(),g),tip=new DOMPoint(pencil.cx.baseVal.value,pencil.cy.baseVal.value).matrixTransform(pencil.getCTM());
    const p0=pro(d,0,d.getCTM()),p1=pro(d,d.getTotalLength(),d.getCTM());
    return {mode:node.querySelector('[data-set-square-mode]').getAttribute('data-set-square-mode'),goal:[refA.x,refA.y,refB.x,refB.y],tip:[tip.x,tip.y],tick:[p0.x,p0.y,p1.x,p1.y],rulers:node.querySelectorAll('[data-ruler-cm]').length};
   },moving)).jsonValue();
   assert.equal(peg.mode,'midpoint');assert.equal(peg.rulers,0);
   assert.ok(Math.abs(peg.goal[1]-peg.goal[3])<.2,JSON.stringify(peg)); // BC is horizontal
   assert.ok(Math.abs(peg.tick[0]-peg.tick[2])<.2 && Math.abs(peg.tick[0]-peg.goal[2])<.3,JSON.stringify(peg));
   assert.ok(Math.hypot(peg.tick[2]-peg.tip[0],peg.tick[3]-peg.tip[1])<.2,JSON.stringify(peg));
   await tab.waitForFunction(()=>!document.querySelector('[data-replay-preview]'));
   await load('bas-midpoint');
   await jump(before('bas-midpoint',s=>s.patch.o.some(o=>o.compassAxis)));await next(); // both crossings, then the straightedge for the axis
   await tab.waitForFunction(()=>!!document.querySelector('[data-replay-guide="segment-bisector"] [data-ruler-cm]'));
   await tab.waitForFunction(()=>!document.querySelector('[data-replay-preview]'));
   await next(); // only the short tick at the midpoint
   await tab.waitForFunction(s=>Boolean(document.querySelector(s+' [data-replay-guide="midpoint-straight"] [data-ruler-cm]')&&document.querySelector(s+' [data-replay-pencil]')),moving);
   await tab.waitForFunction(()=>!document.querySelector('[data-replay-preview]'));
   await load('bas-circumcircle-right');
   await jump(before('bas-circumcircle-right',s=>s.patch.o.some(o=>o.setSquareBisector)));await next();
   const axis=await (await tab.waitForFunction(()=>{
    const layer=document.querySelector('[data-replay-preview="line"]'),square=layer?.querySelector('[data-set-square-mode="segment-axis"]');
    const pencil=layer?.querySelector('[data-replay-pencil] circle'),ink=layer?.querySelector('[data-replay-stroke="line"]');
    if(!square||!pencil||!ink)return false;
    const guide=square.querySelector('[data-set-square-guide]'),from=(path,d)=>path.getPointAtLength(d).matrixTransform(path.getCTM());
    const start=from(ink,0),end=from(ink,ink.getTotalLength()),foot=from(guide,guide.getTotalLength());
    const tip=new DOMPoint(pencil.cx.baseVal.value,pencil.cy.baseVal.value).matrixTransform(pencil.getCTM());
    return {start:[start.x,start.y],end:[end.x,end.y],foot:[foot.x,foot.y],tip:[tip.x,tip.y]};
   })).jsonValue();
   assert.ok(Math.hypot(axis.start[0]-axis.foot[0],axis.start[1]-axis.foot[1])<.3,JSON.stringify(axis));
   assert.ok(Math.hypot(axis.end[0]-axis.tip[0],axis.end[1]-axis.tip[1])<.3,JSON.stringify(axis));
   await tab.waitForFunction(()=>!document.querySelector('[data-replay-preview]'));
   for(const [id,index] of [['bas-circumcircle','O'],['bas-circumcircle-right','O'],['bas-circumcircle-obtuse','O'],['bas-incircle','V']]){
    await load(id);
    if(mobile)await tab.locator('#mobileNav [data-mobile-page=sketch]').click();
    assert.ok(await tab.locator('#plot text[data-label-kind="point"] tspan[baseline-shift="sub"]').filter({hasText:index}).count(),id);
    assert.ok(await tab.locator('#plot text[data-label-kind="line"] tspan[baseline-shift="sub"]').filter({hasText:index}).count(),id);
    if(mobile){
     await tab.locator('#mobileNav [data-mobile-page=steps]').click();
     await tab.locator('#constructionSteps button').last().click();
     await tab.locator('#mobileNav [data-mobile-page=canvas]').click();
    }else await tab.locator('#replayEnd').click();
    assert.ok(await tab.locator('#plot text[data-label-kind="point"] tspan[baseline-shift="sub"]').filter({hasText:index}).count(),id);
    const circleStep=await tab.locator('#constructionSteps button').filter({hasText:new RegExp('k'+index+';')}).last().locator('sub').allTextContents();
    assert.deepEqual(circleStep,[index,index,index],id+' subscript does not swallow the radius endpoint');
   }
   assert.deepEqual(errors,[]);
   console.log(width+' px: correct set-square placement, the standalone straightedge, and all four circle worksheets verified');
   await tab.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
