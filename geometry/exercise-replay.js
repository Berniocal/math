/* Translate the exercise's geometric stages into Geometry's own replay patches. */
((root,factory)=>{const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.GeometryExerciseReplay=api;})(globalThis,()=>{
 'use strict';
 const styles={given:2,result:2.4,helper:1.10,thinCircle:1.10};
 const tau=Math.PI*2;
 const radial=(p,r,a)=>({x:p.x+r*Math.cos(a),y:p.y+r*Math.sin(a)});
 function curveSegments(center,r,start,sweep){
  const n=Math.max(2,Math.ceil(Math.abs(sweep)*Math.max(10,Math.sqrt(Math.abs(r)))));
  let prior=radial(center,r,start);const a=[];
  for(let i=1;i<=n;i++){const next=radial(center,r,start+sweep*i/n);a.push([prior,next]);prior=next;}
  return a;
 }
 function clipSegment(a,b,box,interval=false){
  // Segment/rectangle clipping, including the whitespace between glyphs.
  let lo=0,hi=1;
  for(const [x,v,low,high] of [[a.x,b.x-a.x,box.l,box.r],[a.y,b.y-a.y,box.t,box.b]]){
   if(Math.abs(v)<1e-8){if(x<low||x>high)return null;continue;}
   const u=(low-x)/v,w=(high-x)/v;
   lo=Math.max(lo,Math.min(u,w));hi=Math.min(hi,Math.max(u,w));if(lo>hi)return null;
  }
  return !interval||[lo,hi].map(t=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t}));
 }
 // Clip an infinite supporting line to the actual rectangular sketch area.
 function sketchLineEnds(a,b,bounds){
  const dx=b.x-a.x,dy=b.y-a.y;if(Math.hypot(dx,dy)<1e-8)return null;
  let lo=-Infinity,hi=Infinity;
  for(const [x,v,low,high] of [[a.x,dx,bounds.x,bounds.right],[a.y,dy,bounds.y,bounds.bottom]]){
   if(Math.abs(v)<1e-8){if(x<low||x>high)return null;continue;}
   const u=(low-x)/v,w=(high-x)/v;lo=Math.max(lo,Math.min(u,w));hi=Math.min(hi,Math.max(u,w));
   if(lo>hi)return null;
  }
  return [lo,hi].map(t=>({x:a.x+dx*t,y:a.y+dy*t}));
 }
 function hitsBox(a,b,box){return !!clipSegment(a,b,box);}
 // Put a stroke label near either visible end, with clearance for the whole glyph.
 function lineLabelSeats(ends,bounds,w,h){
  const [a,b]=ends,dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
  if(len<1e-8)return null;
  const n={x:-dy/len,y:dx/len},gap=6+Math.abs(n.x)*w/2+Math.abs(n.y)*h/2;
  const fit={l:bounds.x+w/2+3,r:bounds.right-w/2-3,t:bounds.y+h/2+3,b:bounds.bottom-h/2-3};
  const seats=[],add=(gap,sign)=>{
   const q=p=>({x:p.x+sign*gap*n.x,y:p.y+sign*gap*n.y});
   const span=clipSegment(q(a),q(b),fit,true);
   if(span)seats.push(...span.map(p=>({x:p.x,y:p.y})));
  };
  if(fit.l>fit.r||fit.t>fit.b||!clipSegment(a,b,{l:bounds.x-5,r:bounds.right+5,t:bounds.y-5,b:bounds.bottom+5}))return null;
  add(gap,-1);add(gap,1);
  const midX=(bounds.x+bounds.right)/2;
  seats.sort((p,q)=>Math.abs(q.x-midX)-Math.abs(p.x-midX)||q.x-p.x||q.y-p.y);
  const narrow=Math.min(bounds.right-bounds.x,bounds.bottom-bounds.y);
  const close=(box,inset,clearance)=>{

   const x=(box.l+box.r)/2,y=(box.t+box.b)/2;
   return Math.min(x-bounds.x,bounds.right-x,y-bounds.y,bounds.bottom-y)<=inset&&
    Math.abs((x-a.x)*n.x+(y-a.y)*n.y)<=gap+clearance;
  };
  return seats.length?{seats,accept:box=>close(box,Math.min(63,narrow*.19),13),
   backup:box=>close(box,Math.min(125,narrow*.26),31)}:null;
 }
 function outsideCircleBox(center,r,box){
  const x=Math.max(box.l,Math.min(box.r,center.x)),y=Math.max(box.t,Math.min(box.b,center.y));
  return Math.hypot(x-center.x,y-center.y)>r+1;
 }
 function polygonSideGeometry(points,i){
  const a=points[i],b=points[(i+1)%points.length];
  if(!a||!b)return null;
  const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
  // Winding, not the centroid: a concave side can face the centroid.
  const winding=points.reduce((sum,p,j)=>{
   const q=points[(j+1)%points.length];
   return sum+(p.x-a.x)*(q.y-a.y)-(p.y-a.y)*(q.x-a.x);
  },0);
  if(len<1e-8||Math.abs(winding)<1e-8)return null;
  const sign=Math.sign(winding);
  return {a,normal:{x:sign*dy/len,y:-sign*dx/len}};
 }
 function outsideSideBox(points,side,box){
  const {a,normal:n}=side;
  const corners=[{x:box.l,y:box.t},{x:box.r,y:box.t},{x:box.l,y:box.b},{x:box.r,y:box.b}];
  if(corners.some(p=>(p.x-a.x)*n.x+(p.y-a.y)*n.y<1))return false;
  // Another part of a concave polygon can reach across this side's line.
  return outsidePolygonBox(points,box);
 }
 function outsidePolygonBox(points,box){
  let inside=false;
  const p={x:box.l,y:box.t};
  for(let i=0;i<points.length;i++){
   const u=points[i],v=points[(i+1)%points.length];
   if(hitsBox(u,v,box))return false;
   if((u.y>p.y)!==(v.y>p.y)&&p.x<(v.x-u.x)*(p.y-u.y)/(v.y-u.y)+u.x)inside=!inside;
  }
  return !inside;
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
 // The caller supplies real glyph boxes and stroke half-widths in screen
 // pixels. Existing anchors stay put whenever they are already readable.
 function placeReadableLabels(labels,strokes,bounds,obstacles=[]){
  const occupied=obstacles.slice(),out=[];
  const touching=(a,b)=>a.l<=b.r&&a.r>=b.l&&a.t<=b.b&&a.b>=b.t;
  const grow=(a,p)=>({l:a.l-p,r:a.r+p,t:a.t-p,b:a.b+p});
  const segments=strokes.map(([a,b,pad])=>({a,b,pad,box:grow({l:Math.min(a.x,b.x),r:Math.max(a.x,b.x),t:Math.min(a.y,b.y),b:Math.max(a.y,b.y)},pad)}));
  for(const label of labels){
   const {x:ox,y:oy,w,h}=label;
   const box=(x,y)=>({l:x-w/2,r:x+w/2,t:y-h/2,b:y+h/2});
   const searchBox=grow(box(ox,oy),160),near=segments.filter(({box})=>touching(box,searchBox));
   let candidates=near;
   const free=z=>!occupied.some(o=>touching(grow(z,2),o))&&
    !candidates.some(({a,b,pad,box})=>touching(box,z)&&hitsBox(a,b,grow(z,pad)));
   const seen=new Set();
   let best=null,dist=Infinity,accept=label.accept;
   const tryAt=(u,v)=>{
    const x=Math.max(bounds.x+w/2,Math.min(bounds.right-w/2,u)),y=Math.max(bounds.y+h/2,Math.min(bounds.bottom-h/2,v));
    if(x+w/2>bounds.right||y+h/2>bounds.bottom)return;
    const d=(x-ox)**2+(y-oy)**2,key=Math.round(x*2)+':'+Math.round(y*2);
    if(d>=dist||seen.has(key))return;seen.add(key);
    const z=box(x,y);
    if(accept&&!accept(z))return;
    if((!touching(searchBox,z)||z.l<searchBox.l||z.r>searchBox.r||z.t<searchBox.t||z.b>searchBox.b)&&candidates===near){
     candidates=segments;const clear=free(z);candidates=near;if(!clear)return;
    }else if(!free(z))return;
    best={x,y};dist=d;
   };
   if(label.seats){
    // Try all ends first; a second edge is better than moving inward past a note.
    for(const seat of label.seats){tryAt(seat.x,seat.y);if(best)break;}
   }else tryAt(ox,oy);
   if(!best&&label.seats){
    for(let r=5;r<=65&&!best;r+=5)for(const seat of label.seats){
     for(let i=0;i<16;i++){const a=i*tau/16;tryAt(seat.x+r*Math.cos(a),seat.y+r*Math.sin(a));}
     if(best)break;
    }
   }
   if(!label.seats&&dist>0)for(let r=5;r<=145;r+=5){
    for(let i=0;i<24;i++){
     const a=i*tau/24;tryAt(ox+r*Math.cos(a),oy+r*Math.sin(a));
    }
    if(best)break;
   }
   if(!best){
    candidates=segments;seen.clear();
    for(let y=bounds.y;y<=bounds.bottom;y+=8)for(let x=bounds.x;x<=bounds.right;x+=8)tryAt(x,y);
   }
   if(!best&&label.backup){
    accept=label.backup;seen.clear();
    for(let r=5;r<=135&&!best;r+=5)for(const seat of label.seats){
     for(let i=0;i<24;i++){const a=i*tau/24;tryAt(seat.x+r*Math.cos(a),seat.y+r*Math.sin(a));}
     if(best)break;
    }
   }
   if(best)occupied.push(box(best.x,best.y));
   out.push(best);
  }
  return out;
 }
 function nativeAngle([x,y,r,start,sweep,mode,right,marked]){
  const center={x,y};
  if(marked)return {c:center,u:start,v:start+sweep,angle:sweep,mode,r};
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
    if(Math.hypot(a.x-c.x,a.y-c.y)>.025||length<.001)continue;
    const d=Math.atan2(b.y-a.y,b.x-a.x);
    if([u,v].some(z=>Math.abs(Math.atan2(Math.sin(d-z),Math.cos(d-z)))<.03))return true;
   }
   return false;
  });
 }
 const clean=s=>String(s||'').replace(/<\/?(?:sub|sup|i)>/gi,'').slice(0,1000);
 const delta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
 const angleDir=(from,to)=>Math.atan2(to.y-from.y,to.x-from.x);
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const letter=s=>String(s||'').match(/^[A-Z]/)?.[0]||'';
 const pair=(a,b)=>[a,b].sort().join(':');
 const compare=(a,b)=>a.localeCompare(b,'cs',{numeric:true});
 const normAngle=a=>(a%tau+tau)%tau;
 // Keep compass construction visible. A helper circle is drawn as a native
 // arc only when named points establish which part of the locus is needed.
 function compassStages(frames){
  const witnesses=frames.flatMap(f=>f.points.filter(p=>p[2])),circles=new Map(),arcs=new Map();
  const cut=(entry)=>{
   const [x,y,r,mode]=entry;
   if(mode!=='helper')return entry;
   const angles=[...new Set(witnesses.filter(([a,b])=>Math.abs(Math.hypot(a-x,b-y)-r)<.002)
    .map(([a,b])=>+normAngle(Math.atan2(b-y,a-x)).toFixed(7)))].sort((a,b)=>a-b);
   if(!angles.length)return entry;
   let gap=-1,start=angles[0];
   for(let i=0;i<angles.length;i++){
    const next=i+1<angles.length?angles[i+1]:angles[0]+tau,diff=next-angles[i];
    if(diff>gap){gap=diff;start=next;}
   }
   const margin=Math.max(Math.PI/15,Math.min(Math.PI/7,.65/r));
   const span=tau-gap+2*margin;
   return span>=tau*.80?entry:[x,y,r,mode,normAngle(start-margin),span,entry[4],entry[5]];
  };
  return frames.map(f=>{
   for(const c of f.circles){
    const key=c.slice(0,3).join(':');
    if(!circles.has(key)||c[3]!=='helper')circles.set(key,cut(c));
   }
   for(const a of f.arcs)if(!a[6]&&!nativeAngle(a))arcs.set(a.slice(0,5).join(':'),a);
   return {...f,circles:[...circles.values()],arcs:[...arcs.values(),...f.arcs.filter(a=>a[6]||nativeAngle(a))]};
  });
 }
 // Three atlas items had a final diagram missing vertices or did not use
 // the quantities printed in the assignment. Construct them from exact
 // quantities instead of giving names to inconsistent geometry.
 function exactStages(id,source){
  const audited=auditedStages(id,source);if(audited)return audited;
  const alternatives=alternativeStages(id);if(alternatives)return alternatives;
  const pt=(x,y)=>({x,y}),sub=(a,b)=>pt(a.x-b.x,a.y-b.y),dot=(a,b)=>a.x*b.x+a.y*b.y,add=(a,b)=>pt(a.x+b.x,a.y+b.y),mul=(a,n)=>pt(a.x*n,a.y*n);
  const cross=(a,b)=>a.x*b.y-a.y*b.x;
  const intersection=(a,u,b,v)=>add(a,mul(u,cross(sub(b,a),v)/cross(u,v)));
  const projection=(p,a,b)=>add(a,mul(sub(b,a),dot(sub(p,a),sub(b,a))/dot(sub(b,a),sub(b,a))));
  const midpointForGuide=(a,b)=>mul(add(a,b),.5);
  const angleEntry=(P,a,b,tag)=>{
   const u=angleDir(P,a),v=angleDir(P,b);
   return [P.x,P.y,.48,u,delta(v,u),'helper',false,true,tag];
  };
  if(id==='tri-abva'||id==='tri-acva'){
   const B=pt(0,0),C=pt(6,0),center=id==='tri-abva'?C:B;
   const A=pt(center.x+(center===C?-3:3),-4),Q=pt(center.x+(center===C?3:-3),-4);
   const names=[['B',B],['C',C]],base=[[0,0,6,0,'given']],guide=[-5,-4,11,-4,'helper','parallel-to-BC'];
   const circle=[center.x,0,5,'helper'];
   const frame=(points,edges,circles=[])=>({points:points.map(([l,p])=>[p.x,p.y,l]),edges,circles,arcs:[]});
   const result=p=>[[p.x,p.y,B.x,B.y,'result'],[p.x,p.y,C.x,C.y,'result']];
   const both=[...names,['A_1',A],['A_2',Q]],support=[...base,guide];
   return [frame(names,base),frame(names,support),frame(names,support,[circle]),
    frame(both,support,[circle]),frame(both,[...support,...result(A),...result(Q)],[circle])];
  }
  if(id==='tri-r-angles'){
   const r=1.5,I=pt(0,0),P=pt(0,r),beta=55*Math.PI/180,gamma=65*Math.PI/180;
   const B=pt(-r/Math.tan(beta/2),r),C=pt(r/Math.tan(gamma/2),r);
   const A=intersection(B,pt(Math.cos(beta),-Math.sin(beta)),C,pt(-Math.cos(gamma),-Math.sin(gamma)));
   const Q=projection(I,A,B),R=projection(I,C,A);
   const points={I,P,Q,R,A,B,C},base=[['I',I],['P',P]];
   const at=(p,mode='given')=>[p.x,p.y,r,mode];
   const tangents=[P,Q,R].map(T=>{
    const U=pt(-T.y,T.x),a=add(T,mul(U,3.8)),b=add(T,mul(U,-3.8));
    return [a.x,a.y,b.x,b.y,'helper'];
   });
   const radii=[['I','P'],['I','Q'],['I','R']].map(([a,b])=>[points[a].x,points[a].y,points[b].x,points[b].y,'helper']);
   const marks=[P,Q,R].map(T=>[T.x,T.y,.18,angleDir(T,I),Math.PI/2,'helper',true]);
   const angles=[angleEntry(I,P,Q,'PIQ'),angleEntry(I,P,R,'PIR')];
   const frame=(names,edges=[],arcs=[])=>({points:names.map(k=>[points[k].x,points[k].y,k]),edges,circles:[at(I)],arcs});
   return [frame(base.map(x=>x[0]),radii.slice(0,1)),frame(['I','P','Q','R'],radii,angles),
    frame(['I','P','Q','R'],[...radii,...tangents],marks),
    frame(['I','P','Q','R','A','B','C'],[...radii,...tangents],marks),
    frame(['I','P','Q','R','A','B','C'],[...radii,...tangents,...[[A,B],[B,C],[C,A]].map(([a,b])=>[a.x,a.y,b.x,b.y,'result'])],marks)];
  }
  if(id==='quad-par-efw'){
   const S=pt(0,0),A=pt(-2.1,0),C=pt(2.1,0),theta=Math.PI*70/180;
   const B=radial(S,4.8,theta),D=mul(B,-1),X=radial(S,1.45,theta);
   const points={A,B,C,D,S,X};
   const e=(a,b,t)=>[points[a].x,points[a].y,points[b].x,points[b].y,t];
   const base=[e('A','C','given')],arcs=[angleEntry(S,A,X,'ASX')],circle=[[0,0,4.8,'helper']];
   const guide=[B.x*1.35,B.y*1.35,D.x*1.35,D.y*1.35,'helper'];
   const frame=(names,edges=base,circles=[],a=[])=>({points:names.map(k=>[points[k].x,points[k].y,k]),edges,circles,arcs:a});
   const result=['AB','BC','CD','DA'].map(([a,b])=>e(a,b,'result'));
   return [frame(['A','C']),frame(['A','C','S']),frame(['A','C','S','X'],[...base,guide],[],arcs),
    frame(['A','C','S','X'],[...base,guide],circle,arcs),frame(['A','B','C','D','S','X'],[...base,guide,e('B','D','given')],circle,arcs),
    frame(['A','B','C','D','S','X'],[...base,e('B','D','given'),...result],circle,arcs)];
  }
  if(id==='quad-rho-ev'){
   const theta=Math.asin(3.7/4);
   const X=pt(-9,2),Y=pt(-5,2),S=midpointForGuide(X,Y);
   const Z=radial(X,4*Math.cos(theta),-theta);
   const A=pt(-2,0),C=pt(2,0),B=pt(0,2*Math.tan(theta)),D=pt(0,-2*Math.tan(theta));
   const V=radial(A,1.3,theta),W=radial(A,1.3,-theta);
   const coords={X,Y,S,Z,A,B,C,D,V,W};
   const e=([a,b],m)=>[coords[a].x,coords[a].y,coords[b].x,coords[b].y,m];
   const base=[e('XY','given')],circles=[[S.x,S.y,2,'helper'],[Y.x,Y.y,3.7,'helper']];
   const guide=[...base,e('AC','given')];
   const angles=[angleEntry(A,C,V,'CAV'),angleEntry(A,C,W,'CAW')];
   const rays=[e('AV','helper'),e('AW','helper')],parallels=[e('CB','helper'),e('CD','helper')];
   const frame=(labels,edges,c=[],arcs=[])=>({points:[...labels].map(k=>[coords[k].x,coords[k].y,k]),edges,circles:c,arcs});
   return [frame('XYSZ',base,circles),frame('XYSZAC',guide,circles),frame('XYSZACVW',[...guide,...rays],circles,angles),
    frame('XYSZACVW',[...guide,...rays,...parallels],circles,angles),
    frame('XYSZACVWBD',[...guide,...rays,...parallels,...['AB','BC','CD','DA'].map(x=>e(x,'result'))],circles,angles)];
  }
  if(id==='quad-quad-3s2d'){
   const A=pt(0,0),C=pt(7,0),B=pt((25-16+49)/14,0);B.y=-Math.sqrt(25-B.x**2);
   const unit=mul(sub(C,B),1/4),center=add(B,mul(unit,(36-25+16)/8)),off=Math.sqrt(36-(27/8)**2);
   const v=mul(pt(-unit.y,unit.x),off),D=[add(center,v),sub(center,v)].find(p=>p.y>0);
   const points={A,B,C,D},A5=[0,0,5,'helper'],C4=[7,0,4,'helper'],B6=[B.x,B.y,6,'helper'],C5=[7,0,5,'helper'];
   const e=([a,b],t)=>[points[a].x,points[a].y,points[b].x,points[b].y,t];
   const base=[e('AC','given')],first=[A5,C4],all=[...first,B6,C5];
   const frame=(names,edge=base,circles=[])=>({points:[...names].map(k=>[points[k].x,points[k].y,k]),edges:edge,circles,arcs:[]});
   return [frame('AC'),frame('AC',base,first),frame('ABC',base,first),frame('ABC',base,all),frame('ABCD',base,all),
    frame('ABCD',[...base,...['AB','BC','CD','DA'].map(z=>e(z,'result'))],all)];
  }
  return null;
 }
 // Rebuild these worksheets from the givens so both intersections generate
 // separate solutions, not a reflected copy of the first outline.
 // A worksheet may use the atlas coordinates as a witness, not its order.
 // Author each dependency explicitly before showing the point it determines.
 function auditedStages(id,source){
  if(!source?.length)return null;
  const P=new Map(),edges=[],circles=[],arcs=[],stages=[];
  const old=Object.fromEntries(source.flatMap(f=>f.points.filter(p=>p[2]).map(([x,y,l])=>[l,[x,y]])));
  const at=n=>P.get(n)||old[n], put=(n,p=at(n))=>P.set(n,p);
  const mid=(a,b)=>a.map((v,i)=>(v+b[i])/2),d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const stage=()=>stages.push({points:[...P].map(([l,[x,y]])=>[x,y,l]),edges:[...edges],circles:[...circles],arcs:[...arcs]});
  const marker=(n,p=at(n))=>{put(n,p);stage();};
  const edge=(a,b,mode='given')=>[...at(a),...at(b),mode];
  const seg=(a,b,mode='given')=>{put(a);put(b);edges.push(edge(a,b,mode));stage();};
  const guide=(through,towards,recipe)=>{const a=at(through),b=typeof towards==='string'?at(towards):towards;
   edges.push([...a,...b,'helper',recipe]);stage();};
  const segmentBisector=(a,b,through,towards)=>{
   const A=at(a),B=at(b),M=mid(A,B),T=at(towards),length=d(A,B),r=length*.64;
   const n=[-(B[1]-A[1])/length,(B[0]-A[0])/length];
   const sign=(T[0]-M[0])*n[0]+(T[1]-M[1])*n[1]>0?-1:1;
   const h=Math.sqrt(r*r-length*length/4);
   const cross=M.map((v,i)=>v+sign*h*n[i]);
   for(const p of [A,B]){
    const aim=Math.atan2(cross[1]-p[1],cross[0]-p[0]);
    circles.push([...p,r,'helper',aim-.31,.62]);stage();
   }
   const name=['U','W','X','Y','Z'].find(p=>!P.has(p)&&!old[p]);
   marker(name,cross);
   guide(name,through,'bisector-to-'+a+b);
  };
  const line=(a,b)=>{edges.push([...at(a),...at(b),'helper','line-through']);stage();};
  const circle=(a,r,mode='helper',ref=null,reason=null)=>{circles.push([...at(a),r,mode,ref,reason]);stage();};
  const thales=(n,a,b)=>{marker(n,mid(at(a),at(b)));circle(n,d(at(a),at(b))/2,'thinCircle',a,'Thaletova kružnice nad '+a+b);};
  const angle=(a,b,c,through=at(c),reason=null)=>{
   const [x,y]=at(b),u=Math.atan2(at(a)[1]-y,at(a)[0]-x),v=Math.atan2(through[1]-y,through[0]-x);
   arcs.push([x,y,.58,u,delta(v,u),'helper',false,true,a+b+c,reason]);stage();
  };
  const close=(...names)=>{names.forEach((v,i)=>edges.push(edge(v,names[(i+1)%names.length],'result')));stage();};
  const loc=(a,b,o,side,deg)=>{
   const A=at(a),B=at(b),dx=B[0]-A[0],dy=B[1]-A[1],t=side*Math.tan((90-deg)*Math.PI/180);
   const O=[(A[0]+B[0]-t*dy)/2,(A[1]+B[1]+t*dx)/2];
   const why='90° − '+deg+'°';
   angle(b,a,'X',O,why);angle(a,b,'Y',O,why);
   marker(o,O);circle(o,d(O,A),'thinCircle',a);
  };
  if(id==='tri-b-alpha-va'||id==='tri-b-beta-va'){
   seg('A','C');
   if(id==='tri-b-alpha-va')angle('C','A','X',at('B'));
   else {const A=at('A'),C=at('C'),B=at('B');loc('A','C','O',Math.sign((C[0]-A[0])*(B[1]-A[1])-(C[1]-A[1])*(B[0]-A[0])),69);}
   thales('N','A','C');circle('A',3.3);marker('H');seg('A','H','helper');
   guide('C','H','perp-to-AH');marker('B');close('A','B','C');return stages;
  }
  if(id==='tri-a-alpha-va'||id==='tri-a-alpha-ta'||id==='tri-b-beta-ta'){
   if(id==='tri-b-beta-ta'){seg('A','C');loc('A','C','O',-1,69);marker('C′');circle('C′',7.2,'helper',null,'2 · 3,6 cm');marker('B');}
   else{
    seg('B','C');loc('B','C','O',-1,74);
    const B=at('B'),C=at('C'),A=at('A'),other=[B[0]+C[0]-A[0],A[1]];
    if(id.endsWith('-va'))guide('A',[A[0]+2,A[1]],'parallel-to-BC');
    else{marker('M');circle('M',3.5);}
    for(const [name,q] of [['A_1',A],['A_2',other]]){marker(name,q);close(name,'B','C');}
    return stages;
   }
   close('A','B','C');return stages;
  }
  if(id==='tri-a-tb-tc'){
   seg('B','C');marker('M');circle('B',10/3,'helper',null,'⅔ · 5 cm');circle('C',3.2,'helper',null,'⅔ · 4,8 cm');marker('G');line('M','G');
   circle('G',2*d(at('M'),at('G')),'helper','M','2 · |GM|');
   marker('A');close('A','B','C');return stages;
  }
  if(id==='tri-circum-a-va'){
   const [x,y]=at('B'),[X,Y]=at('C');
   marker('O',[(x+X)/2,y-Math.sqrt(16-9)]);circle('O',4,'given');marker('B');
   circle('B',6);marker('C');seg('B','C');guide('A',[x+1,at('A')[1]],'parallel-to-BC');
   marker('A');close('A','B','C');return stages;
  }
  if(id==='tri-circum-angles'){
   marker('O');circle('O',4,'given');marker('B');
   angle('B','O','X',at('C'),'2 · (180° − 55° − 65°)');
   marker('C');angle('B','O','Y',at('A'),'2 · 65°');marker('A');close('A','B','C');return stages;
  }
  if(id==='quad-sq-e'||id==='quad-rho-ef'||id==='quad-rec-ew'||id==='quad-par-efw'){
   const par=id==='quad-par-efw',rec=id==='quad-rec-ew';
   seg('A','C');marker('S');
   if(rec||par){
    if(par){const [x,y]=at('S'),theta=70*Math.PI/180;old.B=[x+4.8*Math.cos(theta),y+4.8*Math.sin(theta)];old.D=[2*x-old.B[0],2*y-old.B[1]];}
    const S=at('S'),B=at('B');angle('A','S','X',B);
    // X is the named endpoint of the angle arm, not an arbitrary extra point.
    put('X',[S[0]+Math.max(.85,.58*1.72)*(B[0]-S[0])/d(S,B),S[1]+Math.max(.85,.58*1.72)*(B[1]-S[1])/d(S,B)]);
    line('S','X');
   }else segmentBisector('A','C','S','B');
   circle('S',d(at('S'),at('B')),'helper',id==='quad-sq-e'||rec?'A':null,par?'9,6 cm : 2':id==='quad-rho-ef'?'6 cm : 2':null);
   marker('B');marker('D');close('A','B','C','D');return stages;
  }
  if(id==='quad-kite-abf'){
   seg('B','D');marker('S');segmentBisector('B','D','S','A');circle('B',5);marker('A');circle('B',4);marker('C');close('A','B','C','D');return stages;
  }
  if(id==='quad-rtrap-acv'){
   seg('A','B');guide('A','D','perp-to-AB');circle('A',4);marker('D');guide('D','C','parallel-to-AB');circle('D',5);marker('C');close('A','B','C','D');return stages;
  }
  if(id==='quad-par-abe'){
   seg('A','B');circle('A',7);circle('B',2.5);marker('C');seg('B','C','helper');guide('C','D','parallel-to-AB');guide('A','D','parallel-to-BC');marker('D');close('A','B','C','D');return stages;
  }
  if(id==='quad-trap-acba'||id==='quad-trap-abcd'||id.startsWith('quad-itrap-ac')){
   if(!['quad-trap-acba','quad-trap-abcd','quad-itrap-acv','quad-itrap-acb','quad-itrap-acbeta'].includes(id))return null;
   const it=id.startsWith('quad-itrap'),A=at('A'),B=at('B'),D=at('D'),C=at('C'),a=d(A,B),c=d(D,C);
   const offset=(a-c)/(it?2:1),E=[A[0]+offset,A[1]],length=n=>n.toLocaleString('cs-CZ',{maximumFractionDigits:2})+' cm';
   seg('A','B');circle('A',offset,'helper',null,it?'('+length(a)+' − '+length(c)+') : 2':length(a)+' − '+length(c));
   marker('E',E);
   if(id==='quad-trap-acba'||id==='quad-itrap-acbeta')angle('B','A','X',D);
   else if(id==='quad-trap-abcd'||id==='quad-itrap-acb')circle('A',d(A,D));
   else guide('E',[E[0],D[1]],'perp-to-AB');
   if(id==='quad-itrap-acbeta'||id==='quad-itrap-acb')guide('E',[E[0],D[1]],'perp-to-AB');
   if(id==='quad-itrap-acv')guide('D',[D[0]+1,D[1]],'parallel-to-AB');
   else if(!it)circle('E',d(B,C));
   marker('D');
   if(id!=='quad-itrap-acv')guide('D','C','parallel-to-AB');
   circle('D',c);marker('C');close('A','B','C','D');return stages;
  }
  if(id==='quad-quad-abcag'){
   seg('B','C');angle('B','C','X',at('D'));circle('C',7.5);marker('D');seg('B','D','helper');
   thales('E','B','D');circle('B',6);marker('A');close('A','B','C','D');return stages;
  }
  if(id==='quad-quad-rightv'){
   seg('U','X');circle('U',6.5);circle('X',2);marker('T');thales('S','U','X');
   circle('T',4);marker('V');close('T','U','V','X');return stages;
  }
  if(id==='quad-trap-acvdelta'){
   const A=at('A'),D=at('D');seg('A','B');guide('D',[D[0]+1,D[1]],'parallel-to-AB');
   angle('B','A','X',D,'180° − 106°');marker('D');circle('D',d(at('C'),D));marker('C');close('A','B','C','D');return stages;
  }
  if(id==='quad-rho-ev'){
   const f=exactStages(id).at(-1);for(const [x,y,l] of f.points)old[l]=[x,y];
   seg('X','Y');thales('S','X','Y');circle('Y',3.7);marker('Z');angle('Y','X','Z');
   seg('A','C');angle('C','A','V',at('V'),'|∡CAV| = |∡YXZ|');angle('C','A','W',at('W'),'|∡CAW| = |∡YXZ|');
   guide('C','B','helper');guide('C','D','helper');marker('B');marker('D');close('A','B','C','D');return stages;
  }
  if(id==='tri-r-a-beta'){
   const B=at('B'),C=at('C'),I=at('I'),A=at('A'),theta=Math.PI/180;
   seg('B','C');angle('C','B','X',[B[0]+Math.cos(50*theta),B[1]-Math.sin(50*theta)]);
   angle('C','B','Y',[B[0]+Math.cos(25*theta),B[1]-Math.sin(25*theta)],'50° : 2');
   guide('I',[I[0]+1,I[1]],'parallel-to-BC');marker('I');circle('I',1.4,'given');seg('C','I','helper');thales('M','C','I');
   const u=[A[0]-C[0],A[1]-C[1]],t=((I[0]-C[0])*u[0]+(I[1]-C[1])*u[1])/(u[0]**2+u[1]**2);
   marker('T',[C[0]+t*u[0],C[1]+t*u[1]]);line('C','T');marker('A');close('A','B','C');return stages;
  }
  if(id==='tri-r-angles'){
   const I=[0,0],P=[0,1.5],polar=a=>[1.5*Math.cos(a),1.5*Math.sin(a)];
   const contact=(angle,side)=>polar((90+side*(180-angle))*Math.PI/180);
   const sequence=[['Q','X',contact(55,1),'180° − 55°'],['R','Y',contact(65,-1),'180° − 65°']];
   const tangent=n=>{const [x,y]=at(n);guide(n,[x+y,y-x],'perp-to-I'+n);};
   put('I',I);put('P',P);seg('I','P');circle('I',1.5,'thinCircle','P');tangent('P');
   for(const [name,ray,q,reason] of sequence){
    angle('P','I',ray,q,reason);marker(name,q);seg('I',name,'helper');tangent(name);
   }
   const intersect=([x,y],[X,Y])=>{const t=2.25/(x*Y-y*X);return [(Y-y)*t,(x-X)*t];};
   marker('A',intersect(at('Q'),at('R')));marker('B',intersect(P,at('Q')));marker('C',intersect(P,at('R')));
   close('A','B','C');return stages;
  }
  return null;
 }
 function alternativeStages(id){
  const pt=(x,y)=>[x,y],P=new Map(),edges=[],circles=[],arcs=[],stages=[];
  const stage=()=>stages.push({points:[...P].map(([l,[x,y]])=>[x,y,l]),edges:[...edges],circles:[...circles],arcs:[...arcs]});
  const put=(name,[x,y])=>{P.set(name,pt(x,y));};
  const edge=(a,b,mode='given')=>[...P.get(a),...P.get(b),mode];
  const line=(a,b,recipe)=>{const [x,y]=P.get(a),[X,Y]=P.get(b);edges.push([x,y,X+(X-x)*.2,Y+(Y-y)*.2,'helper',recipe]);stage();};
  const circle=(a,r,mode='helper')=>{circles.push([...P.get(a),r,mode]);stage();};
  const close=(...names)=>{names.forEach((v,i)=>edges.push(edge(v,names[(i+1)%names.length],'result')));stage();};
  if(['tri-b-va-ta','tri-b-va-tb','tri-b-va-tc'].includes(id)){
   const h=3.3,x=Math.sqrt(25-h*h),y=h/2,isA=id.endsWith('-ta'),isB=id.endsWith('-tb');
   put('A',[0,-y]);put('C',[x,y]);edges.push(edge('A','C'));stage();
   put('N',[x/2,0]);stage();
   circles.push([...P.get('N'),2.5,'thinCircle','A','Thaletova kružnice nad AC']);stage();circle('A',h);
   put('H',[0,y]);stage();
   edges.push(edge('A','H','helper'));stage();
   line('C','H','perp-to-AH');
   if(!isA&&!isB){edges.push([x/2,0,x/2+2,0,'helper','perp-to-AH']);stage();}
   if(isA)circle('A',3.6);
   else if(isB)circle('N',5);
   else circle('C',5.2);
   for(const [j,s] of [[1,-1],[2,1]]){
    const B='B_'+j;
    if(isB){put(B,[x/2+s*Math.sqrt(25-y*y),y]);stage();}
    else if(isA){const M='M_'+j,m=s*Math.sqrt(3.6**2-h*h);put(M,[m,y]);stage();put(B,[2*m-x,y]);stage();}
    else{const M='M_'+j,m=x+s*Math.sqrt(5.2**2-y*y);put(M,[m,0]);stage();put(B,[2*m,y]);stage();}
    close('A',B,'C');
   }
   return stages;
  }
  if(id==='tri-a-va-tb'){
   put('B',[0,0]);put('C',[6,0]);edges.push(edge('B','C'));stage();
   // The midpoint of AC is halfway between BC and the line of height 4.
   edges.push([-6,2,7,2,'helper','parallel-to-BC','4 cm : 2']);stage();circle('B',5);
   for(const [j,sign] of [[1,1],[2,-1]]){
    const N='N_'+j,A='A_'+j,x=sign*Math.sqrt(25-4);
    put(N,[x,2]);stage();put(A,[2*x-6,4]);stage();
    close(A,'B','C');
   }
   return stages;
  }
  if(id==='tri-b-gamma-ta'){
   put('A',[5,0]);put('C',[0,0]);edges.push(edge('A','C'));stage();
   const theta=40*Math.PI/180,u=Math.cos(theta),v=-Math.sin(theta),center=5*u;
   const shift=Math.sqrt(3.6**2-(5*v)**2);
   arcs.push([0,0,.7,0,-theta,'helper',false,true,'ACX']);stage();circle('A',3.6);
   for(const [j,sign] of [[1,1],[2,-1]]){
    const M='M_'+j,B='B_'+j,d=center+sign*shift;
    put(M,[d*u,d*v]);stage();put(B,[2*d*u,2*d*v]);stage();
    close('A',B,'C');
   }
   return stages;
  }
  if(id==='tri-circum-ab'){
   const h=Math.sqrt(16-9),C=pt(3,h),theta=Math.atan2(h,3),alpha=2*Math.asin(5/8);
   put('O',[0,0]);stage();circle('O',4,'given');put('C',C);stage();
   circle('C',6);put('B',[-3,h]);stage();
   edges.push(edge('B','C'));stage();circle('C',5);
   for(const [i,s] of [[1,-1],[2,1]]){
    const A='A_'+i;put(A,[4*Math.cos(theta+s*alpha),4*Math.sin(theta+s*alpha)]);stage();
    close(A,'B','C');
   }
   return stages;
  }
  if(id==='quad-par-ave'||id==='quad-trap-acvb'){
   const par=id==='quad-par-ave',a=par?4.5:9,h=par?2:3.5,c=par?a:5;
   put('A',[0,h/2]);put('B',[a,h/2]);edges.push(edge('A','B'));stage();
   edges.push([-4,-h/2,a+4,-h/2,'helper','parallel-to-AB']);stage();
   circle(par?'A':'B',par?3:4.5);
   for(const [i,s] of [[1,par?1:-1],[2,par?-1:1]]){
    const C='C_'+i,D='D_'+i,x=par?s*Math.sqrt(9-h*h):a+s*Math.sqrt(4.5**2-h*h);
    put(C,[x,-h/2]);stage();circle(C,c);
    put(D,[x-c,-h/2]);stage();
    close('A','B',C,D);
   }
   return stages;
  }
  return null;
 }
 const compassTransfers={
  'tri-b-beta-ta':[['C′','A','C']],
  'tri-a-va-tb':[['A_1','N_1','C'],['A_2','N_2','C']],
  'tri-b-alpha-ta':[['B','M','C']],
  'tri-b-gamma-ta':[['B_1','M_1','C'],['B_2','M_2','C']],
  'tri-b-va-ta':[['B_1','M_1','C'],['B_2','M_2','C']],
  'tri-b-va-tc':[['B_1','M_1','A'],['B_2','M_2','A']],
  'tri-a-ta-tb':[['A','N','C']],
  'tri-3tez':[['T′','S','T'],['A','S','B']],
  'tri-bc-ta':[['C','M','B']],
  'quad-par-aef':[['C','S','A'],['D','S','B']],
 };
 const basicRatioPoints={
  'tri-3tez':[['T','S','C',3]],
  'tri-a-ta-tb':[['P','M','C',2]],
 };
 // Intentional segment midpoints in the original constructions. Coincidental
 // midpoints (e.g. the altitude foot between two mirror solutions) keep their names.
 const worksheetMidpoints={
  'tri-ab-ta':[['M','B','C']], 'tri-b-alpha-va':[['N','A','C']], 'tri-b-beta-va':[['N','A','C']],
  'tri-a-beta-ta':[['M','B','C']], 'tri-a-alpha-ta':[['M','B','C']],
  'tri-b-alpha-ta':[['N','A','C'],['M','B','C']],
  'tri-b-gamma-ta':[['M_1','B_1','C'],['M_2','B_2','C']],
  'tri-a-va-ta':[['M','B','C']], 'tri-a-va-tb':[['N_1','A_1','C'],['N_2','A_2','C']],
  'tri-b-va-ta':[['N','A','C'],['M_1','B_1','C'],['M_2','B_2','C']],
  'tri-b-va-tb':[['N','A','C']],
  'tri-b-va-tc':[['N','A','C'],['M_1','A','B_1'],['M_2','A','B_2']],
  'tri-a-tb-tc':[['M','B','C']], 'tri-a-ta-tb':[['M','B','C'],['P','M','C'],['N','A','C']],
  'tri-3tez':[['S','A','B']], 'tri-r-a-beta':[['M','C','I']], 'tri-bc-ta':[['M','A','D']],
  'quad-sq-e':[['S','A','C']], 'quad-rho-ef':[['S','A','C']], 'quad-rec-ew':[['S','A','C']],
  'quad-par-efw':[['S','A','C']], 'quad-par-aef':[['S','A','C']], 'quad-kite-abf':[['S','B','D']],
  'quad-itrap-acv':[['S','A','B']], 'quad-quad-rightv':[['S','U','X']], 'quad-rho-ev':[['S','X','Y']],
 };
 function midpointRecords(id,points){
  const named=new Map(points.filter(p=>p.label&&!p.helper&&!p.sketch).map(p=>[p.label,p]));
  return (worksheetMidpoints[id]||[]).flatMap(([p,a,b])=>{
   const P=named.get(p),A=named.get(a),B=named.get(b);
   if(!P||!A||!B||distance(P,{x:(A.x+B.x)/2,y:(A.y+B.y)/2})>.00025)return [];
   return [[P.id,[A.id,B.id]]];
  });
 }
 // Atlas recipes retain their source names internally (H, M, N, etc.) while
 // they establish geometric dependencies. Canonicalize by point ID after the
 // final constructed roles are known, before writing the native steps.
 const footerNames={
  'tri-b-alpha-va':['H','A_0'],'tri-b-beta-va':['H','A_0'],
  'tri-b-va-ta':['H','A_0'],'tri-b-va-tb':['H','A_0'],'tri-b-va-tc':['H','A_0'],
  'quad-itrap-acv':['E','D_0']
 };
 const digits='₀₁₂₃₄₅₆₇₈₉';
 const canonicalPointLabel=s=>String(s||'').replace(/^([A-Z])([₀₁₂₃₄₅₆₇₈₉]+)$/,(_,a,n)=>a+'_'+[...n].map(c=>digits.indexOf(c)).join(''));
 function nameWorksheetPoints(exercise,baked,midpointLabel){
  const final=baked.scene.points.filter(p=>!p.sketch&&!p.sketchAuto),byId=new Map(final.map(p=>[p.id,p]));
  const middles=new Map(midpointRecords(exercise.id,final)),explicit=new Map();
  const foot=footerNames[exercise.id];
  if(foot){
   const q=final.find(p=>p.label===foot[0]);
   if(!q)throw Error('Chybí pojmenovaná pata výšky: '+exercise.id);
   explicit.set(q.id,foot[1]);
  }
  if(exercise.id==='tri-a-tb-tc'){const t=final.find(p=>p.label==='G');if(t)explicit.set(t.id,'T');}
  const labels=new Map();
  function resolve(id,seen=new Set()){
   if(labels.has(id))return labels.get(id);
   const p=byId.get(id),original=explicit.get(id)||canonicalPointLabel(p?.label);
   const ends=middles.get(id);
   if(!ends||seen.has(id))return original;
   seen.add(id);
   const label=midpointLabel(...ends.map(end=>resolve(end,new Set(seen))))||original;
   labels.set(id,label);return label;
  }
  for(const p of final)if(p.label)labels.set(p.id,resolve(p.id));
  const names=[...labels.values()];
  if(new Set(names).size!==names.length)throw Error('Nejednoznačná jména v konstrukci: '+exercise.id);
  const oldNames=new Map(final.filter(q=>q.label).map(q=>[q.label,labels.get(q.id)]));
  const reason=text=>typeof text==='string'?text.replace(/\|([^|]+)\|/g,(part,inside)=>{
   // Old recipe length notation still uses the two simple source endpoints.
   const match=inside.match(/^([A-Z])([A-Z])$/);
   return match?'|'+match.slice(1).map(l=>oldNames.get(l)||l).join('')+'|':part;
  }):text;
  // In this construction the same point is initially the midpoint of AD.
  // Its second role becomes known only when C is constructed.
  const aliasMid=exercise.id==='tri-bc-ta'&&final.find(p=>labels.get(p.id)==='S_{AD}');
  const aliasB=aliasMid&&final.find(p=>labels.get(p.id)==='B'),aliasC=aliasMid&&final.find(p=>labels.get(p.id)==='C');
  const alias=aliasMid&&aliasB&&aliasC&&distance(aliasMid,{x:(aliasB.x+aliasC.x)/2,y:(aliasB.y+aliasC.y)/2})<.001;
  const addAlias=p=>({...p,aliases:[...new Set([...(p.aliases||[]),'S_{BC}'])]});
  const relabel=p=>labels.has(p.id)?{...p,label:labels.get(p.id),...(middles.has(p.id)?{worksheetMidpoint:middles.get(p.id)}:{})}:p;
  const objects=o=>o.worksheetReason?{...o,worksheetReason:reason(o.worksheetReason)}:o;
  const mapScene=scene=>({...scene,points:scene.points.map(relabel),objects:scene.objects.map(objects)});
  const scene=mapScene(baked.scene);
  let aliasAdded=false;
  const steps=baked.construction.steps.map(s=>{
   let p=s.patch.p.map(relabel);
   if(alias&&!aliasAdded&&p.some(q=>q.id===aliasC.id)){
    aliasAdded=true;p=p.filter(q=>q.id!==aliasMid.id);p.push(addAlias(relabel(aliasMid)));
   }else if(aliasAdded)p=p.map(q=>q.id===aliasMid.id?addAlias(q):q);
   return {...s,patch:{...s.patch,p,o:s.patch.o.map(objects)}};
  });
  if(aliasAdded)scene.points=scene.points.map(p=>p.id===aliasMid.id?addAlias(p):p);
  return {...baked,scene,construction:{base:mapScene(baked.construction.base),steps}};
 }
 // An atlas sketch depicts ONE solution. Match the depicted polygon to an
 // actual completed outline by all pairwise side/diagonal ratios, allowing
 // a different drawing scale and mirror orientation. Then locate its
 // auxiliary points by geometric role, not by comparing letter strings.
 function bindWorksheetSketch(exercise,baked){
  const raw=exercise.sketch,points=raw.points,vertices=points.filter(p=>p[0]===p[3]&&/^[A-Z]$/.test(p[3]));
  const named=baked.scene.points.filter(p=>p.label&&!p.helper&&!p.sketch&&!p.sketchAuto),byId=new Map(named.map(p=>[p.id,p]));
  const outlines=baked.construction.steps.flatMap(s=>s.outlines||[]).map(o=>o.vertices.map(id=>byId.get(id))).filter(o=>o.every(Boolean)&&o.length===vertices.length);
  const sketchDistances=vertices.flatMap((p,i)=>vertices.slice(i+1).map(q=>Math.hypot(p[1]-q[1],p[2]-q[2])));
  const candidates=outlines.map(outline=>{
   const arranged=vertices.map(p=>outline.find(q=>letter(q.label)===p[3]&&!q.label.endsWith('′')));
   if(arranged.some(p=>!p))return null;
   const lengths=arranged.flatMap((p,i)=>arranged.slice(i+1).map(q=>distance(p,q)));
   const scale=lengths.reduce((sum,n,i)=>sum+n*sketchDistances[i],0)/sketchDistances.reduce((sum,n)=>sum+n*n,0);
   const error=Math.sqrt(lengths.reduce((sum,n,i)=>sum+(n-scale*sketchDistances[i])**2,0)/Math.max(1,lengths.length))/Math.max(scale,1e-9);
   return {arranged,error};
  }).filter(Boolean).sort((a,b)=>a.error-b.error);
  const selected=candidates[0];
  if(!selected)throw Error('Náčrtek nemá odpovídající řešení: '+exercise.id);
  const mapped=new Map(vertices.map((p,i)=>[p[0],selected.arranged[i]])),bindings=new Map(),unmatched=[],aliases=new Map();
  for(const p of vertices)bindings.set(p[0],{role:'vertex',pointId:mapped.get(p[0]).id,label:mapped.get(p[0]).label});
  const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
  const project=(a,b,c)=>{const x=c.x-b.x,y=c.y-b.y,t=((a.x-b.x)*x+(a.y-b.y)*y)/(x*x+y*y);return {x:b.x+t*x,y:b.y+t*y};};
  const lineIntersection=(a,b,c,d)=>{
   const x=b.x-a.x,y=b.y-a.y,u=d.x-c.x,v=d.y-c.y,den=x*v-y*u;
   if(Math.abs(den)<1e-12)return null;
   const t=((c.x-a.x)*v-(c.y-a.y)*u)/den;return {x:a.x+x*t,y:a.y+y*t};
  };
  const maxSide=Math.max(...selected.arranged.flatMap((a,i)=>selected.arranged.slice(i+1).map(b=>distance(a,b))));
  // Atlas source coordinates are rounded to five decimal places. This
  // tolerance admits the rounding, not a nearby different construction point.
  const tolerance=Math.max(.0015,maxSide*.00035);
  const near=(q,role)=>named.filter(p=>!role||role(p)).sort((a,b)=>distance(a,q)-distance(b,q)).find(p=>distance(p,q)<=tolerance);
  const circleCenters=new Set(baked.scene.objects.filter(o=>o.type==='circle'&&!o.sketch).map(o=>o.center));
  function bind(p,role,q,semantic=null,candidate=null){
   if(!q||!Number.isFinite(q.x)||!Number.isFinite(q.y))throw Error('Neplatná role náčrtku: '+exercise.id+' '+p[0]);
   const actual=candidate||near(q,role==='circle-center'?x=>circleCenters.has(x.id):null);
   if(actual){
    const sameVertex=[...bindings].find(([,v])=>v.pointId===actual.id);
    // A height foot can be an already existing vertex (right trapezoid).
    // Merge the drawing references, rather than invent two labels there.
    if(sameVertex)aliases.set(p[0],sameVertex[0]);
    const aliasName=role==='midpoint'?'S_{'+(semantic?.endIds||[]).map(id=>byId.get(id)?.label).sort().join('')+'}':null;
    const label=actual.aliases?.includes(aliasName)?aliasName:actual.label;
    bindings.set(p[0],{role,pointId:actual.id,label,semantic});
   }else{
    // If the construction uses a parallel/locus and never creates this
    // height foot or median endpoint, retain the useful schematic label.
    // It is explicitly recorded as sketch-only, never mapped to an
    // unrelated actual point. A real corresponding point always wins.
    const subscript=s=>s.replace(/_(\d+)/g,(_,n)=>[...n].map(x=>digits[+x]).join(''));
    const ends=(semantic?.endIds||[]).map(id=>byId.get(id)?.label).filter(Boolean);
    const label=role==='midpoint'&&ends.length===2?'S_{'+ends.sort((a,b)=>a.localeCompare(b,'cs',{numeric:true})).map(subscript).join('')+'}':canonicalPointLabel(p[3]);
    unmatched.push({key:p[0],role,semantic,sourceLabel:p[3],schematicOnly:true,label});
    bindings.set(p[0],{role,label,semantic,schematicOnly:true});
   }
  }
  for(const p of points){
   if(mapped.has(p[0]))continue;
   const key=p[0],label=p[3];
   const edge=(raw.edges||[]).find(([a,b,,helper,name])=>helper&&([a,b].includes(key))&&/^[tv]_/.test(name||''));
   const circ=(raw.circles||[]).find(([c])=>c===key);
   if(edge){
    const [a,b,,,,]=edge,vertex=mapped.get(a===key?b:a);
    if(!vertex)throw Error('Chybí výchozí vrchol pomocné úsečky: '+exercise.id);
    const ends=vertices.length===3?selected.arranged.filter(v=>v.id!==vertex.id):selected.arranged.slice(0,2);
    const role=edge[4].startsWith('t_')?'midpoint':'altitude-foot';
    bind(p,role,role==='midpoint'?mid(...ends):project(vertex,...ends),{vertexId:vertex.id,endIds:ends.map(q=>q.id)});
   }else if(circ){
    const v=selected.arranged;
    // The existing sketch specifies circumcircle vs incircle from its
    // original label. Evaluate the geometric condition on the chosen outline.
    const incircle=label==='S_{V}';
    const centerCandidates=named.filter(x=>circleCenters.has(x.id)).map(c=>{
     const lengths=incircle?v.map((a,i)=>distance(c,project(c,a,v[(i+1)%v.length]))):v.map(a=>distance(c,a));
     return {c,error:Math.max(...lengths)-Math.min(...lengths)};
    }).filter(x=>x.error<=tolerance).sort((a,b)=>a.error-b.error);
    if(!centerCandidates.length)throw Error('Chybí střed zobrazené kružnice: '+exercise.id);
    const c=centerCandidates[0].c;
    bind(p,'circle-center',c,{vertexIds:v.map(q=>q.id),incircle},c);
   }else if(!label&&vertices.length===4&&(raw.angles||[]).some(a=>a[1]===key)){
    const [a,b,c,d]=selected.arranged,intersection=lineIntersection(a,c,b,d);
    if(intersection)bind(p,'diagonal-intersection',intersection,{endIds:[a.id,c.id,b.id,d.id]});
   }else if(label){
    throw Error('Neznámá pojmenovaná role náčrtku: '+exercise.id+' '+label);
   }
  }
  const id=k=>aliases.get(k)||k,remap=(row,indices)=>row.map((v,i)=>indices.includes(i)?id(v):v);
  const newPoints=points.filter(p=>!aliases.has(p[0])).map(p=>bindings.has(p[0])?[...p.slice(0,3),bindings.get(p[0]).label,...p.slice(4)]:p.slice());
  // Expose the semantic correspondence for regression tests, keeping the
  // original atlas coordinates as a readable, scale-independent sketch.
  const edges=new Map();for(const e of (raw.edges||[]).map(e=>remap(e,[0,1]))){const key=pair(e[0],e[1]),prior=edges.get(key);if(!prior||e[2]&&!prior[2])edges.set(key,e);}
  return {...raw,points:newPoints,edges:[...edges.values()],
   circles:(raw.circles||[]).map(c=>remap(c,[0,1])),arcs:(raw.arcs||[]).map(a=>remap(a,[0,1])),
   angles:(raw.angles||[]).map(a=>remap(a,[0,1,2])),outlineKeys:vertices.map(p=>p[0]),
   pointBindings:[...bindings].map(([key,v])=>({key,...v})),unmatchedWitnesses:unmatched};
 }

 function reviewedFrames(id,frames){
  // The atlas places the final objects in coarse batches. Keep its verified
  // coordinates, but make the geometric actions explicit for native replay.
  const seeded={
   'tri-ssu':[['CAX',35,1]],
   'tri-a-beta-va':[['CBX',50,1]],
  }[id]||[];
  const result=frames.map(f=>({...f,arcs:f.arcs.slice(),edges:f.edges.slice(),circles:f.circles.slice()}));
  for(const [tag,degrees,index] of seeded){
   const f=result[index],at=l=>{const p=f.points.find(p=>p[2]===l);return p&&{x:p[0],y:p[1]};};
   const A=at(tag[1]),P=at(tag[0]);if(!A||!P)continue;
   const start=angleDir(A,P),a=degrees*Math.PI/180;
   const guide=f.edges.find(([x,y,X,Y,mode])=>mode==='helper'&&distance({x,y},A)<.0001&&Math.abs(Math.abs(delta(angleDir(A,{x:X,y:Y}),start))-a)<.003);
   if(!guide)continue;
   const toward=angleDir(A,{x:guide[2],y:guide[3]}),sweep=delta(toward,start)<0?-a:a;
   if(Math.abs(Math.abs(delta(toward,start))-a)>.003)continue;
   const arc=[A.x,A.y,.48,start,sweep,'helper',false,true,tag,null];
   for(const g of result.slice(index))g.arcs.push(arc);
  }
  if(id==='tri-bc-ta'||id==='tri-3tez'){
   // The line extension/compass transfer below replaces this atlas stroke.
   for(const f of result)f.edges=f.edges.filter(e=>e[4]!=='helper');
  }
  if(id==='quad-par-aef'){
   for(const f of result)f.edges=f.edges.filter(e=>e[4]!=='helper');
  }
  if(id==='quad-quad-4se'){
   const base=result[0].edges;
   for(const f of result.slice(1,-1))f.edges=base.slice();
   result.at(-1).edges=[...base,...frames.flatMap(f=>f.edges).filter(e=>e[4]==='result')];
  }
  if(id==='tri-3tez'||id==='tri-a-ta-tb'||id==='tri-bc-ta'){
   for(const f of result)f.circles=f.circles.map(c=>{
    const v=c[2],near=y=>Math.abs(v-y)<.001;
    const why=id==='tri-3tez'?(near(4.7*2/3)?'⅔ · 4,7 cm':near(4.1*2/3)?'⅔ · 4,1 cm':null):
     id==='tri-a-ta-tb'&&near(2.1)?'4,2 cm : 2':null;
    return why?[...c.slice(0,4),null,why]:c;
   });
  }
  if(id==='quad-cyclic-rabc'){
   const A=result[1].points.find(p=>p[2]==='A');
   if(A)result[1].circles.push([A[0],A[1],6,'helper']);
   for(const f of result.slice(0,-1))f.edges=[];
   result.at(-1).edges=frames.flatMap(f=>f.edges).filter((e,i,a)=>a.findIndex(q=>q.slice(0,4).join()===e.slice(0,4).join())===i);
  }
  return result;
 }
 function build(exercise,frames,base,diff,nextId,makeAngle,names={}){
  if(!Array.isArray(frames)||frames.length!==exercise.steps.length||!frames.length)throw Error('Chybí kroky konstrukce.');
  frames=compassStages(reviewedFrames(exercise.id,exactStages(exercise.id,frames)||frames));
  const pointIds=new Map(),pointLabels=new Map(),sideLabels=new Map(),usedSides=new Set(),objectIds=new Map(),objectNames=new Map(),reserved=new Map(),angleNames=new Map();
  const stable=(map,key,id)=>{if(!map.has(key))map.set(key,id+(nextId++));return map.get(key);};
  const coord=n=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<1000;
  const seenPoints=[],seenObjects=[];
  const pointName=()=>{
   const entries=[...seenPoints,...[...reserved].map(label=>({label:label[0]}))];
   return names.point?.(entries)||Array.from('XYZUVWABCDEFGHIJKLMNOPQRST').find(x=>!entries.some(e=>e.label===x))||'X_'+entries.length;
  };
  const curveLabel=(key,kind)=>{
   if(!objectNames.has(key)){
    const label=names[kind]?.(seenObjects)||((kind==='circle'?'k_':kind==='arc'?'l_':'p_')+(seenObjects.length+1));
    objectNames.set(key,label);seenObjects.push({label});
   }
   return objectNames.get(key);
  };
  for(const f of frames)for(const [x,y,l] of f.points){if(l)reserved.set(clean(l),{x,y});}
  const vertices=[...new Set((exercise.sketch?.points||[]).map(p=>p[3]).filter(p=>/^[A-Z]$/.test(p)))];
  const order=vertices.slice(0,exercise.id.startsWith('tri-')?3:4);
  const knownSides=new Map();
  for(const [a,b,,,name] of exercise.sketch?.edges||[]){
   if(!name||!/^[a-z]$/.test(name))continue;
   const get=k=>exercise.sketch.points.find(p=>p[0]===k)?.[3];
   const u=get(a),v=get(b);
   if(u&&v)knownSides.set(pair(u,v),name);
  }
  for(const [i,a] of order.entries()){
   const b=order[(i+1)%order.length],name=order.length===3?order[(i+2)%order.length]?.toLowerCase():a.toLowerCase();
   if(!knownSides.has(pair(a,b)))knownSides.set(pair(a,b),name);
  }
  let previous=base;const steps=[];
  const previousOutlines=new Set(),guideKeys=new Set(),guideRelations=new Map();
  for(const [i,f] of frames.entries()){
   const S={points:base.points.slice(),objects:base.objects.slice()},points=new Map(),byId=new Map(),edges=new Map();
   const pid=(x,y,label='')=>{
    if(!coord(x)||!coord(y))throw Error('Neplatné souřadnice konstrukce.');
    const key=x.toFixed(5)+'/'+y.toFixed(5);
    label=label||pointLabels.get(key)||'';
    if(label)pointLabels.set(key,label);
    if(points.has(key)){
     const p=points.get(key);
     if(label&&!p.label){p.label=label;p.helper=false;p.labelVisible=true;p.labelOverride=true;}
     return p.id;
    }
    const p={id:stable(pointIds,key,'p'),x,y,label,customLabel:!!label,labelVisible:!!label,labelOverride:!!label,helper:!label,style:{color:'#000000',width:1.55,dash:'solid'}};
    points.set(key,p);byId.set(p.id,p);S.points.push(p);
    if(label&&!seenPoints.some(e=>e.label===label))seenPoints.push(p);
    return p.id;
   };
   const object=(key,mode,x)=>{
    if(!Object.hasOwn(styles,mode))throw Error('Neplatný styl konstrukce.');
    const o={id:stable(objectIds,key,'o'),label:'',labelOverride:false,color:'#000000',width:styles[mode],dash:'solid',fill:false,...x};
    const old=S.objects.find(q=>q.id===o.id);
    // A black highlighted result must not produce a second copy of the same edge.
    if(old){if(o.width>old.width)old.width=o.width;return old;}
    S.objects.push(o);return o;
   };
   for(const [x,y,l] of f.points)pid(x,y,clean(l).replace(/^([A-Z])(\d+)$/,'$1_$2'));
   const native=f.arcs.map(entry=>({entry,spec:nativeAngle(entry)})).filter(a=>a.spec);
   const guides=[];
   for(const [x,y,X,Y,mode,recipe,reason] of f.edges){
    if(recipe!=='line-through'&&sameAngleRay([x,y,X,Y,mode],native.map(x=>x.spec)))continue;
    let a=pid(x,y),b=pid(X,Y);if(a===b)continue;
    const A=byId.get(a),B=byId.get(b),key=pair(a,b);
    // Atlas helper lines have artificial, unnamed endpoints. They are lines,
    // not segments whose artificial lengths could be written into the solution.
    if(mode==='helper'&&(recipe||guideKeys.has(key)||!A.label||!B.label)){
     guideKeys.add(key);
     const length=distance(A,B),t=angleDir(A,B);
     const on=entry=>{const P=byId.get(entry.a),Q=byId.get(entry.b);
      if(!P||!Q)return false;
      const d=(Q.x-P.x)*(B.y-A.y)-(Q.y-P.y)*(B.x-A.x);
      return Math.abs(d)<.00015*length*Math.max(.1,distance(P,Q))&&Math.abs(Math.sin(delta(angleDir(A,P),t))*distance(A,P))<.00015;
     };
     const drawn=S.objects.find(o=>o.type==='line'&&on(o));
     if(drawn)continue;
     const existing=guides.find(q=>q.on({a,b}));
     if(existing)continue;
     guides.push({a,b,key,mode,on,recipe,reason});continue;
    }
    if(A.label&&B.label&&compare(A.label,B.label)>0)[a,b]=[b,a];
    const root=knownSides.get(pair(letter(A.label),letter(B.label)))||'';
    if(root&&!sideLabels.has(key)){
     let chosen=root;
     for(let i=1;usedSides.has(chosen);i++)chosen=root+'_'+i;
     sideLabels.set(key,chosen);usedSides.add(chosen);
    }
    const label=sideLabels.get(key)||'';
    const side=object('s:'+key,mode,{type:'segment',a,b,label,labelOverride:!!label});
    if(A.label&&B.label)edges.set(key,side);
   }
   const rightEvidence=f.arcs.filter(x=>x[6]),represented=new Set();
   for(const {a,b,key,mode,on,recipe,reason} of guides){
    const A=byId.get(a),B=byId.get(b);
    const line=curveLabel('l:'+key,'line');
    if(recipe){
     const relation=recipe.match(/^(parallel|perp|bisector)-to-([A-Z])([A-Z])$/);
     const side=relation&&[...edges.values()].find(o=>pair(byId.get(o.a).label,byId.get(o.b).label)===pair(relation[2],relation[3]));
     if(side){object('l:'+key,mode,{type:relation[1]==='bisector'?'perp':relation[1],base:side.id,through:a,label:line,labelOverride:true,...(relation[1]==='bisector'?{dash:'dashdot',setSquareBisector:true}:{}),worksheetReason:reason||undefined});continue;}
    }
    const contacts=rightEvidence.filter(e=>on({a:pid(e[0],e[1]),b}));
    // Build an actual native perpendicular only if the drawn line and the
    // recorded right-angle vertex identify an unambiguous base.
    let constructed=false;
    for(const entry of contacts){
     const through=pid(entry[0],entry[1]),T=byId.get(through),V=distance(T,A)>distance(T,B)?A:B;
     const ref=[...edges.values()].find(o=>{
      const P=byId.get(o.a),Q=byId.get(o.b);
      return Math.abs(Math.cos(delta(angleDir(P,Q),angleDir(T,V))))<.0002&&
       Math.abs(Math.sin(delta(angleDir(P,Q),angleDir(P,T)))*distance(P,T))<.0002;
     });
     if(ref){object('l:'+key,mode,{type:'perp',base:ref.id,through,label:line,labelOverride:true});represented.add(entry);constructed=true;break;}
    }
    if(constructed)continue;
    if(!guideRelations.has(key)){
     const onSupport=P=>Math.abs(Math.sin(delta(angleDir(A,P),angleDir(A,B)))*distance(A,P))<.00023;
     const priorPts=new Map(previous.points.map(p=>[p.id,p]));
     const through=[...byId.values()].find(p=>p.label&&priorPts.get(p.id)?.label&&onSupport(p));
     const refs=[];
     for(const o of [...previous.objects,...S.objects]){
      if(o.sketch||o.exerciseRightMark)continue;
      if(o.type==='segment'||o.type==='line')refs.push([o.id,o.a,o.b]);
      if(o.type==='angle')refs.push([o.id+':arm',o.vertex,o.arm],[o.id,o.vertex,o.end]);
     }
     let def=null,perp=null;
     for(const [ref,u,v] of refs){
      if(!previous.objects.some(o=>o.id===ref.split(':')[0]))continue;
      const P=byId.get(u)||priorPts.get(u),Q=byId.get(v)||priorPts.get(v);
      if(!P?.label||!Q?.label||distance(P,Q)<.05)continue;
      const h=delta(angleDir(A,B),angleDir(P,Q)),offset=Math.abs(Math.sin(delta(angleDir(A,P),angleDir(A,B)))*distance(A,P));
      if(Math.abs(Math.sin(h))<.00025&&offset>.004){def={type:'parallel',base:ref,through:through?.id||a};break;}
      if(!perp&&through&&Math.abs(Math.cos(h))<.00025)perp={type:'perp',base:ref,through:through.id};
     }
     // Choose the relationship when the tool is first used, not retrospectively
     // once its future intersection points have appeared.
     guideRelations.set(key,def||perp);
    }
    const related=guideRelations.get(key);
    const ref=related?.base.split(':')[0];
    object('l:'+key,mode,{...(related&&(S.objects.some(q=>q.id===ref)||native.some(n=>objectIds.get('angle:'+n.entry.slice(0,5).join(':'))===ref))?related:{type:'line',a,b}),label:line,labelOverride:true});

   }
   for(const [x,y,r,mode,v,w,sourceRef,reasonRef] of f.circles){
    const start=typeof v==='number'?v:null,sweep=typeof w==='number'?w:null,sourceName=start===null?v:sourceRef,why=start===null?w:reasonRef;
    if(!coord(r)||r<=0)continue;
    const nearby=S.points.find(p=>!p.sketch&&p.label&&distance(p,{x,y})<.0001);
    const centerKey=x.toFixed(5)+'/'+y.toFixed(5);
    const center=nearby?.id||pid(x,y,pointLabels.get(centerKey)||pointName());
    const arc=Number.isFinite(sweep),end=radial({x,y},r,start||0),through=pid(end.x,end.y);
    const key='c:'+center+':'+r.toFixed(5),kind=arc?'arc':'circle';
    if(center!==through)object(key,mode,{type:kind,center,through,...(arc?{start,sweep,startFromThrough:true}:{}),
     label:curveLabel(key,kind),labelOverride:true,worksheetReason:why||undefined,
     worksheetRadiusRef:sourceName?S.points.find(p=>p.label===sourceName&&!p.sketch)?.id:undefined});
   }
   for(const {entry,spec:{c,u,v,mode,r}} of native){
    const key='angle:'+entry.slice(0,5).join(':');
    let recipe=angleNames.get(key);
    if(!recipe){
     const explicit=entry[8]?[entry[8],...entry[8]]:clean(exercise.steps[i]?.join(' ')).match(/[∠∡]([A-Z])([A-Z])([A-Z])\b/);
     // The first ray must point toward the named anchor in the worksheet.
     const named=S.points.filter(p=>!p.sketch&&p.label);
     const vertex=named.find(p=>p.label===explicit?.[2]&&distance(c,p)<.028)||named.find(p=>distance(c,p)<.022)||c;
     const byRay=(a,wanted)=>named.find(p=>p.label===wanted&&distance(p,vertex)>.05&&Math.abs(delta(angleDir(vertex,p),a))<.025)||
      named.find(p=>distance(p,vertex)>.05&&Math.abs(delta(angleDir(vertex,p),a))<.006);
     let directions=[u,v];
     const anchor=explicit&&(named.find(p=>p.label===explicit[1])||named.find(p=>p.label===explicit[3]));
     if(anchor){
      const theta=angleDir(vertex,anchor);
      const ix=Math.abs(delta(theta,u))<Math.abs(delta(theta,v))?0:1;
      const expected=anchor.label===explicit[1]?0:1;
      if(ix!==expected)directions=[v,u];
     }
     const vLabel=vertex.label||explicit?.[2]||pointName();
     // Reserve names even when only one arm has an existing point.
     const marker=(direction,wanted)=>{
      const match=byRay(direction,wanted);
      if(match)return {x:match.x,y:match.y,label:match.label};
      const label=wanted&&!named.some(p=>p.label===wanted)?wanted:pointName();
      const p=radial(vertex,Math.max(.85,r*1.72),direction);
      seenPoints.push({label});return {...p,label};
     };
     const arm=marker(directions[0],explicit?.[1]),end=marker(directions[1],explicit?.[3]);
     recipe={vertex:{x:vertex.x,y:vertex.y,label:vLabel},arm,end};
     angleNames.set(key,recipe);
    }
    const pointFrom=p=>pid(p.x,p.y,p.label);
    const a=pointFrom(recipe.arm),b=pointFrom(recipe.end),vertex=pointFrom(recipe.vertex);
    const o=makeAngle(vertex,a,b,delta(angleDir(recipe.vertex,recipe.end),angleDir(recipe.vertex,recipe.arm)),{showAngles:false});
    // In the auxiliary right triangle XYZ all three points were
    // located with the compass. Only indicate its known angle.
    const alreadyConstructed=exercise.id==='quad-rho-ev'&&recipe.vertex.label==='X'&&recipe.arm.label==='Y'&&recipe.end.label==='Z';
    object(key,mode,{...o,...(alreadyConstructed?{compassConstructed:true}:{}),worksheetReason:entry[9]||undefined});
   }
   for(const entry of f.arcs){
    const [x,y,r,start,sweep,mode,right]=entry;
    if(nativeAngle(entry)||represented.has(entry))continue;
    if(!coord(r)||r<=0||!coord(start)||!coord(sweep))continue;
    const center=pid(x,y),through=pid(x+r*Math.cos(start),y+r*Math.sin(start));
    const key='a:'+center+':'+through+':'+sweep;
    // A right-angle marking is part of the preceding construction, not a compass arc.
    if(center!==through)object(key,mode,{type:'arc',center,through,start,sweep,exerciseRightMark:!!right,...(!right?{label:curveLabel(key,'arc'),labelOverride:true}:{})});
   }
   const named=k=>S.points.find(p=>p.label===k&&!p.sketch&&!p.helper);
   for(const [label,start,end,denominator] of basicRatioPoints[exercise.id]||[]){
    const P=named(label),A=named(start),B=named(end);
    if(P&&A&&B&&distance(P,{x:A.x+(B.x-A.x)/denominator,y:A.y+(B.y-A.y)/denominator})<.003)
     P.worksheetRatio={start:A.id,end:B.id,denominator};
   }
   for(const [label,centerName,sourceName] of compassTransfers[exercise.id]||[]){
    const P=named(label),A=named(centerName),B=named(sourceName);
    if(!P||!A||!B||distance(P,{x:2*A.x-B.x,y:2*A.y-B.y})>.003)continue;
    const lineKey='transfer-line:'+pair(A.id,B.id),arcKey='transfer-arc:'+P.id;
    const common=piece=>{
     const u=byId.get(piece.a||piece.through),v=byId.get(piece.b);
     const on=angle=>Math.abs(Math.sin(delta(angle,angleDir(B,A))))<.0002;
     if(!u||(!on(angleDir(B,u))&&distance(B,u)>.0001))return false;
     if(piece.type==='line'&&v)return on(angleDir(u,v));
     const ref=['parallel','perp'].includes(piece.type)&&S.objects.find(o=>o.id===piece.base&&o.type==='segment');
     return ref&&on(angleDir(byId.get(ref.a),byId.get(ref.b))+(piece.type==='perp'?Math.PI/2:0));
    };
    // A transfer can use the existing continuation of an angle arm; it
    // need not create a coincident line or a new numbered construction.
    let reusedArm=null;
    for(const o of S.objects){
     if(o.type!=='angle'||o.sketch||o.hidden||o.vertex!==B.id)continue;
     if(Number.isFinite(o.worksheetRayLimit)&&distance(B,P)>o.worksheetRayLimit+.0002)continue;
     const arm=['arm','end'].find(key=>byId.get(o[key])&&Math.abs(delta(angleDir(B,byId.get(o[key])),angleDir(B,A)))<.0002);
     if(arm){reusedArm={o,arm};break;}
    }
    const line=reusedArm?.o||(exercise.id==='tri-b-va-ta'&&S.objects.find(common))||object(lineKey,'helper',{type:'line',a:B.id,b:A.id,label:curveLabel(lineKey,'line'),labelOverride:true});
    const r=distance(A,B),start=angleDir(A,P)-Math.PI/8,sweep=Math.PI/4,V=radial(A,r,start);
    const arc=object(arcKey,'helper',{type:'arc',center:A.id,through:pid(V.x,V.y),start,sweep,startFromThrough:true,
     label:curveLabel(arcKey,'arc'),labelOverride:true,worksheetRadiusRef:B.id});
    P.worksheetTransfer={center:A.id,source:B.id,line:line.id,arc:arc.id,...(reusedArm?{arm:reusedArm.arm}:{})};
   }
   const outlines=[];
   if(order.length>=3){
    const groups=order.map(l=>S.points.filter(p=>!p.sketch&&letter(p.label)===l&&!p.label.endsWith('′')));
    const visit=(chain,i)=>{
     if(i===groups.length){
      if(!edges.has(pair(chain.at(-1),chain[0])))return;
      const key=chain.join(':');if(!previousOutlines.has(key)){
       previousOutlines.add(key);outlines.push({vertices:chain,edges:chain.map((a,j)=>edges.get(pair(a,chain[(j+1)%chain.length])).id)});
      }
      return;
     }
     for(const p of groups[i])if(!i||edges.has(pair(chain.at(-1),p.id)))visit([...chain,p.id],i+1);
    };
    visit([],0);
   }
   const patch=diff(previous,S);
   steps.push({text:'',patch,outlines});
   previous=S;
  }
  // The atlas uses O for some circle centres. Change only points that
  // actually serve as centres; e.g. vertex O in MNOP must stay O.
  const inherited=new Set(base.points.map(p=>p.id));
  const centres=new Set(previous.objects.filter(o=>o.type==='circle'&&!o.sketch&&!o.sketchAuto).map(o=>o.center));
  const used=new Set(previous.points.filter(p=>!p.sketch&&!p.sketchAuto).map(p=>p.label));
  const replacements=new Map();
  for(const p of previous.points){
   if(inherited.has(p.id)||!centres.has(p.id))continue;
   const name=p.label==='O'?'S':p.label==='I'&&/^tri-r-/.test(exercise.id)?'S_{V}':null;
   if(!name)continue;
   let candidate=name;
   for(let i=1;used.has(candidate);i++)candidate='S_'+i;
   used.add(candidate);replacements.set(p.id,candidate);
  }
  const relabel=p=>replacements.has(p.id)?{...p,label:replacements.get(p.id)}:p;
  return {scene:{...previous,points:previous.points.map(relabel)},construction:{base,steps:steps.map(s=>
   ({...s,patch:{...s.patch,p:s.patch.p.map(relabel)}}))},nextId};
 }
 return {build,midpointRecords,nameWorksheetPoints,bindWorksheetSketch,curveSegments,placeLabels,placeReadableLabels,nativeAngle,hitsBox,polygonSideGeometry,outsideSideBox,outsidePolygonBox,outsideCircleBox,lineLabelSeats,sketchLineEnds,exactStages,compassStages};
});
