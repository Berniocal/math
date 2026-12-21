const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const url=process.env.GEOM_URL||'http://127.0.0.1:8814/geometry/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:1366,height:900}});
  await page.goto(url);
  assert.equal(await page.locator('#zoomOut,#zoomIn').count(),0);
  for(const height of [900,782,720,688,687,640,360,340]){
   await page.setViewportSize({width:1366,height});
   const dock=await page.locator('.tool-dock').evaluate(n=>({client:n.clientHeight,scroll:n.scrollHeight,icons:[...n.children].map(c=>{const r=c.getBoundingClientRect();return [r.width,r.height,r.bottom]})}));
   assert.equal(dock.client,dock.scroll,`desktop viewport ${height}px`);
   assert.equal(dock.icons.length,16);
   assert.ok(dock.icons.every(([w,h,b])=>w===42&&h===42&&b<=height));
  }
  await page.setViewportSize({width:1366,height:720});
  const getScale=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('bernio.geometry.v1'))?.view?.scale);
  const canopy=await page.locator('#plot').boundingBox();
  await page.mouse.move(canopy.x+canopy.width/2,canopy.y+canopy.height/2);
  await page.mouse.wheel(0,-100);
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('bernio.geometry.v1'))?.view?.scale>0);
  const first=await getScale(page);
  await page.mouse.wheel(0,-100);
  await page.waitForFunction(s=>JSON.parse(localStorage.getItem('bernio.geometry.v1'))?.view?.scale>s,first);
  assert.equal(await page.locator('#width').inputValue(),'1.5');
  await page.locator('#dockSegment').click();
  await page.mouse.click(canopy.x+canopy.width*.40,canopy.y+canopy.height*.40);
  await page.mouse.click(canopy.x+canopy.width*.62,canopy.y+canopy.height*.52);
  assert.equal(await page.locator('#plot [data-object][stroke-width="1.5"]').count(),1);
  const phone=await browser.newPage({viewport:{width:393,height:873},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await phone.goto(url);
  await phone.locator('#mobileZoomIn').click();
  const mobileScale=()=>phone.evaluate(()=>JSON.parse(localStorage.getItem('bernio.geometry.v1'))?.mobileView?.scale);
  const larger=await mobileScale();
  await phone.locator('#mobileZoomOut').click();
  assert.ok(await mobileScale()<larger);
  console.log('16 desktop icons fit at unchanged size, mouse wheel and mobile zoom both work');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
