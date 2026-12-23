/* Only explicitly given geometry belongs to the initial worksheet.
   Counts refer to native symbolic steps (not animation microsteps). */
((root,factory)=>{const cjs=typeof module==='object'&&module.exports;const api=factory(cjs?require('./advanced'):root.GeometryAdvanced);if(cjs)module.exports=api;else root.GeometryExerciseGivens=api;})(globalThis,A=>{
 'use strict';
 const counts={
 'bas-midpoint':1,'bas-angle-bisector':3,'bas-altitude':4,'bas-median':4,'bas-midline':4,'bas-incircle':4,'bas-circumcircle':4,'bas-circumcircle-right':5,'bas-circumcircle-obtuse':4,'bas-ratio':1,'bas-extend':1,'bas-shorten':1,
 'bas-locus-point':1,'bas-locus-two-points':1,'bas-locus-line':1,'bas-locus-circle-both':1,'bas-locus-circle-limit':1,'bas-locus-circle-outer':1,'bas-locus-parallel-lines':2,'bas-locus-crossing-lines':2,'bas-locus-two-centers':2,'bas-locus-line-and-point':2,'bas-locus-equidistant-and-line':1,'bas-locus-thales':1,'bas-locus-fixed-radius-centers':1,'bas-locus-two-line-distances':4,'bas-locus-tangent-centers':1,'bas-locus-parallel-distances':2,'bas-locus-two-circles':2,'bas-locus-two-circles-tangent':2,
 'bas-locus-point-line-tangent':2,'bas-locus-two-points-line-tangent':3,'bas-locus-two-points-line-distances':3,'bas-locus-parallel-point-tangent':3,'bas-locus-parallel-point-distances':3,'bas-locus-crossing-point-tangent':3,'bas-locus-crossing-point-distances':3,'bas-locus-line-circle-tangent':2,'bas-locus-line-circle-distances':2,'bas-locus-parallel-circle-tangent':3,'bas-locus-parallel-circle-distances':3,'bas-locus-crossing-circle-tangent':3,'bas-locus-crossing-circle-distances':3,'bas-locus-line-two-circles-tangent':3,'bas-locus-line-two-circles':3,'bas-locus-point-circle-tangent':2,'bas-locus-point-circle-distances':2,'bas-locus-two-points-circle-tangent':3,'bas-locus-two-points-circle-distances':3,'bas-locus-point-two-circles-tangent':3,'bas-locus-point-two-circles':3,'bas-locus-point-line-circle-tangent':3,'bas-locus-point-line-circle-distances':3,
 'bas-locus-challenge-tangents':2,'bas-locus-challenge-touchpoint':6,'bas-locus-challenge-corner':4,'bas-locus-challenge-right-triangle':1,
 'circ-central-inscribed':6,'circ-inscribed-central':1,'circ-tangent-chord-angle':1,'circ-tangent-at':1,'circ-tangent-from':2,'circ-tangent-parallel':2,'circ-tangent-perpendicular':2,'circ-tangent-angle':2,'circ-secant-parallel-length':2,'circ-secant-point-length':2,'circ-find-center':0,'circ-through-three':0,'circ-radius-through':1,'circ-radius-touch':2,'circ-radius-touch-inner':2,
 'axis-point':2,'axis-fixed-point':2,'axis-segment':2,'axis-line':3,'axis-fixed-lines':3,'axis-ray':2,'axis-angle':2,'axis-triangle':5,'axis-quadrilateral':7,'axis-circle':2,'axis-find-axis':1,'axis-complete':4,'axis-line-circle':5,'axis-shortest':3,'axis-triangle-sum':1,'axis-triangle-perimeter':0,
 'cen-point':2,'cen-fixed-point':1,'cen-segment':2,'cen-line':2,'cen-fixed-line':1,'cen-ray':2,'cen-angle':2,'cen-triangle':5,'cen-quadrilateral':7,'cen-circle':2,'cen-find-center':2,'cen-complete-parallelogram':2,'cen-endpoints-line-circle':4,'cen-endpoints-two-lines':3,'cen-parallelogram-circles':4,'cen-right-triangle-median':1,
 'pos-point':2,'pos-point-on-line':3,'pos-segment':2,'pos-line':2,'pos-fixed-line':2,'pos-ray':2,'pos-angle':2,'pos-triangle':5,'pos-quadrilateral':7,'pos-circle':2,'pos-find-shift':3,'pos-triangle-target':5,'pos-complete-parallelogram':3,'pos-endpoints-two-lines':3,'pos-endpoints-line-circle':3,'pos-chord':2,'pos-equilateral-height':3,'pos-shortest-bridge':9,
 'rot-point':2,'rot-point-negative':2,'rot-point-measured':2,'rot-fixed-point':1,'rot-segment':2,'rot-line':2,'rot-ray':2,'rot-angle':2,'rot-triangle':5,'rot-quadrilateral':7,'rot-circle':2,'rot-find-center':4,'rot-find-angle':3,'rot-complete-square':2,'rot-endpoints-two-lines':3,'rot-equilateral-lines':3,'rot-square-lines':3,'rot-equilateral-circles':3,
 'hom-point-enlarge':2,'hom-point-reduce':2,'hom-point-negative':2,'hom-point-preimage':2,'hom-fixed-point':1,'hom-segment':2,'hom-line':2,'hom-ray':2,'hom-angle':2,'hom-triangle':4,'hom-quadrilateral':7,'hom-circle':2,'hom-find-center':2,'hom-find-coefficient':2,'hom-circle-centers':3,'hom-endpoints-two-lines':3,'hom-triangle-height':0,'hom-inscribed-square':4,'hom-common-tangents':3
 };
 const pointsOnly=new Set(['bas-locus-two-points','bas-locus-fixed-radius-centers','axis-find-axis','pos-complete-parallelogram']);
 const baseIds=new Set(['circ-find-center','circ-through-three']);
 const key=p=>p.id.replace(/^(bas-(?:midpoint|angle-bisector|ratio|extend|shorten))-\d+(?:-\d+)?$/,'$1');
 function count(p){
  const id=key(p);
  if(/^(tri|quad)-/.test(id))return p.positioned?1:0;
  if(/^reg-/.test(id)||/^bas-angle-\d+$/.test(id))return 1;
  if(/^circ-common-/.test(id))return 3;
  if(/^circ-chord-/.test(id))return 1;
  return counts[id]||0;
 }
 const available=p=>count(p)>0||baseIds.has(p.id);
 const copy=x=>JSON.parse(JSON.stringify(x));
 function split(p,baked){
  const c=baked.construction,n=count(p),id=key(p);
  const base=A.scene(c.base),given=A.at(c,n);
  const baseSet=new Set([...base.points,...base.objects].map(q=>q.id));
  const partial=pointsOnly.has(id);
  // A pair of given points does not also imply the joining segment.
  if(partial)given.objects=given.objects.filter(o=>baseSet.has(o.id));
  // These input diagrams were authored with construction aids. Only the
  // stated objects are visible before solution playback; dependency carriers
  // stay hidden and are revealed when the original non-given step needs them.
  const hideO=new Set(),hideP=new Set();
  const hideNamed=(objects,points)=>{
   for(const o of given.objects)if(objects.includes(o.label))hideO.add(o.id);
   for(const q of given.points)if(points.map(n=>p.variantSpec?.names[n]||n).includes(q.label))hideP.add(q.id);
  };
  if(id==='bas-locus-challenge-touchpoint')hideNamed(['q','l_1'],[]);
  if(id==='circ-central-inscribed'){
   hideNamed([],['U']);
   for(const step of c.steps.slice(2,5))for(const o of step.patch.o)hideO.add(o.id);
  }
  if(id==='cen-endpoints-line-circle')hideNamed(['n'],['P']);
  if(id==='pos-point-on-line')hideNamed(['q'],[]);
  if(id==='pos-shortest-bridge'){
   // Keep the vector construction as a separate step, from the already
   // supplied banks' perpendicular. No auxiliary arc at the start.
   hideNamed(['n','l_1'],['P','Q']);
   const segment=c.steps[6]?.patch.o.find(o=>o.type==='segment');
   if(segment)given.objects=given.objects.filter(o=>o.id!==segment.id);
  }
  if(id==='hom-circle-centers'||id==='hom-common-tangents'){
   const seg=c.steps[0]?.patch.o.find(o=>o.type==='segment');if(seg)given.objects=given.objects.filter(o=>o.id!==seg.id);
  }
  const starter=A.scene(given);
  for(const q of starter.points)if(hideP.has(q.id)||q.protractorGuide)q.hidden=true;
  for(const o of starter.objects)if(hideO.has(o.id))o.hidden=true;
  const keep=new Set([...starter.points,...starter.objects].map(q=>q.id));
  const pending=[];
  let current=A.scene(starter);
  for(let i=0;i<c.steps.length;i++){
   const s=c.steps[i];
   if(i<n){
    // Retain genuine construction of the joining segment where only the
    // endpoints were given, and the river's translation vector.
    const patch={p:s.patch.p.filter(q=>!keep.has(q.id)),o:s.patch.o.filter(o=>!keep.has(o.id)),r:[]};
    if(id==='pos-shortest-bridge'&&i===6){
     patch.p.push(...given.points.filter(q=>hideP.has(q.id)));
    }
    if(patch.p.length||patch.o.length){pending.push({text:s.text,patch});A.apply(current,patch);}
    continue;
   }
   pending.push(copy(s));A.apply(current,s.patch);
  }
  // Existing deliberately hidden dependency aids remain hidden in the
  // shortened solution; all result markings are still ordinary later steps.
  return {starter,construction:{base:starter,steps:pending},scene:current,nextId:baked.nextId};
 }
 return {available,count,split,baseIds};
});
