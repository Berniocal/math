const {test}=require('node:test');
const assert=require('node:assert/strict');
const G=require('./core'),N=require('./advanced'),B=require('./basic-exercises'),R=require('./exercise-results');
const rows=B.symmetryCatalogue('axis'),task=key=>rows.find(p=>p.key===key),solve=key=>B.build(task(key),{points:[],objects:[]},1);
const same=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' ≠ '+b);
const p=(s,name)=>{const a=s.points.find(x=>x.label===name);assert.ok(a,name);return a;};
const findLine=(scene,name)=>{const o=scene.objects.find(x=>x.label===name);assert.ok(o,name);const get=id=>scene.points.find(x=>x.id===id);if(o.a)return {a:get(o.a),b:get(o.b)};const base=scene.objects.find(x=>x.id===o.base),u=G.sub(get(base.b),get(base.a)),a=get(o.through);return {a,b:G.add(a,{x:-u.y,y:u.x})};};
const on=(a,line)=>same(G.cross(G.sub(a,line.a),G.sub(line.b,line.a)),0);
test('all 16 reflection lessons build genuine chronological patches and complete native sketches',()=>{
 assert.equal(rows.length,16);assert.equal(new Set(rows.map(p=>p.id)).size,rows.length);
 for(const row of rows){
  const baked=solve(row.key),final=R.addStep(row,baked);assert.equal(final.construction.steps.at(-1).text,'Zvýraznění výsledku',row.id);
  const published=require('./exercise-transform-steps').collapse(row,final);
  let scene=baked.construction.base;
  for(const step of baked.construction.steps){
   for(const patch of N.microPatches(step)){
    const usable=new Set([...scene.points,...scene.objects].map(q=>q.id));
    for(const q of patch.p){for(const id of [q.dep?.a,q.dep?.b,q.dep?.edge,q.dep?.from,q.dep?.vertex,q.dep?.arm].filter(Boolean))assert.ok(usable.has(id),row.id+' '+step.text+' '+id);usable.add(q.id);}
    for(const o of patch.o){for(const id of [o.a,o.b,o.center,o.through,o.base,...o.refs??[]].filter(Boolean))assert.ok(usable.has(id),row.id+' '+step.text+' '+id);usable.add(o.id);}
    scene=N.apply(scene,patch);
   }
  }
  assert.deepEqual(scene,baked.scene);
  const expected=N.expand(N.compact({...published.scene,construction:published.construction},{x:0,y:0,scale:42})).state;
  assert.deepEqual(expected.construction.steps,published.construction.steps);
  const sk=row.sketch,ids=new Set(sk.points.map(q=>q[0]));assert.ok(sk.points.length>0&&sk.points.every(([,x,y])=>Math.abs(x)<=1&&Math.abs(y)<=1));assert.equal(ids.size,sk.points.length);
  assert.ok([...sk.edges,...sk.circles,...sk.arcs].every(([a,b])=>ids.has(a)&&ids.has(b))&&sk.angles.every(([a,v,b])=>[a,v,b].every(q=>ids.has(q))));
 }
});
test('basic point and all finite images are exactly reflected, including fixed vertices',()=>{
 for(const [key,names] of [['point','A'],['segment','AB'],['ray','AB'],['angle','AVB'],['triangle','ABC'],['quadrilateral','ACD'],['circle','S'],['complete','BC']]){
  const {scene}=solve(key);for(const n of names){const a=p(scene,n),b=p(scene,n+'′');same(a.x,-b.x);same(a.y,b.y);}
 }
 const {scene,construction}=solve('point');assert.ok(construction.steps.some(s=>s.patch.o.some(o=>o.type==='perp')));assert.ok(construction.steps.some(s=>s.patch.o.some(o=>o.type==='arc')));assert.ok(construction.steps.every(s=>!s.microsteps));
 const fixed=solve('fixed-point');assert.equal(fixed.scene.points.filter(q=>q.label).length,1);same(p(fixed.scene,'A').x,0);
 const fixedLines=solve('fixed-lines');assert.equal(R.selection(task('fixed-lines'),fixedLines.scene).objectIds.size,2);assert.equal(fixedLines.scene.objects.length,2);
 const circles=solve('circle').scene;for(const k of circles.objects.filter(o=>o.type==='circle'))same(G.dist(circles.points.find(q=>q.id===k.center),circles.points.find(q=>q.id===k.through)),1.5);
 const axis=solve('find-axis').scene;on({x:0,y:0},findLine(axis,'o'));same(findLine(axis,'o').a.x,findLine(axis,'o').b.x);
});
test('advanced reflect steps are grouped, with a compass arc and perpendicular among microsteps',()=>{
 for(const key of ['line-circle','shortest','triangle-sum','triangle-perimeter']){
  const {construction}=solve(key),steps=construction.steps.filter(s=>s.text.includes('O('));assert.ok(steps.length,key);
  for(const s of steps){assert.ok(s.microsteps?.length>=3,key+' '+s.text);const objects=N.microPatches(s).flatMap(p=>p.o);assert.ok(objects.some(o=>o.type==='arc')&&objects.some(o=>o.type==='perp'));}
 }
});
test('advanced solutions satisfy both branches, minimum length, prescribed sums and angles',()=>{
 const s=solve('line-circle').scene,line=findLine(s,'p'),S=p(s,'S');
 for(const i of [1,2]){const x=p(s,'X_'+i),y=p(s,'Y_'+i);on(x,line);same(G.dist(y,S),2);same(x.x,-y.x);same(x.y,y.y);}
 assert.equal(s.objects.filter(o=>o.locusAnswer&&o.type==='segment').length,2);
 const sh=solve('shortest').scene,A=p(sh,'A'),BB=p(sh,'B'),B1=p(sh,'B′'),X=p(sh,'X');same(X.x,0);same(G.dist(A,X)+G.dist(X,BB),G.dist(A,B1));
 const sum=solve('triangle-sum').scene,a=p(sum,'A'),b=p(sum,'B'),c=p(sum,'C');same(G.dist(a,b),5);same(G.dist(a,c)+G.dist(b,c),9);same(N.angle(b,a,c)*180/Math.PI,30);
 const per=solve('triangle-perimeter').scene,a1=p(per,'A'),b1=p(per,'B'),c1=p(per,'C');same(G.dist(a1,b1)+G.dist(b1,c1)+G.dist(c1,a1),10);same(N.angle(b1,a1,c1)*180/Math.PI,70);same(N.angle(a1,b1,c1)*180/Math.PI,60);
});
