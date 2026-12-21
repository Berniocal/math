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
   assert.deepEqual(errors,[]);
   console.log(width+' px: set-square guide, perpendicular pencil tick and two-crossing straightedge verified');
   await tab.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
