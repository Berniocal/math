const {test}=require('node:test'),assert=require('node:assert/strict'),B=require('./basic-exercises'),A=require('./advanced'),G=require('./exercise-givens'),C=require('./exercise-transform-steps'),V=require('./exercise-variants'),R=require('./exercise-results');
test('all transform chapter replays preserve every ordered physical patch, both givens modes and shared details',()=>{
 for(const seed of [0,3000004])for(const p of ['axis','cen','pos','rot','hom'].flatMap(B.symmetryCatalogue)){
  const q=V.prepare(p,seed,B),b=V.baked(R.addStep(q,B.build(q,{points:[],objects:[]},1)),q.variantSpec);
  for(const raw of [b,G.split(q,b)]){
   const v=C.collapse(q,raw);let state=A.scene(v.construction.base);
   const expanded=v.construction.steps.flatMap(A.microPatches);
   for(const patch of expanded)A.apply(state,patch);
   assert.deepEqual(A.diff(state,raw.scene),{p:[],o:[],r:[]},p.id);
   assert.deepEqual(A.expand(A.compact({...v.scene,construction:v.construction},{})).state.construction.steps,v.construction.steps,p.id);
   assert.ok(v.construction.steps.length<=raw.construction.steps.length,p.id);
  }
 }
});
test('translation of a circle uses two given steps, one short image of centre, then circle',()=>{
 const p=B.find('pos-circle'),b=C.collapse(p,B.build(p,{points:[],objects:[]},1));
 assert.equal(b.construction.steps.length,4);const s=b.construction.steps[2];assert.equal(s.text,'S′; T(PQ): S → S′');assert.equal(s.microsteps.length,3);assert.equal(s.microtexts.length,3);assert.match(s.microtexts[1],/l_1/);
});
