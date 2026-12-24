const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),assert=require('node:assert/strict');
const url=process.env.GEOM_URL||'http://127.0.0.1:8765/geometry/';
function drawing(angle,shift=0,turn=0,flip=1){
 const L=3.6,dx=L*Math.cos(angle),dy=L*Math.sin(angle)*flip;
 const points=[{id:'y',label:'Y',x:-2,y:-3},{id:'z',label:'Z',x:2.8,y:-3}],objects=[{id:'v',type:'segment',a:'y',b:'z'}];
 const names='GIJK',xy=[[0,0],[L,0],[L+dx,dy],[dx,dy]];
 for(let i=0;i<4;i++){
  const [u,v]=xy[i],x=-1+u*Math.cos(turn)-v*Math.sin(turn),y=.7+u*Math.sin(turn)+v*Math.cos(turn);
  points.push({id:'s'+i,label:names[i],x,y},{id:'i'+i,label:names[i]+'′',x:x+4.8,y:y+shift});
  for(const prefix of ['s','i'])objects.push({id:prefix+'edge'+i,type:'segment',a:prefix+i,b:prefix+((i+1)%4)});
 }
 return {points,objects};
}
(async()=>{for(const width of [1280,393]){
 const mobile=width<500,B=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:['--no-sandbox','--disable-gpu','--single-process','--no-zygote']});
 try{
 const c=await B.newContext({viewport:{width,height:850},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'}),p=await c.newPage();p.setDefaultTimeout(7500);
 const errors=[];p.on('pageerror',e=>errors.push(String(e)));
 // Set explicit geometric test fixtures locally. Production remains uninstrumented.
 await p.route('**/app.js?*',async route=>{
  const r=await route.fetch(),body=await r.text();await route.fulfill({response:r,body:body.replace(/\}\)\(\);\s*$/,`window.__qa={state:()=>state,check:()=>practiceCheck,draw:(scene)=>{state.points=scene.points;state.objects=scene.objects;state.construction={base:A.scene(state),steps:[]};state.nextId=10000;recordedScene=A.scene(state);invalidate();saveLocal();render();}};})();`)});
 });
 await p.goto(url+'?cviceni=pos-quadrilateral&varianta=3000001&zadane=0');
 await p.waitForFunction(()=>window.__qa?.check()&&!document.getElementById('exerciseCheck').hidden);
 const status=p.locator('#exerciseCheckStatus');
 for(const [scene,ok] of [[drawing(Math.PI/3),false],[drawing(Math.PI/2),true],[drawing(Math.PI/2,.5),false],[drawing(Math.PI/2,0,.37,-1),true]]){
  await p.evaluate(s=>window.__qa.draw(s),scene);
  await p.locator('#exerciseCheck').click();
  assert.equal((await status.textContent()).includes('Úloha splněna'),ok);
 }
 await p.goto(url+'?cviceni=pos-quadrilateral&varianta=3000001&zadane=1');
 await p.waitForFunction(()=>window.__qa?.check()&&!document.getElementById('exerciseCheck').hidden);
 const ref=await p.evaluate(()=>window.__qa.check().scene);await p.evaluate(s=>window.__qa.draw(s),ref);await p.locator('#exerciseCheck').click();assert.match(await status.textContent(),/Úloha splněna/);
 assert.deepEqual(errors,[]);console.log(width,'wrong rhombus refused, true square and rotated/reflected square accepted, wrong image refused, locked reference accepted');
 }finally{await B.close();}
}})().catch(e=>{console.error(e);process.exit(1);});
