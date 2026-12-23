const {test}=require('node:test');
const assert=require('node:assert/strict');
const G=require('./core'),A=require('./advanced'),R=require('./exercise-replay'),B=require('./basic-exercises'),D=require('./replay-demo'),Reg=require('./regular-exercises');
const ink=(o)=>o.type==='ray'||o.type==='line'||o.type==='segment';
const heading=(c,a)=>Math.atan2(a.y-c.y,a.x-c.x);
const near=(x,y)=>G.dist(x,y)<1e-5;
test('all atlas construction angles measure from the earlier arm, then draw toward the new point',()=>{
 let measured=0,flipped=0,compass=0;
 for(const kind of ['tri','quad'])for(const e of require('./exercises/'+kind+'.json').exercises){
  const raw=require('./replays/'+kind+'.json').replays[e.id],p=Array.isArray(raw)?e:{...e,steps:raw.steps},f=Array.isArray(raw)?raw:raw.frames;
  const r=R.build(p,f,{points:[],objects:[]},A.diff,1,A.angleObject);let old=r.construction.base;
  for(const s of r.construction.steps){
   const next=A.apply(A.scene(old),s.patch),items=D.plan(old,next);
   for(const o of s.patch.o.filter(x=>x.type==='angle'&&!old.objects.some(q=>q.id===x.id))){
    const known=id=>old.points.some(x=>x.id===id&&x.label&&!x.helper);
    const reverse=!known(o.arm)&&known(o.end);
    const c=next.points.find(x=>x.id===o.vertex),arm=next.points.find(x=>x.id===(reverse?o.end:o.arm)),end=next.points.find(x=>x.id===(reverse?o.arm:o.end));
    const i=items.findIndex(x=>x.type==='protractorMark'&&near(x.c,c)&&near(x.arm,arm));
    if(o.compassConstructed){compass++;assert.equal(i,-1,e.id);continue;}
    measured++;if(reverse)flipped++;
    assert.ok(known(arm.id)&&!known(end.id),e.id);
    assert.ok(i>=0,e.id);
    assert.equal(items[i].markedPoint,end.id,e.id);
    assert.ok(Math.abs(G.angleDelta(heading(c,end),heading(c,arm)+items[i].sweep))<1e-6,e.id);
    assert.ok(items.slice(i+1).some(x=>ink(x)&&Math.abs(G.angleDelta(heading(x.a,x.b),heading(c,end)))<1e-5),e.id);
   }
   old=next;
  }
 }
 assert.equal(flipped,4);assert.equal(compass,1);assert.equal(measured,47);
});
test('all explicit native angle guides measure before the new point exists, connect the actual endpoint, and survive sharing',()=>{
 const rows=[...B.catalogue,...B.circleCatalogue(false),...B.circleCatalogue(true),...['axis','cen','pos','rot','hom'].flatMap(B.symmetryCatalogue),...Reg.catalogue];
 let count=0;
 for(const p of rows){
  const r=(p.id.startsWith('reg-')?Reg.build:B.build)(p,{points:[],objects:[]},1);
  const c=A.expand(A.compact({...r.scene,construction:r.construction},{x:0,y:0,scale:42})).state.construction;let old=c.base;
  for(const [i,s] of c.steps.entries())for(const patch of A.microPatches(s)){
   const next=A.apply(A.scene(old),patch),items=D.plan(old,next);
   for(const g of next.points.filter(x=>x.protractorGuide&&!old.points.some(q=>q.id===x.id))){
    const guide=g.protractorGuide,known=old.points.some(x=>x.id===guide.untilPoint),isMeasurement=p.id==='rot-find-angle';
    assert.equal(known,isMeasurement,p.id);
    assert.equal(items.filter(x=>x.type==='protractorMark').length,1,p.id);
    const item=items.find(x=>x.type==='protractorMark');
    assert.equal(item.markedPoint,guide.untilPoint,p.id);assert.ok(guide.untilPoint,p.id);
    if(!isMeasurement){
     const t=r.scene.points.find(x=>x.id===guide.untilPoint);assert.ok(near(t,g),p.id);
     const future=c.steps.slice(i).flatMap(s=>s.patch.o).find(o=>['ray','line'].includes(o.type)&&o.a===guide.vertex&&o.b===t.id||o.type==='angle'&&o.vertex===guide.vertex&&o.end===t.id);
     assert.ok(future,p.id+' missing measured ray');
    }count++;
   }
   old=next;
  }
 }
 assert.equal(count,56);
});


