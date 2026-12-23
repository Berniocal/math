const {test}=require('node:test');
const assert=require('node:assert/strict');
const G=require('./core'),N=require('./advanced'),B=require('./basic-exercises'),R=require('./exercise-results');
const rows=B.symmetryCatalogue('pos'),task=key=>rows.find(p=>p.key===key),solve=key=>B.build(task(key),{points:[],objects:[]},1);
const same=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' ≠ '+b);
const p=(s,name)=>{const a=s.points.find(x=>x.label===name);assert.ok(a,name);return a;};
const equals=(a,b)=>{same(a.x,b.x);same(a.y,b.y)};
const shift=(s,a,b,direction=1,v=['P','Q'])=>equals(G.sub(p(s,b),p(s,a)),G.mul(G.sub(p(s,v[1]),p(s,v[0])),direction));
const on=(a,l)=>same(G.cross(G.sub(a,l.a),G.sub(l.b,l.a)),0);
function findLine(s,name){
 const get=id=>s.points.find(q=>q.id===id),o=s.objects.find(q=>q.label===name);
 assert.ok(o,name);
 function resolve(o){
  if(o.a)return {a:get(o.a),b:get(o.b)};
  const b=resolve(s.objects.find(q=>q.id===o.base)),v=G.sub(b.b,b.a),a=get(o.through);
  return {a,b:G.add(a,o.type==='perp'?{x:-v.y,y:v.x}:v)};
 }
 return resolve(o);
}
test('all 18 translation lessons have chronological native patches, complete native sketches and shareable microsteps',()=>{
 assert.equal(rows.length,18);assert.equal(new Set(rows.map(p=>p.id)).size,rows.length);
 for(const row of rows){
  const b=solve(row.key),f=R.addStep(row,b);
  assert.equal(f.construction.steps.at(-1).text,'Zvýraznění výsledku',row.id);
  const published=require('./exercise-transform-steps').collapse(row,f);
  let scene=b.construction.base;
  for(const s of b.construction.steps)for(const patch of N.microPatches(s)){
   const usable=new Set([...scene.points,...scene.objects].map(q=>q.id));
   for(const q of patch.p){for(const id of [q.dep?.a,q.dep?.b,q.dep?.edge,q.dep?.from,q.dep?.vertex,q.dep?.arm].filter(Boolean))assert.ok(usable.has(id),row.id+' '+s.text+' '+id);usable.add(q.id);}
   for(const o of patch.o){for(const id of [o.a,o.b,o.center,o.through,o.base,...o.refs??[]].filter(Boolean))assert.ok(usable.has(id),row.id+' '+s.text+' '+id);usable.add(o.id);}
   scene=N.apply(scene,patch);
  }
  assert.deepEqual(scene,b.scene);
  assert.deepEqual(N.expand(N.compact({...published.scene,construction:published.construction},{x:0,y:0,scale:42})).state.construction.steps,published.construction.steps);
  const sk=row.sketch,ids=new Set(sk.points.map(q=>q[0]));assert.ok(sk.points.length>0&&sk.points.every(([,x,y])=>Math.abs(x)<=1&&Math.abs(y)<=1),row.id);
  assert.equal(ids.size,sk.points.length);assert.ok([...sk.edges,...sk.circles,...sk.arcs].every(([a,b])=>ids.has(a)&&ids.has(b))&&sk.angles.every(([a,v,b])=>[a,v,b].every(q=>ids.has(q))));
  const sel=R.selection(row,b.scene);assert.ok(sel.objectIds.size+sel.pointRoles.size>0,row.id);
 }
});
test('elementary examples use the actual parallel, compass transfer and preserve shape / directions',()=>{
 for(const [key,names] of [['point','A'],['point-on-line','A'],['segment','AB'],['ray','AB'],['line','AB'],['angle','AVB'],['triangle','ABC'],['quadrilateral','ABCD'],['circle','S']]){
  const {scene,construction}=solve(key);
  for(const n of names)shift(scene,n,n+'′');
  assert.ok(scene.objects.some(o=>o.orientedSegment&&o.type==='segment'));
  assert.ok(construction.steps.some(s=>s.patch.o.some(o=>o.type==='arc')));
  assert.ok(construction.steps.every(s=>!s.microsteps));
  if(key!=='point-on-line')assert.ok(scene.objects.some(o=>o.type==='parallel'));
 }
 const pointOn=solve('point-on-line').scene;on(p(pointOn,'A'),findLine(pointOn,'q'));on(p(pointOn,'A′'),findLine(pointOn,'q'));
 const fixed=solve('fixed-line').scene;shift(fixed,'A','A′');on(p(fixed,'A′'),findLine(fixed,'p'));assert.equal(R.selection(task('fixed-line'),fixed).objectIds.size,1);
 const circ=solve('circle').scene;for(const k of circ.objects.filter(o=>o.type==='circle'))same(G.dist(circ.points.find(q=>q.id===k.center),circ.points.find(q=>q.id===k.through)),1.5);
 const ang=solve('angle').scene;same(N.angle(p(ang,'A'),p(ang,'V'),p(ang,'B')),N.angle(p(ang,'A′'),p(ang,'V′'),p(ang,'B′')));
});
test('finding translation, target image, and parallelogram are mathematically consistent',()=>{
 const f=solve('find-shift').scene;shift(f,'B','B′',1,['A','A′']);
 const t=solve('triangle-target').scene;for(const n of ['A','B'])shift(t,n,n+'′',1,['C','D']);
 const z=solve('complete-parallelogram').scene;equals(G.sub(p(z,'D'),p(z,'A')),G.sub(p(z,'C'),p(z,'B')));equals(G.sub(p(z,'C'),p(z,'D')),G.sub(p(z,'B'),p(z,'A')));
});
test('advanced transformation remains one numbered symbolic step, with real parallel and compass microsteps',()=>{
 for(const key of ['endpoints-two-lines','endpoints-line-circle','chord','equilateral-height','shortest-bridge']){
  const {construction}=solve(key),steps=construction.steps.filter(s=>s.microsteps&&s.text.includes('T('));assert.ok(steps.length>=2,key);
  for(const s of steps){assert.ok(s.microsteps.length>=3,key+' '+s.text);const o=N.microPatches(s).flatMap(p=>p.o);assert.ok(o.some(q=>q.type==='parallel')&&o.some(q=>q.type==='arc'));}
 }
});
test('advanced constructions show all branches, exact direction, loci and a globally shortest bridge path',()=>{
 const l=solve('endpoints-two-lines').scene;
 for(const i of [1,2]){shift(l,'A_'+i,'B_'+i,i===1?1:-1);on(p(l,'A_'+i),findLine(l,'p'));on(p(l,'B_'+i),findLine(l,'q'));}
 assert.equal(R.selection(task('endpoints-two-lines'),l).objectIds.size,2);
 const c=solve('endpoints-line-circle').scene;
 for(const i of [1,2]){shift(c,'A_'+i,'B_'+i);on(p(c,'A_'+i),findLine(c,'p'));same(G.dist(p(c,'B_'+i),p(c,'S')),2.5);}
 assert.equal(R.selection(task('endpoints-line-circle'),c).objectIds.size,2);
 const k=solve('chord').scene;
 for(const i of [1,2]){shift(k,'A_'+i,'B_'+i);for(const n of ['A','B'])same(G.dist(p(k,n+'_'+i),p(k,'S')),3);}
 assert.equal(R.selection(task('chord'),k).objectIds.size,2);
 const b=solve('shortest-bridge').scene,A=p(b,'A'),B0=p(b,'B'),B1=p(b,'B′'),X=p(b,'X'),Y=p(b,'Y');
 on(X,findLine(b,'p'));on(Y,findLine(b,'q'));same(G.dist(X,Y),2);
 same(G.dist(A,X)+G.dist(X,Y)+G.dist(Y,B0),G.dist(A,B1)+2);
 const dir=G.sub(findLine(b,'p').b,findLine(b,'p').a);same(G.dot(G.sub(Y,X),dir),0);
});

test('equilateral triangle determined by height and two loci yields both exact solutions',()=>{
 const s=solve('equilateral-height').scene;
 for(const i of [1,2]){
  const a=p(s,'A_'+i),b=p(s,'B_'+i),c=p(s,'C_'+i),m=p(s,G.midpointLabel(a.label,b.label));
  on(c,findLine(s,'p'));on(m,findLine(s,'q'));
  equals(m,G.mul(G.add(a,b),.5));same(G.dist(c,m),3);
  same(G.cross(G.sub(c,m),G.sub(findLine(s,'r').b,findLine(s,'r').a)),0);
  same(G.dist(a,b),G.dist(b,c));same(G.dist(a,b),G.dist(c,a));
 }
 assert.equal(R.selection(task('equilateral-height'),s).objectIds.size,6);
});
