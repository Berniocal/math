const {test}=require('node:test');
const assert=require('node:assert/strict');
const G=require('./core'),N=require('./advanced'),B=require('./basic-exercises'),R=require('./exercise-results');
const circles=B.circleCatalogue(),moved=B.circleCatalogue(true),list=[...circles,...moved],solve=key=>B.build(list.find(p=>p.key===key),{points:[],objects:[]},1);
const same=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' ≠ '+b);
const byName=(scene,label)=>scene.points.find(q=>q.label===label);

test('the circle chapter has chronological editable geometry, native sketches and one final result step per exercise',()=>{
 assert.equal(circles.length,17);
 assert.deepEqual(moved.map(p=>p.key),['chord-acute','chord-right','chord-obtuse','radius-through','radius-touch','radius-touch-inner']);
 assert.ok(moved.every(p=>B.find(p.id)?.key===p.key));
 assert.ok(moved.slice(0,3).every(p=>p.locusGroup===5&&p.cat==='Obvodový úhel'));
 assert.ok(moved.slice(3).every(p=>p.locusGroup===6&&p.cat==='Konstrukční výzvy'));
 for(const p of list){
  assert.match(p.prompt,/^(Je dána |Jsou dány )/u);
  const baked=solve(p.key),final=R.addStep(p,baked);
  assert.equal(final.construction.steps.at(-1).text,'Zvýraznění výsledku');
  let s=baked.construction.base;
  for(const item of baked.construction.steps){
   assert.ok(item.patch.o.length<=1,p.id);
   const usable=new Set([...s.points,...s.objects].map(q=>q.id));
   for(const q of item.patch.p){
    for(const id of [q.dep?.a,q.dep?.b,q.dep?.edge,q.dep?.from,q.dep?.vertex,q.dep?.arm].filter(Boolean))
     assert.ok(usable.has(id),p.id+' '+item.text+' '+id);
    usable.add(q.id);
   }
   for(const o of item.patch.o)for(const id of [o.a,o.b,o.center,o.through,o.base,...o.refs??[]].filter(Boolean))
    assert.ok(usable.has(id),p.id+' '+item.text+' '+id);
   s=N.apply(s,item.patch);
  }
  assert.deepEqual(s,baked.scene);
  assert.deepEqual(N.expand(N.compact({...final.scene,construction:final.construction},{x:0,y:0,scale:42})).state.objects,final.scene.objects);
  const {points,edges,circles,arcs,angles}=p.sketch,ids=new Set(points.map(q=>q[0]));
  assert.equal(ids.size,points.length);
  assert.ok(points.every(([,x,y])=>Math.abs(x)<=1&&Math.abs(y)<=1));
  assert.ok([...edges,...circles,...arcs].every(([a,b])=>ids.has(a)&&ids.has(b))&&angles.every(([a,v,b])=>[a,v,b].every(q=>ids.has(q))));
 }
});

test('both open branches see the chord at the assigned angle, and exclude A and B',()=>{
 for(const [key,degrees] of [['chord-acute',55],['chord-right',90],['chord-obtuse',120]]){
  const {scene}=solve(key),A=byName(scene,'A'),B0=byName(scene,'B');
  const results=R.selection(list.find(e=>e.key===key),scene);
  assert.deepEqual([...results.pointRoles.values()],['excluded','excluded']);
  const strokes=scene.objects.filter(o=>results.objectIds.has(o.id));
  assert.equal(strokes.length,degrees===90?1:2);
  const sides=new Set();
  for(const o of strokes){
   const S=scene.points.find(q=>q.id===o.center),P=scene.points.find(q=>q.id===o.through),r=G.dist(S,P);
   same(G.dist(S,A),r);same(G.dist(S,B0),r);
   if(degrees!==90)assert.ok(degrees<90?o.sweep>Math.PI:o.sweep<Math.PI);
   for(const t of [.18,.52,.79]){
    const X=G.radial(S,r,(o.start??0)+(o.sweep??G.TAU)*t);
    same(N.angle(A,X,B0)*180/Math.PI,degrees);sides.add(Math.sign(X.y));
   }
  }
  assert.deepEqual([...sides].sort(),[-1,1]);
 }
});

test('center and inscribed angle are on the same arc and measure 100 and 50 degrees',()=>{
 const {scene}=solve('central-inscribed'),A=byName(scene,'A'),S=byName(scene,'S'),B0=byName(scene,'B'),X=byName(scene,'X');
 same(N.angle(A,S,B0)*180/Math.PI,100);same(N.angle(A,X,B0)*180/Math.PI,50);
 for(const p of [A,B0,X])same(G.dist(S,p),3);
});

