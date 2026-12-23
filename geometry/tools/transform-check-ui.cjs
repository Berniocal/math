const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),assert=require('node:assert/strict');
const url=process.env.GEOM_URL||'http://127.0.0.1:8765/geometry/';
(async()=>{for(const width of [1280,393]){
 const mobile=width<500,B=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:['--no-sandbox','--disable-gpu','--single-process','--no-zygote']});
 try{
 const c=await B.newContext({viewport:{width,height:850},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'}),p=await c.newPage();p.setDefaultTimeout(7500);
 const errors=[];p.on('pageerror',e=>errors.push(String(e)));
 await p.goto(url+'?reseni=pos-circle&zadane=0');
 await p.waitForFunction(()=>GeometryExerciseBoard.current()?.mode==='guide');
 if(mobile)await p.locator('[data-mobile-page=steps]').tap();
 const row=p.locator('#constructionSteps>li').filter({hasText:'S′; T(PQ): S → S′'});assert.equal(await row.count(),1);
 assert.ok(!(await row.locator('details').evaluate(n=>n.open)));
 await row.locator('summary').click();assert.ok(await row.locator('details').evaluate(n=>n.open));assert.equal(await row.locator('details ol li').count(),3);
 await p.screenshot({path:'/tmp/math-check/steps-'+width+'.png'});
 if(mobile)await p.locator('[data-mobile-page=canvas]').tap();
 else await p.locator('#plot').focus();
 await p.keyboard.press('End');
 if(!mobile){
  await p.locator('#shareSteps').click();const code=new URL(await p.locator('#shareUrl').inputValue()).hash.slice(4);
  const x=await p.evaluate(async code=>GeometryAdvanced.decode(code),code);assert.ok(x.state.construction.steps.some(s=>s.microtexts?.length===3));await p.locator('#closeShare').click();
 }
 // Actual student drawing with the compass, at the exact given centre.
 await p.goto(url+'?cviceni=bas-locus-point&zadane=1');
 await p.waitForFunction(()=>!document.getElementById('exerciseCheck').hidden);
 const note=p.locator('#plot [data-note=n1] rect');assert.equal(await note.getAttribute('fill'),'#ffffff');
 const getPoint=async()=>{const loc=p.locator('#plot [data-point]:not([data-sketch=true])').first();await loc.waitFor({state:'attached'});return loc.evaluate(e=>e.getBoundingClientRect().toJSON());};
 const tool=async name=>{if(mobile){await p.locator('[data-mobile-page=tools]').tap();await p.locator('#toolDrawer [data-tool='+name+']').tap();}else await p.locator('.tool-dock [data-tool='+name+']').click();};
 const click=async(x,y)=>mobile?p.touchscreen.tap(x,y):p.mouse.click(x,y);
 const draw=async(radius)=>{
  await tool('circle');
  // Select fixed radius; then choose the given centre.
  await p.locator('#compassFixed').click();
  await p.locator('#compassRadius').fill(String(radius));await p.locator('#compassRadius').press('Enter');
  const box=await getPoint();if(!box||box.width===0){console.log(await p.evaluate(()=>({assignment:GeometryExerciseBoard.current(),pts:[...document.querySelectorAll('#plot [data-point]')].map(e=>[e.outerHTML,e.getBoundingClientRect().toJSON()]),status:document.getElementById('status').textContent})));await p.screenshot({path:'/tmp/math-check/debug-'+width+'.png'});throw Error('Missing visible given point');}await click(box.x+box.width/2,box.y+box.height/2);
 };
 await draw(2);await p.locator('#exerciseCheck').click();
 assert.ok(!(await p.locator('#exerciseCheckStatus').textContent()).includes('Úloha splněna'));
 if(mobile)await p.locator('#mobileUndo').click();else await p.locator('#undo').click();
 await draw(3);await p.locator('#exerciseCheck').click();
 assert.match(await p.locator('#exerciseCheckStatus').textContent(),/Úloha splněna/);
 await p.screenshot({path:'/tmp/math-check/practice-'+width+'.png'});
 if(mobile)await p.locator('#mobileUndo').click();else await p.locator('#undo').click();
 await p.waitForTimeout(500);assert.ok(!(await p.locator('#exerciseCheckStatus').isVisible()));
 assert.deepEqual(errors,[]);console.log(width,'group expanded, share details, false/correct compass result, undo verified');
 }finally{await B.close();}
}})().catch(e=>{console.error(e);process.exit(1)});
