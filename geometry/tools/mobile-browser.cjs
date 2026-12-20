/* Run with Playwright installed and a static server serving the repository root. */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const URL=process.env.GEOM_URL||'http://127.0.0.1:8765/geometry/';
(async()=>{let b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
try {
const desk=await b.newPage({viewport:{width:1280,height:850}});
const getLayout=()=>desk.evaluate(()=>Object.fromEntries(['.tool-dock','.workspace','.topbar','.plot-card','.workbar'].map(x=>[x,[...['x','y','width','height'].map(k=>document.querySelector(x).getBoundingClientRect()[k])]])));
if(process.env.GEOM_BASELINE_URL){
 await desk.goto(process.env.GEOM_BASELINE_URL); const before=await getLayout();await desk.goto(URL); assert.deepEqual(await getLayout(),before);
}else await desk.goto(URL);
assert.equal(await desk.locator('#mobileNav').isVisible(),false);
await desk.goto(URL+'?reseni=tri-sus');await desk.waitForSelector('#constructionSteps li');assert.equal(await desk.locator('#constructionSection').isVisible(),true);assert.equal(await desk.locator('#plot [data-note="n1"]').count(),1);
for(const [w,h] of [[320,568],[360,740],[393,852],[844,390]]){
 const p=await b.newPage({viewport:{width:w,height:h},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 p.setDefaultTimeout(7500);
 const errors=[];p.on('pageerror',err=>errors.push(err.message));
 const tab=x=>p.locator('#mobileNav [data-mobile-page='+x+']');
 const go=x=>tab(x).tap();
 const has=async(selector,yes=true)=>assert.equal(await p.locator(selector).isVisible(),yes,selector);
 await p.goto(URL+'?reseni=tri-sus');await p.waitForFunction(()=>document.querySelector('#mobilePosition').textContent!=='0 / 0');
 await has('#mobileNav');await has('#mobileReplay');await has('#constructionSteps',false);await has('#mobileSketchIntro',false);
 await go('sketch');await has('#mobileSketchIntro');await has('#mobileCanvasBar',false);assert.match(await p.locator('#mobileSketchPrompt').innerText(),/trojúhelník/i);assert.ok(await p.locator('#plot [data-object]').count()>0);
 await go('steps');await has('#constructionSteps');await has('#mobileSketchIntro',false);await has('#plot',false);await has('#toolDrawer #basicSection',false);
 await p.locator('#constructionSteps button').first().tap();await has('#mobileReplay');await has('#constructionSteps',false);
 assert.match(await p.locator('#mobilePosition').innerText(),/^1 \/ /);
 await p.locator('#mobileNext').tap();assert.match(await p.locator('#mobilePosition').innerText(),/^2 \/ /);
 await p.locator('#mobilePrev').tap();assert.match(await p.locator('#mobilePosition').innerText(),/^1 \/ /);
 await go('project');await has('#exerciseList');await has('#plot',false);await p.locator('#exerciseList').tap();await has('#exercisesDialog');await p.locator('#exercisesClose').tap();
 for(const x of ['properties','objects']){await go('canvas');await go('project');await p.locator('#mobileExtras [data-mobile-page='+x+']').tap();await has('#mobileOptionsTitle');await has('#plot',false);}
 await p.goto(URL+'?cviceni=tri-sus');await p.getByRole('button',{name:'Zkusit vyřešit sám'}).tap();await p.waitForSelector('#exerciseShowSolution');await has('#plot');
 const frame=await p.locator('#plot').boundingBox();assert.ok(frame.height>h*.55,[w,h,frame.height]);assert.ok(frame.width>w*.9);
 await go('tools');await has('#toolDrawer');await p.locator('#basicSection [data-tool=segment]').tap();await has('#plot');await has('#toolDrawer',false);
 await p.touchscreen.tap(frame.x+frame.width*.35,frame.y+frame.height*.52);await p.touchscreen.tap(frame.x+frame.width*.67,frame.y+frame.height*.64);assert.ok(await p.locator('#plot [data-object]').count()>0);
 const draft=await p.evaluate(()=>sessionStorage.getItem('bernio.geometry.v1.cviceni.tri-sus'));
 await go('sketch');await go('canvas');const [pop]=await Promise.all([p.waitForEvent('popup'),p.locator('#exerciseShowSolution').tap()]);await pop.waitForLoadState(); assert.match(pop.url(),/reseni=tri-sus/);assert.equal(await p.evaluate(()=>sessionStorage.getItem('bernio.geometry.v1.cviceni.tri-sus')),draft);
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),w);
 assert.deepEqual(errors,[]);
 console.log(w,h,'native sketch, full-screen panels, step, drawing, unchanged draft, separate solution passed');
 await p.close();
}
}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1)});
