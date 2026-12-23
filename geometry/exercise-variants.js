/* Deterministic analogous worksheets: transform actual construction data, not just its printed labels. */
((root,factory)=>{const cjs=typeof module==='object'&&module.exports;const api=factory(cjs?require('./core'):root.Geometry);if(cjs)module.exports=api;else root.GeometryExerciseVariants=api;})(globalThis,G=>{
 'use strict';
 const letters='ABCDEFGIJKLMNPQRUWXYZ'; // H, O, S, T, V retain their geometric roles.
 const factors=[1.2,.8,1.1,.9,1.3,.7,1.5];
 const angles=[49,73,56,81,67,44,58];
 const seedOf=s=>/^\d{1,6}$/.test(String(s??''))&&Number(s)>0?Number(s):0;
 const nextSeed=(current,last=0,random=Math.random)=>{
  const prior=new Set([seedOf(current),seedOf(last)].filter(Boolean).map(n=>(n-1)%140));
  let n=1+Math.min(999998,Math.max(0,Math.floor(random()*999999)));
  while(prior.has((n-1)%140))n=n%999999+1;
  return n;
 };
 const fmt=n=>Number(n.toFixed(3)).toString().replace('.',',');
 const spec=(p,seed)=>{
  seed=seedOf(seed);if(!seed)return null;
  const i=seed-1,shift=(i*7+5)%(letters.length-1)+1;
  const names=Object.fromEntries([...letters].map((c,k)=>[c,letters[(k+shift)%letters.length]]));
  const triangle=/^(tri|quad)-/.test(p.id)||/trojúhelník|čtyřúhelník|čtverec|kosočtverec|lichoběžník|rovnoběžník/i.test(p.prompt);
  const freeOrientation=/^(axis|cen|pos|rot|hom)-(?:point|point-negative|point-measured|point-on-line|segment|ray|angle|triangle|quadrilateral|line|fixed-line|fixed-lines|circle)$/.test(p.id)||['bas-locus-crossing-lines','circ-find-center'].includes(p.id);
  const rotation=freeOrientation&&!/(?:vodorovn|svisl|sever|jih)/i.test(p.prompt)?[12,-20,7,-12,20,-7,15][i%7]*Math.PI/180:0;
  return {seed,scale:factors[i%factors.length],rotation,names,triangle};
 };
 const replaceLetters=(s,v)=>String(s).replace(/[A-Z]/g,c=>v.names[c]||c);
 const endpoints=s=>s.match(/[A-Z](?:_[0-9]+|[₀₁₂₃₄₅₆₇₈₉]+)?[′']?/g)||[];
 function label(s,v){
  if(!v||!s)return s;
  if(/^S_\{[VO]\}$/.test(s)||/^S_[VO]$/.test(s))return s;
  const mid=/^S_\{(.+)\}$/.exec(s);
  if(mid){
   const ends=endpoints(mid[1]);if(ends.length===2)return G.midpointLabel(...ends.map(n=>replaceLetters(n,v)));
  }
  return /^[A-Z]/.test(s)?replaceLetters(s,v):s;
 }
 const side=(s,v)=>!s||!v?.triangle?s:s.replace(/^([vto]_)?([abcd])(?=(_\d+)?$)/,(_,a='',b)=>a+(v.names[b.toUpperCase()]||b.toUpperCase()).toLowerCase());
 const text=(s,v)=>{
  if(!v||typeof s!=='string')return s;
  const stash=[],save=t=>'\uE000'+(stash.push(t)-1)+'\uE001';
  // Braced/HTML midpoint indices are semantic endpoint pairs, not independent text.
  s=s.replace(/S_\{[^{}]+\}|S<sub>[A-Z₀₁₂₃₄₅₆₇₈₉′]+<\/sub>/g,t=>{
   if(t.includes('<sub>')){const q=t.slice(6,-6),l=label('S_{'+q+'}',v);return save('S<sub>'+l.slice(3,-1)+'</sub>');}
   return save(label(t,v));
  });
  // Joined absolute-distance notation such as |ABp| and |pAB| mixes
  // point names with a lower-case line name. Change only uppercase parts.
  s=s.replace(/\|([^|]+)\|/g,(_,n)=>save('|'+replaceLetters(n,v).replace(/\b([tvo]_[abcd])(?=\b|_\d)/g,(_,n)=>side(n,v))+'|'));
  // Only notation tokens, not the initial letters of Czech sentences or HTML tags.
  // Transformation symbols R, T, O, S, H are operators when followed by '('.
  s=s.replace(/(?<![\p{L}])([A-Z]+)(?![\p{L}])/gu,(t,word,at,all)=>{
   if(word.length===1&&'RTOSH'.includes(word)&&/^\s*\(/.test(all.slice(at+word.length)))return word;
   return replaceLetters(word,v);
  });
  s=s.replace(/<i>([abcd])<\/i>/g,(_,n)=>'<i>'+side(n,v)+'</i>').replace(/\b([tvo]_[abcd])(?=\b|_\d)/g,(_,n)=>side(n,v));
  s=s.replace(/(\bstran(?:a|u|ě|y|ou)\s+)([abcd])(?=\b)/g,(_,a,b)=>a+side(b,v));
  // Also cover comma-separated length lists sharing the final unit. Coefficients,
  // ratios, degrees and indices are intentionally outside this dimensional rule.
  s=s.replace(/\d+(?:[,.]\d+)?(?:,\s+\d+(?:[,.]\d+)?)*(?:\s+a\s+\d+(?:[,.]\d+)?)?(?=\s*cm(?:²|\b))/g,(chunk,at,all)=>{
   const power=/^\s*cm²/.test(all.slice(at+chunk.length))?2:1;
   return chunk.replace(/\d+(?:[,.]\d+)?/g,n=>fmt(Number(n.replace(',','.'))*v.scale**power));
  });
  while(/\uE000(\d+)\uE001/.test(s))s=s.replace(/\uE000(\d+)\uE001/g,(_,i)=>stash[+i]);
  return s;
 };
 function sourceProblem(p,seed,B){
  const v=spec(p,seed);if(!v)return p;
  let source=p;
  if(/^bas-(angle-bisector|midpoint|ratio|extend|shorten)(?:-|$)/.test(p.id)){
   const key=p.key,canonical={midpoint:6,'angle-bisector':68,ratio:'2-3',extend:'3-2',shorten:'2-3'},previous=p.id==='bas-'+key?'bas-'+key+'-'+canonical[key]:p.id;
   const choices=B.vary({[key]:previous},()=>v.seed*.618033988749895%1).find(q=>q.key===key);
   if(choices&&choices.id!==p.id){source={...choices,id:p.id,sourceId:choices.id,title:p.title,number:p.number};if(key==='angle-bisector'||key==='midpoint')v.scale=1;}
  }
  const i=v.seed-1;
  if(/^(axis|cen|pos|rot|hom)-angle$/.test(p.id)){
   source={...source,givenAngle:angles[i%angles.length],prompt:source.prompt.replace(/AVB o velikosti \d+°/,'AVB o velikosti '+angles[i%angles.length]+'°')};
  }
  if(p.id==='rot-fixed-point'){source={...source,prompt:source.prompt.replace('60°',angles[i%angles.length]+'°')};}
  if(p.id==='hom-fixed-point'){source={...source,prompt:source.prompt.replace('koeficient 3','koeficient '+[-2,2,4,-3,1.5,2.5][i%6].toString().replace('.',','))};}
  if(p.id==='rot-point-measured'){
   const n=angles[i%angles.length];
   source={...source,rotationDegrees:n,prompt:source.prompt.replace(/35°/,n+'°')};
  }
  return {...source,variantSpec:v,variantSeed:v.seed};
 }
 function prepare(p,seed,B){
  let source=sourceProblem(p,seed,B);if(!source.variantSpec)return source;
  if(/^(axis|cen|pos|rot|hom|circ)-/.test(p.id))source={...source,sketch:B.nativeData(source).exercise.sketch};
  return {...source,prompt:text(source.prompt,source.variantSpec)};
 }
 const transform=(x,y,v)=>{
  const c=Math.cos(v.rotation||0),s=Math.sin(v.rotation||0);
  return {x:v.scale*(x*c-y*s),y:v.scale*(x*s+y*c)};
 };
 const newPoint=(p,v,objects)=>{
  if(!v||p.sketch||p.sketchAuto)return p;
  const out={...p,...transform(p.x,p.y,v),label:label(p.label,v)};
  if(p.aliases)out.aliases=p.aliases.map(q=>label(q,v));
  if(p.dep){
   out.dep={...p.dep};for(const k of ['length','radius'])if(Number.isFinite(out.dep[k]))out.dep[k]*=v.scale;
   if(out.dep.kind==='distance')out.dep.angle+=v.rotation||0;
   if(out.dep.kind==='curveAngle'&&objects.get(out.dep.edge.split(':')[0])?.type==='circle')out.dep.t+=v.rotation||0;
  }
  return out;
 };
 const newObject=(o,v)=>{
  if(!v||o.sketch||o.sketchAuto)return o;
  const out={...o};
  for(const k of ['fixedLength','circleSketchLength','worksheetRayLimit','radius','length'])if(Number.isFinite(out[k]))out[k]*=v.scale;
  if(out.type==='arc'&&Number.isFinite(out.start))out.start+=v.rotation||0;
  if((out.type==='segment'||out.type==='polygon'||/^[vto]_[abcd]/.test(out.label))&&out.label)out.label=/^[A-Z]/.test(out.label)?label(out.label,v):side(out.label,v);
  if(out.circleSketchLabel)out.circleSketchLabel=/^[A-Z]/.test(out.circleSketchLabel)?label(out.circleSketchLabel,v):side(out.circleSketchLabel,v);
  if(out.sideLabels)out.sideLabels=out.sideLabels.map(n=>side(n,v));
  for(const k of ['worksheetReason','semantic'])if(out[k])out[k]=text(out[k],v);
  if(out.measureLabels)out.measureLabels=Object.fromEntries(Object.entries(out.measureLabels).map(([k,a])=>[k,{...a,...(typeof a.text==='string'?{text:text(a.text,v)}:{})}]));
  return out;
 };
 const scene=(s,v,objects=new Map(s.objects.map(o=>[o.id,o])))=>!v?s:{...s,points:s.points.map(p=>newPoint(p,v,objects)),objects:s.objects.map(o=>newObject(o,v))};
 function baked(b,v){
  if(!v)return b;
  const objects=new Map([...b.scene.objects,...b.construction.steps.flatMap(s=>s.patch.o)].map(o=>[o.id,o]));
  return {...b,scene:scene(b.scene,v,objects),construction:{...b.construction,base:scene(b.construction.base,v,objects),steps:b.construction.steps.map(s=>({...s,text:text(s.text,v),patch:{...s.patch,p:s.patch.p.map(p=>newPoint(p,v,objects)),o:s.patch.o.map(o=>newObject(o,v))}}))}};
 }
 function sketch(s,v){
  if(!v)return s;
  return {...s,points:s.points.map(p=>{const q=transform(p[1],p[2],{...v,scale:1});return [p[0],q.x,q.y,label(p[3],v),...p.slice(4)];}),
   edges:s.edges.map(e=>{const out=e.slice();if(out[4])out[4]=/^[A-Z]/.test(out[4])?label(out[4],v):side(out[4],v);if(Number.isFinite(out[5]))out[5]*=v.scale;return out;}),
   ...(s.pointBindings?{pointBindings:s.pointBindings.map(p=>({...p,label:label(p.label,v)}))}:{}),
   ...(s.unmatchedWitnesses?{unmatchedWitnesses:s.unmatchedWitnesses.map(p=>({...p,label:label(p.label,v)}))}:{})};
 }
 const framing=(frames,v)=>!v||!frames?frames:frames.map(f=>{
  const xy=(x,y)=>{const a=transform(x,y,v);return [a.x,a.y];},pts=f.points.map(([x,y,...rest])=>[...xy(x,y),...rest]);
  // Two-point framing rectangles describe bounds rather than a diagonal
  // geometric segment. Include all four rotated corners.
  if(f.points.length===2&&f.edges.length===0&&f.circles.length===0){
   const [[a,b],[c,d]]=f.points;pts.push(xy(a,d),xy(c,b));
  }
  return {...f,points:pts,edges:f.edges.map(([a,b,c,d,...rest])=>[...xy(a,b),...xy(c,d),...rest]),circles:f.circles.map(([x,y,r,...rest])=>[...xy(x,y),r*v.scale,...rest]),arcs:(f.arcs||[]).map(([x,y,r,start,...rest])=>[...xy(x,y),r*v.scale,start+(v.rotation||0),...rest])};
 });
 return {seedOf,nextSeed,spec,label,side,text,sourceProblem,prepare,scene,baked,sketch,framing,transform};
});
