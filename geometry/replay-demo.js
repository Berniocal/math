/* A reversible visual preview of one native construction step. */
((root,factory)=>{const cjs=typeof module==='object'&&module.exports;const api=factory(cjs?require('./core.js'):root.Geometry);if(cjs)module.exports=api;else root.GeometryReplayDemo=api;})(globalThis,(G)=>{
 'use strict';
 const tau=2*Math.PI;
 const clamp=x=>Math.max(0,Math.min(1,x));
 const smooth=x=>x*x*(3-2*x);
 // The stroke domain, not merely its supporting line, determines whether ink is new.
 function uncoveredStraight(stroke,existing){
  const u=G.sub(stroke.b,stroke.a),len=G.len(u),e=1e-5;
  if(len<=e)return [];
  const axis=G.mul(u,1/len),at=t=>G.add(stroke.a,G.mul(axis,t));
  const project=p=>G.dot(G.sub(p,stroke.a),axis);
  const domain=c=>{
   const a=project(c.a),b=project(c.b),dir=Math.sign(b-a)||1;
   if(c.type==='line')return [-Infinity,Infinity];
   const end=c.type!=='ray'?b:Number.isFinite(c.visualLength)&&c.visualLength>0?a+c.visualLength*dir:dir*Infinity;
   return [Math.min(a,end),Math.max(a,end)];
  };
  const full=domain(stroke);
  let pieces=[full];
  for(const old of existing){
   const v=G.sub(old.b,old.a);
   if(G.len(v)<=e||Math.abs(G.cross(axis,G.mul(v,1/G.len(v))))>1e-6||
      [old.a,old.b].some(p=>Math.abs(G.cross(axis,G.sub(p,stroke.a)))>e))continue;
   const [l,h]=domain(old);
   pieces=pieces.flatMap(([a,b])=>{
    if(h<=a+e||l>=b-e)return [[a,b]];
    const remain=[];
    if(l>a+e)remain.push([a,l]);
    if(h<b-e)remain.push([h,b]);
    return remain;
   });
   if(!pieces.length)break;
  }
  if(pieces.length===1&&pieces[0][0]===full[0]&&pieces[0][1]===full[1])return [stroke];
  const piece={...stroke};delete piece.visualLength;
  return pieces.map(([lo,hi])=>!Number.isFinite(lo)?{...piece,type:'ray',a:at(hi),b:at(hi-1)}:
   !Number.isFinite(hi)?{...piece,type:'ray',a:at(lo),b:at(lo+1)}:
    {...piece,type:'segment',a:at(lo),b:at(hi)});
 }
 function plan(previous,next,resolvePoint=null){
  const seenResult=new Set([...previous.objects,...previous.points].filter(o=>o.exerciseResultHighlight).map(o=>o.id));
  const objectIds=next.objects.filter(o=>o.exerciseResultHighlight===true&&!seenResult.has(o.id)).map(o=>o.id);
  const pointRoles=next.points.filter(p=>p.exerciseResultHighlight&&!seenResult.has(p.id)).map(p=>[p.id,p.exerciseResultHighlight]);
  if(objectIds.length||pointRoles.length)return [{type:'result',objectIds,pointRoles,duration:700,setup:.08,noInstrument:true}];
  const was=new Set(previous.objects.map(o=>o.id)),points=new Map(next.points.map(p=>[p.id,p]));
  const pos=resolvePoint||((id)=>points.get(id));
  const usable=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
  const two=(a,b)=>usable(a)&&usable(b)&&Math.hypot(a.x-b.x,a.y-b.y)>1e-6;
  const objects=new Map(next.objects.map(o=>[o.id,o]));
  function straight(key,seen=new Set()){
   if(!key||seen.has(key))return null;
   seen.add(key);
   const [id,part]=key.split(':'),o=objects.get(id);
   if(!o)return null;
   let a,b;
   if(o.type==='perp'||o.type==='parallel'){
    const base=straight(o.base,seen);
    a=pos(o.through);
    if(!base||!usable(a))return null;
    const dx=base.b.x-base.a.x,dy=base.b.y-base.a.y;
    b=o.type==='perp'?{x:a.x-dy,y:a.y+dx}:{x:a.x+dx,y:a.y+dy};
    return {type:'line',a,b,base};
   }
   if(o.type==='angle'){a=pos(o.vertex);b=pos(part==='arm'?o.arm:o.end);}
   else if(o.type==='polygon'){
    const i=Number(part);a=pos(o.vertices[i]);b=pos(o.vertices[(i+1)%o.vertices.length]);
   }else{a=pos(o.a);b=pos(o.b);}
   return two(a,b)?{type:o.type==='angle'?'ray':o.type==='polygon'?'segment':o.type,a,b,visualLength:o.worksheetRayLimit}:null;
  }
  function circular(id){
   const o=objects.get(id);
   if(!o||o.type!=='arc'&&o.type!=='circle')return null;
   const c=pos(o.center),p=pos(o.through);
   if(!two(c,p))return null;
   const r=G.dist(c,p),heading=Math.atan2(p.y-c.y,p.x-c.x);
   const start=o.startFromThrough||o.type==='circle'?heading:o.start,sweep=o.type==='circle'?tau:o.sweep;
   return Number.isFinite(start)&&Number.isFinite(sweep)?{type:o.type,c,r,start,sweep}:null;
  }
  function rulerAt(p,at){
   if(!p.rulerTick)return null;
   const g=p.rulerGuide,edge=straight(g?.edge??(p.dep?.kind==='ratio'?p.dep.edge:null));
   if(!edge)return null;
   const data={type:'rulerTick',at,edge,duration:740,setup:.43};
   if(Array.isArray(g?.through)&&g.through.length===2){
    const crossings=g.through.map(pos);
    if(two(...crossings))return {...data,instrument:'straight',crossings};
   }
   if(Array.isArray(g?.arcs)&&g.arcs.length===2){
    const arcs=g.arcs.map(circular);
    const crossings=arcs.every(Boolean)?G.intersections(...arcs):[];
    if(crossings.length===1)return {...data,instrument:'set-square',crossings};
   }
   // Older shared drawings already contain the midpoint. Never show a ruler measuring along the edge.
   return {...data,instrument:'set-square',crossings:[]};
  }
  const appearanceOf=o=>({color:o.color||'#000000',width:o.width||1.1,dash:o.dash||'solid'});
  const prior=[];
  for(const o of previous.objects){
   if(o.hidden||o.sketch||o.sketchAuto)continue;
   const appearance=appearanceOf(o);
   const keys=o.type==='angle'?[o.id+':arm',o.id]:o.type==='polygon'?o.vertices.map((_,i)=>o.id+':'+i):[o.id];
   for(const k of keys){const c=straight(k);if(c)prior.push({...c,appearance});}
  }
  const unseen=(c,appearance)=>appearance.dash==='solid'?uncoveredStraight(c,prior.filter(p=>p.appearance.color===appearance.color&&p.appearance.dash==='solid')):[c];
  const items=[],previousById=new Map(previous.points.map(p=>[p.id,p]));
  const guides=next.points.filter(p=>p.protractorGuide&&!previousById.has(p.id));
  const measured=new Set();
  const existingNamed=id=>{const p=previousById.get(id);return !!p&&!p.helper&&!!p.label;};
  const markGuide=p=>{
   if(measured.has(p.id))return;
   const g=p.protractorGuide,c=pos(g.vertex),arm=pos(g.arm),at=pos(p.id);
   if(two(c,arm)&&two(c,at)&&Number.isFinite(g.angle)){
    items.push({type:'protractorMark',c,arm,at,sweep:g.angle,duration:1080,setup:.48,
     ...(g.untilPoint?{markedPoint:g.untilPoint}:{}),guideId:p.id});
    measured.add(p.id);
   }
  };
  const measureBeforeRay=(a,b)=>{
   // A symbolic step can add both the measuring guide and its resulting
   // ray. Respect that dependency even when a caller supplies one patch.
   for(const p of guides){const g=p.protractorGuide;
    if(g.vertex===a&&g.untilPoint===b)markGuide(p);
   }
  };

  for(const o of next.objects){
   if(was.has(o.id)||o.sketch||o.sketchAuto||o.hidden)continue;
   const appearance=appearanceOf(o);
   if(['segment','line','parallel','perp','ray'].includes(o.type)){
    const c=straight(o.id);
    if(c){
     if(o.type==='ray')measureBeforeRay(o.a,o.b);
     const named=o.setSquareBisector;
     const base=Array.isArray(named?.ends)?{a:pos(named.ends[0]),b:pos(named.ends[1])}:c.base;
     const crossing=named?.crossing?pos(named.crossing):c.a;
     const square=named&&two(base?.a,base?.b)&&usable(crossing)?{edge:base,crossing}:null;
     for(const part of unseen(c,appearance))items.push({...part,tool:o.type,appearance,duration:760,setup:.27,
      ...(o.compassAxis?{guideCrossings:[c.a,c.b]}:{}),...(square?{setSquareGuide:square}:{})});
    }
   }else if(o.type==='polygon'){
    for(let i=0;i<o.vertices.length;i++){
     const c=straight(o.id+':'+i);
     if(c)for(const part of unseen(c,appearance))items.push({...part,tool:'segment',appearance,duration:430,setup:.23});
    }
   }else if(o.type==='angle'){
    const declaredArm=straight(o.id+':arm'),declaredEnd=straight(o.id);
    if(declaredArm&&declaredEnd){
     // An angle's symbolic name can list its newly constructed point first
     // (XPM, XAC, YCD). Start from the known arm, not from an unmeasured X.
     const reverse=!existingNamed(o.arm)&&existingNamed(o.end);
     const arm=reverse?declaredEnd:declaredArm,end=reverse?declaredArm:declaredEnd;
     const armId=reverse?o.end:o.arm,endId=reverse?o.arm:o.end,sweep=reverse?-o.angle:o.angle;
     const armInk=unseen(arm,appearance),endInk=unseen(end,appearance);
     const start=Math.atan2(arm.b.y-arm.a.y,arm.b.x-arm.a.x);
     const matches=g=>g?.vertex===o.vertex&&g.arm===armId&&Math.abs(G.angleDelta(g.angle,sweep))<1e-7;
     const alreadyMeasured=previous.points.some(p=>matches(p.protractorGuide));
     const ray=piece=>({...piece,tool:'ray',appearance,duration:670,setup:.27});
     for(const part of armInk)items.push(ray(part));
     const explicitGuide=guides.find(p=>matches(p.protractorGuide));
     // If both points already exist, the rays determine this angle.
     // Old shared worksheets without compassConstructed metadata must
     // likewise not measure an angle again just to mark it.
     if(!o.compassConstructed&&!alreadyMeasured&&endInk.length&&(explicitGuide||!existingNamed(armId)||!existingNamed(endId))){
      if(explicitGuide)markGuide(explicitGuide);
      else items.push({type:'protractorMark',c:arm.a,arm:arm.b,sweep,duration:1080,setup:.48,
       ...(existingNamed(endId)?{}:{at:end.b,markedPoint:endId})});
     }
     for(const part of endInk)items.push(ray(part));
     items.push({type:'angleMark',c:arm.a,arm:arm.b,start,sweep,appearance,noInstrument:true,duration:380,setup:0});
    }
   }else if(o.type==='measure'){
    const [a,b,c]=o.refs.map(pos);
    if(o.mode==='distance'&&two(a,b))items.push({type:'segment',tool:'segment',a,b,appearance,duration:660,setup:.27});
    else if(o.mode==='angle'&&two(a,b)&&two(b,c)){
     const start=Math.atan2(a.y-b.y,a.x-b.x),end=Math.atan2(c.y-b.y,c.x-b.x);
     const sweep=Math.atan2(Math.sin(end-start),Math.cos(end-start));
     // These authored angle marks annotate an already constructed figure,
     // not a second measuring operation. Actual manual measurements still
     // animate a protractor.
     const annotation=o.angleAnnotation||Object.hasOwn(o,'circleSketchRole')||Object.hasOwn(o,'circleSketchAngleValue');
     items.push({type:'angleMark',c:b,arm:a,start,sweep,appearance,duration:annotation?380:830,setup:annotation?0:.32,noInstrument:!!annotation});
    }
   }else if(o.type==='arc'||o.type==='circle'){
    const c=pos(o.center),p=pos(o.through);
    if(!usable(c)||!usable(p))continue;
    const r=Math.hypot(p.x-c.x,p.y-c.y),ray=Math.atan2(p.y-c.y,p.x-c.x);
    const start=o.startFromThrough||o.type==='circle'?ray:o.start,sweep=o.type==='circle'?tau:o.sweep;
    if(r>1e-6&&Number.isFinite(start)&&Number.isFinite(sweep)&&Math.abs(sweep)>1e-6)
     items.push({type:o.type,c,r,start,sweep,appearance,rightMark:!!o.exerciseRightMark,duration:o.exerciseRightMark?380:1040,setup:o.exerciseRightMark?0:.27});
   }
  }
  for(const p of guides)markGuide(p);
  if(items.length)return items;
  const before=new Set(previous.points.filter(p=>p.label&&!p.helper).map(p=>p.id));
  const added=next.points.filter(p=>p.label&&!p.sketch&&!p.sketchAuto&&!p.helper&&!p.hidden&&!before.has(p.id));
  const born=[],ticks=[];
  for(const p of added){
   const at=pos(p.id);if(!usable(at))continue;
   const tick=rulerAt(p,at);
   if(tick)ticks.push(tick);else born.push(at);
  }
  return born.length?[{type:'point',points:born,duration:420,setup:0},...ticks]:ticks;

 }
 // A symbolic step may contain several proper physical operations. Plan each
 // against only its prerequisites; don't batch all points after all strokes.
 function planPhases(previous,patches,apply,resolvePoint){
  let prior=previous;const items=[];
  for(const patch of patches){
   const next=apply(prior,patch);
   const coords=new Map(next.points.map(p=>[p.id,p]));
   const resolve=resolvePoint||((id)=>coords.get(id));
   const part=plan(prior,next,resolve);
   const born=patch.p.filter(p=>p.label&&!p.helper&&!p.hidden&&!p.sketch&&!p.sketchAuto&&!prior.points.some(q=>q.id===p.id)).map(p=>resolve(p.id)).filter(Boolean);
   if(!part.some(o=>o.type==='point')&&born.length)part.push({type:'point',points:born,duration:270,setup:0});
   items.push(...part.map(o=>o.type==='point'?{...o,persist:true}:o));prior=next;
  }
  return items;
 }
 function sample(items,elapsed){
  let n=0;const done=[];
  for(const item of items){
   if(elapsed<n+item.duration){
    const t=clamp((elapsed-n)/item.duration);
    return {done,item,t,settle:smooth(clamp(t/(item.setup||1))),progress:smooth(clamp((t-item.setup)/(1-item.setup)))};
   }
   n+=item.duration;done.push(item);
  }
  return {done,item:null,t:1,settle:1,progress:1};
 }
 // Clip infinite constructions to the current viewport, in drawing units.
 function visibleStraight(shape,box){
  if(shape.type==='segment')return [shape.a,shape.b];
  const {a,b,type}=shape,dx=b.x-a.x,dy=b.y-a.y;
  let lo=type==='ray'?0:-Infinity,hi=type==='ray'&&Number.isFinite(shape.visualLength)&&shape.visualLength>0?shape.visualLength/Math.hypot(dx,dy):Infinity;
  for(const [p,d,min,max] of [[a.x,dx,box.l,box.r],[a.y,dy,box.t,box.b]]){
   if(Math.abs(d)<1e-9){if(p<min||p>max)return null;continue;}
   const u=(min-p)/d,v=(max-p)/d;
   lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));
   if(hi-lo<1e-8)return null;
  }
  const pos=t=>({x:a.x+t*dx,y:a.y+t*dy});
  return [pos(lo),pos(hi)];
 }
 function trace(item,progress){
  if(item.type==='segment'){
   const {a,b}=item,t={x:a.x+(b.x-a.x)*progress,y:a.y+(b.y-a.y)*progress};
   return {type:'segment',a,b:t};
  }
  const {c,r,start,sweep}=item;
  return {type:item.type==='circle'&&progress>=1?'circle':'arc',c,r,start,sweep:sweep*progress};
 }
 return {plan,planPhases,sample,trace,visibleStraight,uncoveredStraight};
});
