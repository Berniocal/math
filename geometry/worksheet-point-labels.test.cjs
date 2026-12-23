const {test}=require('node:test');
const assert=require('node:assert/strict');
const G=require('./core'),A=require('./advanced'),R=require('./exercise-replay'),B=require('./basic-exercises'),Reg=require('./regular-exercises');
const fixtures=['tri','quad'].map(k=>[require('./exercises/'+k+'.json'),require('./replays/'+k+'.json')]);
const near=(x,y)=>G.dist(x,y)<.005;
test('all atlas sketches bind actual geometric roles and retain the same names at every replay step',()=>{
 let count=0,schematic=0;
 for(const [cat,library] of fixtures)for(const e of cat.exercises){
  const raw=library.replays[e.id],p=Array.isArray(raw)?e:{...e,steps:raw.steps},f=Array.isArray(raw)?raw:raw.frames;
  const r=R.nameWorksheetPoints(p,R.build(p,f,{points:[],objects:[]},A.diff,1,A.angleObject),G.midpointLabel);
  const s=R.bindWorksheetSketch(p,r),named=new Map(r.scene.points.filter(q=>q.label).map(q=>[q.id,q]));
  const labels=s.points.map(q=>q[3]).filter(Boolean);assert.equal(new Set(labels).size,labels.length,p.id);
  for(const w of s.pointBindings){
   if(w.role==='vertex'){assert.ok(named.has(w.pointId),p.id);continue;}
   const m=w.semantic,ends=m?.endIds?.map(id=>named.get(id));
   let target=null;
   if(w.role==='midpoint')target=G.mul(G.add(...ends),.5);
   if(w.role==='altitude-foot')target=G.project(named.get(m.vertexId),...ends);
   if(w.schematicOnly){
    schematic++;if(target)assert.ok(!r.scene.points.some(q=>near(q,target)),p.id+' '+w.label);continue;
   }
   const actual=named.get(w.pointId);assert.ok(actual,p.id+' '+w.label);
   assert.ok(actual.label===w.label||actual.aliases?.includes(w.label),p.id+' '+w.label);
   if(target)assert.ok(near(target,actual),p.id+' '+w.label);
   if(w.role==='circle-center'){
    const vs=m.vertexIds.map(id=>named.get(id));
    const radii=m.incircle?vs.map((v,i)=>G.dist(actual,G.project(actual,v,vs[(i+1)%vs.length]))):vs.map(v=>G.dist(actual,v));
    assert.ok(Math.max(...radii)-Math.min(...radii)<.005,p.id+' '+w.label);
   }
  }
  for(const step of r.construction.steps)for(const q of step.patch.p)if(named.has(q.id))assert.equal(q.label,named.get(q.id).label,p.id);
  assert.deepEqual(A.diff(A.at(r.construction,r.construction.steps.length),r.scene),{p:[],o:[],r:[]},p.id);
  if(/^tri-b-(alpha-va|beta-va|va-t[abc])$/.test(p.id)){assert.ok([...named.values()].some(q=>q.label==='A_0'),p.id);assert.ok(![...named.values()].some(q=>q.label==='H'),p.id);}
  if(p.id==='tri-bc-ta'){const m=[...named.values()].find(x=>x.label==='S_{AD}');assert.ok(m.aliases.includes('S_{BC}'));assert.ok(s.points.some(q=>q[3]==='S_{BC}'));
   const step=r.construction.steps.find(s=>s.patch.p.some(q=>q.aliases?.includes('S_{BC}')));
   assert.ok(step.patch.p.some(q=>q.label==='C'));}
  count++;
 }
 assert.equal(count,71);assert.ok(schematic>0);
});
test('all native chapters ignore sketch points when constructing real points with the same names',()=>{
 const rows=[...B.catalogue,...B.circleCatalogue(false),...B.circleCatalogue(true),...['axis','cen','pos','rot','hom'].flatMap(B.symmetryCatalogue),...Reg.catalogue];
 let count=0;
 for(const p of rows){
  const build=p.id.startsWith('reg-')?Reg.build:B.build;
  const empty=build(p,{points:[],objects:[]},1);
  const points=p.sketch.points.filter(q=>q[3]).map((q,i)=>({id:'p'+(i+1),x:90+q[1]*9,y:70+q[2]*8,label:q[3],sketch:true,exerciseSketch:true}));
  const full=build(p,{points,objects:[]},points.length+1),sketchIDs=new Set(points.map(q=>q.id));
  const names=r=>r.scene.points.filter(q=>q.label&&!q.sketch&&!q.sketchAuto).map(q=>({label:q.label,x:q.x,y:q.y})).sort((a,b)=>a.label.localeCompare(b.label));
  assert.deepEqual(names(full),names(empty),p.id);
  for(const s of full.construction.steps){
   for(const q of s.patch.p)for(const ref of Object.values(q.dep||{}))assert.ok(!sketchIDs.has(ref),p.id+' point ref '+ref);
   for(const o of s.patch.o)for(const ref of [o.a,o.b,o.center,o.through,o.base,o.vertex,o.arm,o.end])assert.ok(!sketchIDs.has(ref),p.id+' object ref '+ref);
  }
  count++;
 }
 assert.ok(count>=150,count);
});
