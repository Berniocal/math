/* Exercise sketches use a clipped true line, with no change to segments or construction. */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const B=require('../basic-exercises');
const URL=process.env.GEOM_URL||'http://127.0.0.1:8765/geometry/';
const recipes=[...B.catalogue,...B.circleCatalogue(false),...B.circleCatalogue(true),...['axis','cen','pos','rot','hom'].flatMap(B.symmetryCatalogue)];
const cases=recipes.filter(p=>p.sketch.edges.some(e=>e[8]==='line'));
(async()=>{
 for(const width of (process.env.WIDTH?[Number(process.env.WIDTH)]:[1280,393])){
  const mobile=width<500,b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,args:['--no-sandbox','--disable-gpu',...(process.env.CHROMIUM_SINGLE_PROCESS?['--single-process','--no-zygote']:[])]});
  try{
   const context=await b.newContext({viewport:{width,height:850},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'}),p=await context.newPage(),errors=[];
   p.on('pageerror',e=>errors.push(String(e)));p.setDefaultTimeout(7500);
   const check=async(id,count,stage)=>{
    const data=await p.evaluate(()=>{
     const clip=document.querySelector('#worksheetSketchClip rect');if(!clip)return null;
     const r=clip.getBBox(),lines=[...document.querySelectorAll('#plot path[data-object][clip-path="url(#worksheetSketchClip)"]:not([stroke="transparent"])')];
     return {rect:{x:r.x,y:r.y,right:r.x+r.width,bottom:r.y+r.height},lines:lines.map(e=>({id:e.dataset.object,a:e.getPointAtLength(0),b:e.getPointAtLength(e.getTotalLength())})).map(({id,a,b})=>({id,a:{x:a.x,y:a.y},b:{x:b.x,y:b.y}})),hidden:lines.map(e=>document.querySelector(`text[data-label="${e.dataset.object}"]`)).filter(e=>e&&e.getAttribute('visibility')==='hidden').map(e=>e.textContent),mask:[...document.querySelectorAll('#worksheetLineMask rect[fill="black"]')].map(e=>{const b=e.getBBox();return {x:b.x,y:b.y,right:b.x+b.width,bottom:b.y+b.height};})};
    });
    assert.ok(data,id+' '+stage+' clip');assert.equal(data.lines.length,count,id+' '+stage+' line count');
    const r=data.rect;
    for(const l of data.lines){
     for(const q of [l.a,l.b]){assert.ok(q.x>=r.x-.02&&q.x<=r.right+.02&&q.y>=r.y-.02&&q.y<=r.bottom+.02,id+' outside '+JSON.stringify({q,r})); assert.ok(Math.min(Math.abs(q.x-r.x),Math.abs(q.x-r.right),Math.abs(q.y-r.y),Math.abs(q.y-r.bottom))<.02,id+' short');}
     assert.ok(Math.hypot(l.a.x-l.b.x,l.a.y-l.b.y)>1,id+' degenerate');
    }
    if(!mobile)assert.ok(data.mask.some(k=>k.x<=r.x&&k.y<=r.y&&k.right>=r.right&&k.bottom>=r.bottom),id+' mask');
    if(data.hidden.length)console.log('hidden labels',width,id,stage,data.hidden);
   };
   for(const e of (process.env.QUICK?cases.filter(z=>['bas-midpoint','bas-locus-crossing-lines','circ-common-separated','axis-angle','pos-shortest-bridge','rot-line','hom-line'].includes(z.id)):cases)){
    for(const seed of (/^(pos-shortest-bridge|axis-angle|rot-line)$/.test(e.id)?[0,1000003]:[0])){
     await p.goto(URL+'?reseni='+e.id+(seed?'&varianta='+seed:''));await p.waitForFunction(id=>GeometryExerciseBoard?.current()?.id===id,e.id);
     if(mobile)await p.locator('[data-mobile-page=sketch]').tap();
     await check(e.id,e.sketch.edges.filter(e=>e[8]==='line').length,'start');
     if(mobile&&['bas-midpoint','pos-shortest-bridge','axis-angle'].includes(e.id)&&!seed)await p.screenshot({path:`/tmp/sketch-view-${width}-${e.id}.png`});
     if(mobile){await p.locator('[data-mobile-page=canvas]').tap();assert.equal(await p.locator('#worksheetSketchClip').count(),0,e.id);}
     await p.keyboard.press('End');if(!mobile)await check(e.id,e.sketch.edges.filter(e=>e[8]==='line').length,'end');
     if(!seed&&['bas-midpoint','pos-shortest-bridge','axis-angle'].includes(e.id))await p.screenshot({path:`/tmp/sketch-${width}-${e.id}.png`});
    }
   }
   if(!mobile){
    await p.goto(URL+'?reseni=pos-shortest-bridge');await p.waitForFunction(()=>GeometryExerciseBoard?.current()?.id==='pos-shortest-bridge');
    await p.locator('#shareSteps').click();const link=await p.locator('#shareUrl').inputValue();
    const decoded=await p.evaluate(async u=>GeometryAdvanced.decode(new globalThis.URL(u).hash.slice(4)),link);
    assert.equal(decoded.state.objects.filter(o=>o.exerciseSketchBounds&&o.type==='line').length,2);
    await p.goto(URL+new globalThis.URL(link).hash);await p.waitForSelector('#worksheetSketchClip',{state:'attached'});
    await check('shared river',2,'reopened');
   }
   await p.goto(URL+'?reseni=pos-segment');await p.waitForFunction(()=>GeometryExerciseBoard?.current()?.id==='pos-segment');if(mobile)await p.locator('[data-mobile-page=sketch]').tap();assert.equal(await p.locator('#worksheetSketchClip').count(),0);
   await p.goto(URL+'?cviceni=pos-shortest-bridge');await p.waitForFunction(()=>GeometryExerciseBoard?.current()?.id==='pos-shortest-bridge');assert.equal(await p.locator('#worksheetSketchClip').count(),0);
   assert.deepEqual(errors,[]);console.log(width,'passed',process.env.QUICK?'quick selection':cases.length+' exercises');
  }finally{await b.close();}
 }
})().catch(err=>{console.error(err);process.exit(1);});
