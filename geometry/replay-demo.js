/* A reversible visual preview of one native construction step. */
((root,factory)=>{const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.GeometryReplayDemo=api;})(globalThis,()=>{
 'use strict';
 const tau=2*Math.PI;
 const clamp=x=>Math.max(0,Math.min(1,x));
 const smooth=x=>x*x*(3-2*x);
 function plan(previous,next){
  const was=new Set(previous.objects.map(o=>o.id)),points=new Map(next.points.map(p=>[p.id,p]));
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
    a=points.get(o.through);
    if(!base||!usable(a))return null;
    const dx=base.b.x-base.a.x,dy=base.b.y-base.a.y;
    b=o.type==='perp'?{x:a.x-dy,y:a.y+dx}:{x:a.x+dx,y:a.y+dy};
    return {type:'line',a,b,base};
   }
   if(o.type==='angle'){a=points.get(o.vertex);b=points.get(part==='arm'?o.arm:o.end);}
   else if(o.type==='polygon'){
    const i=Number(part);a=points.get(o.vertices[i]);b=points.get(o.vertices[(i+1)%o.vertices.length]);
   }else{a=points.get(o.a);b=points.get(o.b);}
   return two(a,b)?{type:o.type==='angle'?'ray':o.type==='polygon'?'segment':o.type,a,b}:null;
  }
  const items=[];
  for(const o of next.objects){
   if(was.has(o.id)||o.sketch||o.hidden)continue;
   if(['segment','line','parallel','perp','ray'].includes(o.type)){
    const c=straight(o.id);
    if(c)items.push({...c,tool:o.type,width:o.width,duration:760,setup:.27});
   }else if(o.type==='polygon'){
    for(let i=0;i<o.vertices.length;i++){
     const c=straight(o.id+':'+i);
     if(c)items.push({...c,tool:'segment',width:o.width,duration:430,setup:.23});
    }
   }else if(o.type==='angle'){
    const arm=straight(o.id+':arm'),end=straight(o.id);
    if(arm&&end)items.push({type:'angle',arm,end,angle:o.angle,width:o.width,duration:1150,setup:.39});
   }else if(o.type==='arc'||o.type==='circle'){
    const c=points.get(o.center),p=points.get(o.through);
    if(!usable(c)||!usable(p))continue;
    const r=Math.hypot(p.x-c.x,p.y-c.y),ray=Math.atan2(p.y-c.y,p.x-c.x);
    const start=o.startFromThrough||o.type==='circle'?ray:o.start,sweep=o.type==='circle'?tau:o.sweep;
    if(r>1e-6&&Number.isFinite(start)&&Number.isFinite(sweep)&&Math.abs(sweep)>1e-6)
     items.push({type:o.type,c,r,start,sweep,width:o.width,rightMark:!!o.exerciseRightMark,duration:o.exerciseRightMark?380:1040,setup:o.exerciseRightMark?0:.27});
   }
  }
  if(items.length)return items;
  const before=new Set(previous.points.filter(p=>p.label&&!p.helper).map(p=>p.id));
  const born=next.points.filter(p=>p.label&&!p.sketch&&!p.helper&&!before.has(p.id)&&usable(p));
  return born.length?[{type:'point',points:born,duration:420,setup:0}]:[];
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
  let lo=type==='ray'?0:-Infinity,hi=Infinity;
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
 return {plan,sample,trace,visibleStraight};
});
