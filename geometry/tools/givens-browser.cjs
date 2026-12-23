const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),assert=require('node:assert/strict');
const B=require('../basic-exercises'),R=require('../regular-exercises'),G=require('../exercise-givens');
const U=process.env.GEOM_URL||'http://127.0.0.1:8765/geometry/';
const rows=[...B.catalogue,...B.circleCatalogue(),...B.circleCatalogue(true),...['axis','cen','pos','rot','hom'].flatMap(B.symmetryCatalogue),...R.catalogue,...['tri','quad'].flatMap(k=>require('../exercises/'+k+'.json').exercises)].filter(G.available);
(async()=>{
 for(const width of (process.env.WIDTH?[Number(process.env.WIDTH)]:[1280,393])){
  const mobile=width<500,b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:['--no-sandbox','--disable-gpu','--single-process','--no-zygote']});
  try{
   const ctx=await b.newContext({viewport:{width,height:850},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'}),p=await ctx.newPage();p.setDefaultTimeout(5000);
   const errors=[];p.on('pageerror',e=>errors.push(String(e)));
   const state=()=>p.evaluate(()=>GeometryExerciseBoard.current());
   const open=async(id,seed=0,mode='reseni')=>{await p.goto(U+'?'+mode+'='+id+'&zadane=0'+(seed?'&varianta='+seed:''));await p.waitForFunction(([id,m])=>GeometryExerciseBoard?.current()?.id===id&&GeometryExerciseBoard.current().mode===m,[id,mode==='reseni'?'guide':'practice']);};
   const toggle=()=>p.locator('#exerciseGiven');
   const visible=()=>p.locator('#plot [data-point]:not([data-sketch=true]),#plot [data-object]:not([data-sketch=true])').count();
   let done=0;
   for(const e of (process.env.SAMPLES?rows.filter(q=>['pos-quadrilateral','rot-triangle','hom-point-reduce','bas-midpoint','circ-find-center','tri-ab-ta','tri-circum-ab','quad-sq-e','pos-shortest-bridge','bas-angle-bisector'].includes(q.id)):rows)){
    for(const seed of (process.env.SAMPLES?[0,3000004]:[0])){
     await open(e.id,seed);const n=(await state()).total;
     await toggle().check();assert.ok((await state()).showGivens,e.id);
     const short=(await state()).total;assert.ok(short<n||G.count(e)===0||['bas-locus-two-points','bas-locus-fixed-radius-centers','axis-find-axis','pos-complete-parallelogram'].includes(e.id),e.id+' '+short+' '+n);
     await p.keyboard.press('End');assert.equal((await state()).index,short,e.id);
     await toggle().uncheck();assert.equal((await state()).total,n,e.id);
     await open(e.id,seed,'cviceni');assert.equal(await visible(),0,e.id+' blank practice');await toggle().check();assert.ok(await visible()>0,e.id+' practice');
     await toggle().uncheck();assert.equal(await visible(),0,e.id+' hidden practice');
     done++;
    }
    if(done%20===0)console.log(width,done);
   }
   await open('pos-quadrilateral',3000004,'cviceni');await toggle().check();await p.screenshot({path:'/tmp/given-practice-'+width+'.png'});
   await p.reload();assert.ok((await state()).showGivens);await toggle().uncheck();assert.equal(await visible(),0);
   await open('pos-quadrilateral',3000004);await toggle().check();await p.screenshot({path:'/tmp/given-guide-'+width+'.png'});
   assert.deepEqual(errors,[]);console.log(width,'passed',done);
  }finally{await b.close();}
 }
})().catch(err=>{console.error(err);process.exit(1);});