test('all 250 exercises use the protractor for numerical angle directions and preserve compass-only exercises',()=>{
 const rows=[...B.catalogue,...B.circleCatalogue(false),...B.circleCatalogue(true),...['axis','cen','pos','rot','hom'].flatMap(B.symmetryCatalogue),...Reg.catalogue];
 const expected={
  'bas-angle-bisector':[-68],'bas-locus-two-line-distances':[-75],'bas-locus-challenge-corner':[-90],
  'circ-central-inscribed':[-100],'circ-inscribed-central':[-40],'circ-tangent-chord-angle':[-120],
  'circ-tangent-angle':[40,-40],'circ-chord-acute':[55],'circ-chord-obtuse':[120],
  'axis-angle':[-60],'axis-line-circle':[-45],'axis-triangle-sum':[-30],'axis-triangle-perimeter':[-35,30],
  'cen-angle':[60],'pos-angle':[-60],'pos-equilateral-height':[-30,-30],
  'rot-point':[-60],'rot-point-negative':[90],'rot-point-measured':[-35],'rot-segment':[-90,-90],
  'rot-line':[-60,-60],'rot-ray':[60,60],'rot-angle':[60,-90,-90,-90],'rot-triangle':[-60,-60,-60],
  'rot-quadrilateral':[90,90,90,90],'rot-circle':[-60],'rot-find-angle':[60],
  'rot-complete-square':[-90,-90,-90],'rot-endpoints-two-lines':[-60,-60,60],
  'rot-equilateral-lines':[-60,-60,60,60,60,-60],'rot-square-lines':[-90,-90,90],
  'rot-equilateral-circles':[-60,60,60],'hom-angle':[60],'hom-triangle-height':[-60]
 };
 let nativeMarks=0,atlasMarks=0;
 const measure=(r,p)=>{
  let old=r.construction.base,marks=[];
  for(const s of r.construction.steps)for(const patch of A.microPatches(s)){
   const next=A.apply(A.scene(old),patch),items=D.plan(old,next);
   for(const g of next.points.filter(x=>x.protractorGuide&&!old.points.some(q=>q.id===x.id))){
    const {vertex,arm}=g.protractorGuide;
    assert.ok(old.points.some(q=>q.id===vertex)&&old.points.some(q=>q.id===arm),p.id+' unknown starting point');
    const a=old.points.find(q=>q.id===arm),v=old.points.find(q=>q.id===vertex);
    // The actual starting arm has already been drawn, not merely calculated.
    const get=id=>old.points.find(q=>q.id===id);
    function edge(key){
     const [id,index]=key.split(':'),o=old.objects.find(o=>o.id===id);if(!o)return null;
     if(o.type==='angle')return [get(o.vertex),get(index==='arm'?o.arm:o.end)];
     if(['ray','line','segment'].includes(o.type))return [get(o.a),get(o.b)];
     if(['perp','parallel'].includes(o.type)){
      const base=edge(o.base),p=get(o.through);if(!base?.every(Boolean)||!p)return null;
      const d=G.sub(base[1],base[0]);return [p,G.add(p,o.type==='perp'?{x:-d.y,y:d.x}:d)];
     }return null;
    }
    const edges=old.objects.flatMap(o=>o.type==='angle'?[edge(o.id),edge(o.id+':arm')]:[edge(o.id)]).filter(Boolean);
    assert.ok(edges.some(([x,y])=>x&&y&&G.dist(x,y)>1e-8&&G.dist(v,G.project(v,x,y))<1e-6&&G.dist(a,G.project(a,x,y))<1e-6),p.id+' missing starting stroke');
   }
   marks.push(...items.filter(x=>x.type==='protractorMark').map(x=>Math.round(x.sweep*180/Math.PI)));
   old=next;
  }
  return marks;
 };
 for(const p of rows){const r=(p.id.startsWith('reg-')?Reg.build:B.build)(p,{points:[],objects:[]},1),marks=measure(r,p);assert.deepEqual(marks,expected[p.id]||[],p.id);nativeMarks+=marks.length;}
 for(const kind of ['tri','quad'])for(const e of require('./exercises/'+kind+'.json').exercises){
  const raw=require('./replays/'+kind+'.json').replays[e.id],p=Array.isArray(raw)?e:{...e,steps:raw.steps},frames=Array.isArray(raw)?raw:raw.frames;
  const marks=measure(R.build(p,frames,{points:[],objects:[]},A.diff,1,A.angleObject),p);atlasMarks+=marks.length;
  if(p.prompt.includes('°')&&!['quad-quad-rightv'].includes(p.id))assert.ok(marks.length,p.id);
 }
 assert.equal(rows.length+require("./exercises/tri.json").exercises.length+require("./exercises/quad.json").exercises.length,250);assert.equal(nativeMarks,61);assert.equal(atlasMarks,47);
 // The angle bisector has exactly one measurement of the initial input;
 // construct the actual axis by compass. The locus of a right angle uses Thales.
 assert.equal(expected['bas-angle-bisector'].length,1);assert.equal(expected['bas-locus-thales'],undefined);
});
