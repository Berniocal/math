const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'), html=fs.readFileSync(root+'/rezy/test.html','utf8');
const read=s=>Function(s.slice(s.indexOf('const shapes='),s.indexOf('const viewPresets='))+s.slice(s.indexOf('function buildVppCatalog'),s.indexOf('const exerciseCatalog=buildVppCatalog'))+';return {shapes,catalog:buildVppCatalog(shapes)}')();
const {shapes,catalog}=read(html),old=read(fs.readFileSync(root+'/rezy/index.html','utf8'));
const tasks=catalog.tasks.filter(t=>t.cat==='angles');
const strip=({number,...t})=>t;for(const t of old.catalog.tasks.filter(t=>t.cat!=='angles'))assert.deepEqual(strip(t),strip(catalog.tasks.find(x=>x.id===t.id)),t.id);
assert.equal(tasks.length,19);
const expected={'ang-face':45,'ang-skew':90,'ang-skew-transfer':60,'ang-line-plane':Math.atan(1/Math.sqrt(2))*180/Math.PI,'ang-planes':45,'ang-planes-diagonal':Math.atan(Math.sqrt(2))*180/Math.PI,'ang-diag':Math.acos(1/3)*180/Math.PI,'ang-line-plane-interior':Math.atan(3/(2*Math.sqrt(5)))*180/Math.PI,'ang-planes-oblique':60,'ang-source-33':Math.acos(43/139)*180/Math.PI,'ang-source-35c':Math.acos(1/3)*180/Math.PI,'ang-source-37':Math.asin(10/Math.sqrt(305))*180/Math.PI,'ang-source-3c':Math.acos(Math.sqrt(5)/10)*180/Math.PI,'ang-source-3d':Math.acos(Math.sqrt(6)/6)*180/Math.PI,'ang-source-5f':Math.acos(9/Math.sqrt(1505))*180/Math.PI,'ang-source-6a':Math.acos(41*Math.sqrt(2)/80)*180/Math.PI,'ang-source-6b':Math.acos(3/8)*180/Math.PI,'ang-source-6c':Math.acos(9/40)*180/Math.PI,'ang-source-6d':Math.acos(9/64)*180/Math.PI};
const h=catalog.helpers,dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),sub=(a,b)=>a.map((v,i)=>v-b[i]),norm=a=>Math.hypot(...a),angle=(a,b)=>Math.acos(Math.max(-1,Math.min(1,dot(a,b)/norm(a)/norm(b))))*180/Math.PI;
for(const t of tasks){const z=t.steps.at(-1),m=z.exercise.angle;assert(Math.abs(angle(sub(m.a,m.v),sub(m.c,m.v))-expected[t.id])<1e-6,t.id);assert.equal(z.op,m.names.join(' '));assert.equal(z.ob,0);if(z.exercise.right){const R=z.exercise.right;assert(Math.abs(angle(sub(R.a,R.v),sub(R.c,R.v))-90)<1e-6)}for(const s of t.steps)for(const d of s.d){assert(norm(sub(h.local(t.shape,d.a),h.local(t.shape,d.b)))>1e-7);if(d.guide&&d.type==='parallel'){assert(Math.abs(Math.cos(angle(sub(h.local(t.shape,d.b),h.local(t.shape,d.a)),sub(d.guide[1],d.guide[0]))*Math.PI/180))>.9999999)}}}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||(fs.existsSync('/tmp/chromium')?'/tmp/chromium':chromium.executablePath()),args:['--no-sandbox','--disable-dev-shm-usage']});
 let p=await b.newPage({viewport:{width:1280,height:850}}),errors=[];p.on('pageerror',e=>errors.push(String(e)));
 const base='file://'+root+'/rezy/test.html';
 await p.goto(base);await p.locator('#exerciseCatalogButton').click();await p.locator('[data-chapter=angles]').click();assert.equal(await p.locator('#exerciseList details').count(),19);
 let steps=0;
 for(const t of tasks){
  await p.goto(base+'?uloha='+t.id+'&rezim=reseni');await p.waitForSelector('#exerciseHeader:not([hidden])');
  for(let i=1;i<t.steps.length;i++){await p.locator('#lessonNext').click();steps++;if(t.id==='ang-skew-transfer'&&i===3){await p.waitForTimeout(300);assert(await p.locator('#instrumentLayer [data-ruler=guide]').count()>0&&await p.locator('#instrumentLayer [data-set-square=parallel]').count()>0);await p.screenshot({path:root+'/angles-rulers.png'});}assert.equal((await p.locator('#lessonCounter').textContent()).trim(),i+' / '+(t.steps.length-1));}
  assert(await p.locator('#exerciseAnswer').isVisible());assert.equal(await p.locator('#exerciseMarks [data-angle-arc]').count(),t.steps.at(-1).exercise.right?2:1);assert.equal(await p.locator('#exerciseMarks [data-angle-arm="0"]').count()>0,true);assert.equal(await p.locator('#exerciseMarks [data-angle-arm="1"]').count()>0,true);
  assert(await p.locator('#exerciseAnswer math').count()>0);assert(await p.locator('.viewtabs [data-view=ortho]').textContent()==='Skutečná velikost úhlu');
  if(['ang-diag','ang-line-plane','ang-planes-diagonal','ang-line-plane-interior'].includes(t.id)||t.id.startsWith('ang-source-'))assert(await p.locator('#exerciseAnswer math mfrac').count()>0);
  await p.locator('.viewtabs [data-view=ortho]').click();assert.equal(await p.locator('#ortho-overlay [data-true-angle-arm]').count(),2);assert(await p.locator('#ortho-overlay [data-angle-arc]').count()>0);assert.equal(await p.locator('#orthoModeInfo').textContent(),'Skutečná velikost úhlu');
  const actual=await p.locator('#ortho-overlay [data-true-angle-arm]').evaluateAll(ls=>{const vec=l=>[+l.getAttribute('x2')-+l.getAttribute('x1'),+l.getAttribute('y2')-+l.getAttribute('y1')];let [a,b]=ls.map(vec);return Math.acos(Math.max(-1,Math.min(1,(a[0]*b[0]+a[1]*b[1])/Math.hypot(...a)/Math.hypot(...b))))*180/Math.PI});assert(Math.abs(actual-expected[t.id])<1e-6,t.id+' projected true angle '+actual);
  if(t.id==='ang-skew')assert(await p.locator('#ortho-overlay [data-right-angle-dot]').count()>0);
  if(t.id==='ang-diag'||t.id==='ang-source-33'||t.id==='ang-source-35c')await p.screenshot({path:root+'/'+t.id+'-true-desktop.png'});
  await p.locator('.viewtabs [data-view=split]').click();assert(await p.locator('#ortho-svg').isVisible());assert(await p.locator('#vpp-svg').isVisible());
 }
 await p.setViewportSize({width:390,height:844});await p.goto(base+'?uloha=ang-line-plane-interior&rezim=reseni');await p.waitForSelector('#exerciseHeader:not([hidden])');
 for(let i=1;i<tasks.find(t=>t.id==='ang-line-plane-interior').steps.length;i++)await p.locator('[data-replay-proxy=lessonNext]').click();
 await p.locator('[data-view=ortho]:visible').click();assert(await p.locator('#ortho-overlay [data-true-angle-arm]').count()===2);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await p.screenshot({path:root+'/angles-mobile.png'});
 for(const t of tasks.filter(x=>x.id.startsWith('ang-source-'))){
  await p.goto(base+'?uloha='+t.id+'&rezim=reseni'); await p.waitForSelector('#exerciseHeader:not([hidden])');
  for(let i=1;i<t.steps.length;i++) await p.locator('[data-replay-proxy=lessonNext]').click();
  await p.locator('[data-view=ortho]:visible').click(); assert.equal(await p.locator('#ortho-overlay [data-true-angle-arm]').count(),2); assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,t.id); 
  if(t.id==='ang-source-33')await p.screenshot({path:root+'/ang-source-33-mobile.png'});
 }
 assert.deepEqual(errors,[]);await b.close();console.log({tasks:tasks.length,steps,allOtherTasksUnchanged:true,trueAngle:true,mathml:true,mobile:true,errors});
})().catch(e=>{console.error(e);process.exit(1)});
