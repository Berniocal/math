/* Browser geometry audit for the actual drawn paths and positioned SVG glyphs. */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const URL=process.env.GEOM_URL||'http://127.0.0.1:8765/geometry/';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
 try{
  const open=async settings=>{const p=await b.newPage({reducedMotion:"reduce",...settings});p.setDefaultTimeout(7500);return p;};
  const desktop=await open({viewport:{width:1280,height:850}});
  const load=async(p,id)=>{await p.goto(URL+'?reseni='+id);await p.waitForFunction(()=>window.GeometryExerciseBoard?.current()?.total>0);};
  const scan=async(p,id)=>await p.evaluate(()=>{
   const root=document.querySelector('#plot'),{width,height}=root.viewBox.baseVal;
   const overlap=(a,b)=>a.l<=b.r&&a.r>=b.l&&a.t<=b.b&&a.b>=b.t;
   const show=[...root.querySelectorAll('text[data-label]')].filter(n=>n.getAttribute('visibility')!=='hidden');
   const boxes=show.map(n=>{
    const b=n.getBBox(),m=n.transform.baseVal.consolidate()?.matrix;
    const x=b.x+(m?.e||0),y=b.y+(m?.f||0);
    return {l:x-.35,t:y-.35,r:x+b.width+.35,b:y+b.height+.35,label:n.textContent};
   }).filter(b=>b.r>=0&&b.l<=width&&b.b>=0&&b.t<=height);
   const failures=[];
   for(let i=0;i<boxes.length;i++)for(let j=0;j<i;j++)if(overlap(boxes[i],boxes[j]))failures.push([boxes[i].label,boxes[j].label]);
   const paths=[...root.querySelectorAll('path[data-object][stroke],path[data-angle-stroke],path[data-point-tick],path[data-point-cross]')].filter(n=>{
    const s=n.getAttribute('stroke');return s&&s!=='none'&&s!=='transparent';
   });
   for(const n of paths){
    const path=n.getBBox(),p=(Number(n.getAttribute('stroke-width'))||1)/2;
    const stroke={l:path.x-p,r:path.x+path.width+p,t:path.y-p,b:path.y+path.height+p};
    const candidates=boxes.filter(b=>overlap(stroke,b));
    if(!candidates.length)continue;
    const total=n.getTotalLength(),step=Math.max(1,Math.ceil(total/2));
    for(let i=0;i<=step;i++){
     const v=n.getPointAtLength(total*i/step);
     for(const b of candidates)if(v.x+p>=b.l&&v.x-p<=b.r&&v.y+p>=b.t&&v.y-p<=b.b)
      failures.push([b.label,n.getAttribute('data-object')||'značka']);
     if(failures.length)break;
    }
   }
   return {failures,hidden:[...root.querySelectorAll('text[data-label][visibility="hidden"]')].map(n=>n.textContent),count:boxes.length};
  });
  const clean=async(p,id,checkAll=true)=>{
   const r=await scan(p,id);assert.deepEqual(r.failures,[],id);if(checkAll)assert.deepEqual(r.hidden,[],id);return r.count;
  };
  await load(desktop,'tri-bc-va');
  const ids=(await Promise.all(['tri','quad'].map(group=>desktop.evaluate(async g=>(await (await fetch('exercises/'+g+'.json')).json()).exercises.map(e=>e.id),group)))).flat();
  let labels=0;
  for(const id of ids){
   await load(desktop,id);
   await clean(desktop,id+' opening');
   await desktop.locator('#replayEnd').click();
   labels+=await clean(desktop,id+' final');
  }
  await load(desktop,'tri-bc-va');
  let steps=0;
  do{await clean(desktop,'height step '+steps);if(await desktop.locator('#replayNext').isDisabled())break;await desktop.keyboard.press('ArrowRight');steps++;}while(steps<50);
  assert.ok(steps>=8);
  await desktop.locator('#zoomIn').evaluate(n=>n.click());await clean(desktop,'height zoom');
  for(const [w,h] of [[360,740],[393,852]]){
   const phone=await open({viewport:{width:w,height:h},isMobile:true,hasTouch:true,deviceScaleFactor:1});
   await load(phone,'tri-bc-va');
   await phone.locator('#mobileNav [data-mobile-page=steps]').tap();
   await phone.locator('#constructionSteps button').last().tap();
   await clean(phone,'height mobile '+w);
   await phone.locator('#mobileNav [data-mobile-page=sketch]').tap();
   await clean(phone,'sketch mobile '+w);
   await phone.close();
  }
  assert.ok(labels>600);
  console.log(ids.length,'solutions,',labels,'finished-view labels, every height-example step, zoom and mobile');
 }finally{await b.close();}
})().catch(err=>{console.error(err);process.exit(1);});
