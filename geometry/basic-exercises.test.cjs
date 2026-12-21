const {test}=require('node:test');
const assert=require('node:assert/strict');
const G=require('./core.js');
const A=require('./advanced.js');
const B=require('./basic-exercises.js');
const solve=key=>B.build(B.catalogue.find(p=>p.key===key),{points:[],objects:[]},1);
const epsilon=1e-8,close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<epsilon,actual+' ≠ '+expected);
const named=(scene,label)=>scene.points.find(p=>p.label===label);

test('all basics provide a sketch and replay using chronological native objects',()=>{
 assert.equal(B.catalogue.length,14);
 for(const p of B.catalogue){
  assert.ok(p.sketch.points.length);
  const b=solve(p.key);
  let current=b.construction.base;
  for(const s of b.construction.steps){
   assert.ok(s.patch.p.length||s.patch.o.length);
   assert.ok(s.patch.o.length<=1);
   const before=new Set([...current.points,...current.objects].map(x=>x.id));
   for(const q of s.patch.p)
    for(const ref of [q.dep?.a,q.dep?.b,q.dep?.edge,q.dep?.from].filter(Boolean))
     assert.ok(before.has(ref),p.id+' '+s.text+' '+ref);
   current=A.apply(current,s.patch);
   const now=new Set([...current.points,...current.objects].map(x=>x.id));
   for(const o of s.patch.o)
    for(const ref of [o.a,o.b,o.center,o.through,o.base].filter(Boolean))
     assert.ok(now.has(ref),p.id+' '+s.text+' '+ref);
  }
  assert.deepEqual(current,b.scene);
  assert.deepEqual(A.expand(A.compact({...b.scene,construction:b.construction},{x:0,y:0,scale:42})).state.objects,b.scene.objects);
 }
});
test('segment axes are constructed by four separate compass arcs and bisect at a right angle',()=>{
 for(const key of ['midpoint','locus-two-points']){
  const {scene}=solve(key),a=named(scene,'A'),b=named(scene,'B'),m=named(scene,G.midpointLabel('A','B'));
  close(G.dist(a,m),3);close(G.dist(b,m),3);
  const {construction:{steps}}=solve(key),arcs=scene.objects.filter(o=>o.type==='arc');
  assert.equal(arcs.length,4);
  assert.deepEqual(arcs.map(o=>o.center),[a.id,a.id,b.id,b.id]);
  assert.ok(scene.objects.some(o=>o.type==='line'&&o.dash==='dashdot'));
  const arcSteps=steps.map(s=>s.patch.o[0]?.type).flatMap((t,i)=>t==='arc'?[i]:[]);
  const intersections=steps.filter(s=>s.patch.p.some(p=>p.dep?.kind==='intersection'));
  assert.ok(intersections.slice(0,2).every(s=>steps.indexOf(s)>arcSteps[3]));
  for(let i=0;i<2;i++){
   const d=intersections[i].patch.p[0].dep;
   assert.deepEqual([d.a,d.b],[arcs[i].id,arcs[i+2].id]);
  }
  for(const i of [0,2]){
   const [u,v]=arcs.slice(i,i+2);
   assert.ok(Math.abs(G.angleDelta(u.start,v.start))>(u.sweep+v.sweep)/2);
  }
  const u=named(scene,'U'),w=named(scene,'W');
  close(G.dot(G.sub(u,w),G.sub(a,b)),0);
  close(G.dist(u,a),G.dist(u,b));close(G.dist(w,a),G.dist(w,b));
 }
});
test('an angle bisector makes equal angles; exact 60 and 30 degrees are obtained without a protractor',()=>{
 for(const key of ['angle-bisector','angle-60','angle-30','angle-90']){
  const {scene}=solve(key),v=named(scene,'V'),a=named(scene,'A'),x=named(scene,'X'),b=named(scene,'B');
  const angle=(u,w)=>Math.abs(G.angleDelta(Math.atan2(u.y-v.y,u.x-v.x),Math.atan2(w.y-v.y,w.x-v.x)));
  close(angle(a,x),key==='angle-bisector'?angle(x,b):(key==='angle-90'?Math.PI/2:key==='angle-60'?Math.PI/3:Math.PI/6));
  assert.ok(scene.objects.some(o=>o.type==='arc'));
  if(key==='angle-bisector'||key==='angle-30'){
   const P=named(scene,'P'),Q=named(scene,'Q');
   assert.equal(P.dep.b,Q.dep.b);
   assert.equal(scene.objects.find(o=>o.id===P.dep.b).center,v.id);
  }
 }
});
test('height, median, midsegment and Thales-ratio constructions are exact',()=>{
 const h=solve('altitude').scene,foot=named(h,'A_0'),b=named(h,'B'),c=named(h,'C');
 close(G.dot(G.sub(foot,named(h,'A')),G.sub(c,b)),0);
 close(G.project(foot,b,c).y,foot.y);
 const med=solve('median').scene,m=named(med,G.midpointLabel('B','C'));
 close(G.dist(m,named(med,'B')),G.dist(m,named(med,'C')));
 const mid=solve('midline').scene,s=named(mid,G.midpointLabel('A','B')),t=named(mid,G.midpointLabel('A','C'));
 close(G.dist(s,t),G.dist(named(mid,'B'),named(mid,'C'))/2);
 close(G.cross(G.sub(s,t),G.sub(named(mid,'B'),named(mid,'C'))),0);
 for(const [key,expected] of [['ratio',2.4],['extend',9],['shorten',4]]){
  const {scene}=solve(key);close(G.dist(named(scene,'A'),named(scene,'X')),expected);
 }
});
test('the two locus offsets are parallel and exactly two centimeters apart from the given line',()=>{
 const {scene}=solve('locus-line');
 const outs=scene.objects.filter(o=>o.type==='parallel');
 assert.equal(outs.length,2);
 close(scene.points.find(p=>p.id===outs[0].through).y,-2);
 close(scene.points.find(p=>p.id===outs[1].through).y,2);
 const point=solve('locus-point').scene;
 assert.equal(point.objects.length,1);
 close(G.dist(named(point,'S'),point.points.find(p=>p.helper)),3);
});

