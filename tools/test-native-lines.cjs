const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'), production=process.env.NATIVE_LINES_TARGET==='production',file=production?'index.html':'test.html',html=fs.readFileSync(root+'/rezy/'+file,'utf8');
const read=s=>Function(s.slice(s.indexOf('const shapes='),s.indexOf('const viewPresets='))+s.slice(s.indexOf('function buildVppCatalog'),s.indexOf('const exerciseCatalog=buildVppCatalog'))+';return {shapes,catalog:buildVppCatalog(shapes)}')();
const {shapes,catalog}=read(html);
assert.equal(require('crypto').createHash('sha256').update(JSON.stringify(catalog.tasks)).digest('hex'),production?'72934abf74003d9b7da495d85b05c2872cc19d3b8cdf8f73c0bde004a4f56391':'6fa5977048dd166e1d0ccb234a9f946b46b37fa79746c8a58afced42a481971d','No mathematical task or coordinates changed');
const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=Math.hypot;
const incidence=(q,a,b)=>norm(...cross(sub(q,a),sub(b,a)))/norm(...sub(b,a));
let checkedCaptions=0;
for(const t of catalog.tasks)for(const step of t.steps){
 const m=step.caption?.match(/^([A-Z][A-Z_\d]*);\s*\1\s*=\s*(.*?)\s*∩\s*(.*?)$/);if(!m)continue;
 const local=n=>{const i=shapes[t.shape].labels.indexOf(n);return i>=0?shapes[t.shape].verts[i]:step.p.find(p=>p.name===n)?catalog.helpers.local(t.shape,step.p.find(p=>p.name===n)):null};
 const q=local(m[1]);if(!q)continue;
 const line=n=>{n=n.replace(/^↔/,'');const d=step.d.find(d=>d.mark===n);if(d)return [catalog.helpers.local(t.shape,d.a),catalog.helpers.local(t.shape,d.b)];
   const names=[...shapes[t.shape].labels,...step.p.map(p=>p.name)].sort((a,b)=>b.length-a.length);for(const a of names)if(n.startsWith(a)&&names.includes(n.slice(a.length)))return [local(a),local(n.slice(a.length))];return null};
 const l=line(m[2]),r=line(m[3]);if(!l||!r)continue;assert(incidence(q,...l)<1e-6&&incidence(q,...r)<1e-6,t.id+' '+step.caption);checkedCaptions++;
}
(async()=>{
 // Only in the temporary QA copy, expose private renderer state. No debug
 // globals are installed in the published file.
 const tmp=root+'/rezy/.line-audit-temp.html';
 const debug=html.replace('    paperReady=true;','    window.__audit={catalog:exerciseCatalog,shapes,state,svg,orthoSvg,paperRectFor,clipParametricLine,drawingVisibleParts,project,pointLocal,geometryIntersection3D,isLocalPointOccluded,splitProjectedGeometry,renderDrawings,renderOrthoView,renderAnaglyph,createSketch,applyLessonSnapshot,showLessonStep,exerciseFrame:()=>exerciseFrame};\n    paperReady=true;');
 fs.writeFileSync(tmp,debug);
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||(fs.existsSync('/tmp/chromium')?'/tmp/chromium':chromium.executablePath()),args:['--no-sandbox','--disable-dev-shm-usage']});
 let p=await b.newPage({viewport:{width:1600,height:950}}),errors=[];p.on('pageerror',e=>errors.push(String(e)));
 try{
  await p.goto('file://'+tmp);await p.waitForFunction(()=>window.__audit);
  const audit=await p.evaluate(()=>{
   const {catalog,shapes,state,svg,paperRectFor,clipParametricLine,drawingVisibleParts,project,pointLocal,geometryIntersection3D,isLocalPointOccluded}=window.__audit,fail=[],stats={tasks:catalog.tasks.length,frames:0,views:0,lines:0,segments:0,hidden:0,incidence:0,stereo:0};
   const near=(a,b,tol=1e-5)=>Math.hypot(a.x-b.x,a.y-b.y)<tol,edge=(p,r)=>Math.min(Math.abs(p.x-r.x),Math.abs(p.x-r.x-r.width),Math.abs(p.y-r.y),Math.abs(p.y-r.y-r.height))<1e-5;
   const inside=(q,r)=>q.x>=r.x-1e-6&&q.x<=r.x+r.width+1e-6&&q.y>=r.y-1e-6&&q.y<=r.y+r.height+1e-6;
   const d3=(a,b)=>a.map((v,i)=>v-b[i]),cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
   const inc=(q,a,b)=>Math.hypot(...cr(d3(q,a),d3(b,a)))/Math.hypot(...d3(b,a));
   const param=(x,a,b)=>((x.x-a.x)*(b.x-a.x)+(x.y-a.y)*(b.y-a.y))/Math.pow(Math.hypot(b.x-a.x,b.y-a.y),2);
   function check(t,s,rect,eye=0){
    for(const d of s.d){
     if(d.hidden)continue;const a=pointLocal(d.a),c=pointLocal(d.b);if(!a||!c)continue;
     const P=eye?x=>{const p=project(x);return p}:project;
     const parts=drawingVisibleParts(d,eye,rect);if(!parts.length)continue;
     if(eye)stats.stereo++;else if(d.type==='segment')stats.segments++;else stats.lines++;
     if(d.type!=='segment'&&(!edge(parts[0].a,rect)||!edge(parts.at(-1).b,rect)))fail.push([t.id,s.caption,'line does not reach both borders',parts[0],parts.at(-1),rect]);
     for(let i=0;i<parts.length;i++){
      const part=parts[i];if(!inside(part.a,rect)||!inside(part.b,rect))fail.push([t.id,'outside viewport']);
      if(i&&!near(parts[i-1].b,part.a))fail.push([t.id,'gap between visible/hidden parts']);
      if(part.occluded)stats.hidden++;
      if(!eye){const mid=part.localA.map((v,i)=>(v+part.localB[i])/2);if(part.occluded!==isLocalPointOccluded(mid)) {
       // The former depth test has a silhouette tolerance of .8px; near
       // the actual face boundary this can differ; exact midpoint rays win.
       const z=project(mid),v=shapes[state.shape].verts.map(project);if(!v.some(q=>near(q,z,1)))stats.depthComparison=(stats.depthComparison||0)+1;
      }}
     }
     if(d.type!=='segment'&&!eye)for(const q of s.p){
      const x=pointLocal(q);if(!x||inc(x,a,c)>1e-6)continue;
      const z=project(x);if(!inside(z,rect))continue;stats.incidence++;
      if(!parts.some(g=>{const u=param(z,g.a,g.b);return u>=-1e-6&&u<=1+1e-6&&Math.abs((z.x-g.a.x)*(g.b.y-g.a.y)-(z.y-g.a.y)*(g.b.x-g.a.x))<1e-5*Math.max(1,Math.hypot(g.b.x-g.a.x,g.b.y-g.a.y))}))fail.push([t.id,s.caption,q.name,'incident point not covered']);
     }
    }
   }
   function assign(s){Object.assign(state,{shape:s.sh,depthX:s.dx,depthY:s.dy,zoom:s.z,cameraRx:s.crx,cameraRy:s.cry,cameraRz:s.crz,objectRx:s.orx,objectRy:s.ory,objectRz:s.orz,drawings:s.d,freePoints:s.p,sectionHighlight:s.s})}
   for(const t of catalog.tasks){
    for(const s of t.steps){assign(s);stats.frames++;check(t,s,paperRectFor(svg));}
    const s=t.steps.at(-1);
    // All four oblique school projections, three zooms and anaglyph eyes.
    for(const [sx,sy] of [[1,-1],[-1,-1],[-1,1],[1,1]])for(const z of [.4,1,1.8]){
     assign(s);state.depthX=sx*.5*Math.SQRT1_2;state.depthY=sy*.5*Math.SQRT1_2;svg.setAttribute('viewBox',[360-360/z,260-260/z,720/z,520/z].join(' '));
     const r=paperRectFor(svg);stats.views++;check(t,s,r);if(z===1){check(t,s,r,-1);check(t,s,r,1);}
    }
    // Rotate both the body and camera; clipping and incident geometry may
    // not depend on default orientation.
    for(const [rx,ry,rz] of [[.27,-.63,.18],[-.42,.51,-.24],[1.0,.38,.72]]){
      assign(s);state.objectRx=rx;state.objectRy=ry;state.objectRz=rz;state.cameraRx=-ry/3;state.cameraRy=rz/3;
      svg.setAttribute('viewBox','0 0 720 520');const r=paperRectFor(svg);stats.views++;check(t,s,r);check(t,s,r,-1);check(t,s,r,1);
    }

   }
   assign(catalog.tasks[0].steps[0]);
   // This intersection is intentionally outside a nominal 720×520 viewBox.
   const q=geometryIntersection3D({a:[20,0,0],b:[30,0,0],segment:false},{a:[25,-4,0],b:[25,4,0],segment:false});
   if(!q||Math.hypot(q.local[0]-25,q.local[1],q.local[2])>1e-8)fail.push(['outside nominal paper lost true intersection']);
   // Parallel, skew and finite-segment false intersections are forbidden.
   if(geometryIntersection3D({a:[0,0,0],b:[1,0,0],segment:true},{a:[2,-1,0],b:[2,1,0],segment:false}))fail.push(['segment falsely prolonged']);
   if(geometryIntersection3D({a:[0,0,0],b:[1,0,0],segment:false},{a:[.5,-1,1],b:[.5,1,1],segment:false}))fail.push(['skew lines falsely intersected']);
   return {stats,fail:fail.slice(0,20),failureCount:fail.length};
  });
  assert.equal(audit.failureCount,0,JSON.stringify(audit));console.log({catalog:audit.stats,explicitIntersectionCaptions:checkedCaptions});
  const base='file://'+root+'/rezy/'+file;await p.goto(base+'?uloha=cut-stereo-243d&rezim=reseni');await p.waitForSelector('#exerciseHeader:not([hidden])');
  for(let i=1;i<catalog.tasks.find(t=>t.id==='cut-stereo-243d').steps.length;i++)await p.locator('#lessonNext').click();
  await p.waitForTimeout(1200);
  // Compare rendered DOM directly against the physical SVG paper boundary.
  const uiCheck=async()=>p.evaluate(()=>{
    const svg=document.querySelector('#vpp-svg'),R=svg.getBoundingClientRect(),M=svg.getScreenCTM(),end=(l,i)=>new DOMPoint(+l.getAttribute('x'+i),+l.getAttribute('y'+i)).matrixTransform(M);
    const edge=q=>Math.min(Math.abs(q.x-R.left),Math.abs(q.x-R.right),Math.abs(q.y-R.top),Math.abs(q.y-R.bottom))<.8;
    const groups={};for(const l of document.querySelectorAll('#drawings line:not([data-result-highlight])'))(groups[l.dataset.drawingIndex]??=[]).push(l);
    return {R:{width:R.width,height:R.height},full: Object.entries(groups).filter(([_,ls])=>edge(end(ls[0],1))&&edge(end(ls.at(-1),2))).map(([k])=>+k)};
  });
  const task=catalog.tasks.find(t=>t.id==='cut-stereo-243d'),full=task.steps.at(-1).d.map((d,i)=>d.type!=='segment'&&!d.hidden?i:null).filter(i=>i!==null);
  const u=await uiCheck();assert.deepEqual(u.full,full);await p.screenshot({path:root+'/lines-desktop.png'});
  const sketch=await p.locator('#exerciseSketch [data-sketch-line-type=parallel]').count();assert(sketch>0);
  const dlPromise=p.waitForEvent('download');await p.locator('#saveImageBtn').click();const dl=await dlPromise;const exported=await dl.path(),jpg=fs.readFileSync(exported);
  let dims=null;for(let i=2;i+9<jpg.length;){if(jpg[i]!==255){i++;continue}const mark=jpg[i+1];if([0xc0,0xc1,0xc2].includes(mark)){dims=[jpg.readUInt16BE(i+7),jpg.readUInt16BE(i+5)];break}const len=jpg.readUInt16BE(i+2);if(len<2)break;i+=2+len}
  assert(dims&&dims[0]===1440);assert(Math.abs(dims[0]/dims[1]-u.R.width/u.R.height)<.01,JSON.stringify(dims));console.log({paperExport:dims});
  await p.locator('#vpp-svg').hover();await p.mouse.wheel(0,-200);await p.waitForTimeout(300);const zoomed=await uiCheck();assert(zoomed.full.length>0);
  await p.setViewportSize({width:390,height:844});await p.goto(base+'?uloha=cut-stereo-243c&rezim=reseni');await p.waitForSelector('#exerciseHeader:not([hidden])');
  for(let i=1;i<catalog.tasks.find(t=>t.id==='cut-stereo-243c').steps.length;i++)await p.locator('[data-replay-proxy=lessonNext]').click();
  await p.waitForTimeout(1200);const m=await uiCheck();assert(m.full.length>0);await p.screenshot({path:root+'/lines-mobile.png'});
  await p.setViewportSize({width:1280,height:850});await p.goto(base+'?uloha=cut-stereo-243d&rezim=reseni');await p.waitForSelector('#exerciseHeader:not([hidden])');
  for(let i=1;i<task.steps.length;i++)await p.locator('#lessonNext').click();await p.locator('.viewtabs [data-view=ortho]').click();assert(await p.locator('#ortho-svg').isVisible());assert(await p.locator('#ortho-drawings line').count()>0);await p.locator('#orthoModeBtn').click();assert(await p.locator('#ortho-drawings line').count()>0);await p.screenshot({path:root+'/lines-ortho.png'});
  assert.deepEqual(errors,[]);console.log({actualDesktop:u,zoomed,mobile:m,sketch,ortho:true,errors});
 }finally{await b.close();fs.rmSync(tmp,{force:true})}
})().catch(e=>{console.error(e);process.exit(1)});
