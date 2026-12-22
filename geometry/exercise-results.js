/* Identify the requested outcome, not the last helper that happened to be drawn. */
((root,factory)=>{
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;else root.GeometryExerciseResults=api;
})(globalThis,()=>{
 'use strict';
 function selection(exercise,scene){
  const objects=scene.objects.filter(o=>!o.hidden&&!o.sketch&&!o.sketchAuto&&!o.exerciseRightMark);
  const points=scene.points.filter(p=>!p.hidden&&!p.helper&&!p.sketch&&!p.sketchAuto);
  const objectIds=new Set(),pointRoles=new Map();
  const add=entries=>entries.filter(Boolean).forEach(o=>objectIds.add(o.id));
  const named=(...labels)=>add(objects.filter(o=>labels.includes(o.label)));
  const last=type=>objects.findLast(o=>o.type===type);
  const mark=(predicate,role='point')=>points.filter(predicate).forEach(p=>pointRoles.set(p.id,role));
  const point=(...labels)=>mark(p=>labels.includes(p.label));
  const xy=()=>mark(p=>/^X(?:_|$)/.test(p.label));
  add(objects.filter(o=>o.locusAnswer));
  mark(p=>p.locusAnswer);
  const id=exercise.id;
  const key=exercise.key||id.slice(4);
  if(id.startsWith('tri-')||id.startsWith('quad-'))add(objects.filter(o=>Array.isArray(o.sideOutline)));
  else if(id.startsWith('reg-'))add([last('polygon')]);
  else if(key==='angle-bisector')add([last('ray')]);
  else if(/^angle-\d+$/.test(key))add([last('angle')]);
  else switch(key){
   case 'midpoint': named('o');mark(p=>p.label.startsWith('S_'));break;
   case 'altitude': named('v_a','v_b');point('H');break;
   case 'median': named('t_a','t_b');point('T');break;
   case 'midline': add(objects.filter(o=>o.type==='segment').slice(-3));break;
   case 'incircle': add([last('circle')]);point('S_{V}');break;
   case 'circumcircle': case 'circumcircle-right': case 'circumcircle-obtuse': add([last('circle')]);point('S_{O}');break;
   case 'ratio': point('X');break;
   case 'extend': add([objects.find(o=>o.type==='segment'),last('segment')]);break;
   case 'shorten': add([last('segment')]);break;
   case 'locus-point': named('k');break;
   case 'locus-two-points':
   case 'locus-parallel-lines': named('o');break;
   case 'locus-line': named('r','s');break;
   case 'locus-circle-both':
   case 'locus-tangent-centers': named('k_1','k_2');break;
   case 'locus-circle-limit': named('k_1');point('S');break;
   case 'locus-circle-outer': named('k_1');break;
   case 'locus-crossing-lines': named('o_1','o_2');mark(p=>p.label==='O','excluded');break;
   case 'locus-two-centers':
   case 'locus-line-and-point':
   case 'locus-equidistant-and-line':
   case 'locus-two-line-distances': xy();break;
   case 'chord-acute': case 'chord-right': case 'chord-obtuse': mark(p=>['A','B'].includes(p.label),'excluded');break;
   case 'locus-thales': named('k');mark(p=>['A','B'].includes(p.label),'excluded');break;
   case 'locus-fixed-radius-centers': point('S_1','S_2');break;
  }
  return {objectIds,pointRoles};
 }
 function addStep(exercise,baked){
  const {objectIds,pointRoles}=selection(exercise,baked.scene);
  if(!objectIds.size&&!pointRoles.size&&exercise.key!=='common-nested')return baked;
  const objects=baked.scene.objects.map(o=>objectIds.has(o.id)?{...o,exerciseResultHighlight:true}:o);
  const points=baked.scene.points.map(p=>pointRoles.has(p.id)?{...p,exerciseResultHighlight:pointRoles.get(p.id)}:p);
  const patch={o:objects.filter(o=>objectIds.has(o.id)),p:points.filter(p=>pointRoles.has(p.id)),r:[]};
  const step={text:'Zvýraznění výsledku',patch};
  return {...baked,scene:{...baked.scene,objects,points},construction:{...baked.construction,steps:[...baked.construction.steps,step]}};
 }
 return {selection,addStep};
});
