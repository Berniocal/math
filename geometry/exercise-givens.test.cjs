const {test}=require('node:test'),assert=require('node:assert/strict');
const B=require('./basic-exercises'),R=require('./regular-exercises'),X=require('./exercise-givens'),A=require('./advanced'),V=require('./exercise-variants'),G=require('./core'),E=require('./exercise-results');
const rows=[...B.catalogue,...B.circleCatalogue(),...B.circleCatalogue(true),...['axis','cen','pos','rot','hom'].flatMap(B.symmetryCatalogue),...R.catalogue];
const empty={points:[],objects:[]};
test('given base and shortened constructions preserve dependencies and final replay across native chapters',()=>{
 let checked=0;
 for(const p of rows.filter(X.available))for(const seed of [0,1,2000003,3000001,3000003,3000004,3000005,3000006,3000007]){
  const q=V.prepare(p,seed,B),b=V.baked(E.addStep(q,(p.id.startsWith('reg-')?R:B).build(q,empty,1)),q.variantSpec),short=X.split(q,b);
  assert.ok(short.starter.points.length||short.starter.objects.length,p.id);
  assert.ok(short.starter.points.every(x=>!x.exerciseResultHighlight),p.id);
  assert.ok(short.starter.objects.every(x=>!x.exerciseResultHighlight),p.id);
  let current=A.scene(short.construction.base);
  const check=scene=>{
   const ids=new Set([...scene.points,...scene.objects].map(q=>q.id));
   for(const e of [...scene.points,...scene.objects])for(const id of [e.a,e.b,e.center,e.through,e.vertex,e.arm,e.end,e.base,...e.refs||[],...e.vertices||[],e.dep?.a,e.dep?.b,e.dep?.edge,e.dep?.from,e.dep?.vertex,e.dep?.arm].filter(Boolean))assert.ok(ids.has(id.split(':')[0]),p.id+' '+seed+' '+e.id+' '+id);
  };
  check(current);
  for(const s of short.construction.steps)for(const patch of A.microPatches(s)){A.apply(current,patch);check(current);}
  assert.deepEqual(A.diff(current,short.scene),{p:[],o:[],r:[]},p.id);
  assert.ok(short.construction.steps.length<=b.construction.steps.length,p.id);
  checked++;
 }
 assert.ok(checked>1400,checked);
});
test('two explicitly given points are not a given segment; a given circle has no result center',()=>{
 for(const id of ['bas-locus-two-points','bas-locus-fixed-radius-centers','axis-find-axis']){
  const p=B.find(id),b=X.split(p,B.build(p,empty,1));assert.equal(b.starter.points.filter(q=>!q.helper).length,2);assert.equal(b.starter.objects.length,0);assert.ok(b.construction.steps[0].patch.o.some(o=>o.type==='segment'));
 }
 const p=B.find('circ-find-center'),x=X.split(p,B.build(p,empty,1));assert.equal(x.starter.objects.length,1);assert.equal(x.starter.points.filter(p=>!p.hidden&&!p.helper&&p.label).length,0);
});
test('new precise polygon tasks state exact lengths, without guessing arbitrary fourth vertices',()=>{
 const shapes=rows.filter(p=>/^(axis|cen|pos|rot|hom)-(triangle|quadrilateral|triangle-target|inscribed-square)$|^bas-(altitude|median|midline|incircle|circumcircle(?:-right|-obtuse)?)$/.test(p.id));
 for(const p of shapes)for(const seed of [0,...Array.from({length:21},(_,i)=>3000001+i)]){
  const q=V.prepare(p,seed,B);assert.ok(q.prompt.includes('měří')&&q.prompt.includes(' cm'),p.id);
  const b=B.build(q,empty,1);assert.ok(b.scene.points.length>0);
  if(p.id.endsWith('-quadrilateral'))assert.doesNotMatch(q.prompt,/Je dán čtyřúhelník|a čtyřúhelník [A-Z]{4}\./);
  if(q.polygonPoints){
   const points=q.polygonPoints.map(([x,y])=>({x,y})),lengths=points.map((a,i)=>G.dist(a,points[(i+1)%points.length]));
   if(q.shapeType==='čtverec'||q.shapeType==='kosočtverec')assert.ok(lengths.every(l=>Math.abs(l-lengths[0])<1e-8),p.id);
   if(q.shapeType==='obdélník')assert.ok(Math.abs(G.dot(G.sub(points[1],points[0]),G.sub(points[2],points[1])))<1e-8,p.id);
  }
 }
});
