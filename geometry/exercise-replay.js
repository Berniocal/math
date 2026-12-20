/* Translate the exercise's geometric stages into Geometry's own replay patches. */
((root,factory)=>{const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.GeometryExerciseReplay=api;})(globalThis,()=>{
 'use strict';
 const styles={given:2,result:2.4,helper:1.10};
 const tau=Math.PI*2;
 const radial=(p,r,a)=>({x:p.x+r*Math.cos(a),y:p.y+r*Math.sin(a)});
 function curveSegments(center,r,start,sweep){
  const n=Math.max(2,Math.ceil(Math.abs(sweep)*Math.max(10,Math.sqrt(Math.abs(r)))));
  let prior=radial(center,r,start);const a=[];
  for(let i=1;i<=n;i++){const next=radial(center,r,start+sweep*i/n);a.push([prior,next]);prior=next;}
  return a;
 }
 function hitsBox(a,b,box){
  // Segment/rectangle clipping, including the whitespace between glyphs.
  let lo=0,hi=1;
  for(const [x,v,low,high] of [[a.x,b.x-a.x,box.l,box.r],[a.y,b.y-a.y,box.t,box.b]]){
   if(Math.abs(v)<1e-8){if(x<low||x>high)return false;continue;}
   const u=(low-x)/v,w=(high-x)/v;
   lo=Math.max(lo,Math.min(u,w));hi=Math.min(hi,Math.max(u,w));if(lo>hi)return false;
  }
  return true;
 }
 function placeLabels(labels,segments,bounds){
  const used=[];
  return labels.map(({x,y,w,h})=>{
   const spots=[[x,y]],ox=x,oy=y;
   for(let r=9;r<=108;r+=9)for(let k=0;k<16;k++){
    const a=k*tau/16;spots.push([ox+r*Math.cos(a),oy+r*Math.sin(a)]);
   }
   for(let Y=bounds.y;Y<=bounds.bottom;Y+=12)for(let X=bounds.x;X<=bounds.right;X+=12)spots.push([X,Y]);
   let best=null,penalty=Infinity,seen=new Set();
   for(const [X,Y] of spots){
    const x=Math.max(bounds.x+w/2,Math.min(bounds.right-w/2,X)),y=Math.max(bounds.y+h/2,Math.min(bounds.bottom-h/2,Y));
    const key=Math.round(x)+','+Math.round(y);if(seen.has(key))continue;seen.add(key);
    const box={l:x-w/2,r:x+w/2,t:y-h/2,b:y+h/2};
    const overlap=used.filter(z=>box.l<z.r+3&&box.r>z.l-3&&box.t<z.b+2&&box.b>z.t-2).length;
    const through=segments.filter(([a,b])=>hitsBox(a,b,box)).length;
    const score=overlap*50000+through*20000+(x-ox)**2+(y-oy)**2;
    if(score<penalty){best={x,y,box};penalty=score;}
   }
   used.push(best.box);return best;
  });
 }
 function nativeAngle([x,y,r,start,sweep,mode,right]){
  const center={x,y};
  if(right||Math.abs(sweep)<=Math.PI+1e-5)return null;
  // Older atlas exported the long complementary SVG arc with the other center.
  // Its endpoints are correct. Reflect the center through their midpoint and
  // recover the shorter, actual tool angle, including which side it opens on.
  const a=radial(center,r,start),b=radial(center,r,start+sweep);
  const c={x:a.x+b.x-x,y:a.y+b.y-y};
  const u=Math.atan2(a.y-c.y,a.x-c.x),v=Math.atan2(b.y-c.y,b.x-c.x);
  return {c,u,v,angle:Math.atan2(Math.sin(v-u),Math.cos(v-u)),mode,r};
 }
 function sameAngleRay(edge,angles){
  const [x,y,X,Y,mode]=edge;if(mode!=='helper')return false;
  return angles.some(({c,u,v,r})=>{
   for(const [a,b] of [[{x,y},{x:X,y:Y}],[{x:X,y:Y},{x,y}]]){
    const length=Math.hypot(b.x-a.x,b.y-a.y);
    if(Math.hypot(a.x-c.x,a.y-c.y)>.025||length<.001||length>r*2.7)continue;
    const d=Math.atan2(b.y-a.y,b.x-a.x);
    if([u,v].some(z=>Math.abs(Math.atan2(Math.sin(d-z),Math.cos(d-z)))<.03))return true;
   }
   return false;
  });
 }
 const clean=s=>String(s||'').replace(/<\/?(?:sub|sup|i)>/gi,'').slice(0,1000);
 function build(exercise,frames,base,diff,nextId,makeAngle){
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
    const p={id:stable(pointIds,key,'p'),x,y,label,customLabel:!!label,labelVisible:!!label,labelOverride:!!label,helper:!label,style:{color:'#000000',width:1.55,dash:'solid'}};
    points.set(key,p);S.points.push(p);return p.id;
   };
   const object=(key,mode,x)=>{
    if(!Object.hasOwn(styles,mode))throw Error('Neplatný styl konstrukce.');
    const o={id:stable(objectIds,key,'o'),label:'',labelOverride:false,color:'#000000',width:styles[mode],dash:'solid',fill:false,...x};
    if(!S.objects.some(q=>q.id===o.id))S.objects.push(o);
   };
   for(const [x,y,l] of f.points)pid(x,y,clean(l));
   const angles=f.arcs.map(nativeAngle).filter(Boolean);
   for(const [x,y,X,Y,mode] of f.edges){
    if(sameAngleRay([x,y,X,Y,mode],angles))continue;
    const a=pid(x,y),b=pid(X,Y);if(a===b)continue;
    object('s:'+([a,b].sort().join(','))+':'+mode,mode,{type:'segment',a,b});
   }
   for(const [x,y,r,mode] of f.circles){
    if(!coord(r)||r<=0)continue;const center=pid(x,y),through=pid(x+r,y);
    if(center!==through)object('c:'+center+':'+through+':'+mode,mode,{type:'circle',center,through});
   }
   for(const {c,u,v,angle,mode,r} of angles){
    const a=radial(c,r,u),b=radial(c,r,v);
    // Atlas values are rounded; preserve a named vertex already on the canvas.
    const named=f.points.find(([x,y])=>Math.hypot(x-c.x,y-c.y)<.022);
    const vertex=named?pid(named[0],named[1]):pid(c.x,c.y);
    const arm=pid(a.x,a.y),end=pid(b.x,b.y);
    object('angle:'+vertex+':'+arm+':'+end,mode,makeAngle(vertex,arm,end,angle,{showAngles:false}));
   }
   for(const entry of f.arcs){
    const [x,y,r,start,sweep,mode,right]=entry;
    if(nativeAngle(entry))continue;
    if(!coord(r)||r<=0||!coord(start)||!coord(sweep))continue;
    const center=pid(x,y),through=pid(x+r*Math.cos(start),y+r*Math.sin(start));
    if(center!==through)object('a:'+center+':'+through+':'+sweep+':'+mode,mode,{type:'arc',center,through,start,sweep,exerciseRightMark:!!right,...(right?{dash:'solid'}:{})});
   }
   steps.push({text:clean(exercise.steps[i].join(': ')),patch:diff(previous,S)});
   previous=S;
  }
  return {scene:previous,construction:{base,steps},nextId};
 }
 return {build,curveSegments,placeLabels,nativeAngle,hitsBox};
});
