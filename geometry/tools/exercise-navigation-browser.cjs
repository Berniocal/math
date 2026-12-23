/* Run against a static server with PLAYWRIGHT_MODULE and CHROMIUM_BIN if needed. */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const URL=process.env.GEOM_URL||'http://127.0.0.1:8765/geometry/';
const groups=['bas','loci','tri','quad','reg','circ','axis','cen','pos','rot','hom'];
(async()=>{
 for(const width of (process.env.WIDTH?[Number(process.env.WIDTH)]:[1280,393])){
  const mobile=width<500,b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,args:['--no-sandbox','--disable-dev-shm-usage',...(process.env.CHROMIUM_SINGLE_PROCESS?['--single-process','--no-zygote']:[])]});
  try{
   const ctx=await b.newContext({viewport:{width,height:850},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[];
   p.on('pageerror',e=>errors.push(String(e)));p.setDefaultTimeout(7500);
   const current=()=>p.evaluate(()=>GeometryExerciseBoard.current());
   const wait=(id,mode,seed=0)=>p.waitForFunction(([id,mode,seed])=>{const c=window.GeometryExerciseBoard?.current(),n=window.GeometryExerciseNavigation?.current();return c?.id===id&&c.mode===mode&&(c.variantSeed||0)===seed&&n?.id===id&&n.variantSeed===seed;},[id,mode,seed]);
   const note=()=>p.locator(mobile?'#mobileSketchPrompt':'#plot [data-note="n1"]').textContent();
   const numbered=async n=>assert.match(await note(),new RegExp('^'+n+'\\. '));
   const previous=mobile?'#mobileExercisePrev':'#replayStart',next=mobile?'#mobileExerciseNext':'#replayEnd',inner=mobile?'#mobileNext':'#replayNext';
   for(const kind of groups){
    await p.goto(URL+'?ulohy='+kind);
    const choices=p.locator('.exercise-choice');await choices.first().waitFor();
    const count=await choices.count(),data=async i=>{
     await choices.nth(i).click();const link=await p.getByRole('link',{name:'Postup krok po kroku'}).getAttribute('href');
     await p.getByRole('button',{name:'← Zpět na seznam'}).click();await choices.first().waitFor();
     return {link,id:new global.URL(link).searchParams.get('reseni')};
    };
    const first=await data(0),second=await data(1),last=await data(count-1);
    await p.goto(first.link);await wait(first.id,'guide');await numbered(1);assert.ok(await p.locator(previous).isDisabled(),kind);
    await p.locator(inner).click();assert.equal((await current()).index,1);assert.equal((await current()).id,first.id,kind);
    await p.locator(next).click();await wait(second.id,'guide');await numbered(2);assert.equal((await current()).index,0);
    await p.locator(previous).click();await wait(first.id,'guide');await numbered(1);
    await p.goto(last.link);await wait(last.id,'guide');await numbered(count);assert.ok(await p.locator(next).isDisabled(),kind);
    console.log(width,kind,count,first.id,second.id,last.id);
   }
   const id='bas-midpoint',id2='bas-angle-bisector',seed=7;
   await p.goto(URL+'?cviceni='+id+'&varianta='+seed);await wait(id,'practice',seed);await numbered(1);
   const pts=()=>p.locator('#plot [data-point]:not([data-sketch])').count();
   assert.equal(await pts(),0);
   if(mobile){await p.locator('[data-mobile-page=tools]').tap();await p.locator('#toolDrawer [data-tool=point]').click();}
   else await p.locator('.tool-dock [data-tool=point]').click();
   if(mobile&&!(await p.locator('#plot').isVisible()))await p.locator('[data-mobile-page=canvas]').tap();
   const box=await p.locator('#plot').boundingBox();await p.locator('#plot').click({position:{x:Math.round(box.width*.65),y:Math.round(box.height*.55)}});
   assert.equal(await pts(),1);
   await p.locator('#showGrid').evaluate(e=>{e.checked=false;e.dispatchEvent(new Event('change',{bubbles:true}));});
   await p.locator('#practiceExerciseNext').click();await wait(id2,'practice',seed);await numbered(2);assert.equal(await pts(),0);
   assert.equal(await p.evaluate(()=>GeometryExerciseBoard.preferences().settings.showGrid),false);
   await p.locator('#practiceExercisePrev').click();await wait(id,'practice',seed);await numbered(1);assert.equal(await pts(),1);
   const practiceUrl=p.url();
   // An older saved attempt without a number gains the prefix once, retaining its point.
   await p.evaluate(()=>{const key='bernio.geometry.v1.cviceni.bas-midpoint.7',d=JSON.parse(sessionStorage.getItem(key));delete d.state.exerciseAssignment.number;d.state.notes[0].runs[0].text=d.state.notes[0].runs[0].text.replace(/^1\. /,'');sessionStorage.setItem(key,JSON.stringify(d));});
   await p.reload();await wait(id,'practice',seed);assert.match(await note(),/^1\. (?!1\. )/);assert.equal(await pts(),1);
   await p.reload();await wait(id,'practice',seed);assert.match(await note(),/^1\. (?!1\. )/);
   await p.goto(URL+'?cviceni='+id+'&varianta=8');await wait(id,'practice',8);assert.equal(await pts(),0);
   await p.goto(practiceUrl);await wait(id,'practice',seed);assert.equal(await pts(),1);
   const [guide]=await Promise.all([ctx.waitForEvent('page'),p.locator('#exerciseShowSolution').click()]);
   await guide.waitForFunction(()=>window.GeometryExerciseNavigation?.current()?.mode==='guide');
   assert.equal(new global.URL(guide.url()).searchParams.get('varianta'),String(seed));
   assert.equal((await current()).mode,'practice');
   await guide.close();
   // Regeneration replaces the guide in the same tab, while the seed is reproducible.
   await p.goto(URL+'?reseni='+id+'&varianta='+seed);await wait(id,'guide',seed);
   if(mobile)await p.locator('[data-mobile-page=steps]').tap();
   const count=ctx.pages().length,steps=await p.locator('#constructionSteps').textContent();
   await p.locator('#exerciseGenerate').click();await p.waitForFunction(([id,seed])=>{const c=window.GeometryExerciseBoard?.current(),n=window.GeometryExerciseNavigation?.current();return c?.id===id&&c.variantSeed!==seed&&n?.variantSeed===c.variantSeed;},[id,seed]);
   assert.equal(ctx.pages().length,count);await numbered(1);assert.notEqual(await p.locator('#constructionSteps').textContent(),steps);
   const generated=(await current()).variantSeed;await p.reload();await wait(id,'guide',generated);await numbered(1);
   await p.keyboard.press('End');assert.equal((await current()).index,(await current()).total);
   await p.keyboard.press('Home');assert.equal((await current()).index,0);
   if(!mobile){
    await p.locator('#shareSteps').click();const link=await p.locator('#shareUrl').inputValue();
    const shared=await ctx.newPage();await shared.goto(link);await shared.locator('#replayAnimate').waitFor();
    assert.match(await shared.locator('#plot [data-note="n1"]').textContent(),/^1\. /);
    await shared.locator('#replayEnd').click();assert.match(await shared.locator('#replayPosition').textContent(),/^(\d+) \/ \1$/);
    await shared.locator('#replayStart').click();assert.match(await shared.locator('#replayPosition').textContent(),/^0 \/ /);
    await shared.close();
   }
   await p.goto(URL+'?reseni=bas-locus-thales');await wait('bas-locus-thales','guide');
   const legacy=await p.evaluate(()=>GeometryExerciseNavigation.current());assert.equal(legacy.chapter,'loci');await numbered(legacy.number);
   await p.locator(next).click();await wait(legacy.next,'guide');await numbered(legacy.number+1);
   assert.deepEqual(errors,[]);
   console.log(width,'practice storage, legacy numbering, preferences, same-tab regeneration and replay shortcuts verified');
  }finally{await b.close();}
 }
})().catch(err=>{console.error(err);process.exit(1);});
