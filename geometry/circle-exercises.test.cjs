const {test}=require('node:test');
const assert=require('node:assert/strict');
const G=require('./core'),N=require('./advanced'),B=require('./basic-exercises'),R=require('./exercise-results');
const list=B.circleCatalogue(),solve=key=>B.build(list.find(p=>p.key===key),{points:[],objects:[]},1);
const same=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' ≠ '+b);
const byName=(scene,label)=>scene.points.find(q=>q.label===label);

test('the circle chapter has chronological editable geometry, native sketches and one final result step per exercise',()=>{
 assert.equal(list.length,10);
 for(const p of list){
  assert.match(p.prompt,/^Je dána /u);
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
