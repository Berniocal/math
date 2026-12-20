const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const URL=process.env.GEOM_URL||'http://127.0.0.1:8765/geometry/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
 try{
  const tab=await browser.newPage({viewport:{width:1280,height:850}});
  const failures=[];tab.on('pageerror',e=>failures.push(e.message));
  // Speed up the clock only for animation frames; retains at least one visible preview per action.
  await tab.addInitScript(()=>{
   const real=window.requestAnimationFrame.bind(window);
   window.requestAnimationFrame=cb=>real(t=>cb(t*120));
  });
  await tab.goto(URL);
  const ids=(await Promise.all(['tri','quad'].map(group=>tab.evaluate(async (group)=>(await (await fetch('exercises/'+group+'.json')).json()).exercises.map(x=>x.id),group)))).flat().concat(await tab.evaluate(()=>window.GeometryRegularExercises.catalogue.map(x=>x.id)));
  let steps=0;const kinds={},instant=[];
  for(const id of ids){
   await tab.goto(URL+'?reseni='+id);
   await tab.locator('#replayAnimate').waitFor();
   const detail=await tab.evaluate(async()=>{
    const result=[];
    const get=()=>window.GeometryExerciseBoard.current();
    const rows=[...document.querySelectorAll('#constructionSteps button')];
    for(let i=1;i<=get().total;i++){
     const visible=[];
     const watch=new MutationObserver(records=>{
      for(const row of records)for(const n of row.addedNodes)
       if(n.nodeType===1&&n.hasAttribute('data-replay-preview'))visible.push(n.getAttribute('data-replay-preview'));
     });
     watch.observe(document.getElementById('plot'),{childList:true});
     document.getElementById('replayNext').click();
     for(let k=0;k<120&&get().index<i;k++)await new Promise(r=>requestAnimationFrame(r));
     watch.disconnect();
     if(get().index!==i||document.querySelector('[data-replay-preview]'))throw Error(`Step ${i} did not finish`);
     result.push([rows[i-1].textContent,[...new Set(visible)]]);
    }
    return result;
   });
   assert.ok(detail.length>2,id);
   for(const [label,types] of detail){steps++;if(!types.length)instant.push(id+': '+label);for(const type of types)kinds[type]=(kinds[type]||0)+1;}
  }
  assert.deepEqual(failures,[]);
  assert.ok(kinds.angle&&kinds.line&&kinds.circle&&kinds.arc&&kinds.segment&&kinds.point);
  console.log(ids.length,'animated worksheets,',steps,'steps;',kinds,'instant:',instant);
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1);});
