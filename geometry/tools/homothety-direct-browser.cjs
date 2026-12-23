/* All homothety guides and practice links, with the direct numerator projection. */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const B=require('../basic-exercises'),G=require('../core'),V=require('../exercise-variants');
const URL=process.env.GEOM_URL||'http://127.0.0.1:8765/geometry/';
const rows=B.symmetryCatalogue('hom');
(async()=>{
 for(const width of (process.env.WIDTH?[Number(process.env.WIDTH)]:[1280,393])){
  const mobile=width<500,b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,args:['--no-sandbox','--disable-gpu','--single-process','--no-zygote']});
  try{
   const context=await b.newContext({viewport:{width,height:850},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'}),p=await context.newPage(),errors=[];p.setDefaultTimeout(7500);p.on('pageerror',e=>errors.push(String(e)));
   const open=async(id,seed=0,mode='reseni')=>{await p.goto(URL+'?'+mode+'='+id+(seed?'&varianta='+seed:''));await p.waitForFunction(([id,seed,mode])=>{const c=GeometryExerciseBoard?.current();return c?.id===id&&c.variantSeed===seed&&c.mode===(mode==='reseni'?'guide':'practice');},[id,seed,mode]);};
   await p.goto(URL+'?ulohy=hom');await p.locator('.exercise-choice').first().waitFor();
   const texts=await p.locator('.exercise-choice strong').allTextContents();assert.equal(texts.length,18);assert.ok(texts[0].includes('Obraz bodu')&&texts[1].includes('Obraz bodu'));assert.match(texts[3],/^4\. Určení vzoru bodu$/);assert.ok(texts.every(t=>!/Zvětšení bodu|Zmenšení bodu|Samodružný bod/.test(t)));
   let checked=0;
   for(const e of rows)for(const seed of [0,2000003,2000005]){
    await open(e.id,seed);const q=V.prepare(e,seed,B);
    if(mobile){await p.locator('[data-mobile-page=sketch]').tap();assert.ok(await p.locator('#plot [data-object],#plot [data-point]').count(),e.id+' sketch');await p.locator('[data-mobile-page=canvas]').tap();}
    await p.keyboard.press('End');let state=await p.evaluate(()=>GeometryExerciseBoard.current());assert.equal(state.index,state.total,e.id);assert.ok(await p.locator('#plot [data-result-object],#plot [data-result-point]').count(),e.id+' answer');
    if(!mobile){
     await p.locator('#shareSteps').click();const link=await p.locator('#shareUrl').inputValue(),decoded=(await p.evaluate(async u=>GeometryAdvanced.decode(new globalThis.URL(u).hash.slice(4)),link)).state;
     const s={points:decoded.points.filter(x=>!x.sketch),objects:decoded.objects.filter(x=>!x.sketch)};
     const point=name=>s.points.find(x=>x.label===V.label(name,q.variantSpec));
     if(e.key==='point-reduce'){
      const S=point('S'),A=point('A'),A1=point('A′');assert.ok(G.near(A1,G.add(S,G.mul(G.sub(A,S),2/3)),1e-7));
      const p1=s.objects.find(o=>o.id===A1.dep.b);assert.equal(p1.type,'parallel');assert.equal(p1.through,point('U_2').id);
      assert.equal(s.objects.filter(o=>o.type==='arc').length,2);
     }
     if(e.key==='point-preimage'){const S=point('S'),A=point('A'),X=point('A′');assert.ok(G.near(X,G.add(S,G.mul(G.sub(A,S),-3/4)),1e-7));assert.equal(state.number,4);}
     if(e.key==='circle'){assert.equal(s.objects.filter(o=>o.type==='arc').length,3);assert.ok(!point('A′'));}
     await p.locator('#closeShare').click();
    }
    if(['point-reduce','point-preimage','quadrilateral'].includes(e.key)&&!seed)await p.screenshot({path:`/tmp/hom-direct-${width}-${e.key}.png`});
    checked++;
   }
   await open('hom-point-preimage',0,'cviceni');assert.equal(await p.locator('#plot [data-sketch=true]').count(),0);assert.equal((await p.evaluate(()=>GeometryExerciseBoard.current())).number,4);
   await open('hom-fixed-point');assert.equal((await p.evaluate(()=>GeometryExerciseBoard.current())).number,4);await p.waitForFunction(()=>GeometryExerciseNavigation.current()?.number===4);
   assert.deepEqual(errors,[]);console.log(width,checked,'guides, new fourth exercise, old direct link and practice');
   // Actual animation: the last action creating the fraction is a parallel
   // and its intersection, never an additional compass transfer on SA.
   await p.emulateMedia({reducedMotion:'no-preference'});await p.addInitScript(()=>{const real=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>real(t=>cb(t*5));});
   await open('hom-point-reduce');await p.keyboard.press('End');if(mobile)await p.locator('[data-mobile-page=steps]').tap();
   const labels=await p.locator('#constructionSteps button').allTextContents(),idx=labels.findIndex(s=>s.includes('∥')&&s.includes('U₂'));assert.ok(idx>0,labels);
   await p.locator('#constructionSteps button').nth(idx-1).click();await p.waitForFunction(i=>GeometryExerciseBoard.current().index===i,idx);
   const result=await p.evaluate(async({i,mobile})=>{const seq=[],plot=document.getElementById('plot'),get=()=>GeometryExerciseBoard.current();const ob=new MutationObserver(records=>{for(const r of records)for(const n of r.addedNodes)if(n.nodeType===1&&n.hasAttribute('data-replay-preview')){const t=n.getAttribute('data-replay-preview');if(seq.at(-1)!==t)seq.push(t);}});ob.observe(plot,{childList:true});for(let k=i+1;k<=get().total;k++){document.getElementById(mobile?'mobileNext':'replayNext').click();for(let j=0;j<1000&&get().index<k;j++)await new Promise(r=>requestAnimationFrame(r));if(get().index!==k)throw Error('replay stopped');}ob.disconnect();return seq;},{i:idx,mobile});
   assert.ok(result.includes('parallel')||result.includes('line'),result);assert.ok(!result.includes('arc'),result);console.log(width,'direct projection completes via',result.join(' → '));
  }finally{await b.close();}
 }
})().catch(err=>{console.error(err);process.exit(1);});
