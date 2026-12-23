const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),assert=require('node:assert/strict');
const B=require('../basic-exercises'),R=require('../regular-exercises');
const rows=[...new Map([...B.catalogue,...B.circleCatalogue(),...B.circleCatalogue(true),...['axis','cen','pos','rot','hom'].flatMap(B.symmetryCatalogue),...R.catalogue,...['tri','quad'].flatMap(k=>require('../exercises/'+k+'.json').exercises)].map(p=>[p.id,p])).values()];
const url=process.env.GEOM_URL||'http://127.0.0.1:8765/geometry/';
(async()=>{for(const width of (process.env.WIDTH?[Number(process.env.WIDTH)]:[1280,393])){
 const mobile=width<500,b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:['--no-sandbox','--disable-gpu','--single-process','--no-zygote']});
 try{
  const c=await b.newContext({viewport:{width,height:850},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'}),p=await c.newPage();p.setDefaultTimeout(7000);
  const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  // Instrument only the local test response, not the application shipped to users.
  await p.route('**/app.js?*',async route=>{
   const r=await route.fetch(),body=await r.text();
   await route.fulfill({response:r,body:body.replace(/\}\)\(\);\s*$/,`window.__qa={state:()=>state,check:()=>practiceCheck,draw:(scene)=>{state.points=scene.points;state.objects=scene.objects;state.construction={base:A.scene(state),steps:[]};state.nextId=10000;recordedScene=A.scene(state);invalidate();saveLocal();render();},test:(locked,answer)=>GeometryExerciseCheck.check(practiceCheck.p,practiceCheck.ref,practiceCheck.given,checkModel(state),practiceCheck.scene,{locked,answer})};})();`)});
  });
  const selected=mobile?rows.filter(q=>['tri-sss','tri-bc-va','quad-sq-a','axis-triangle','pos-point','rot-point','hom-point-reduce','bas-midpoint','reg-4','circ-find-center','bas-locus-point-line-circle-distances'].includes(q.id)):rows;
  const fail=[];let count=0;
  for(const seed of (mobile?[0,3000004]:[0])){
   for(const e of selected){
    await p.goto(url+'?cviceni='+e.id+'&zadane=0'+(seed?'&varianta='+seed:''));
    await p.waitForFunction(()=>window.__qa?.check()&&document.getElementById('exerciseCheck').hidden===false);
    const result=await p.evaluate(()=>{
     const qa=window.__qa,x=qa.check(),s=x.scene,answer=x.id==='circ-common-nested'?'none':x.id==='hom-find-coefficient'?'-3/2':'same';
     const note=document.querySelector('[data-note=n1] rect');const empty=qa.test(false,'');
     qa.draw(s);
     const correct=qa.test(false,answer),locked=qa.test(true,answer);
     return {correct,locked,opaque:note?.getAttribute('fill'),empty};
    });
    if(!result.correct.complete||!result.locked.complete||result.empty.complete||result.opaque!=='#ffffff')fail.push([e.id,seed,result]);
    count++;
   }
  }
  console.log(width,count,'failures',JSON.stringify(fail), 'errors',errors);
  assert.deepEqual(fail,[]);assert.deepEqual(errors,[]);
 }finally{await b.close();}
}})().catch(e=>{console.error(e);process.exit(1);});
