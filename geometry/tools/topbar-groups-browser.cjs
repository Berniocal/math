const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const origin=process.env.GEOM_URL||'http://127.0.0.1:8805/geometry/';
const groups={
 history:['undo','redo'],
 insert:['insertText','insertPicture'],
 tasks:['exerciseList','newTask','browserDrawings'],
 files:['saveBrowserDrawing','save','load','export'],
 share:['share'],
};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const width of [1440,1024,393,320]){
   const mobile=width<500,p=await browser.newPage({viewport:{width,height:800},isMobile:mobile,hasTouch:mobile,acceptDownloads:true});
   const errors=[];p.on('pageerror',e=>errors.push(String(e)));
   await p.goto(origin);
   if(mobile)await p.locator('#mobileNav [data-mobile-page=project]').click();
   await p.locator('.topbar').waitFor();
   assert.deepEqual(await p.locator('.topbar-group').evaluateAll(nodes=>Object.fromEntries(nodes.map(n=>[n.dataset.actionGroup,[...n.querySelectorAll('button')].map(b=>b.id)]))),groups);
   assert.equal(await p.locator('#clear, #clearDialog, #coords').count(),0);
   assert.deepEqual(await p.locator('.topbar-group').evaluateAll(nodes=>nodes.map(n=>n.dataset.actionGroup)),Object.keys(groups));
   assert.equal(await p.locator('#insertText').textContent(),'Vložit text');
   assert.equal(await p.locator('#insertPicture').textContent(),'Vložit obrázek');
   const [textBox,imageBox]=await Promise.all(['#insertText','#insertPicture'].map(sel=>p.locator(sel).boundingBox()));
   assert.equal(textBox.height,imageBox.height,'insertion commands share one height');
   assert.equal(await p.locator('#insertText').evaluate(n=>getComputedStyle(n,'::after').content),'none','no duplicate label on mobile');
   assert.equal(await p.locator('#insertText').evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(255, 255, 255)');
   assert.equal(await p.locator('#export').textContent(),'Uložit obrázek');
   const colors=[];
   for(const [group,ids] of Object.entries(groups)){
    if(group==='history')continue;
    const c=[];
    for(const id of ids){
     const control=p.locator('#'+id);assert.equal(await control.isVisible(),true,id);
     c.push(await control.evaluate(n=>{
      const r=n.getBoundingClientRect();
      if(r.left<0||r.right>innerWidth+1)throw Error('Control overflows '+n.id);
      return getComputedStyle(n).backgroundColor;
     }));
    }
    assert.equal(new Set(c).size,1,group);colors.push(c[0]);
   }
   assert.equal(new Set(colors).size,4);
   await p.locator('#exerciseList').click();await p.locator('#exercisesDialog').waitFor();
   await p.locator('#exercisesClose').click();
   await p.locator('#browserDrawings').click();await p.locator('#browserDrawingsDialog').waitFor();
   await p.locator('#browserDrawingsDialog').evaluate(d=>d.close());
   const [img]=await Promise.all([p.waitForEvent('download'),p.locator('#export').click()]);
   assert.equal(img.suggestedFilename(),'geometry.png');
   const [picker]=await Promise.all([p.waitForEvent('filechooser'),p.locator('#insertPicture').click()]);
   assert.equal(await picker.element().getAttribute('id'),'pictureFile');
   if(mobile)await p.locator('#mobileNav [data-mobile-page=tools]').click();
   await p.locator('button[data-tool=point]').filter({visible:true}).first().click();
   await p.locator('#plot').click({position:{x:125,y:170}});
   await p.locator('#plot').hover({position:{x:145,y:190}});
   assert.equal(await p.locator('#coords').count(),0);
   if(mobile)await p.locator('#mobileNav [data-mobile-page=project]').click();
   await p.locator('#newTask').click();await p.locator('#newTaskDialog').waitFor();
   await p.locator('#newTaskCancel').click();await p.locator('#newTaskDialog').waitFor({state:'hidden'});
   assert.deepEqual(errors,[]);
   await p.close();
   console.log(width+' px: visible grouped commands, distinct colors, PNG download and safe New Task');
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1);});
