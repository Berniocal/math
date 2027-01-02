const fs=require('fs'), path=require('path'), assert=require('assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'), html=fs.readFileSync(root+'/rezy/test.html','utf8');
const sh=html.slice(html.indexOf('const shapes='),html.indexOf('const viewPresets='));
const cat=html.slice(html.indexOf('function buildVppCatalog'),html.indexOf('const exerciseCatalog=buildVppCatalog'));
const catalog=Function(sh+'\n'+cat+'\nreturn {shapes,catalog:buildVppCatalog(shapes)}')();
const all=catalog.catalog.tasks, tasks=all.filter(t=>t.id.startsWith('cut-stereo-'));
const H=catalog.catalog.helpers;
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],near=(a,b)=>Math.hypot(...sub(a,b))<1e-6;
const counts={projection:8,sections:31,angles:5,distances:5};
for(const t of tasks){
 const shape=catalog.shapes[t.shape],final=t.steps.at(-1),cut=final.s.points,plane=H.plane(...cut.slice(0,3));
 assert(cut.every(p=>H.on(plane,p)));
 for(const p of cut){assert(shape.edges.some(([a,b])=>{a=shape.verts[a];b=shape.verts[b];let v=sub(b,a),w=sub(p,a),f=dot(v,w)/dot(v,v);return Math.hypot(...cross(v,w))<1e-6&&f>=-1e-6&&f<=1+1e-6}));assert(final.p.some(n=>near(H.local(t.shape,n),p)))}
 assert.equal(H.cutVertices(t.shape,plane).length,cut.length);
 for(let i=0;i<cut.length;i++)assert(shape.faces.some(f=>{let p=H.plane(...f.slice(0,3).map(i=>shape.verts[i]));return H.on(p,cut[i])&&H.on(p,cut[(i+1)%cut.length])}));
 for(const s of t.steps){assert(s.p.every(p=>H.local(t.shape,p).every(Number.isFinite)));assert(s.d.every(d=>!near(H.local(t.shape,d.a),H.local(t.shape,d.b))));}
 for(const name of t.steps[0].exercise.givens)assert(H.on(plane,H.local(t.shape,t.steps[0].p.find(p=>p.name===name))));
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||(fs.existsSync('/tmp/chromium')?'/tmp/chromium':chromium.executablePath()),headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 let p=await b.newPage({viewport:{width:1280,height:850}}),errors=[];p.on('pageerror',e=>errors.push(String(e)));
 const base='file://'+root+'/rezy/test.html';
 await p.goto(base);await p.locator('#exerciseCatalogButton').click();
 const got={};for(const cat of ['projection','sections','angles','distances']){await p.locator('[data-chapter='+cat+']').click();got[cat]=await p.locator('#exerciseList details').count();assert.equal(await p.locator('#exerciseList a[href*="uloha=stereo-"]').count(),0)}
 console.log('catalog',got);assert.equal(got.sections,31);assert.equal(Object.values(got).reduce((a,c)=>a+c,0),49);
 let steps=0;
 for(const t of tasks){await p.goto(base+'?uloha='+t.id+'&rezim=reseni');await p.waitForSelector('#exerciseHeader:not([hidden])');assert.equal(await p.locator('#stereoArchiveViewer').count(),0);assert.equal(await p.locator('#shape').inputValue(),t.shape);assert(await p.locator('#exerciseSketch polygon').count()>0);for(let i=1;i<t.steps.length;i++){await p.locator('#lessonNext').click();steps++;assert.equal((await p.locator('#lessonCounter').textContent()).trim(),i+' / '+(t.steps.length-1));}assert(await p.locator('#exerciseAnswer').isVisible());assert(await p.locator('#section-fill polygon').count()>0);if(t.id==='cut-stereo-243a')await p.screenshot({path:root+'/native-desktop.png'});}
 await p.goto(base+'?uloha=cut-stereo-243a&rezim=sam');await p.waitForSelector('#exerciseHeader:not([hidden])');assert.equal(await p.locator('#shape').inputValue(),'sectionTrianglePrism');assert.equal(await p.locator('#section-fill polygon').count(),0);assert(await p.locator('#exerciseShowSolution').isVisible());
 await p.setViewportSize({width:390,height:844});await p.goto(base+'?uloha=cut-stereo-243c&rezim=reseni');await p.waitForSelector('#exerciseHeader:not([hidden])');await p.locator('[data-replay-proxy=lessonNext]').click();await p.waitForTimeout(800);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await p.screenshot({path:root+'/native-mobile.png'});assert.deepEqual(errors,[]);await b.close();console.log({tasks:tasks.length,steps,geometry:true,mobile:true,practice:true,errors});
})().catch(e=>{console.error(e);process.exit(1)});
