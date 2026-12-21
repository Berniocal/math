const path=require('node:path');
const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const origin='https://bernio.cz',prefix='/math/geometry/';
const folder=path.resolve(__dirname,'..'),example='https://is.gd/DrawDemo';
const API='https://is.gd/create.php';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const viewport of [{width:1280,height:850},{width:393,height:852}]){
   const p=await b.newPage({viewport,isMobile:viewport.width<600,hasTouch:viewport.width<600,reducedMotion:'reduce'});
   let calls=0,long='';
   await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.copiedShare=text;}}}));
   await p.route('https://is.gd/forward.php?**', r=>{
    assert.equal(r.request().method(),'GET');
    assert.equal(new URL(r.request().url()).searchParams.get('shorturl'),example);
    return r.fulfill({status:200,headers:{'access-control-allow-origin':'*'},json:{url:long}});
   });
   await p.route(origin+prefix+'**',async r=>{
    const route=new URL(r.request().url()).pathname.slice(prefix.length);
    await r.fulfill({path:path.join(folder,route||'index.html')});
   });
   await p.route(API,async r=>{
    calls++;
    assert.equal(r.request().method(),'POST');
    assert.equal(new URLSearchParams(r.request().postData()).get('url'),long);
    if(calls===1)return r.fulfill({status:429,headers:{'access-control-allow-origin':'*'},json:{error:'limit'}});
    return r.fulfill({status:201,headers:{'access-control-allow-origin':'*'},json:{shorturl:example}});
   });
   await p.goto(origin+prefix+'?reseni=reg-5');
   await p.waitForFunction(()=>window.GeometryExerciseBoard?.current()?.mode==='guide');
   await p.locator('#share').evaluate(n=>n.click());
   const field=p.locator('#shareUrl');await field.waitFor();long=await field.inputValue();
   assert.match(long,/#g2=[zj]/);assert.equal(calls,0);
   await p.locator('#copyShare').click();
   assert.equal(await p.evaluate(()=>window.copiedShare),long);
   await p.locator('#shortShare').click();
   await p.waitForFunction(()=>document.querySelector('#shareInfo').textContent.includes('vyčerpaný limit'));
   assert.equal(await field.inputValue(),long);assert.equal(calls,1);
   await p.locator('#shortShare').click();
   await p.waitForFunction(value=>document.querySelector('#shareUrl').value===value,example);
   assert.equal(calls,2);await p.locator('#copyShare').click();
   assert.equal(await p.evaluate(()=>window.copiedShare),example);
   await p.locator('#restoreShare').click();assert.equal(await field.inputValue(),long);
   await p.locator('#closeShare').click();await p.close();
  }
  console.log('Desktop and mobile: one click, verified portable URL, quota fallback, short/long clipboard and restore.');
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exit(1)});
