const {test}=require('node:test');
const assert=require('node:assert/strict');
const G=require('./core.js');
const A=require('./advanced.js');
const R=require('./regular-exercises.js');

test('3 to 10: actual vertices divide the circle equally, with an explicit protractor rounding tolerance for 7',()=>{
 assert.deepEqual(R.catalogue.map(p=>p.n),[3,4,5,6,7,8,9,10]);
 for(const p of R.catalogue){
  const n=p.n,b=R.build(p,{points:[],objects:[]},1);
  const scene=A.at(b.construction,b.construction.steps.length);
  assert.deepEqual(scene,b.scene);
  const poly=scene.objects.at(-1),points=poly.vertices.map(id=>scene.points.find(x=>x.id===id));
  const tolerance=n===7?.011:1e-8,mid={x:0,y:0};
  assert.equal(new Set(poly.vertices).size,n);
  assert.equal(points.map(x=>x.label).join(''),p.labels);
  for(let i=0;i<n;i++){
   const a=points[i],b=points[(i+1)%n];
   assert.ok(Math.abs(G.dist(mid,a)-4)<1e-8,p.id);
   const phi=G.mod(Math.atan2(a.y,a.x)-Math.atan2(b.y,b.x),G.TAU)*180/Math.PI;
   assert.ok(Math.abs(phi-360/n)<tolerance,p.id+': '+phi);
  }
  assert.equal(scene.objects.some(o=>o.type==='angle'),[7,9].includes(n));
  if(n===7){assert.equal(poly.kind,'polygon');assert.match(p.method,/přibližně/);assert.match(p.note,/51,43°/);}
  if(n===9)assert.match(p.note,/přesně 40°/);
 }
});

test('each intersection has both tools already drawn; every numbered construction is an original native action',()=>{
 for(const p of R.catalogue){
  const b=R.build(p,{points:[],objects:[]},100),names=new Map(),placed=new Set();
  for(const s of b.construction.steps){
   assert.ok(s.patch.p.length||s.patch.o.length,s.text);
   assert.ok(s.text&&!s.text.includes(' · '));
   assert.ok(s.patch.o.length<=1);
   for(const a of s.patch.p)if(a.dep?.kind==='intersection'){
    assert.ok(names.has(a.dep.a.split(':')[0]),s.text);
    assert.ok(names.has(a.dep.b.split(':')[0]),s.text);
   }
   for(const a of s.patch.p)placed.add(a.id);
   for(const o of s.patch.o){
    assert.ok((o.vertices||[o.a,o.b,o.center,o.through,o.vertex,o.arm,o.end]).filter(Boolean).every(id=>placed.has(id)),s.text);
    names.set(o.id,o.label);
   }
  }
  for(const angle of b.scene.objects.filter(o=>o.type==='angle'))assert.equal(angle.worksheetRayLimit,4);
  const compact=A.compact({...b.scene,construction:b.construction},{x:0,y:0,scale:42});
  assert.deepEqual(A.expand(compact).state.objects,b.scene.objects);
 }
});
