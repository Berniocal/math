const assert=require('node:assert/strict');
// Start a static HTTP server at the repo root, then set GEOMETRY_TEST_URL as needed.
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const chapter=require('../basic-exercises.js').catalogue;
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox']});
try {
 const ctx=await browser.newContext({viewport:{width:1366,height:900}});
 const page=await ctx.newPage(),errors=[];ctx.on('page',pg=>pg.on('pageerror',e=>errors.push(String(e))));page.on('pageerror',e=>errors.push(String(e)));
 const base=process.env.GEOMETRY_TEST_URL||'http://127.0.0.1:8000/geometry/';
 await page.goto(base);
 await page.locator('#exerciseList').click();
 await page.getByRole('button',{name:'Základní geometrické konstrukce',exact:true}).click();
 assert.equal(await page.locator('.exercise-choice').count(),chapter.length);
 await page.getByRole('button',{name:/Osa a střed úsečky/}).click();
 const [practice]=await Promise.all([ctx.waitForEvent('page'),page.getByRole('link',{name:'Zkusit vyřešit sám'}).click()]);
 await practice.waitForFunction(()=>window.GeometryExerciseBoard?.current()?.mode==='practice');
 assert.equal(await practice.locator('#plot [data-object]').count(),0);
 assert.equal(await practice.locator('#plot').getByText(/Náčrtek/).count(),0);
 const [answer]=await Promise.all([ctx.waitForEvent('page'),practice.locator('#exerciseShowSolution').click()]);
 await answer.waitForFunction(()=>window.GeometryExerciseBoard?.current()?.mode==='guide');
 assert.equal((await practice.evaluate(()=>window.GeometryExerciseBoard.current())).mode,'practice');
 for(const p of chapter){
  await answer.goto(base+'?reseni='+p.id);
  try{await answer.waitForFunction(()=>window.GeometryExerciseBoard?.current()?.mode==='guide',null,{timeout:1600});}
  catch(e){throw Error(p.id+': '+await answer.locator('#status').textContent()+' '+errors.join('; '));}
  await answer.locator('#replayEnd').click();
  assert.ok(await answer.locator('#plot [data-object]:not([data-sketch]):not([stroke="transparent"])').count(),p.id);
 }
 assert.deepEqual(errors,[]);
 console.log(chapter.length+' desktop guides, chapter, solo mode and separate solution tab passed');
 const mobile=await browser.newPage({viewport:{width:393,height:873},isMobile:true,hasTouch:true,deviceScaleFactor:2});
 await mobile.goto(base+'?reseni=bas-midpoint');
 await mobile.waitForFunction(()=>window.GeometryExerciseBoard?.current()?.mode==='guide');
 console.log('mobile midpoint guide opens');
} finally {await browser.close();}})().catch(e=>{console.error(e);process.exit(1)});
