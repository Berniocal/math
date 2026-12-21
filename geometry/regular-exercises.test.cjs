const {test}=require('node:test');
const assert=require('node:assert/strict');
const G=require('./core.js');
const A=require('./advanced.js');
const R=require('./regular-exercises.js');

test('all six compass-and-straightedge worksheets divide the circle equally',()=>{
 assert.deepEqual(R.catalogue.map(p=>p.n),[3,4,5,6,8,10]);
 for(const p of R.catalogue){
  const n=p.n,b=R.build(p,{points:[],objects:[]},1);
  const scene=A.at(b.construction,b.construction.steps.length);
  assert.deepEqual(scene,b.scene);
  const poly=scene.objects.at(-1),points=poly.vertices.map(id=>scene.points.find(x=>x.id===id));
  const tolerance=1e-8,mid={x:0,y:0};
  assert.equal(new Set(poly.vertices).size,n);
  assert.equal(points.map(x=>x.label).join(''),p.labels);
  for(let i=0;i<n;i++){
   const a=points[i],b=points[(i+1)%n];
   assert.ok(Math.abs(G.dist(mid,a)-4)<1e-8,p.id);
   const phi=G.mod(Math.atan2(a.y,a.x)-Math.atan2(b.y,b.x),G.TAU)*180/Math.PI;
   assert.ok(Math.abs(phi-360/n)<tolerance,p.id+': '+phi);
  }
  assert.ok(scene.objects.every(o=>o.type!=='angle'));
  assert.match(p.method,/Pravítko a kružítko/);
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
  const compact=A.compact({...b.scene,construction:b.construction},{x:0,y:0,scale:42});
  assert.deepEqual(A.expand(compact).state.objects,b.scene.objects);
 }
});

test('seven and nine are not available as worksheets',()=>{
 for(const n of [7,9])assert.throws(()=>R.build({id:'reg-'+n,n},{points:[],objects:[]},1),/Neplatná konstrukce/);
});

test('chord transfer revisits diametrically opposite anchors instead of drifting around the full circle',()=>{
 const expected={
  3:[['A','U'],['U','B'],['A','V'],['V','C']],
  5:[['A','B'],['B','C'],['A','E'],['E','D']],
  6:[['A','B'],['D','C'],['A','F'],['D','E']],
  10:[['A','B'],['B','C'],['F','E'],['E','D'],['A','J'],['J','I'],['F','G'],['G','H']],
 };
 for(const [key,pairs] of Object.entries(expected)){
  const n=Number(key),p=R.catalogue.find(x=>x.n===n);
  const b=R.build(p,{points:[],objects:[]},1);
  const get=id=>b.scene.points.find(x=>x.id===id);
  const arcs=b.construction.steps.filter(step=>step.text.endsWith('|'+(n===5?'QT':n===10?'ST':'SA')+'|)')&&step.patch.o[0]?.type==='arc');
  assert.deepEqual(arcs.map(({patch})=>{
   const arc=patch.o[0];
   const p=b.scene.points.find(p=>p.dep?.kind==='intersection'&&p.dep.b===arc.id);
   return [get(arc.center).label,p.label];
  }),pairs);
  if(n%2===0){
   const A=b.scene.points.find(x=>x.label==='A'),B=b.scene.points.find(x=>x.label===({6:'D',10:'F'}[n]));
   assert.ok(B.dep.kind==='intersection'&&B.x===-A.x&&B.y===A.y);
  }
 }
});

test('the circle is given in one step and the midpoint of SA uses no auxiliary arcs',()=>{
 for(const p of R.catalogue){
  const b=R.build(p,{points:[],objects:[]},1),[first,second]=b.construction.steps;
  assert.equal(first.text,'k; (S; 4 cm)');
  assert.deepEqual(first.patch.p.filter(p=>!p.helper).map(p=>p.label),['S']);
  assert.equal(first.patch.o[0].type,'circle');
  assert.match(second.text,/^A; A ∈ k/);
  assert.equal(second.patch.p[0].dep.edge,first.patch.o[0].id);
  if(p.n===8)assert.equal(b.scene.objects.filter(o=>o.type==='arc').length,4,
   'The octagon genuinely uses two perpendicular bisectors; keep their witness arcs.');
  if(p.n!==5&&p.n!==10)continue;
  const i=b.construction.steps.findIndex(s=>s.text==='S_{SA}; střed úsečky SA');
  assert.ok(i>1);
  assert.ok(!b.construction.steps.slice(0,i).some(s=>s.patch.o.some(o=>o.type==='arc')));
  assert.equal(b.construction.steps[i].patch.p[0].dep.t,.5);
  assert.equal(b.construction.steps[i].patch.o.length,0);
 }
});

test('regular polygon sketches show all result edges inside the given circle',()=>{
 for(const item of R.catalogue){
  const {sketch,n,labels}=item;
  assert.equal(sketch.circles.length,1);
  assert.ok(sketch.edges.some(e=>e[0]==='S'&&e[2]&&e[5]===4));
  const verts=sketch.points.slice(1).map(([label,x,y])=>({label,x,y}));
  assert.equal(verts.length,n);
  assert.equal(verts.map(v=>v.label).join(''),labels);
  const polygon=sketch.edges.filter(e=>!e[2]);
  assert.equal(polygon.length,n);
  for(let i=0;i<n;i++){
   const j=(i+1)%n;
   assert.deepEqual(polygon[i].slice(0,2),[verts[i].label,verts[j].label]);
   assert.ok(Math.abs(G.dist(verts[i],verts[j])-G.dist(verts[0],verts[1]))<1e-8);
  }
 }
});
test('the two octagon chord axes reuse one arc pair each and show the marked set square',()=>{
 const D=require('./replay-demo.js'),p=R.catalogue.find(p=>p.n===8),b=R.build(p,{points:[],objects:[]},1);
 const steps=b.construction.steps;
 const axes=steps.flatMap((s,i)=>s.patch.o.some(o=>o.setSquareBisector)?[i]:[]);
 assert.equal(axes.length,2);
 for(const i of axes){
  const pair=steps.slice(i-3,i-1).flatMap(s=>s.patch.o),axis=steps[i].patch.o[0];
  assert.deepEqual(pair.map(a=>[a.type,a.center]),axis.setSquareBisector.ends.map(id=>['arc',id]));
  const [sh]=D.plan(A.at(b.construction,i),A.at(b.construction,i+1));
  assert.ok(sh.setSquareGuide);
  const {edge,crossing}=sh.setSquareGuide;
  assert.ok(Math.abs(G.dist(edge.a,crossing)-G.dist(edge.b,crossing))<1e-8);
 }
});
