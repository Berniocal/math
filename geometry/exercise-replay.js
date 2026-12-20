/* Translate the exercise's geometric stages into Geometry's own replay patches. */
((root,factory)=>{const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.GeometryExerciseReplay=api;})(globalThis,()=>{
 'use strict';
 const colors={given:'#bd293b',result:'#243e69',helper:'#71839c'};
 const clean=s=>String(s||'').replace(/<\/?(?:sub|sup|i)>/gi,'').slice(0,1000);
 function build(exercise,frames,base,diff,nextId){
  if(!Array.isArray(frames)||frames.length!==exercise.steps.length||!frames.length)throw Error('Chybí kroky konstrukce.');
  const pointIds=new Map(),objectIds=new Map();
  const stable=(map,key,id)=>{if(!map.has(key))map.set(key,id+(nextId++));return map.get(key);};
  const coord=n=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<1000;
  let previous=base;const steps=[];
  for(const [i,f] of frames.entries()){
   const S={points:base.points.slice(),objects:base.objects.slice()},points=new Map();
   const pid=(x,y,label='')=>{
    if(!coord(x)||!coord(y))throw Error('Neplatné souřadnice konstrukce.');
    const key=x.toFixed(5)+'/'+y.toFixed(5);
    if(points.has(key)){
     const p=points.get(key);
     if(label&&!p.label){p.label=label;p.helper=false;p.labelVisible=true;p.labelOverride=true;}
     return p.id;
    }
    const p={id:stable(pointIds,key,'p'),x,y,label,customLabel:!!label,labelVisible:!!label,labelOverride:!!label,helper:!label,style:{color:'#233652',width:1.55,dash:'solid'}};
    points.set(key,p);S.points.push(p);return p.id;
   };
   const object=(key,mode,x)=>{
    if(!colors[mode])throw Error('Neplatný styl konstrukce.');
    const o={id:stable(objectIds,key,'o'),label:'',labelOverride:false,color:colors[mode],width:mode==='result'?2.8:mode==='given'?2.4:1.45,dash:mode==='helper'?'dashed':'solid',fill:false,...x};
    if(!S.objects.some(q=>q.id===o.id))S.objects.push(o);
   };
   for(const [x,y,l] of f.points)pid(x,y,clean(l));
   for(const [x,y,X,Y,mode] of f.edges){
    const a=pid(x,y),b=pid(X,Y);if(a===b)continue;
    object('s:'+([a,b].sort().join(','))+':'+mode,mode,{type:'segment',a,b});
   }
   for(const [x,y,r,mode] of f.circles){
    if(!coord(r)||r<=0)continue;const center=pid(x,y),through=pid(x+r,y);
    if(center!==through)object('c:'+center+':'+through+':'+mode,mode,{type:'circle',center,through});
   }
   for(const [x,y,r,start,sweep,mode,right] of f.arcs){
    if(!coord(r)||r<=0||!coord(start)||!coord(sweep))continue;
    const center=pid(x,y),through=pid(x+r*Math.cos(start),y+r*Math.sin(start));
    if(center!==through)object('a:'+center+':'+through+':'+sweep+':'+mode,mode,{type:'arc',center,through,start,sweep,exerciseRightMark:!!right,...(right?{dash:'solid'}:{})});
   }
   steps.push({text:clean(exercise.steps[i].join(': ')),patch:diff(previous,S)});
   previous=S;
  }
  return {scene:previous,construction:{base,steps},nextId};
 }
 return {build};
});
