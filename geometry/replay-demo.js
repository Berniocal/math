/* A reversible visual preview of one native construction step. */
((root,factory)=>{const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.GeometryReplayDemo=api;})(globalThis,()=>{
 'use strict';
 const tau=2*Math.PI;
 const clamp=x=>Math.max(0,Math.min(1,x));
 const smooth=x=>x*x*(3-2*x);
 function plan(previous,next){
  const was=new Set(previous.objects.map(o=>o.id)),points=new Map(next.points.map(p=>[p.id,p]));
  const usable=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
  const items=[];
  for(const o of next.objects){
   if(was.has(o.id)||o.sketch||o.hidden)continue;
   if(o.type==='segment'){
    const a=points.get(o.a),b=points.get(o.b);
    if(usable(a)&&usable(b)&&Math.hypot(a.x-b.x,a.y-b.y)>1e-6)items.push({type:'segment',a,b,width:o.width,duration:760,setup:.27});
   }else if(o.type==='arc'||o.type==='circle'){
    const c=points.get(o.center),p=points.get(o.through);
    if(!usable(c)||!usable(p))continue;
    const r=Math.hypot(p.x-c.x,p.y-c.y),ray=Math.atan2(p.y-c.y,p.x-c.x);
    const start=o.startFromThrough||o.type==='circle'?ray:o.start,sweep=o.type==='circle'?tau:o.sweep;
    if(r>1e-6&&Number.isFinite(start)&&Number.isFinite(sweep)&&Math.abs(sweep)>1e-6)
     items.push({type:o.type,c,r,start,sweep,width:o.width,duration:1040,setup:.27});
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
 function trace(item,progress){
  if(item.type==='segment'){
   const {a,b}=item,t={x:a.x+(b.x-a.x)*progress,y:a.y+(b.y-a.y)*progress};
   return {type:'segment',a,b:t};
  }
  const {c,r,start,sweep}=item;
  return {type:item.type==='circle'&&progress>=1?'circle':'arc',c,r,start,sweep:sweep*progress};
 }
 return {plan,sample,trace};
});
