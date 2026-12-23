const {test}=require('node:test');
const assert=require('node:assert/strict');
const G=require('./core'),A=require('./advanced'),B=require('./basic-exercises'),V=require('./exercise-variants'),
 R=require('./exercise-replay'),Reg=require('./regular-exercises'),F=require('./exercise-results'),D=require('./replay-demo');
const families=['axis','cen','pos','rot','hom'];
const native=[...B.catalogue,...B.circleCatalogue(false),...B.circleCatalogue(true),...families.flatMap(B.symmetryCatalogue),...Reg.catalogue];
const atlas=['tri','quad'].flatMap(kind=>require('./exercises/'+kind+'.json').exercises.map(e=>{
 const raw=require('./replays/'+kind+'.json').replays[e.id];return Array.isArray(raw)?{p:e,f:raw}:{p:{...e,steps:raw.steps},f:raw.frames};
}));
const empty={points:[],objects:[]};
function nativeBuild(p){return (p.id.startsWith('reg-')?Reg.build:B.build)(p,empty,1);}
const scalePoint=(p,v)=>V.transform(p.x,p.y,v);
function resolve(scene){
 const byP=new Map(scene.points.map(p=>[p.id,p])),byO=new Map(scene.objects.map(o=>[o.id,o]));
 function point(id,seen=new Set()){
  const p=byP.get(id);if(!p)return null;if(!p.dep)return p;if(seen.has(id))return null;seen.add(id);
  const d=p.dep,pp=i=>point(i,new Set(seen)),cc=i=>curve(i,new Set(seen));
  if(d.kind==='ratio'){const c=cc(d.edge);return c?.a&&c?.b?G.add(c.a,G.mul(G.sub(c.b,c.a),d.t)):null;}
  if(d.kind==='curveAngle'){const c=cc(d.edge);return c?.c?G.radial(c.c,c.r,c.type==='arc'?c.start+c.sweep*d.t:d.t):null;}
  if(d.kind==='foot'){const c=cc(d.edge),a=pp(d.from);return c?.a&&a?G.project(a,c.a,c.b):null;}
  if(d.kind==='distance'){const a=pp(d.from);return a&&G.radial(a,d.length,d.angle);}
  if(d.kind==='angle'){const v=pp(d.vertex),a=pp(d.arm);return v&&a&&G.radial(v,d.radius,Math.atan2(a.y-v.y,a.x-v.x)+d.angle);}
  if(d.kind==='intersection'){const a=cc(d.a),b=cc(d.b);return a&&b&&G.intersections(a,b)[d.branch||0];}
 }
 function curve(k,seen=new Set()){
  if(!k)return null;const [id,i]=k.split(':'),o=byO.get(id),pp=i=>point(i,new Set(seen));if(!o)return null;let a,b;
  if(o.type==='angle'){a=pp(o.vertex);b=pp(i==='arm'?o.arm:o.end);return a&&b?{type:'ray',a,b}:null;}
  if(o.type==='polygon'){if(i===undefined)return null;const ix=Number(i);a=pp(o.vertices[ix]);b=pp(o.vertices[(ix+1)%o.vertices.length]);return a&&b?{type:'segment',a,b}:null;}
  if(o.type==='arc'||o.type==='circle'){const c=pp(o.center),p=pp(o.through);return c&&p?{type:o.type,c,r:G.dist(c,p),start:o.startFromThrough?Math.atan2(p.y-c.y,p.x-c.x):o.start||0,sweep:o.sweep??G.TAU}:null;}
  if(o.type==='parallel'||o.type==='perp'){if(seen.has(id))return null;seen.add(id);const base=curve(o.base,new Set(seen));a=pp(o.through);if(!base?.a||!a)return null;const d=G.sub(base.b,base.a);b=G.add(a,o.type==='perp'?{x:-d.y,y:d.x}:d);return {type:'line',a,b};}
  a=pp(o.a);b=pp(o.b);return a&&b?{type:o.type,a,b}:null;
 }
 return point;
}
function verify(p,raw){
 const v=p.variantSpec,b=V.baked(raw,v),mapped=new Map(b.scene.points.map(q=>[q.id,q]));
 for(const old of raw.scene.points){
  const q=mapped.get(old.id);assert.ok(q,p.id+' '+old.id);assert.ok(G.dist(q,scalePoint(old,v))<1e-8,p.id);
  assert.equal(q.label,V.label(old.label,v),p.id);
 }
 assert.deepEqual(A.diff(A.at(b.construction,b.construction.steps.length),b.scene),{p:[],o:[],r:[]},p.id);
 // Exact replay serialization including grouped transformations and dependencies.
 const decoded=A.expand(A.compact({...b.scene,construction:b.construction},{x:0,y:0,scale:42})).state;
 assert.deepEqual(A.diff(decoded,b.scene),{p:[],o:[],r:[]},p.id);
 let count=0,current=decoded.construction.base;
 for(const s of decoded.construction.steps)for(const patch of A.microPatches(s)){
  current=A.apply(A.scene(current),patch);
  const ids=new Set([...current.points,...current.objects].map(q=>q.id));
  for(const q of patch.p){for(const id of [q.dep?.a,q.dep?.b,q.dep?.edge,q.dep?.from,q.dep?.vertex,q.dep?.arm].filter(Boolean))assert.ok(ids.has(id.split(':')[0]),p.id+' '+q.id+' '+id);}
  for(const o of patch.o)for(const id of [o.a,o.b,o.center,o.through,o.base,o.vertex,o.arm,o.end,...o.refs??[]].filter(Boolean))assert.ok(ids.has(id.split(':')[0]),p.id+' '+o.id+' '+id);
 }
 const point=resolve(decoded);
 for(const q of decoded.points.filter(x=>x.dep)){const actual=point(q.id);assert.ok(actual&&G.dist(actual,q)<.02,p.id+' '+q.label+' '+q.dep.kind+' mismatch');count++;}
 return count;
}
test('every native and atlas recipe has deterministic valid analogous variants, preserving the real construction and serialization',()=>{
 let checked=0,dependent=0,rotated=0;
 for(const seed of [1,2,314159,...Array.from({length:24},(_,i)=>1000001+i),2000001,2000003,2000012,2999999]){
  for(const original of native){
   const p=V.prepare(original,seed,B),again=V.prepare(original,seed,B);assert.deepEqual(p,again,original.id);
   assert.equal(p.variantSeed,seed);assert.equal(p.id,original.id);assert.ok(p.prompt);
   const b=nativeBuild(p);dependent+=verify(p,F.addStep(p,b));checked++;
   if(p.variantSpec.rotation)rotated++;
   const sketch=V.sketch(p.sketch,p.variantSpec);for(const q of sketch.points)assert.ok(Number.isFinite(q[1])&&Number.isFinite(q[2]),p.id);
  }
  for(const {p:original,f} of atlas){
   const p=V.prepare(original,seed,B);
   const raw=R.nameWorksheetPoints(p,R.build(p,f,empty,A.diff,1,A.angleObject),G.midpointLabel);
   const sketch=V.sketch(R.bindWorksheetSketch(p,raw),p.variantSpec),expected=new Set(raw.scene.points.map(q=>V.label(q.label,p.variantSpec)));
   for(const binding of sketch.pointBindings.filter(b=>!b.schematicOnly&&b.role!=='midpoint'))assert.ok(expected.has(binding.label),p.id+' '+binding.label);
   dependent+=verify(p,raw);checked++;
  }
 }
 assert.ok(checked>=730,checked);assert.ok(dependent>3000,dependent);assert.ok(rotated>100,rotated);
});
test('all transformation given-angle tasks use exact degree values and one chronological construction step',()=>{
 for(const family of families){
  const original=B.symmetryCatalogue(family).find(p=>p.key==='angle'),p=V.prepare(original,1,B),b=V.baked(nativeBuild(p),p.variantSpec);
  assert.match(original.prompt,/60°/);assert.match(p.prompt,/49°/);
  const given=b.construction.steps.find(s=>s.patch.o.some(o=>o.type==='angle'&&o.circleSketchRole==='given'));
  assert.ok(given,family);assert.match(given.text,/^∡[A-Z]+; \|∡[A-Z]+\| = 49°$/);
  const i=b.construction.steps.indexOf(given),before=A.at(b.construction,i),after=A.at(b.construction,i+1),items=D.plan(before,after);
  assert.deepEqual(items.map(x=>x.type),['ray','protractorMark','ray','angleMark']);
  const o=given.patch.o[0],point=id=>after.points.find(q=>q.id===id);
  assert.ok(Math.abs(A.angle(point(o.arm),point(o.vertex),point(o.end))*180/Math.PI-49)<1e-6);
  assert.ok(p.sketch.angles.some(a=>a[3]===49&&a[4]===true),family);
 }
 const p=V.prepare(B.symmetryCatalogue('rot').find(p=>p.key==='point-measured'),1,B);
 assert.match(p.prompt,/49°/);assert.ok(nativeBuild(p).construction.steps.some(s=>s.text.includes('49°')));
});
test('notation renames only geometric tokens, dimensional quantities and associated side indices',()=>{
 const v=V.spec({id:'tri-sss',prompt:'trojúhelník'},1);
 const [a,b,c]=['A','B','C'].map(x=>V.label(x,v));
 assert.notEqual(a,'A');assert.equal(V.label('H',v),'H');assert.equal(V.label('S_{V}',v),'S_{V}');
 const mid=G.midpointLabel(a,b);
 assert.equal(V.text('S_{AB}; |S_{AB}C| = 3,3 cm',v),mid+'; |'+mid+c+'| = 3,96 cm');
 assert.equal(V.text('p; p ∥ AB; |ABp| = 2 cm',v),'p; p ∥ '+a+b+'; |'+a+b+'p| = 2,4 cm');
 assert.equal(V.text('Strany <i>a</i>, <i>b</i> a <i>c</i> měří 6, 5 a 4,5 cm.',v),'Strany <i>'+a.toLowerCase()+'</i>, <i>'+b.toLowerCase()+'</i> a <i>'+c.toLowerCase()+'</i> měří 7,2, 6 a 5,4 cm.');
 assert.equal(V.text('R(S; 60°): A → A′',v),'R(S; 60°): '+a+' → '+a+'′');
 assert.equal(V.text('o_a; v_a ⟂ BC',v),'o_'+a.toLowerCase()+'; v_'+a.toLowerCase()+' ⟂ '+b+c);
});
test('default example remains unchanged; random generator excludes current and last effective variant',()=>{
 const p=B.catalogue.find(p=>p.key==='angle-bisector');assert.equal(V.prepare(p,0,B),p);
 assert.equal(V.seedOf('0'),0);assert.equal(V.seedOf('1e3'),0);assert.equal(V.seedOf('314159'),314159);
 const a=V.nextSeed(0,0,()=>0),b=V.nextSeed(0,a,()=>0),c=V.nextSeed(b,a,()=>0);
 assert.equal(new Set([a,b,c].map(n=>(n-1)%140)).size,3);
 assert.notEqual(V.prepare(p,1,B).prompt,p.prompt);assert.ok(a>1000000&&b>1000000&&c>1000000);
});
test('generated angles span acute and obtuse, with mirrored arm order and exact replay',()=>{
 for(const family of families){
  const original=B.symmetryCatalogue(family).find(p=>p.key==='angle'),values=new Set(),turns=new Set();
  for(let seed=1;seed<=12;seed++){
   const p=V.prepare(original,1000000+seed,B),b=V.baked(nativeBuild(p),p.variantSpec),given=b.construction.steps.find(s=>s.patch.o.some(o=>o.type==='angle'&&o.circleSketchRole==='given'));
   const o=given.patch.o.find(o=>o.type==='angle'),value=p.givenAngle;values.add(value);turns.add(Math.sign(o.angle));
   assert.ok(p.prompt.includes(value+'°'));assert.match(given.text,new RegExp('= '+value+'°$'));
   const after=A.at(b.construction,b.construction.steps.indexOf(given)+1),point=id=>after.points.find(q=>q.id===id);
   assert.ok(Math.abs(A.angle(point(o.arm),point(o.vertex),point(o.end))*180/Math.PI-value)<1e-6,family+' '+seed);
   const v=G.sub(point(o.arm),point(o.vertex)),w=G.sub(point(o.end),point(o.vertex));
   assert.ok(Math.abs(G.angleDelta(o.angle,Math.atan2(G.cross(v,w),G.dot(v,w))))<1e-7);
   assert.ok(p.sketch.angles.some(a=>a[3]===value&&a[4]===true));
   const before=A.at(b.construction,b.construction.steps.indexOf(given)),items=D.plan(before,after);
   assert.deepEqual(items.map(x=>x.type),['ray','protractorMark','ray','angleMark']);
   assert.ok(Math.abs(items[1].sweep-o.angle)<1e-7);
  }
  assert.ok([...values].some(n=>n<90)&&[...values].some(n=>n>90),family);
  if(family!=='rot')assert.equal(turns.size,2,family);
 }
});
test('river variants exchange the banks, vary positions independently and preserve shortest bridge',()=>{
 const original=B.symmetryCatalogue('pos').find(p=>p.key==='shortest-bridge'),sides=new Set(),directions=new Set(),shapes=new Set();
 for(let seed=1;seed<=24;seed++){
  const p=V.prepare(original,1000000+seed,B),b=V.baked(nativeBuild(p),p.variantSpec),pt=resolve(b.scene),point=label=>b.scene.points.find(q=>q.label===V.label(label,p.variantSpec));
  const A0=point('A'),B0=point('B'),X=point('X'),Y=point('Y'),P=point('P'),Q=point('Q');
  assert.ok([A0,B0,X,Y,P,Q].every(Boolean));
  const d=G.sub(Q,P),u={x:-d.y,y:d.x};
  assert.ok(Math.abs(G.dot(G.sub(Y,X),u))<1e-7);
  assert.ok(G.dist(G.sub(Y,X),d)<1e-7);
  assert.ok(G.dot(G.sub(A0,P),d)<0&&G.dot(G.sub(B0,Q),d)>0);
  assert.ok(Math.abs(G.cross(G.sub(X,A0),G.sub(G.sub(B0,d),A0)))<1e-7);
  assert.ok(G.dist(X,pt(X.id))<1e-7&&G.dist(Y,pt(Y.id))<1e-7);
  sides.add(Math.sign(d.y));directions.add(Math.sign(B0.x-A0.x));
  shapes.add([G.dist(A0,X),G.dist(B0,Y)].map(n=>(n/p.variantSpec.scale).toFixed(4)).join(','));
 }
 assert.equal(sides.size,2);assert.equal(directions.size,2);assert.ok(shapes.size>=5);
});