test('basic sketches distinguish givens and outcomes without drawing the method',()=>{
 const get=id=>B.catalogue.find(p=>p.key===id).sketch;
 for(const {id,sketch:s} of B.catalogue){
  const pts=Object.fromEntries(s.points.map(p=>[p[0],p]));
  assert.ok(s.points.some(p=>p[4])||s.edges.some(e=>e[2]),id+' given');
  assert.ok(s.edges.some(e=>!e[2])||s.circles.some(e=>!e[2])||pts.X,id+' outcome');
  assert.ok(s.edges.every(([a,b])=>pts[a]&&pts[b]),id);
  assert.ok(s.circles.every(([a,b])=>pts[a]&&pts[b]),id);
 }
 const circle=get('locus-point');
 assert.deepEqual(circle.circles,[['S','T',false,'k']]);
 assert.equal(get('locus-line').edges.filter(e=>!e[2]&&['r','s'].includes(e[4])).length,2);
 for(const id of ['midpoint','locus-two-points'])
  assert.ok(get(id).edges.some(e=>e[4]==='o'&&e[6]==='dashdot'));
});

test('basic angle steps use native marks and the arc-shaped Czech notation',()=>{
 for(const degree of [30,60,90]){
  const baked=solve('angle-'+degree),last=baked.construction.steps.at(-1),angle=last.patch.o[0];
  assert.equal(last.text,'∡AVX; |∡AVX| = '+degree+'°');
  assert.equal(angle.type,'angle');
  assert.equal(angle.showAngles,false);
  assert.equal(angle.compassConstructed,true);
  close(Math.abs(angle.angle),degree*Math.PI/180);
  const previous=A.at(baked.construction,baked.construction.steps.length-1);
  const preview=require('./replay-demo.js').plan(previous,baked.scene);
  assert.deepEqual(preview.map(i=>i.type),['ray','angleMark']);
  assert.equal(preview.at(-1).noInstrument,true);
 }
 const b=solve('angle-bisector');
 assert.equal(b.construction.steps.at(-1).text,'↦VX; osa ∡AVB');
 assert.ok(b.construction.steps.some(s=>s.text==='∡AVB; daný úhel'));
});

