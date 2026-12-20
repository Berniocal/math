(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.GeometryDashes=api;
})(typeof globalThis==='object'?globalThis:this,function(){
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 const mod=(a,b)=>((a%b)+b)%b;
 const precision=n=>Math.round(n*1e3)/1e3;
 function pattern(kind,zoom,width,closedLength=0){
  if(kind!=='dashed'&&kind!=='dashdot')return null;
  zoom=Number.isFinite(zoom)&&zoom>0?zoom:44;
  width=Number.isFinite(width)&&width>0?width:2;
  const scale=clamp(Math.pow(44/zoom,.34),.6,1.55);
  const w=Math.max(1.6,width);
  let rhythm=(kind==='dashed'?[3.05,1.5]:[3.2,1.5,.4,1.5]).map((v,i)=>Math.max(i%2?width+1:.45,v*w*scale));
  const cycle=rhythm.reduce((a,b)=>a+b,0),loops=Math.round(closedLength/cycle);
  if(loops>0){
   const f=closedLength/(loops*cycle);
   if(f>=.9&&f<=1.22)rhythm=rhythm.map(n=>n*f);
  }
  rhythm=rhythm.map(precision);
  return {rhythm,offset:closedLength>0?precision(rhythm[0]/2):0};
 }
 // Screen-pixel arcs-length intervals centered on crossings that are not
 // sufficiently inside a painted part of the underlying stroke.
 function protectedSpans(length,hits,recipe,width=2){
  if(!(length>0)||!recipe)return [];
  const {rhythm,offset}=recipe;
  const cycle=rhythm.reduce((a,b)=>a+b,0);
  const margin=Math.max(.25,Math.min(.6,width*.2));
  function inside(distance){
   let pos=mod(distance+offset,cycle);
   for(let i=0;i<rhythm.length;i++){
    const len=rhythm[i];
    if(pos<len)return i%2===0&&Math.min(pos,len-pos)>=margin;
    pos-=len;
   }
   return false;
  }
  const half=Math.max(.65,Math.min(1.2,width*.4));
  const out=[];
  for(const hit of hits){
   if(!Number.isFinite(hit)||hit<-.001||hit>length+.001)continue;
   const at=clamp(hit,0,length);
   if(!inside(at))out.push([Math.max(0,at-half),Math.min(length,at+half)]);
  }
  out.sort((a,b)=>a[0]-b[0]);
  const merged=[];
  for(const span of out){
   const previous=merged[merged.length-1];
   if(previous&&span[0]<=previous[1])previous[1]=Math.max(previous[1],span[1]);
   else merged.push(span);
  }
  return merged;
 }
 function straightSpans(a,b,crossings,recipe,width=2){
  const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
  if(!(length>0)||!recipe)return [];
  const x=dx/length,y=dy/length;
  const hitPositions=crossings.map(p=>(p.x-a.x)*x+(p.y-a.y)*y);
  return protectedSpans(length,hitPositions,recipe,width).map(s=>s.map(p=>({x:a.x+x*p,y:a.y+y*p})));
 }
 // Screen coordinates (positive y down), same start and sweep as the path.
 function circularSpans(center,r,start,sweep,crossings,recipe,width=2){
  if(!(r>0)||!sweep||!recipe)return [];
  const tau=Math.PI*2,sign=Math.sign(sweep);
  const hits=crossings.map(p=>{
   const angle=Math.atan2(p.y-center.y,p.x-center.x);
   const fromStart=mod(sign*(angle-start),tau);
   return (fromStart>=tau-1e-10?0:fromStart)*r;
  });
  const point=distance=>{
   const angle=start+sign*distance/r;
   return {x:center.x+r*Math.cos(angle),y:center.y+r*Math.sin(angle)};
  };
  return protectedSpans(Math.abs(sweep)*r,hits,recipe,width).map(s=>({
   start:point(s[0]),end:point(s[1]),sweep:Number(sign>0),large:Number(s[1]-s[0]>r*Math.PI)
  }));
 }
 return {pattern,protectedSpans,straightSpans,circularSpans};
});
