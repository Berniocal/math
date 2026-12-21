/* Native compass-and-straightedge exercises for loci. */
((root,factory)=>{
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.GeometryBasicLoci=api;
})(globalThis,()=>{
 'use strict';
 const entries=[
  ['locus-circle-both','Vzdálenost od kružnice: uvnitř i vně','Daná vzdálenost','Je dána kružnice <i>k</i> se středem O a poloměrem 4 cm. Sestrojte množinu všech poloh bodu S, který je od nejbližšího bodu kružnice vzdálen právě 1,5 cm.'],
  ['locus-circle-limit','Vzdálenost od kružnice: vzdálenost rovná poloměru','Daná vzdálenost','Je dána kružnice <i>k</i> se středem O a poloměrem 2,5 cm. Sestrojte množinu všech bodů, které jsou od nejbližšího bodu kružnice vzdálené právě 2,5 cm.'],
  ['locus-circle-outer','Vzdálenost od kružnice: jen vnější větev','Daná vzdálenost','Je dána kružnice <i>k</i> se středem O a poloměrem 2 cm. Sestrojte množinu všech bodů, které jsou od nejbližšího bodu kružnice vzdálené právě 3 cm.'],
  ['locus-parallel-lines','Stejná vzdálenost od rovnoběžek','Stejná vzdálenost','Jsou dány dvě rovnoběžky <i>p</i> a <i>q</i> vzdálené 4 cm. Sestrojte množinu všech bodů stejně vzdálených od obou přímek.'],
  ['locus-crossing-lines','Stejná vzdálenost od různoběžek','Stejná vzdálenost','Jsou dány dvě různoběžky <i>p</i> a <i>q</i>. Sestrojte množinu všech bodů stejně vzdálených od obou přímek.'],
  ['locus-two-centers','Dané vzdálenosti od dvou bodů','Kombinace podmínek','Jsou dány body A a B vzdálené 5 cm. Sestrojte všechny body, které jsou od A vzdálené 3 cm a od B vzdálené 4 cm.'],
  ['locus-line-and-point','Dané vzdálenosti od přímky a bodu na ní','Kombinace podmínek','Je dána přímka <i>p</i> a bod A na ní. Sestrojte všechny body vzdálené 3 cm od A a 1,5 cm od přímky <i>p</i>.'],
  ['locus-equidistant-and-line','Stejná vzdálenost od dvou bodů a daná vzdálenost od přímky','Kombinace podmínek','Je dána úsečka AB dlouhá 6 cm. Sestrojte všechny body, které jsou stejně vzdálené od A a B a leží 2 cm od přímky AB.'],
  ['locus-thales','Úsečka viditelná pod pravým úhlem','Obvodový úhel','Je dána úsečka AB dlouhá 6 cm. Sestrojte množinu všech bodů X, z nichž je úsečka AB vidět pod úhlem 90°.'],
  ['locus-fixed-radius-centers','Kružnice daného poloměru procházející dvěma body','Středy kružnic','Jsou dány body X a Y vzdálené 3,4 cm. Sestrojte středy všech kružnic o poloměru 2 cm, které procházejí oběma body.'],
  ['locus-two-line-distances','Dané vzdálenosti od dvou různoběžek','Kombinace podmínek','Jsou dány přímky <i>p</i> a <i>q</i>, které svírají úhel 75°. Sestrojte všechny body, které jsou od přímky <i>p</i> vzdálené 3,2 cm a od přímky <i>q</i> 1 cm.'],
  ['locus-tangent-centers','Středy kružnic s daným poloměrem a dotykem','Středy kružnic','Je dána kružnice <i>k</i> se středem O a poloměrem 3 cm. Sestrojte množinu všech středů S kružnic o poloměru 1 cm, které se kružnice <i>k</i> dotýkají.'],
 ];
 const circleSettings={
  'locus-circle-both':[4,1.5], 'locus-circle-limit':[2.5,2.5],
  'locus-circle-outer':[2,3], 'locus-tangent-centers':[3,1],
 };
 const legAngle=Math.PI/3;
 function build(key,h){
  const {G,scene,step,point,free,obj,line,fmt,arc,meet,derived,midpoint,givenSegment,markedMidpoint}=h;
  const at=(x,y)=>free(x,y,'');
  const circle=(c,r,name,result=false,note='',through=null)=>{
   const a=through||point({x:c.x+r,y:c.y},'',{kind:'distance',from:c.id,length:r,angle:0});
   const o=obj('circle',name,{center:c.id,through:a.id},result?2:1.05);
   step(name+'; ('+c.label+'; '+fmt(r)+' cm)'+(note?'; '+note:''),[c,...(through?[]:[a])].filter(p=>!scene.points.includes(p)),[o]);
   return {type:'circle',c,r,key:o.id,name};
  };
  const exactPoint=(x,y,label,dep=null,caption='')=>{
   const p=point({x,y},label,dep);
   step(label+'; '+caption,[p]);return p;
  };
  const base=(name,y=0)=>line(at(-3.5,y),at(3.5,y),name,'line',false,'daná přímka');
  const offset=(p,a,d,names=['q','U','W','r','s'])=>{
   const q=derived('perp',p,a,names[0]),vec=G.sub(q.b,q.a),unit=G.mul(vec,1/G.len(vec));
   return [-1,1].map((s,i)=>{
    const l=arc(a,d,G.add(a,G.mul(unit,s*d)),fmt(d)+' cm');
    const t=meet(q,l,names[1+i]);
    return derived('parallel',p,t,names[3+i]);
   });
  };
  if(circleSettings[key]){
   const [R,d]=circleSettings[key],o=point({x:0,y:0},'O'),tangent=key==='locus-tangent-centers';
   circle(o,R,'k');
   const outerNote=tangent?'vnější dotyk':d===R?'vnější větev; řešením je také O':d>R?'vnější větev; uvnitř k bez řešení':'vnější větev';
   circle(o,R+d,'k_1',true,outerNote+'; |OS| = '+fmt(R)+' + '+fmt(d)+' = '+fmt(R+d)+' cm');
   if(d<R)circle(o,R-d,'k_2',true,(tangent?'vnitřní dotyk':'vnitřní větev')+'; |OS| = '+fmt(R)+' − '+fmt(d)+' = '+fmt(R-d)+' cm');
   return;
  }
  switch(key){
  case 'locus-parallel-lines':{
   const p=base('p',-2),q=base('q',2);
   const A=exactPoint(0,-2,'A',{kind:'ratio',edge:p.key,t:.5},'A ∈ p'),v=derived('perp',p,A,'v'),B=meet(q,v,'B');
   const ab=line(A,B,'','segment');
   const S=exactPoint(0,0,G.midpointLabel('A','B'),{kind:'ratio',edge:ab.key,t:.5},'střed úsečky AB');
   derived('parallel',p,S,'o',true); break;
  }
  case 'locus-crossing-lines':{
   const v={x:0,y:0};
   const p=base('p'),d={x:3*Math.cos(legAngle),y:-3*Math.sin(legAngle)};
   const q=line(at(-d.x,-d.y),at(d.x,d.y),'q','line',false,'daná přímka');
   const O=meet(p,q,'O'),R=2;
   const ab=arc(O,R,G.radial(v,R,-legAngle/2),'2 cm',legAngle/2+.1);
   const A=meet(ab,p,'A'),B=meet(ab,q,'B');
   const len=G.dist(A,B),hits=G.intersections({type:'circle',c:A,r:len},{type:'circle',c:B,r:len});
   const aim=hits.reduce((a,b)=>G.dist(a,O)>G.dist(b,O)?a:b);
   const l1=arc(A,len,aim,'|AB|'),l2=arc(B,len,aim,'|AB|');
   const X=meet(l1,l2,'X');
   const o1=line(O,X,'o_1','line',true,'osa jedné dvojice vrcholových úhlů','dashdot');
   derived('perp',o1,O,'o_2',true,{dash:'dashdot'}); break;
  }
  case 'locus-two-centers':{
   const A=free(-2.5,0,'A'),B=free(2.5,0,'B');
   const k=circle(A,3,'k_1'),l=circle(B,4,'k_2');
   meet(k,l,'X_1',p=>p.y<0); meet(k,l,'X_2',p=>p.y>0); break;
  }
  case 'locus-line-and-point':{
   const p=base('p'),A=exactPoint(0,0,'A',{kind:'ratio',edge:p.key,t:.5},'A ∈ p'),k=circle(A,3,'k');
   offset(p,A,1.5).forEach((q,i)=>{
    meet(k,q,'X_'+(2*i+1),p=>p.x<0);meet(k,q,'X_'+(2*i+2),p=>p.x>0);
   });
   break;
  }
  case 'locus-equidistant-and-line':{
   const ab=givenSegment({x:-3,y:0},{x:3,y:0}),{a:A,b:B}=ab;
   const S=midpoint(A,B,4,ab,['P','Q','o'],true);
   const v=scene.objects.find(o=>o.id===S.dep.b);
   const o={type:'line',key:v.id,name:'o',a:scene.points.find(p=>p.id===v.a),b:scene.points.find(p=>p.id===v.b)};
   [-1,1].forEach((s,i)=>{
    const l=arc(S,2,{x:0,y:s*2},'2 cm');meet(o,l,'X_'+(i+1));
   });
   break;
  }
  case 'locus-thales':{
   const ab=givenSegment({x:-3,y:0},{x:3,y:0}),{a:A,b:B}=ab;
   const S=markedMidpoint(A,B,ab,{x:0,y:3});
   circle(S,3,'k',true,'množina k ∖ {A, B}',B); break;
  }
  case 'locus-fixed-radius-centers':{
   const {a:X,b:Y}=givenSegment({x:-1.7,y:0},{x:1.7,y:0},['X','Y']);
   const k=circle(X,2,'k_1'),l=circle(Y,2,'k_2');
   const S1=meet(k,l,'S_1',p=>p.y<0),S2=meet(k,l,'S_2',p=>p.y>0);
   circle(S1,2,'m_1',true,'',X);circle(S2,2,'m_2',true,'',X);break;
  }
  case 'locus-two-line-distances':{
   const p=base('p'),a=-75*Math.PI/180,d={x:3*Math.cos(a),y:3*Math.sin(a)};
   const q=line(at(-d.x,-d.y),at(d.x,d.y),'q','line',false,'daná přímka');
   const O=meet(p,q,'O');
   const ps=offset(p,O,3.2,['v','P_1','P_2','p_1','p_2']);
   const qs=offset(q,O,1,['w','Q_1','Q_2','q_1','q_2']);
   ps.forEach((v,i)=>qs.forEach((w,j)=>meet(v,w,'X_'+(2*i+j+1))));
   break;
  }
  default: throw Error('Neznámá množina bodů: '+key);
  }
 }
 function sketchFor(key){
  const sketch={points:[],edges:[],circles:[],angles:[]};
  const s=.15;
  const point=(id,x,y,label=id,given=false)=>sketch.points.push([id,x*s,y*s,label,given]);
  const edge=(a,b,given=false,label='',len=null,dash='solid')=>sketch.edges.push([a,b,given,false,label,len,dash]);
  const ln=(id,x,y,X,Y,given,dash='solid')=>{point(id+'l',x,y,'');point(id+'r',X,Y,'');edge(id+'l',id+'r',given,id,null,dash);};
  const circle=(c,t,x,y,name,given)=>{point(t,x,y,'');sketch.circles.push([c,t,given,name]);};
  if(circleSettings[key]){
   const [R,d]=circleSettings[key];
   point('O',0,0,'O',true);circle('O','K',R,0,'k',true);circle('O','L',R+d,0,'k_1',false);
   if(d<R)circle('O','M',R-d,0,'k_2',false);
   if(key==='locus-tangent-centers'){
    point('S_1',R+d,0);circle('S_1','T_1',R,0,'',false);
    point('S_2',-(R-d),0);circle('S_2','T_2',-R,0,'',false);
   }
   return sketch;
  }
  switch(key){
  case 'locus-parallel-lines':
   ln('p',-4,-2,4,-2,true);ln('q',-4,2,4,2,true);ln('o',-4,0,4,0,false);break;
  case 'locus-crossing-lines':
   for(const [a,id,given] of [[0,'p',true],[-legAngle,'q',true],[-legAngle/2,'o_1',false],[Math.PI/2-legAngle/2,'o_2',false]]){
    const x=4*Math.cos(a),y=4*Math.sin(a);ln(id,-x,-y,x,y,given,given?'solid':'dashdot');
   }
   break;
  case 'locus-two-centers':
   point('A',-2.5,0,'A',true);point('B',2.5,0,'B',true);
   circle('A','K',.5,0,'k_1',false);circle('B','L',-1.5,0,'k_2',false);
   point('X_1',-.7,-2.4);point('X_2',-.7,2.4);break;
  case 'locus-line-and-point':{
   point('A',0,0,'A',true);ln('p',-4,0,4,0,true);circle('A','K',3,0,'k',false);
   const dx=Math.sqrt(9-2.25);
   [-1.5,1.5].forEach((y,i)=>{ln(i?'s':'r',-4,y,4,y,false);point('X_'+(2*i+1),-dx,y);point('X_'+(2*i+2),dx,y);});break;
  }
  case 'locus-fixed-radius-centers':{
   point('X',-1.7,0,'X',true);point('Y',1.7,0,'Y',true);edge('X','Y',true,'',3.4);
   const h=Math.sqrt(4-1.7**2);point('S_1',0,-h);point('S_2',0,h);
   sketch.circles.push(['S_1','X',false,'m_1'],['S_2','X',false,'m_2']);break;
  }
  case 'locus-two-line-distances':{
   const a=-75*Math.PI/180,c=Math.cos(a),d=Math.sin(a);
   ln('p',-4,0,4,0,true);ln('q',-5*c,-5*d,5*c,5*d,true);
   [-3.2,3.2].forEach((y,i)=>{
    ln('p_'+(i+1),-4,y,4,y,false);
    [1,-1].forEach((q,j)=>{
     if(i===0)ln('q_'+(j+1),d*q-5*c,-c*q-5*d,d*q+5*c,-c*q+5*d,false);
     point('X_'+(2*i+j+1),(y*c+q)/d,y);
    });
   });
   break;
  }
  case 'locus-equidistant-and-line':
   point('A',-3,0,'A',true);point('B',3,0,'B',true);edge('A','B',true,'',6);
   ln('o',0,-3.3,0,3.3,false,'dashdot');point('X_1',0,-2);point('X_2',0,2);break;
  case 'locus-thales':
   point('A',-3,0,'A',true);point('B',3,0,'B',true);edge('A','B',true,'',6);
   point('S',0,0,'S_AB');sketch.circles.push(['S','B',false,'k']);
   point('X',0,-3);edge('A','X');edge('X','B');sketch.angles.push(['A','X','B',90,false]);break;
  }
  return sketch;
 }
 return {entries,sketchFor,build};
});
