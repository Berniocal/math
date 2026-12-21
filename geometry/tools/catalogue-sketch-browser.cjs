/* Open every worksheet through the live application. Run against a static server rooted at this repo. */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const URL=process.env.GEOM_URL||'http://127.0.0.1:8765/geometry/';
const groups=[
 require('../exercises/tri.json').exercises,require('../exercises/quad.json').exercises,
 require('../basic-exercises').catalogue,require('../regular-exercises').catalogue,
];
const RED='#bd293b',INK='#233652';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
 try{
  const c=await browser.newContext({viewport:{width:1366,height:900},reducedMotion:'reduce'}),page=await c.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  const load=async(pg,id,mode='reseni')=>{
   await pg.goto(URL+'?'+mode+'='+id);
   await pg.waitForFunction(id=>window.GeometryExerciseBoard?.current()?.id===id,id);
  };
  const sketch=async pg=>pg.locator('#plot path[data-object][stroke]:not([stroke="transparent"])').evaluateAll(nodes=>nodes.map(el=>({
   stroke:el.getAttribute('stroke'),d:el.getAttribute('d'),dash:el.getAttribute('stroke-dasharray'),
  })));
  const basics=groups[2],regular=groups[3];
  for(const p of groups.flat()){
   await load(page,p.id);
   assert.ok(await page.locator('#plot').getByText('Náčrtek',{exact:true}).count(),p.id);
   const shapes=await sketch(page);
   assert.ok(shapes.length>0&&shapes.every(s=>s.stroke===RED||s.stroke===INK),p.id);
   if(p.id==='bas-ratio'){
    assert.ok(await page.locator('#plot [data-point-tick][stroke="'+INK+'"]').count(),p.id+' dividing point');
    assert.ok(await page.locator('#plot text[data-label]').getByText('X',{exact:true}).count(),p.id+' label');
   }else if(basics.includes(p)||regular.includes(p))assert.ok(shapes.some(s=>s.stroke===INK),p.id+' outcome');
   if(regular.includes(p)){
    assert.equal(shapes.filter(s=>s.stroke===INK).length,p.n,p.id);
    assert.ok(shapes.some(s=>s.stroke===RED&&s.d.includes('A')),p.id+' circle');
   }
   if(['bas-midpoint','bas-locus-two-points'].includes(p.id)){
    assert.ok(shapes.some(s=>s.stroke===INK&&s.dash),p.id+' axis');
    const before=(await page.locator('#constructionSteps button').allTextContents()).map(s=>s.replace(/\s/g,''));
    assert.equal(before.filter(s=>s.includes('(')&&/cm\)$/.test(s)).length,p.id==='bas-midpoint'?4:2);
    await page.locator('#replayEnd').click();
    assert.ok((await sketch(page)).some(s=>s.stroke==='#000000'&&s.dash));
   }
  }
  for(const id of ['bas-midpoint','bas-angle-90','reg-10']){
   await load(page,id,'cviceni');
   assert.equal(await page.locator('#plot').getByText('Náčrtek',{exact:true}).count(),0);
   assert.deepEqual(await sketch(page),[]);
  }
  const mobile=await browser.newPage({viewport:{width:360,height:740},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  for(const id of ['bas-midpoint','bas-locus-point','reg-10']){
   await load(mobile,id);
   await mobile.locator('#mobileNav [data-mobile-page=sketch]').tap();
   assert.ok((await sketch(mobile)).some(s=>s.stroke===INK),id+' mobile sketch');
  }
  assert.deepEqual(errors,[]);
  console.log(groups.flat().length+' desktop previews, 3 mobile previews, no sketches in solo mode, and four-arc perpendicular-bisector replay.');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1);});
