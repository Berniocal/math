/* Classical incircle and circumcircle built from native board objects. */
((root,factory)=>{
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.GeometryBasicTriangleCircles=api;
})(globalThis,()=>{
 'use strict';
 const shapes={
  circumcircle:{kind:'ostroúhlý',A:{x:-2,y:-2.7},B:{x:-3,y:1.9},C:{x:3,y:1.9}},
  'circumcircle-right':{kind:'pravoúhlý',A:{x:-3,y:-2},B:{x:-3,y:1.8},C:{x:3,y:-2}},
  'circumcircle-obtuse':{kind:'tupoúhlý',A:{x:0,y:-.8},B:{x:-3,y:1.6},C:{x:3,y:1.6}},
 };
 const entries=[
  ...Object.entries(shapes).map(([key,{kind}])=>[key,'Kružnice opsaná – '+kind+' trojúhelník','Trojúhelník',
   'Je dán '+kind+' trojúhelník ABC'+(key==='circumcircle-right'?' se stranou AC dlouhou 6 cm a pravým úhlem při vrcholu A':' se stranou BC dlouhou 6 cm')+
   '. Sestrojte kružnici <i>k</i><sub>O</sub> opsanou tomuto trojúhelníku a označte její střed S<sub>O</sub>.']),
  ['incircle','Kružnice vepsaná trojúhelníku','Trojúhelník',
   'Je dán trojúhelník ABC se stranou BC dlouhou 6 cm. Sestrojte kružnici <i>k</i><sub>V</sub> vepsanou tomuto trojúhelníku a označte její střed S<sub>V</sub>.'],
 ];
 const coordsFor=key=>shapes[key]||(key==='incircle'?shapes.circumcircle:null);
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const combine=(a,b,u)=>({x:a.x*(1-u)+b.x*u,y:a.y*(1-u)+b.y*u});
 const projection=(p,a,b)=>{
  const dx=b.x-a.x,dy=b.y-a.y;
  return combine(a,b,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy));
 };
 const inc=(A,B,C)=>{
  const a=dist(B,C),b=dist(A,C),c=dist(A,B),t=a+b+c;
  return {x:(a*A.x+b*B.x+c*C.x)/t,y:(a*A.y+b*B.y+c*C.y)/t};
 };
 const circum=(A,B,C)=>{
  const u={x:B.x-A.x,y:B.y-A.y},v={x:C.x-A.x,y:C.y-A.y};
  const U=(u.x*u.x+u.y*u.y)/2,V=(v.x*v.x+v.y*v.y)/2,d=u.x*v.y-u.y*v.x;
  return {x:A.x+(U*v.y-u.y*V)/d,y:A.y+(u.x*V-U*v.x)/d};
 };
 function framing(key,variant){
  const coords=variant||coordsFor(key);
  if(!coords)return null;
  const {A,B,C}=coords,S=key==='incircle'?inc(A,B,C):circum(A,B,C);
  const r=key==='incircle'?dist(S,projection(S,B,C)):dist(S,A);
  return [[Math.min(A.x,B.x,C.x,S.x-r)-1.5,Math.min(A.y,B.y,C.y,S.y-r)-1.5],
   [Math.max(A.x,B.x,C.x,S.x+r)+1.5,Math.max(A.y,B.y,C.y,S.y+r)+1.5]];
 }
 function sketchFor(key,variant){
  const sketch={points:[],edges:[],circles:[],angles:[]};
  const {A,B,C}=variant||coordsFor(key),[[x,y],[X,Y]]=framing(key,variant),scale=1.96/Math.max(X-x,Y-y);
  const add=(name,p,known=false)=>sketch.points.push([name,(p.x-(x+X)/2)*scale,(p.y-(y+Y)/2)*scale,name,known]);
  add('A',A,true);add('B',B,true);add('C',C,true);
  sketch.edges.push(['B','C',true,false,'a',key==='circumcircle-right'?null:6],['A','C',true,false,'b',key==='circumcircle-right'?6:null],['A','B',true,false,'c']);
  if(key==='incircle'){
   const I=inc(A,B,C),T=projection(I,B,C);add('S_{V}',I);add('T',T);
   sketch.circles.push(['S_{V}','T',false,'k_{V}']);sketch.edges.push(['S_{V}','T',false,false,'']);
  }else{
   add('S_{O}',circum(A,B,C));sketch.circles.push(['S_{O}','A',false,'k_{O}']);
   if(key==='circumcircle-right')sketch.angles.push(['B','A','C',null,true]);
  }
  return sketch;
 }
 function build(key,h){
  const {G,step,obj,line,point,arc,measure,meet,derived,oneSidedAxis,givenTriangle}=h;
  const {A,B,C,ab,bc,ac}=givenTriangle(h.triangleCoords||coordsFor(key),key==='circumcircle-right'?'AC':'BC');
  const circle=(name,center,through)=>{
   const k=obj('circle',name,{center:center.id,through:through.id},2);
   step(name+'; ('+center.label+'; '+measure(center,through)+')',[],[k]);
  };
  if(shapes[key]){
   if(key==='circumcircle-right'){
    const start=Math.atan2(B.y-A.y,B.x-A.x),sweep=Math.atan2(G.cross(G.sub(B,A),G.sub(C,A)),G.dot(G.sub(B,A),G.sub(C,A)));
    const tip=point(G.radial(A,.55,start));
    const mark=obj('arc','',{center:A.id,through:tip.id,start,sweep,exerciseRightMark:true});
    step('∡BAC; |∡BAC| = 90°',[tip],[mark]);
   }
   const {axis:oC}=oneSidedAxis(ab,'P','o_c',C);
   const {axis:oA}=oneSidedAxis(bc,'Q','o_a',A);
   const O=meet(oC,oA,'S_{O}');
   circle('k_{O}',O,A);return;
  }
  if(key!=='incircle')throw Error('Neznámá konstrukce kružnice: '+key);
  function axis(v,a,b,sideA,sideB,labels){
   const u=G.sub(a,v),w=G.sub(b,v);
   const half=Math.abs(Math.atan2(G.cross(u,w),G.dot(u,w)))/2;
   const heading=G.add(G.mul(u,1/G.len(u)),G.mul(w,1/G.len(w)));
   const l=arc(v,1.8,G.add(v,heading),'1,8 cm',half+.12);
   const P=meet(sideA,l,labels[0]),Q=meet(sideB,l,labels[1]);
   const len=dist(P,Q);
   const hits=G.intersections({type:'circle',c:P,r:len},{type:'circle',c:Q,r:len});
   const aim=hits.reduce((a,b)=>G.dot(G.sub(a,v),heading)>G.dot(G.sub(b,v),heading)?a:b);
   const X=meet(arc(P,len,aim,measure(P,Q)),arc(Q,len,aim,measure(P,Q)),labels[2]);
   const name=labels[3];
   return line(v,X,name,'line',false,name+' = ↔'+v.label+X.label+'; |∡'+a.label+v.label+X.label+'| = |∡'+X.label+v.label+b.label+'|','dashdot',{compassAxis:true});
  }
  const oA=axis(A,B,C,ab,ac,['P','Q','U','o_α']);
  const oB=axis(B,A,C,ab,bc,['R','S','V','o_β']);
  const I=meet(oA,oB,'S_{V}'),p=derived('perp',bc,I,'p');
  const T=meet(p,bc,'T');
  circle('k_{V}',I,T);
 }
 return {entries,sketchFor,framing,build};
});
