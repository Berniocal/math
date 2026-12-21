const assert=require('node:assert/strict'),{test}=require('node:test');
const D=require('./replay-demo.js'),A=require('./advanced.js'),R=require('./exercise-results.js');
const B=require('./basic-exercises.js'),P=require('./regular-exercises.js');
const solve=p=>(p.id.startsWith('bas-')?B:P).build(p,{points:[],objects:[]},1);
test('each basic and regular worksheet has one reversible highlight step with no new geometry',()=>{
 for(const p of [...B.catalogue,...P.catalogue,...B.vary({},()=>.85).filter(p=>p.ratio)]){
  const before=solve(p),result=R.addStep(p,before);
  assert.equal(result.construction.steps.length,before.construction.steps.length+1,p.id);
  const last=result.construction.steps.at(-1),id=new Set([...before.scene.points,...before.scene.objects].map(o=>o.id));
  assert.equal(last.text,'Zvýraznění výsledku');
  assert.ok(last.patch.p.length+last.patch.o.length>0,p.id);
  assert.ok([...last.patch.p,...last.patch.o].every(o=>!o.helper&&!o.sketch&&id.has(o.id)),p.id);
  assert.deepEqual(A.at(result.construction,before.construction.steps.length),before.scene,p.id);
  assert.deepEqual(A.at(result.construction,result.construction.steps.length),result.scene,p.id);
  assert.deepEqual(D.plan(before.scene,result.scene).map(x=>x.type),['result'],p.id);
 }
});
test('select only requested answers, including separate loci and excluded endpoints',()=>{
 const targets=id=>{
  const p=B.find('bas-'+id),s=solve(p).scene,r=R.selection(p,s);
  return [s.objects.filter(o=>r.objectIds.has(o.id)).map(o=>o.label||o.type),
   s.points.filter(p=>r.pointRoles.has(p.id)).map(p=>[p.label,r.pointRoles.get(p.id)])];
 };
 assert.deepEqual(targets('angle-135'),[['angle'],[]]);
 assert.deepEqual(targets('midpoint'),[['o'],[['S_{AB}','point']]]);
 assert.deepEqual(targets('locus-circle-both'),[['k_1','k_2'],[]]);
 assert.deepEqual(targets('locus-two-centers'),[[],[['X_1','point'],['X_2','point']]]);
 assert.deepEqual(targets('locus-thales'),[['k'],[['A','excluded'],['B','excluded']]]);
 assert.deepEqual(targets('locus-fixed-radius-centers'),[[],[['S_1','point'],['S_2','point']]]);
 const scene={points:[],objects:[{id:'o1',sideOutline:['A','B','C']},{id:'o2'},{id:'o3',sideOutline:['A','B','D']},{id:'o4',sideOutline:['A','B','D'],hidden:true}]};
 for(const id of ['tri-sss','quad-example'])assert.deepEqual([...R.selection({id},scene).objectIds],['o1','o3']);
});
