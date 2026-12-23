/* Compact catalogue display without losing a single physical operation. */
((root,factory)=>{const cjs=typeof module==='object'&&module.exports;const api=factory(cjs?require('./advanced'):root.GeometryAdvanced);if(cjs)module.exports=api;else root.GeometryTransformSteps=api;})(globalThis,A=>{
 'use strict';
 function collapse(problem,baked){
  if(!/^(axis|cen|pos|rot|hom)-/.test(problem.id))return baked;
  const list=baked.construction.steps,out=[],raw=A.scene(baked.construction.base);
  const grouped=new Map();
  for(let i=0;i<list.length;i++){
   const s=list[i],t=s.transformGroup;
   if(t&&t.count>0&&i-t.count+1>=0)grouped.set(i-t.count+1,{end:i,text:t.text});
  }
  const lastRotation=problem.id.startsWith('rot-')?list.findLastIndex(s=>s.patch.o.some(o=>o.type==='measure'&&o.circleSketchArms&&!o.locusAnswer)): -1;
  function merge(steps,text){
   const before=A.scene(raw);
   for(const step of steps)A.apply(raw,step.patch);
   const patch=A.diff(before,raw),phases=steps.flatMap(s=>A.microPatches(s).map(p=>[p.p.map(q=>q.id),p.o.map(q=>q.id)])).filter(([p,o])=>p.length||o.length);
   const microtexts=steps.flatMap(s=>s.microtexts||[s.text]).filter(Boolean);
   const entry={text,patch,...(phases.length?{microsteps:phases,microtexts}: {})};
   A.microPatches(entry);return entry;
  }
  for(let i=0;i<list.length;i++){
   const g=grouped.get(i);
   if(g){
    let end=g.end;
    if(lastRotation===end+1)end++;
    out.push(merge(list.slice(i,end+1),g.text));i=end;continue;
   }
   const step=list[i],{transformGroup,...clean}=step;
   // For an already consolidated shape, retain the final visual angle annotation
   // inside its physical replay rather than adding a second numeric statement.
   if(i+1===lastRotation&&step.patch.o.length&&list[i+1].patch.o.every(o=>o.type==='measure')){
    out.push(merge([step,list[i+1]],step.text));i++;continue;
   }
   A.apply(raw,step.patch);
   if(step.text==='S′; S′ = S'&&problem.id==='cen-fixed-point')clean.text='S′; S(S): S → S′; S′ = S';
   if(step.text==='S′; S′ = S'&&problem.id==='rot-fixed-point')clean.text='S′; R(S; '+(problem.prompt.match(/(\d+)°/)?.[1]||60)+'°): S → S′; S′ = S';
   out.push(clean);
  }
  return {...baked,construction:{...baked.construction,steps:out}};
 }
 return {collapse};
});