test('tangent paths and constrained circles meet the requested incidences and dimensions',()=>{
 const solutions=['tangent-at','tangent-from','tangent-parallel'].map(solve);
 for(const {scene} of solutions){
  const S=byName(scene,'S'),results=scene.objects.filter(o=>o.locusAnswer);
  assert.equal(results.length,scene.points.some(q=>q.label==='T_2')?2:1);
  for(const t of results){
   const T=scene.points.find(q=>q.id===(t.through??t.b));same(G.dist(S,T),3);
   if(t.type==='line'){
    const P=scene.points.find(q=>q.id===t.a);
    same(G.dot(G.sub(T,S),G.sub(P,T)),0);
   }else if(t.type==='parallel'){
    const p=scene.objects.find(o=>o.id===t.base),[a,b]=[p.a,p.b].map(id=>scene.points.find(q=>q.id===id));
    same(G.dot(G.sub(T,S),G.sub(a,b)),0);
   }else assert.equal(t.type,'perp');
  }
 }
 for(const [key,separation] of [['radius-through',0],['radius-touch',5],['radius-touch-inner',1]]){
  const {scene}=solve(key),solutions=scene.objects.filter(o=>o.locusAnswer);
  assert.equal(solutions.length,2);
  for(const k of solutions){
   const C=scene.points.find(q=>q.id===k.center);
   if(!separation){same(G.dist(C,byName(scene,'A')),4);same(G.dist(C,byName(scene,'B')),4);}
   else{same(G.dist(C,byName(scene,'P')),2);same(G.dist(C,byName(scene,'S')),separation);}
  }
 }
});

test('two perpendicular bisectors locate the unknown centre; practice contains only the givens',()=>{
 for(const key of ['find-center','through-three']){
  const task=list.find(p=>p.key===key),baked=solve(key),{scene}=baked,{base,steps}=baked.construction;
  const starter=B.starter(task),S=byName(scene,'S');
  assert.ok(S&&S.locusAnswer);
  assert.deepEqual(starter.points,base.points);
  assert.deepEqual(starter.objects,base.objects);
  assert.ok(!base.points.some(p=>p.label==='S'));
  assert.equal(base.objects.length,key==='find-center'?1:0);
  assert.deepEqual(base.points.filter(p=>!p.helper).map(p=>p.label),key==='find-center'?[]:['A','B','C']);
  assert.equal(steps.filter(s=>s.patch.o.some(o=>o.setSquareBisector)).length,2);
  assert.equal(steps.filter(s=>s.patch.o.some(o=>o.type==='arc')).length,4);
  const a=byName(scene,'A'),b=byName(scene,'B'),c=byName(scene,'C');
  same(G.dist(S,a),G.dist(S,b));same(G.dist(S,b),G.dist(S,c));
  const circle=scene.objects.find(o=>o.type==='circle');
  if(key==='find-center'){
   const hidden=scene.points.find(q=>q.id===circle.center);assert.ok(hidden.helper);
   same(G.dist(S,hidden),0);assert.equal(R.selection(task,scene).objectIds.size,0);
  }else{
   assert.equal(circle.center,S.id);assert.equal(circle.through,a.id);
   assert.ok(R.selection(task,scene).objectIds.has(circle.id));
  }
 }
});

