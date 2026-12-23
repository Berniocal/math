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
     const future=c.steps.slice(i).flatMap(s=>s.patch.o).find(o=>o.type==='ray'&&o.a===guide.vertex&&o.b===t.id||o.type==='angle'&&o.vertex===guide.vertex&&o.end===t.id);
     assert.ok(future,p.id+' missing measured ray');
    }count++;
   }
   old=next;
  }
 }
 assert.equal(count,14);
});