test('new polygon variants rebuild exact native constructions for all seven shape families and different aspect ratios',()=>{
 const chapters=native.filter(p=>/^(axis|cen|pos|rot|hom)-(triangle|quadrilateral|triangle-target)$|^bas-(altitude|median|midline|incircle|circumcircle(?:-right|-obtuse)?)$/.test(p.id));
 assert.equal(chapters.length,18);
 const near=(a,b,tol=1e-7)=>Math.abs(a-b)<tol;
 const classify=(name,pts,id)=>{
  const edges=pts.map((p,i)=>G.sub(pts[(i+1)%pts.length],p)),lengths=edges.map(G.len);
  if(pts.length===3){
   if(name.includes('pravoúhlý'))assert.equal(A.triangleType(pts),'right',id);
   else if(name.includes('tupoúhlý'))assert.equal(A.triangleType(pts),'obtuse',id);
   else assert.equal(A.triangleType(pts),'acute',id);
   if(name.includes('rovnoramenný'))assert.ok(lengths.some((d,i)=>lengths.some((x,j)=>i!==j&&near(d,x))),id);
   if(name==='rovnostranný')assert.ok(lengths.every(d=>near(d,lengths[0])),id);
   if(!/rovnostranný|rovnoramenný/.test(name))assert.equal(new Set(lengths.map(x=>x.toFixed(7))).size,3,id);
  }else{
   assert.ok(edges.every((u,i)=>G.cross(u,edges[(i+1)%4])>1e-7),id+' convex');
   const parallel=(i,j)=>near(G.cross(edges[i],edges[j]),0),right=edges.every((e,i)=>near(G.dot(e,edges[(i+1)%4]),0));
   if(['čtverec','obdélník'].includes(name))assert.ok(right,id);
   if(['čtverec','kosočtverec'].includes(name))assert.ok(lengths.every(d=>near(d,lengths[0])),id);
   if(['kosodélník','kosočtverec','čtverec','obdélník'].includes(name))assert.ok(parallel(0,2)&&parallel(1,3),id);
   if(name==='lichoběžník')assert.ok(parallel(0,2)&&!parallel(1,3),id);
   if(name==='deltoid')assert.ok(near(lengths[0],lengths[3])&&near(lengths[1],lengths[2]),id);
  }
 };
 for(const original of chapters){
  const names=new Set(),ratios=new Set();
  for(let i=1;i<=21;i++){
   const p=V.prepare(original,2000000+i,B),raw=nativeBuild(p),b=F.addStep(p,raw),id=p.id+' '+i;
   assert.deepEqual(p,V.prepare(original,2000000+i,B),id);assert.ok(p.shapeType,id);names.add(p.shapeType);
   const find=label=>raw.scene.points.find(q=>q.label===label),quad=p.key==='quadrilateral',letters=quad?'ABCD':'ABC';
   const pts=[...letters].map(find);assert.ok(pts.every(Boolean),id);classify(p.shapeType,pts,id);
   const getSketch=name=>p.sketch.points.find(q=>q[3]===name||q[3].startsWith(name+' = '));
   const sketch=[...letters].map(getSketch).map(q=>({x:q[1],y:q[2]}));
   const factor=G.dist(sketch[0],sketch[1])/G.dist(pts[0],pts[1]);
   for(let j=0;j<pts.length;j++)for(let k=j+1;k<pts.length;k++)assert.ok(near(G.dist(sketch[j],sketch[k]),G.dist(pts[j],pts[k])*factor),id+' sketch');
   ratios.add((G.dist(pts[0],pts[2])/G.dist(pts[0],pts[1])).toFixed(6));
   if(p.polygonPoints){
    const image=[...letters].map(n=>find(n+'′')||(p.id==='axis-quadrilateral'&&n==='B'?find('B'):p.id==='hom-triangle'&&n==='C'?find('C'):p.id==='pos-triangle-target'&&n==='C'?find('D'):null));
    assert.ok(image.every(Boolean),id+' image');
    const scale=p.id==='hom-triangle'?.5:p.id==='hom-quadrilateral'?1.5:1;
    for(let j=0;j<pts.length;j++)for(let k=j+1;k<pts.length;k++)assert.ok(near(G.dist(image[j],image[k]),G.dist(pts[j],pts[k])*scale),id+' image congruence');
   }
   if(p.key==='altitude'){
    const h=find('H')||raw.scene.points.find(q=>q.aliases?.includes('H'));
    const fa=find('A_0')||raw.scene.points.find(q=>q.aliases?.includes('A_0')),fb=find('B_0');
    assert.ok(h&&fa&&fb,id);assert.ok(G.near(fa,G.project(find('A'),find('B'),find('C')),1e-7),id);assert.ok(G.near(fb,G.project(find('B'),find('A'),find('C')),1e-7),id);
    assert.ok(near(G.dot(G.sub(h,find('A')),G.sub(find('C'),find('B'))),0),id);
    assert.ok(near(G.dot(G.sub(h,find('B')),G.sub(find('C'),find('A'))),0),id);
   }
   verify(p,b);
  }
  assert.ok(names.size>1&&ratios.size>1,original.id);
  for(const seed of [0,1,1000003]){const p=V.prepare(original,seed,B);assert.ok(!p.polygonPoints&&!p.triangleCoords,original.id+' old seed');}
 }
 const a=V.nextSeed(0,0,()=>0),b=V.nextSeed(a,0,()=>0),c=V.nextSeed(b,a,()=>0);assert.ok(a>2000000&&b>2000000&&c>2000000);assert.equal(new Set([a,b,c].map(n=>(n%1000000-1)%7)).size,3);
});
