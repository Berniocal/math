/* Classical incircle and circumcircle built from native board objects. */
((root,factory)=>{
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.GeometryBasicTriangleCircles=api;
})(globalThis,()=>{
 'use strict';
 const entries=[
  ['circumcircle','Kružnice opsaná trojúhelníku','Trojúhelník','Je dán trojúhelník ABC. Sestrojte kružnici opsanou tomuto trojúhelníku a označte její střed O.'],
  ['incircle','Kružnice vepsaná trojúhelníku','Trojúhelník','Je dán trojúhelník ABC. Sestrojte kružnici vepsanou tomuto trojúhelníku a označte její střed I.'],
 ];
 const coords={A:{x:-2,y:-2.7},B:{x:-3,y:1.9},C:{x:3,y:1.9}};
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
  const ab=combine(A,B,.5),bc=combine(B,C,.5);
  const x=bc.x;
  return {x,y:ab.y-(B.x-A.x)*(x-ab.x)/(B.y-A.y)};
 };
 function sketchFor(key){
  const sketch={points:[],edges:[],circles:[],angles:[]};
  const add=(name,p,known=false)=>sketch.points.push([name,p.x/5.7,p.y/5.7,name,known]);
  const {A,B,C}=coords;
  add('A',A,true);add('B',B,true);add('C',C,true);
  sketch.edges.push(['B','C',true,false,'a'],['A','C',true,false,'b'],['A','B',true,false,'c']);
  if(key==='incircle'){
   const I=inc(A,B,C),T=projection(I,B,C);add('I',I);add('T',T);
   sketch.circles.push(['I','T',false,'k']);sketch.edges.push(['I','T',false,false,'']);
  }else if(key==='circumcircle'){
   add('O',circum(A,B,C));sketch.circles.push(['O','A',false,'k']);
  }
  return sketch;
 }
 function build(key,h){
  const {G,scene,step,obj,line,free,arc,measure,meet,derived,midpoint,givenTriangle}=h;
  const {A,B,C,ab,bc,ac}=givenTriangle(coords);
  const circle=(center,through)=>{
   const k=obj('circle','k',{center:center.id,through:through.id},2);
   step('k; ('+center.label+'; '+measure(center,through)+')',[],[k]);
  };
  if(key==='circumcircle'){
   midpoint(A,B,3,ab,['P','Q','o_c'],true);
   midpoint(B,C,3.8,bc,['R','S','o_a'],true);
   const getAxis=name=>{
    const v=scene.objects.find(o=>o.label===name);
    return {type:'line',key:v.id,name,a:scene.points.find(p=>p.id===v.a),b:scene.points.find(p=>p.id===v.b)};
   };
   const O=meet(getAxis('o_c'),getAxis('o_a'),'O');
   circle(O,A); return;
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
  const I=meet(oA,oB,'I'),p=derived('perp',bc,I,'p');
  const T=meet(p,bc,'T');
  circle(I,T);
 }
 return {entries,sketchFor,build};
});
