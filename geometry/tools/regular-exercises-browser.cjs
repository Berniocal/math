const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const url=process.env.GEOM_URL||'http://127.0.0.1:8765/geometry/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
 try{
  const c=await browser.newContext({viewport:{width:1366,height:900},reducedMotion:'reduce'}),home=await c.newPage();
  const messages=[];home.on('pageerror',e=>messages.push(e.message));
  await home.goto(url);
  await home.locator('#exerciseList').click();
  await home.locator('#exercisesDialog').getByRole('button',{name:'Pravidelné mnohoúhelníky',exact:true}).click();
  const choices=home.locator('.exercise-choice');await choices.first().waitFor();
  assert.equal(await choices.count(),6);
  await choices.last().click();
  const pane=home.locator('.exercise-statement');assert.match(await pane.locator('.exercise-question').textContent(),/^Je dáno: kružnice.*deset stejných/s);
  const lp=home.waitForEvent('popup');await home.getByRole('link',{name:'Zkusit vyřešit sám'}).click();const practice=await lp;
  await practice.waitForFunction(()=>window.GeometryExerciseBoard?.current()?.id==='reg-10');
  assert.match(new URL(practice.url()).search,/\?cviceni=reg-10/);
  const ownState=()=>practice.evaluate(()=>JSON.parse(sessionStorage.getItem('bernio.geometry.v1.cviceni.reg-10')).state);
  assert.ok((await ownState()).objects.every(o=>o.sketch));
  assert.ok(await practice.locator('#plot [data-note="n1"]').count());
  await practice.locator('button.dock-btn[data-tool=point]').click();
  await practice.locator('#plot').click({position:{x:550,y:395}});
  const pp=practice.waitForEvent('popup');await practice.locator('#exerciseShowSolution').click();const preview=await pp;
  await preview.waitForFunction(()=>window.GeometryExerciseBoard?.current()?.mode==='guide');
  assert.match(new URL(preview.url()).search,/\?reseni=reg-10/);
  assert.equal(await practice.locator('#plot [data-point]:not([data-sketch])').count(),1);
  await practice.reload();await practice.waitForFunction(()=>window.GeometryExerciseBoard?.current()?.mode==='practice');
  assert.equal(await practice.locator('#plot [data-point]:not([data-sketch])').count(),1);
  const g=await c.newPage();g.on('pageerror',e=>messages.push(e.message));
  for(const n of [3,4,5,6,8,10]){
   await g.goto(url+'?reseni=reg-'+n);
   await g.waitForFunction(n=>window.GeometryExerciseBoard?.current()?.id==='reg-'+n,n);
   assert.equal(await g.locator('#plot polygon[data-object]').count(),0);
   const rows=await g.locator('#constructionSteps button').allTextContents();
   assert.ok(rows.every(Boolean));
   assert.equal(rows.filter(row=>row.startsWith('∡')).length,0);
   await g.locator('#replayEnd').click();
   const pos=await g.locator('#plot polygon[data-object]').evaluate(node=>Array.from(node.points,p=>[p.x,p.y]));
   assert.equal(pos.length,n);
   const center=pos.reduce(([x,y],[a,b])=>[x+a/n,y+b/n],[0,0]);
   const radii=pos.map(p=>Math.hypot(p[0]-center[0],p[1]-center[1]));
   assert.ok(Math.max(...radii)-Math.min(...radii)<.0003,'radial geometry '+n+': '+radii.join(', '));
   assert.equal(new Set(pos.map(p=>p.join())).size,n);

  }
  await g.goto(url+'?ulohy=reg');
  await g.locator('.exercise-choice').first().waitFor();
  assert.equal(await g.locator('.exercise-choice').count(),6);
  for(const n of [7,9]){
   await g.getByRole('searchbox').fill(String(n));assert.equal(await g.locator('.exercise-choice').count(),0);
  }
  await g.getByRole('searchbox').fill('8');assert.equal(await g.locator('.exercise-choice').count(),1);
  for(const n of [7,9]){
   await g.goto(url+'?reseni=reg-'+n);
   await g.getByText('Zadání nebylo nalezeno.',{exact:true}).waitFor();
  }
  assert.ok(await g.locator('[data-shape-menu="regular"]').isVisible(),'regular polygon drawing tool remains available');
  const mobile=await browser.newPage({viewport:{width:360,height:740},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  await mobile.goto(url+'?reseni=reg-10');
  await mobile.locator('#mobileReplayAnimate').tap();
  await mobile.locator('[data-replay-preview=point]').waitFor();
  await mobile.locator('#mobileReplayAnimate').tap();
  assert.equal(await mobile.locator('[data-replay-preview]').count(),0);
  assert.deepEqual(messages,[]);
  console.log('Six compass-and-straightedge worksheets; 7/9 removed, separate practice and guide tabs, draft reload, exact polygons and mobile animation.');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1);});