const cv=(scene,o)=>{
 const get=id=>scene.points.find(p=>p.id===id);
 if(o.a&&o.b)return {a:get(o.a),b:get(o.b)};
 if(o.base){const c=cv(scene,scene.objects.find(x=>x.id===o.base)),at=get(o.through),d=G.sub(c.b,c.a);return {a:at,b:G.add(at,o.type==='perp'?{x:-d.y,y:d.x}:d)};}
 throw Error('Not a line '+o.type);
};
const distanceToLine=(P,c)=>Math.abs(G.cross(G.sub(c.b,c.a),G.sub(P,c.a)))/G.dist(c.a,c.b);
const lineAngle=(a,b)=>Math.acos(Math.min(1,Math.abs(G.dot(G.sub(a.b,a.a),G.sub(b.b,b.a)))/(G.dist(a.a,a.b)*G.dist(b.a,b.b))))*180/Math.PI;
const sameLine=(a,b)=>distanceToLine(a.a,b)<1e-8&&distanceToLine(a.b,b)<1e-8;
test('all four inclined tangents and both perpendicular tangents are distinct and actually tangent',()=>{
 for(const [key,count,degree] of [['tangent-perpendicular',2,90],['tangent-angle',4,40]]){
  const {scene}=solve(key),S=byName(scene,'S'),p=cv(scene,scene.objects.find(o=>o.label==='p'));
  const ts=scene.objects.filter(o=>o.locusAnswer).map(o=>cv(scene,o));assert.equal(ts.length,count);
  for(const [i,t] of ts.entries()){
   same(distanceToLine(S,t),3);same(lineAngle(t,p),degree);assert.ok(ts.slice(0,i).every(u=>!sameLine(u,t)));
  }
 }
});
test('common tangents include all five positional cases, without duplicate or phantom solutions',()=>{
 for(const [key,count,inner] of [['common-separated',4,2],['common-external-touch',3,1],['common-intersect',2,0],['common-internal-touch',1,0],['common-nested',0,0]]){
  const {scene,construction}=solve(key),s=byName(scene,'S_1'),u=byName(scene,'S_2');
  const ts=scene.objects.filter(o=>o.locusAnswer).map(o=>cv(scene,o));assert.equal(ts.length,count);
  let crossing=0;
  for(const [i,t] of ts.entries()){
   same(distanceToLine(s,t),2.5);same(distanceToLine(u,t),1.5);
   const v=G.sub(t.b,t.a);
   if(G.cross(v,G.sub(s,t.a))*G.cross(v,G.sub(u,t.a))<0)crossing++;
   assert.ok(ts.slice(0,i).every(q=>!sameLine(q,t)));
  }
  assert.equal(crossing,inner);
  if(count===0)assert.equal(construction.steps.at(-1).text,'∅');
 }
});
test('the two chords in each problem have exact length, distinct supports and satisfy the condition',()=>{
 for(const key of ['secant-parallel-length','secant-point-length']){
  const {scene}=solve(key),S=byName(scene,'S'),cs=scene.objects.filter(o=>o.locusAnswer).map(o=>cv(scene,o));
  assert.equal(cs.length,2);assert.ok(!sameLine(cs[0],cs[1]));
  for(const c of cs){
   same(G.dist(c.a,c.b),4);same(G.dist(S,c.a),3);same(G.dist(S,c.b),3);
   if(key==='secant-parallel-length'){
    const p=cv(scene,scene.objects.find(o=>o.label==='p'));
    same(lineAngle(c,p),0);
   }else{
    const P=byName(scene,'P');same(distanceToLine(P,c),0);assert.ok(G.dot(G.sub(P,c.a),G.sub(P,c.b))<0);
   }
  }
 }
});
test('converse inscribed angle and tangent-chord theorem use the correct angle and same arc',()=>{
 for(const [key,central,inscribed] of [['inscribed-central',80,40],['tangent-chord-angle',120,60]]){
  const {scene}=solve(key),A=byName(scene,'A'),B0=byName(scene,'B'),S=byName(scene,'S'),X=byName(scene,'X');
  same(N.angle(A,S,B0)*180/Math.PI,central);same(N.angle(A,X,B0)*180/Math.PI,inscribed);
  for(const p of [A,B0,X])same(G.dist(S,p),3);
  if(key==='tangent-chord-angle'){
   const t=cv(scene,scene.objects.find(o=>o.label==='t')),T=byName(scene,'T');
   same(distanceToLine(S,t),3);same(distanceToLine(T,t),0);same(N.angle(T,A,B0)*180/Math.PI,60);
  }
 }
});

test('tangent steps state only the defining relation, not already established touch-point intersections',()=>{
 const keys=['tangent-at','tangent-from','tangent-parallel','tangent-perpendicular','tangent-angle','tangent-chord-angle','common-separated','common-external-touch','common-intersect','common-internal-touch'];
 for(const key of keys){
  const {scene,construction}=solve(key),byId=new Map(scene.points.map(p=>[p.id,p]));
  const steps=construction.steps.filter(s=>s.patch.o.some(o=>/^t(?:_\d+)?$/.test(o.label)&&o.locusAnswer));
  assert.ok(steps.length,key);
  for(const s of steps){
   const o=s.patch.o[0];assert.doesNotMatch(s.text,/∩|\{/u,key+' '+s.text);
   if(o.type==='line')assert.equal(s.text,o.label+'; '+o.label+' = ↔'+byId.get(o.a).label+byId.get(o.b).label);
   else assert.match(s.text,/ [⟂∥] /u);
  }
 }
});
