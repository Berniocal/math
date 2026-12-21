const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const url=process.env.GEOM_URL||'http://127.0.0.1:8809/geometry/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const c=await browser.newContext({viewport:{width:1366,height:900},reducedMotion:'reduce'}),p=await c.newPage(),errors=[];
  p.on('pageerror',err=>errors.push(String(err)));
  for(const d of [30,45,60,90,120,135,150]){
   const id='bas-angle-'+d;
   await p.goto(url+'?reseni='+id);
   await p.waitForFunction(id=>window.GeometryExerciseBoard?.current()?.id===id,id);
   const note=await p.locator('#plot [data-note]').first().textContent();
   assert.match(note,/Je dána polopřímka VA\./);
   assert.ok(note.includes('úhel AVB o velikosti '+d+'°'),note);
   assert.ok(!note.includes('↦'));
   const labels=await p.locator('#constructionSteps button').allTextContents();
   assert.equal(labels[0],'↦VA');
   assert.equal(labels.at(-2),'∡AVB; |∡AVB| = '+d+'°');
   assert.equal(labels.at(-1),'Zvýraznění výsledku');
   assert.equal(labels.filter(x=>x.startsWith('p;')).length,Number([45,90,135,150].includes(d)));
   assert.ok(!labels.some(x=>x.startsWith('↦VZ')));
   if(d===135){
    const right=labels.indexOf('∡ZVD; |∡ZVD| = 90°');
    const first=labels.findIndex(l=>l.startsWith('l₁;'));
    const split=labels.indexOf('l₄; (V; 2 cm)');
    assert.ok(first>1&&first<right&&right<split,labels.join('\n'));
    const replay=p.locator('#constructionSteps button');
    await replay.nth(right).click();
    assert.ok(await p.locator('#plot [data-right-angle="dot"]').count());
    assert.match(await p.locator('#replayPosition').textContent(),new RegExp('^'+(right+1)+' /'));
   }
   await p.locator('#replayEnd').click();
   await p.waitForFunction(()=>{const x=window.GeometryExerciseBoard.current();return x.index===x.total});
   assert.ok(await p.locator('#plot [data-angle-stroke]').count());
  }
  assert.deepEqual(errors,[]);
  console.log('All seven exact angle constructions use AVB, one initial ray, and no repeated opposite ray.');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1);});
