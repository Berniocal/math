/* Run against a static server using the same workflow as mobile-browser.cjs. */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const URL=process.env.GEOM_URL||'http://127.0.0.1:8765/geometry/';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
 try{
  const tab=await b.newPage({viewport:{width:1280,height:850}});
  const expectGeometry=()=>tab.waitForFunction(()=>window.GeometryExerciseBoard?.current()?.total>0,{},{timeout:6500});
  await tab.goto(URL+'?reseni=tri-bc-va');
  await expectGeometry();
  const note=await tab.locator('#plot [data-note="n1"] text').evaluateAll(nodes=>nodes.slice(0,3).map(n=>({text:n.textContent,width:n.getComputedTextLength(),x:+n.getAttribute('x'),firstWord:n.getNumberOfChars()>1?n.getStartPositionOfChar(1).x:null})));
  assert.equal(note[0].text,'Strana ');
  assert.equal(note[1].text,'b');
  assert.match(note[2].text,/^ měří /);
  assert.ok(note[1].x-(note[0].x+note[0].width)<1.5);
  const afterB=note[2].firstWord-(note[1].x+note[1].width);
  assert.ok(afterB>=3&&afterB<=6,afterB);
  const rows=await tab.locator('#constructionSteps button').allTextContents();
  assert.equal(rows[0],'AA₀; |AA₀| = 3,5 cm');
  assert.equal(rows[1],'p; p ⟂ AA₀; A₀ ∈ p');
  assert.ok(rows.every(r=>!r.includes(' · ')));
  const points=()=>tab.locator('#plot [data-point]:not([data-sketch])').count();
  const drawn=()=>tab.locator('#plot path[data-object][stroke="#000000"]').evaluateAll(nodes=>[...new Set(nodes.map(n=>n.getAttribute('data-object')))].length);
  assert.equal(await drawn(),0);
  assert.equal(await points(),0);
  await tab.keyboard.press('ArrowRight');
  assert.equal(await drawn(),1);
  assert.equal(await points(),2);
  await tab.keyboard.press('ArrowRight');
  assert.equal(await drawn(),2);
  assert.equal(await tab.locator('#plot path[mask="url(#worksheetLineMask)"][stroke="#000000"]').count(),1);
  // Real browser SVG pixel check: an extended line cannot paint in a reserved rectangle.
  // Choose a point on p well inside the protected sketch, then inspect the rendered mask.
  const pixel=await tab.evaluate(async()=>{
   const plot=document.getElementById('plot'),line=plot.querySelector('path[mask][stroke="#000000"]');
   const original=plot.cloneNode(false);original.removeAttribute('tabindex');
   original.append(plot.querySelector('#worksheetLineMask').parentNode.cloneNode(true),line.cloneNode(true));
   const last=plot.querySelector('#worksheetLineMask').lastElementChild;
   const box={x:+last.getAttribute('x'),y:+last.getAttribute('y'),w:+last.getAttribute('width'),h:+last.getAttribute('height')};
   const c=document.createElement('canvas'),s=plot.viewBox.baseVal;c.width=s.width;c.height=s.height;
   original.setAttribute('width',c.width);original.setAttribute('height',c.height);
   const img=new Image();img.src='data:image/svg+xml,'+encodeURIComponent(new XMLSerializer().serializeToString(original));await img.decode();
   const ctx=c.getContext('2d');ctx.drawImage(img,0,0);
   const y=Math.round(line.getPointAtLength(0).y),x=Math.round(box.x+box.w/2);
   return {inside:ctx.getImageData(x,y,1,1).data[3],outside:ctx.getImageData(Math.round(box.x+box.w+18),y,1,1).data[3],crosses:y>box.y&&y<box.y+box.h};
  });
  assert.deepEqual([pixel.crosses,pixel.inside],[true,0]);
  assert.ok(pixel.outside>0);
  await tab.keyboard.press('ArrowLeft');assert.equal(await drawn(),1);
  await tab.keyboard.press('ArrowLeft');assert.equal(await drawn(),0);
  const firstOutline=rows.indexOf('△AB₁C₁'),secondOutline=rows.indexOf('△AB₂C₁');
  assert.ok(firstOutline>1&&secondOutline===firstOutline+1,rows.join(' / '));
  const arcs=()=>tab.locator('#plot path[data-object][stroke="#000000"]').evaluateAll(nodes=>nodes.filter(n=>/^M[^A]+A[^A]+$/.test(n.getAttribute('d'))).map(n=>n.getAttribute('data-object')));
  await tab.locator('#constructionSteps button').nth(firstOutline).click();
  const preserved=await arcs(),startCount=await drawn();
  assert.equal(preserved.length,2);
  await tab.keyboard.press('ArrowRight');
  assert.deepEqual(await arcs(),preserved);
  assert.ok(await drawn()>startCount);
  await tab.locator('#replayEnd').click();
  assert.deepEqual(await arcs(),preserved);
  const variants={
   'tri-b-va-ta':['△AB₁C','△AB₂C'],'tri-b-va-tb':['△AB₁C','△AB₂C'],'tri-b-va-tc':['△AB₁C','△AB₂C'],
   'tri-circum-ab':['△A₁BC','△A₂BC'],'tri-a-va-tb':['△A₁BC','△A₂BC'],'tri-b-gamma-ta':['△AB₁C','△AB₂C'],'quad-par-ave':['Čtyřúhelník ABC₁D₁','Čtyřúhelník ABC₂D₂'],
   'quad-trap-acvb':['Čtyřúhelník ABC₁D₁','Čtyřúhelník ABC₂D₂'],
  };
  for(const [id,expected] of Object.entries(variants)){
   await tab.goto(URL+'?reseni='+id);await expectGeometry();
   const controls=tab.locator('#constructionSteps button'),math=await controls.allTextContents();
   assert.deepEqual(math.filter(x=>/^(△|Čtyřúhelník)/.test(x)),expected,id);
   const one=math.indexOf(expected[0]),two=math.indexOf(expected[1]);
   await controls.nth(one).click();
   const preserved=await arcs(),start=await drawn();
   assert.ok(preserved.length>0,id);
   await controls.nth(two-1).click();
   const before=await drawn();
   await tab.keyboard.press('ArrowRight');
   assert.ok(await drawn()>Math.max(start,before),id);
   assert.ok(preserved.every(x=>x)&&(await arcs()).filter(x=>preserved.includes(x)).length===preserved.length,id);
   await tab.keyboard.press('ArrowLeft');
   assert.equal(await drawn(),before,id);
   if(id==='tri-b-va-ta'||id==='tri-b-va-tc'){
    const mid=math.findIndex(x=>/^M₁; M₁ ∈ /.test(x)),radius=math.findIndex(x=>/\(M₁; \|M₁[AC]\|\)/.test(x));
    const intersection=math.findIndex(x=>/^B₁; B₁ ∈ /.test(x));
    assert.ok(mid>=0&&radius>mid&&intersection===radius+1,math);
   }
   if(id==='tri-b-gamma-ta'){
    const angle=math.findIndex(x=>/∡ACX;/.test(x));
    const midpoint=math.findIndex(x=>/^M₁; M₁ ∈ ↦CX ∩ /.test(x));
    const vertex=math.findIndex(x=>/^B₁; B₁ ∈ ↦CX ∩ /.test(x));
    assert.ok(angle>=0&&angle<midpoint&&midpoint<vertex,math);
   }
   if(id==='tri-b-va-tc'){
    const mid=math.indexOf('N; střed úsečky AC'),perp=math.findIndex(x=>/⟂ AH; N ∈/.test(x));
    assert.ok(mid>=0&&mid<perp,math);
   }
  }
  await tab.goto(URL+'?reseni=quad-par-abalpha');await expectGeometry();
  const parallel=await tab.locator('#constructionSteps button').allTextContents();
  const c=parallel.findIndex(x=>/^C; C ∈ p ∩ q$/.test(x));
  assert.ok(c>2&&parallel[c-2].startsWith('p; p ∥')&&parallel[c-1].startsWith('q; q ∥'),parallel);
  assert.equal(parallel[c+1],'Čtyřúhelník ABCD');
  await tab.goto(URL+'?reseni=tri-sus');await expectGeometry();
  assert.match((await tab.locator('#constructionSteps button').allTextContents()).join('\n'),/∡BAX/);
  const ids=(await Promise.all(['tri','quad'].map(group=>tab.evaluate(async (group)=>(await (await fetch('exercises/'+group+'.json')).json()).exercises.map(x=>x.id),group)))).flat();
  for(const id of ids){
   await tab.goto(URL+'?reseni='+id);await expectGeometry();
   assert.equal(await tab.locator('#plot [data-point]:not([data-sketch])').count(),0,id);
   const labels=await tab.locator('#constructionSteps button').allTextContents();
   assert.ok(labels.length>=2&&labels.every(row=>row&&!row.includes(' · ')&&!/najdi|souměr|posunutí|otočení|stejnolehl|\|\|/i.test(row)),id);
   await tab.locator('#replayEnd').click();
   assert.ok(await drawn()>0,id);
  }
  console.log(ids.length,'solutions, separate steps, whitespace, SVG line mask, native angle notation');
 }finally{await b.close();}
})().catch(err=>{console.error(err);process.exit(1);});
