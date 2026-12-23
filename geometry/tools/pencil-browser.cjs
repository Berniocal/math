const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),assert=require('node:assert/strict');
const url=process.env.GEOM_URL||'http://127.0.0.1:8768/geometry/';
(async()=>{for(const width of [1280,393]){
 const mobile=width<500,B=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:['--no-sandbox','--disable-gpu','--single-process','--no-zygote']});
 try{
  const c=await B.newContext({viewport:{width,height:850},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'}),p=await c.newPage();p.setDefaultTimeout(5000);
  const errors=[];p.on('pageerror',e=>errors.push(String(e)));await p.goto(url);
  const tool=async name=>{if(mobile){await p.locator('[data-mobile-page=tools]').tap();await p.locator('#toolDrawer [data-tool='+name+']').tap();}else await p.locator('.tool-dock [data-tool='+name+']').click();};
  const ink=()=>p.locator('#plot [data-freehand]'),data=()=>p.evaluate(()=>{const a=Object.keys(localStorage).filter(k=>k.includes('geometry')&&k.includes('draft'));return a.map(k=>JSON.parse(localStorage[k])).find(q=>q?.state?.objects)?.state;});
  let x,y;
  await tool('pencil');
  const box=await p.locator('#plot').boundingBox();x=box.x+box.width*.3;y=box.y+box.height*.34;
  if(mobile){
   const session=await c.newCDPSession(p);
   const send=(type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
   await send('touchStart',[{x,y,id:1}]);for(let i=1;i<=20;i++)await send('touchMove',[{x:x+i*5,y:y+Math.sin(i/3)*22,id:1}]);await send('touchEnd',[]);
  }else{
   await p.mouse.move(x,y);await p.mouse.down();for(let i=1;i<=20;i++)await p.mouse.move(x+i*7,y+Math.sin(i/3)*30);await p.mouse.up();
  }
  assert.equal(await ink().count(),1);assert.ok((await ink().getAttribute('d')).includes('L'));
  const d=await ink().getAttribute('d');
  assert.equal(await p.locator('#stepCount').textContent(),'0'); // annotation, not construction
  await p.locator(mobile?'#mobileUndo':'#undo').click();assert.equal(await ink().count(),0);
  await p.locator(mobile?'#mobileRedo':'#redo').click();assert.equal(await ink().count(),1);
  await tool('select');
  if(!mobile){
   await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+44,y+25,{steps:10});await p.mouse.up();
   assert.notEqual(await ink().getAttribute('d'),d);await p.locator('#width').fill('4');await p.locator('#width').press('Enter');assert.equal(await ink().getAttribute('stroke-width'),'4');
   await p.locator('#showTools').click();assert.ok(await p.locator('#precisionSection').evaluate(x=>x.open));await p.locator('#closeTools').click();
   await p.locator('#share').click();const link=await p.locator('#shareUrl').inputValue(),decoded=(await p.evaluate(async u=>GeometryAdvanced.decode(new URL(u).hash.slice(4)),link)).state;
   assert.equal(decoded.objects.filter(o=>o.type==='stroke').length,1);assert.equal(decoded.construction.steps.length,0);await p.locator('#closeShare').click();
  }
  await p.screenshot({path:'/tmp/pencil-'+width+'.png'});
  await p.reload();assert.equal(await ink().count(),1);
  await tool('select');
  if(!mobile){await p.locator('#objectList [data-element-id]').first().click();await p.keyboard.press('Delete');assert.equal(await ink().count(),0);await p.locator('#undo').click();assert.equal(await ink().count(),1);}
  const buttons=await p.locator('.tool-dock button').evaluateAll(bs=>bs.slice(0,2).map(b=>b.dataset.tool));assert.deepEqual(buttons,['select','pencil']);
  assert.deepEqual(errors,[]);console.log(width,'ink draw, undo, redo, reload, settings/selection verified');
 }finally{await B.close();}
}})().catch(e=>{console.error(e);process.exit(1);});