test('two labeled altitudes and two labeled medians intersect in their centers; all three midlines are drawn',()=>{
 const sketch=key=>B.catalogue.find(p=>p.key===key).sketch;
 const demo=require('./replay-demo.js');
 for(const [key,prefix,center] of [['altitude','v','H'],['median','t','T']]){
  const baked=solve(key),{scene}=baked,x=named(scene,center);
  assert.deepEqual(sketch(key).edges.map(e=>e[4]).filter(q=>q.startsWith(prefix+'_')),[prefix+'_a',prefix+'_b']);
  assert.ok(sketch(key).points.some(p=>p[3]===center));
  const results=scene.objects.filter(o=>o.label.startsWith(prefix+'_'));
  assert.deepEqual(results.map(o=>o.label),[prefix+'_a',prefix+'_b']);
  assert.deepEqual([x.dep.a,x.dep.b],results.map(o=>o.id));
  for(const [i,o] of results.entries()){
   const p=scene.points.find(p=>p.id===o.a),q=scene.points.find(p=>p.id===o.b);
   close(G.cross(G.sub(p,q),G.sub(x,q)),0);
   if(key==='altitude'){
    const [a,b]=['BC','AC'][i].split('').map(l=>named(scene,l));
    close(G.dot(G.sub(p,q),G.sub(a,b)),0);
   }else{
    close(G.dist(p,x)/G.dist(p,q),2/3);
   }
  }
  if(key==='median'){
   assert.deepEqual(scene.objects.filter(o=>o.type==='arc').map(o=>scene.points.find(p=>p.id===o.center).label),['B','C','A','C']);
   assert.ok(scene.objects.every(o=>o.type!=='line'&&o.type!=='perp'));
   const found=baked.construction.steps.flatMap((step,i)=>step.patch.p.some(p=>p.rulerTick)?[i]:[]);
   assert.equal(found.length,2);
   for(const i of found)
    assert.equal(demo.plan(A.at(baked.construction,i),A.at(baked.construction,i+1))[0].type,'rulerTick');
  }
 }
 const {scene}=solve('midline');
 const sections=scene.objects.filter(o=>o.type==='segment'&&o.width===2);
 assert.equal(sections.length,3);
 assert.equal(sketch('midline').edges.filter(e=>!e[2]).length,3);
 assert.equal(new Set(sections.flatMap(o=>[o.a,o.b])).size,3);
 const refs=[['A','B'],['B','C'],['A','C']].map(([a,b])=>G.dist(named(scene,a),named(scene,b))/2).sort((a,b)=>a-b);
 sections.map(o=>G.dist(scene.points.find(p=>p.id===o.a),scene.points.find(p=>p.id===o.b))).sort((a,b)=>a-b).forEach((value,i)=>close(value,refs[i]));
});

test('midpoint animation guides the pencil along the perpendicular through the actual compass crossings',()=>{
 const demo=require('./replay-demo.js');
 function previewAt(baked,i){return demo.plan(A.at(baked.construction,i),A.at(baked.construction,i+1))[0];}
 for(const key of ['median','midline']){
  const baked=solve(key),{steps}=baked.construction;
  const placements=steps.flatMap((step,i)=>step.patch.p.some(p=>p.rulerTick)?[i]:[]);
  assert.equal(placements.length,key==='median'?2:3);
  assert.ok(baked.scene.objects.every(o=>o.type!=='line'&&o.type!=='perp'),key);
  for(const i of placements){
   const p=steps[i].patch.p[0],guide=previewAt(baked,i);
   assert.equal(guide.type,'rulerTick');assert.equal(guide.instrument,'set-square');
   assert.equal(guide.crossings.length,1);const [x]=guide.crossings;
   assert.ok(p.rulerGuide.arcs.every((key,position)=>key===steps[i-2+position].patch.o[0].id),key);
   close(G.dist(x,guide.edge.a),G.dist(x,guide.edge.b));
   close(G.dot(G.sub(guide.edge.b,guide.edge.a),G.sub(x,p)),0);
   close(G.dist(p,guide.edge.a),G.dist(p,guide.edge.b));
  }
 }
 for(const key of ['midpoint','locus-two-points']){
  const baked=solve(key),{steps}=baked.construction, axisIndex=steps.findIndex(s=>s.patch.o[0]?.compassAxis);
  assert.ok(axisIndex>0);
  const axis=previewAt(baked,axisIndex),mark=previewAt(baked,steps.length-1);
  assert.equal(axis.type,'line');assert.equal(axis.appearance.dash,'dashdot');
  assert.equal(mark.type,'rulerTick');assert.equal(mark.instrument,'straight');
  assert.deepEqual(axis.guideCrossings,mark.crossings);
  close(G.cross(G.sub(mark.at,axis.a),G.sub(axis.b,axis.a)),0);
  close(G.dot(G.sub(mark.edge.b,mark.edge.a),G.sub(axis.b,axis.a)),0);
  const axisEarly=A.at(baked.construction,axisIndex);
  assert.equal(axisEarly.objects.filter(x=>x.type==='arc').length,4);
  assert.ok(!axisEarly.objects.some(x=>x.compassAxis));
 }
});
