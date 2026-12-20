const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const URL=process.env.GEOM_URL||'http://127.0.0.1:8765/geometry/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
 try{
  const open=async settings=>{const page=await browser.newPage({reducedMotion:'reduce',...settings});page.setDefaultTimeout(7500);return page;};
  const invariant=async page=>{
   const state=await page.evaluate(()=>{
    const list=document.querySelector('#constructionSteps'),drawer=document.querySelector('#toolDrawer');
    const active=list.querySelector('[aria-current=step]')?.closest('li'),previous=document.querySelector('#replayPrev');
    const within=(a,b)=>a.top>=b.top-1&&a.bottom<=b.bottom+1;
    const r=active?.getBoundingClientRect();
    return {scroll:list.scrollTop,visible:!r||within(r,list.getBoundingClientRect())&&within(r,drawer.getBoundingClientRect()),
     arrowVisible:within(previous.getBoundingClientRect(),drawer.getBoundingClientRect()),windowScroll:window.scrollY};
   });
   assert.equal(state.visible,true);assert.equal(state.arrowVisible,true);assert.equal(state.windowScroll,0);return state.scroll;
  };
  const expected=(p,n)=>p.waitForFunction(n=>Number(document.getElementById('replayPosition').textContent.split('/')[0])===n,n);
  const tab=await open({viewport:{width:1250,height:800}});
  const target=URL+'?reseni=reg-10';
  await tab.goto(target);
  await tab.locator('#replayAnimate').waitFor();
  assert.equal(await invariant(tab),0);
  await tab.keyboard.press('ArrowRight');await expected(tab,1);
  assert.equal(await invariant(tab),0,'no scrolling while the next step already fits');
  let right=0;
  for(let i=2;i<=23;i++){await tab.keyboard.press('ArrowRight');await expected(tab,i);right=await invariant(tab);}
  assert.ok(right>100,'desktop checkbox-free arrow navigation scrolls the actual list');
  for(let i=22;i>=1;i--){await tab.keyboard.press('ArrowLeft');await expected(tab,i);await invariant(tab);}
  await tab.keyboard.press('ArrowLeft');await expected(tab,0);assert.equal(await invariant(tab),0);
  await tab.locator('#replayEnd').click();await expected(tab,34);
  assert.ok(await invariant(tab)>right,'jump to end also shows its highlighted step');
  await tab.locator('#closeTools').click();
  await tab.locator('[data-shape-menu=construction]').click();
  assert.ok(await invariant(tab)>right,'reopening shows the current step');
  const link=await tab.evaluate(async u=>{
   const m=window.GeometryRegularExercises;
   const built=m.build(m.catalogue.find(x=>x.n===10),{points:[],objects:[]},1);
   const payload={...built.scene,construction:built.construction,settings:{showInstruments:true,showGrid:false},defaults:{},constructionPolicyVersion:12};
   return u+'#g2='+await window.GeometryAdvanced.encode(payload,{x:0,y:0,scale:35});
  },URL);
  await tab.goto(link);
  await tab.locator('#replayAnimate').waitFor();
  await tab.locator('#replayEnd').click();await expected(tab,34);
  assert.ok(await invariant(tab)>0,'shared construction uses the same follow behavior');
  const phone=await open({viewport:{width:360,height:740},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  await phone.goto(target);
  await phone.locator('#mobileReplayAnimate').waitFor();
  await phone.locator('#mobileNav [data-mobile-page=steps]').tap();
  for(let i=1;i<=16;i++){await phone.locator('#replayNext').tap();await expected(phone,i);}
  assert.ok(await invariant(phone)>0,'mobile nested list scrolls without losing navigation');
  await phone.locator('#mobileNav [data-mobile-page=canvas]').tap();
  await phone.locator('#mobileNav [data-mobile-page=steps]').tap();
  assert.ok(await invariant(phone)>0,'reopening mobile panel restores the current step');
  await phone.locator('#replayStart').tap();await expected(phone,0);assert.equal(await invariant(phone),0);
  console.log('Keyboard forward/back, end jump, reopening, authored shared construction and mobile arrows follow the active step, without scrolling the page.');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1);});
