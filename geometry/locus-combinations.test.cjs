const assert=require('node:assert/strict'),{test}=require('node:test');
const B=require('./basic-exercises'),L=require('./locus-combinations'),R=require('./exercise-results');
const solve=p=>B.build(p,{points:[],objects:[]},1);
const eps=1e-7;
const distance=(s,p)=>s.type==='point'?Math.hypot(s.c.x-p.x,s.c.y-p.y):
 s.type==='line'?Math.abs((s.vertical?p.x:p.y)-s.s):Math.abs(Math.hypot(s.c.x-p.x,s.c.y-p.y)-s.r);
const counts=[0,3,2,2,1,2,2,2,2,4,4,8,4,2,2,4,1,2,2,3,1,2,1,1,1,2];
test('classification separates the worksheet chapters without changing legacy URLs',()=>{
 const rows=B.catalogue.filter(p=>p.locusGroup!==undefined);
 assert.ok(rows.every(p=>B.find(p.id)===p&&p.key.startsWith('locus-')));
 assert.deepEqual([...new Set(rows.map(p=>p.locusGroup))].sort(),[0,1,2,3,4,5]);
 for(let group=1;group<=4;group++){
  assert.deepEqual([...new Set(rows.filter(p=>p.locusGroup===group).map(p=>p.distanceMode))].sort(),[0,1]);
 }
 assert.equal(B.find('bas-locus-two-line-distances').locusGroup,0);
 assert.equal(B.find('bas-locus-tangent-centers').distanceMode,1);
});
test('new problems retain all solutions, and highlight only matching loci or centers',()=>{
 const actual=[];
 for(const p of B.catalogue.filter(p=>L.cases[p.key])){
  const specs=L.cases[p.key][2],{scene}=solve(p),{objectIds,pointRoles}=R.selection(p,scene);
  const hits=scene.points.filter(x=>pointRoles.has(x.id));
  actual.push(hits.length);
  assert.ok(objectIds.size+hits.length>0,p.id);
  for(const x of hits)for(const s of specs)assert.ok(Math.abs(distance(s,x)-s.d)<eps,p.id+' '+s.name);
  assert.equal(p.prompt.includes('množinu všech středů kružnic'),p.distanceMode===1,p.id);
  if(p.distanceMode===1)assert.ok(hits.every(x=>x.label.startsWith('S_')));
  if(objectIds.size){
   assert.equal(p.key,'locus-parallel-distances');
   const line=scene.objects.find(o=>objectIds.has(o.id)),through=scene.points.find(x=>x.id===line.through);
   for(const s of specs)for(const x of [-10,0,10])assert.ok(Math.abs(distance(s,{x,y:through.y})-s.d)<eps);
  }
  assert.ok(p.sketch.points.some(x=>x[0]==='X')||p.sketch.edges.some(x=>!x[2]));
 }
 assert.deepEqual(actual,counts);
});
