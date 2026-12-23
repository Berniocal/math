/* Reflection lessons using the drawer's native geometric construction tools. */
((root,factory)=>{
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;else root.GeometryAxisSymmetryExercises=api;
})(globalThis,()=>{
 'use strict';
 const rows=[
 ['point','Obraz bodu','Základní obrazy','Je dána přímka <i>o</i> a bod A, který na ní neleží. Sestrojte bod A′, obraz bodu A v osové souměrnosti podle osy <i>o</i>.'],
 ['fixed-point','Bod na ose souměrnosti','Základní obrazy','Je dána přímka <i>o</i> a bod A, který na ní leží. Určete a vyznačte jeho obraz v osové souměrnosti podle osy <i>o</i>.'],
 ['segment','Obraz úsečky','Základní obrazy','Je dána přímka <i>o</i> a úsečka AB dlouhá 4 cm, která osu neprotíná. Sestrojte obraz celé úsečky v osové souměrnosti podle osy <i>o</i>.'],
 ['line','Obraz přímky','Základní obrazy','Jsou dány dvě různoběžné přímky <i>o</i> a <i>p</i>. Sestrojte obraz přímky <i>p</i> v osové souměrnosti podle osy <i>o</i>.'],
 ['fixed-lines','Samodružné přímky','Základní obrazy','Je dána osa <i>o</i> a přímka <i>p</i> kolmá na osu. Určete obrazy obou přímek v osové souměrnosti podle osy <i>o</i>.'],
 ['ray','Obraz polopřímky','Základní obrazy','Je dána přímka <i>o</i> a polopřímka AB s počátkem mimo osu. Sestrojte obraz polopřímky AB v osové souměrnosti podle osy <i>o</i>.'],
 ['angle','Obraz úhlu','Základní obrazy','Je dána osa <i>o</i> a ostrý úhel AVB o velikosti 60°, jehož vrchol V neleží na ose. Sestrojte jeho obraz v osové souměrnosti podle osy <i>o</i>.'],
 ['triangle','Obraz trojúhelníku','Základní obrazy','Je dána přímka <i>o</i> a trojúhelník ABC se stranou AB dlouhou 3 cm, který s ní nemá společný bod. Sestrojte jeho obraz v osové souměrnosti podle osy <i>o</i>.'],
 ['quadrilateral','Obraz čtyřúhelníku','Základní obrazy','Je dána přímka <i>o</i> a čtyřúhelník ABCD se stranou AB dlouhou 4 cm, jehož vrchol B leží na ose. Sestrojte obraz celého čtyřúhelníku v osové souměrnosti podle osy <i>o</i>.'],
 ['circle','Obraz kružnice','Základní obrazy','Je dána přímka <i>o</i> a kružnice <i>k</i> se středem S, poloměrem 1,5 cm a vzdáleností středu od osy 3 cm. Sestrojte její obraz v osové souměrnosti podle osy <i>o</i>.'],
 ['find-axis','Určení osy souměrnosti','Určení osy a doplňování útvarů','Jsou dány dva různé body A a A′ vzdálené 6 cm. Sestrojte osu souměrnosti, ve které je A′ obrazem bodu A.'],
 ['complete','Doplnění osově souměrného útvaru','Určení osy a doplňování útvarů','Je dána přímka <i>o</i> a lomená čára ABCD, jejíž krajní body A a D leží na ose a ostatní body na stejné straně osy. Doplňte ji na osově souměrný šestiúhelník.'],
 ['line-circle','Úsečka s krajními body na přímce a kružnici','Konstrukční úlohy','Jsou dány různoběžné přímky <i>o</i> a <i>p</i>, které svírají ostrý úhel 45°. Kružnice <i>k</i> má poloměr 2 cm; její střed S je od <i>o</i> vzdálen 3 cm, jeho kolmý průmět na <i>o</i> je 3 cm od průsečíku přímek a S neleží na <i>p</i>. Sestrojte všechny úsečky XY, které mají X na <i>p</i>, Y na <i>k</i> a za osu přímku <i>o</i>.'],
 ['shortest','Nejkratší cesta s dotykem přímky','Konstrukční úlohy','Je dána přímka <i>o</i> a dva různé body A, B v téže otevřené polorovině určené přímkou <i>o</i>. Najděte bod X na <i>o</i>, pro který je součet délek AX a XB nejmenší.'],
 ['triangle-sum','Trojúhelník se součtem délek dvou stran','Konstrukční úlohy','Je dána úsečka AB dlouhá 5 cm. Sestrojte trojúhelník ABC s úhlem při vrcholu A o velikosti 30°, v němž je součet délek stran <i>a</i> a <i>b</i> roven 9 cm.'],
 ['triangle-perimeter','Trojúhelník daného obvodu a dvou úhlů','Konstrukční úlohy','Sestrojte trojúhelník ABC, jehož obvod je 10 cm, úhel u vrcholu A měří 70° a úhel u vrcholu B měří 60°.' ]
 ];
 const catalogue=rows.map(([key,title,cat,prompt])=>({id:'axis-'+key,key,title,cat,prompt,positioned:key!=='triangle-perimeter',method:['angle','line-circle','triangle-sum','triangle-perimeter'].includes(key)?'Pravítko, kružítko a úhloměr':'Pravítko a kružítko'}));
 function seed(){return null;}
 function build(key,h){
  const {G,scene,step,point,obj,line,arc,meet,derived,oneSidedAxis,angle,fmt}=h;
  const given={circleSketchRole:'given'},answer={circleSketchRole:'result',locusAnswer:true},guide={};
  const P=(x,y,n='',role=null,dep=null)=>({...point({x,y},n,dep),...(role||{})});
  const put=(p,t=p.label)=>{if(!scene.points.includes(p))step(t,[p]);return p;};
  const len=(a,b)=>'|'+a.label+b.label+'|';
  const cm=x=>fmt(x)+' cm';
  const hypot=(a,b)=>G.dist(a,b);
  const isOn=(p,o)=>Math.abs(G.cross(G.sub(p,o.a),G.sub(o.b,o.a)))<1e-8;
  const seg=(a,b,role=guide,extra=null)=>line(a,b,'','segment',false,extra,'solid',role);
  const ray=(a,b,role=guide)=>line(a,b,'','ray',false,null,'solid',role);
  const namedLine=(a,b,name,role=guide,extra=null,dash='solid')=>line(a,b,name,'line',false,extra,dash,role);
  const axis=()=>namedLine(P(0,-6),P(0,6),'o',given,null,'dashdot');
  const O=(o,input,output)=>'O('+o.name+'): '+input+' → '+output;
  const imageLabel=p=>p.label+'′';
  const group=(t,fn)=>h.group(t,fn);
  const imageCoord=(p,o)=>G.sub(G.mul(G.project(p,o.a,o.b),2),p);
  const resultIf=(flag,display)=>flag?answer:display?{circleSketchRole:'result'}:{};
  let normals=0;
  // Full construction: perpendicular (set square), foot, distance transfer
  // (compass arc), uniquely determined new point; fixed points are not copied.
  function reflect(p,o,result=false,display=true,label=imageLabel(p)){
   return h.describeGroup(label+'; '+O(o,p.label,label),()=>{
   if(isOn(p,o)){step(label+'; '+O(o,p.label,label)+'; '+label+' = '+p.label+'; '+p.label+' ∈ '+o.name);return p;}
   const q=imageCoord(p,o);
   const n=++normals,carrier=derived('perp',o,p,'n_'+n);
   const H=meet(o,carrier,/^[A-Z]$/.test(p.label)?p.label+'_0':'H_'+n);
   const a=arc(H,hypot(H,p),q,len(H,p));
   return meet(carrier,a,label,hit=>hypot(hit,q)<1e-7,O(o,p.label,label)+(key==='point'?'; '+len(H,p)+' = '+len(H,{label})+'; osa půlí úsečku '+p.label+label:''),resultIf(result,display));
   });
  }
  function poly(points,role){
   const outline=()=>{for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length];
    if(i>0&&role===given&&!scene.points.includes(b))put(b);
    seg(a,b,role===given&&i===0?{...role,circleSketchLength:G.dist(a,b)}:role,role===given&&i===0?'|'+a.label+b.label+'| = '+cm(G.dist(a,b)):null);
   }};
   if(role===answer)group((points.length===3?'△':'Čtyřúhelník ')+points.map(p=>p.label).join(''),outline);
   else outline();
  }
  function circle(S,r,name,role,through=null,ref=''){
   const T=through||point(G.radial(S,r,0),'',{kind:'distance',from:S.id,length:r,angle:0});
   const o=obj('circle',name,{center:S.id,through:T.id,...role},1.5);
   step(name+'; ('+S.label+'; '+(ref||cm(r))+')',[S,T].filter(p=>!scene.points.includes(p)),[o]);
   return {type:'circle',c:S,r,key:o.id,name,through:T};
  }
  function angleMark(a,v,b,role,text='',value=null){
   step(text||'∡'+a.label+v.label+b.label,[],[obj('measure','',{mode:'angle',refs:[a.id,v.id,b.id],circleSketchAngleValue:value,measureLabels:{angle:{text:''}},...role},1.5)]);
  }
  function protractorRay(A,V,deg,name,note=''){
   const direction=Math.atan2(A.y-V.y,A.x-V.x)+deg*Math.PI/180;
   const helper=point(G.radial(V,3.6,direction),'',{kind:'angle',vertex:V.id,arm:A.id,angle:deg*Math.PI/180,radius:3.6});
   const X=point(G.radial(V,3.6,direction),name,{kind:'angle',vertex:V.id,arm:A.id,angle:deg*Math.PI/180,radius:3.6});
   helper.protractorGuide={vertex:V.id,arm:A.id,angle:deg*Math.PI/180,untilPoint:X.id};
   step('|∡'+A.label+V.label+name+'| = '+Math.abs(deg)+'°'+(note?'; '+note:''),[helper]);
   return ray(V,X);
  }
  if(key==='find-axis'){
   const A=P(-3,0,'A',given),B=P(3,0,'A′',given),ab=seg(A,B,{...given,circleSketchLength:6},'');
   const {axis:o}=oneSidedAxis(ab,'U','o',{x:0,y:-4},false,true);
   const p=scene.objects.find(x=>x.id===o.key);Object.assign(p,answer);
   return;
  }
  if(key==='triangle-sum'){
   const A=P(-4,1,'A',given),B=P(1,1,'B',given),ab=seg(A,B,{...given,locusAnswer:true,circleSketchLength:5,circleSketchLabel:'c'},'');
   const ax=protractorRay(B,A,-30,'U'),r=9,Dtarget=G.radial(A,r,-Math.PI/6);
   const l=arc(A,r,Dtarget,'9 cm'),D=meet(ax,l,'D',undefined,'|AD| = a + b = 9 cm');
   const bd=seg(B,D);
   let o;group('o; O(o): B → D',()=>{o=oneSidedAxis(bd,'W','o',A).axis;});
   const C=meet(ax,o,'C',undefined,'',{circleSketchRole:'result'});
   group('△ABC',()=>{seg(B,C,{...answer,circleSketchLabel:'a'});seg(A,C,{...answer,circleSketchLabel:'b'});});
   angleMark(B,A,C,given,'|∡BAC| = 30°',30);
   return;
  }
  if(key==='triangle-perimeter'){
   const D=P(-5,1,'D',given),E=P(5,1,'E',given),de=seg(D,E,{...given,circleSketchLength:10},'|DE| = o = 10 cm');
   const du=protractorRay(E,D,-35,'U','35° = 70° : 2'),ev=protractorRay(D,E,30,'V','30° = 60° : 2');
   const C=meet(du,ev,'C',undefined,'',{circleSketchRole:'result'});
   const dc=seg(D,C),ec=seg(E,C);
   let o1,o2;
   group('o_1; O(o_1): D → C',()=>{o1=oneSidedAxis(dc,'W_1','o_1',E).axis;});
   group('o_2; O(o_2): E → C',()=>{o2=oneSidedAxis(ec,'W_2','o_2',D).axis;});
   const A=meet(de,o1,'A',undefined,'',{circleSketchRole:'result'}),B=meet(de,o2,'B',undefined,'',{circleSketchRole:'result'});
   group('△ABC',()=>{seg(A,B,{...answer,circleSketchLabel:'c'});seg(B,C,{...answer,circleSketchLabel:'a'});seg(C,A,{...answer,circleSketchLabel:'b'});});
   angleMark(B,A,C,given,'|∡BAC| = 70°',70);angleMark(A,B,C,given,'|∡ABC| = 60°',60);
   return;
  }
  const o=axis();
  if(key==='point'||key==='fixed-point'){
   const A=P(key==='fixed-point'?0:-3,1,'A',key==='fixed-point'?{...given,locusAnswer:true}:given);
   put(A,key==='fixed-point'?'A; A ∈ o':'A');
   if(key==='fixed-point')reflect(A,o);
   else reflect(A,o,true);
   return;
  }
  if(key==='fixed-lines'){
   const M=put(P(0,0,'M',given),'M; M ∈ o');
   derived('perp',o,M,'p',false,{...given,locusAnswer:true});
   const original=scene.objects.find(x=>x.id===o.key);original.locusAnswer=true;
   step('o′; O(o): o → o′; o′ = o');
   step('p′; O(o): p → p′; p′ = p');return;
  }
  if(key==='line'||key==='line-circle'){
   const A=P(0,4,key==='line'?'A':'P',given);
   put(A,A.label+'; '+A.label+' ∈ o');
   const measured=key==='line-circle'?h.measuredStraight(o.a,A,-45,'Q',Math.sqrt(18),{name:'p',type:'line',role:given,text:'|∡op| = 45°'}):null;
   const B=measured?.end||P(-3,1,'B',given),p=measured?.edge||namedLine(A,B,'p',given,'p = ↔'+A.label+B.label);
   if(key==='line'){
    const a=reflect(A,o),b=reflect(B,o);namedLine(a,b,'p′',answer,O(o,'p','p′'));
    return;
   }
   const S=P(3,1,'S',given),k=circle(S,2,'k',given);
   let q;group('p′; '+O(o,'p','p′'),()=>{
    const Q=reflect(B,o,false,false);q=namedLine(A,Q,'p′',guide,'p′ = ↔'+A.label+Q.label);
   });
   for(const [i,sign] of [-1,1].entries()){
    const n=i+1,Y=meet(q,k,'Y_'+n,hit=>Math.sign(hit.y-S.y)===sign,'',{circleSketchRole:'result'});
    let X;group('X_'+n+'; '+O(o,Y.label,'X_'+n),()=>{X=reflect(Y,o,false,true,'X_'+n);});
    seg(X,Y,answer);
   }
   return;
  }
  if(key==='shortest'){
   const A=put(P(-5,-2,'A',given)),B=put(P(-2,3,'B',given));
   let B1;group('B′; '+O(o,'B','B′'),()=>{B1=reflect(B,o,false,false);});
   const p=namedLine(A,B1,'p',guide,'p = ↔AB′');
   const X=meet(o,p,'X',undefined,'',{...answer});
   seg(A,X,answer);seg(X,B,answer);
   return;
  }
  if(key==='circle'){
   const S=P(-3,0,'S',given),k=circle(S,1.5,'k',given);
   const S1=reflect(S,o),T=point(G.radial(S1,k.r,0),'',{kind:'distance',from:S1.id,length:k.r,angle:0});
   circle(S1,k.r,'k′',answer,T,'1,5 cm');
   return;
  }
  if(key==='segment'||key==='ray'){
   const A=P(-4,-2,'A',given),B=key==='segment'?P(-4,2,'B',given):P(-2,2,'B',given);
   if(key==='segment')seg(A,B,{...given,circleSketchLength:4},'|AB| = 4 cm');else ray(A,B,given);
   const a=reflect(A,o),b=reflect(B,o);
   if(key==='segment')seg(a,b,answer);else ray(a,b,answer);
   return;
  }
  if(key==='angle'){
   const A=P(-5,-2,'A',given),V=P(-3,0,'V',given),B=h.givenAngle(A,V,-h.givenAngleDegrees,given);
   const a=reflect(A,o),v=reflect(V,o),b=reflect(B,o);
   ray(v,a,answer);ray(v,b,answer);angleMark(a,v,b,answer,'∡'+a.label+v.label+b.label+'; |∡'+a.label+v.label+b.label+'| = '+h.givenAngleDegrees+'°',h.givenAngleDegrees);
   return;
  }
  if(key==='triangle'||key==='quadrilateral'||key==='complete'){
   const A=P(key==='complete'?0:-4,-3,'A',given),B=P(key==='quadrilateral'?0:key==='triangle'?-1:-2.1,key==='complete'?-.8:-3,'B',given),C=P(-4.4,2.1,'C',given);
   const D=key==='triangle'?null:P(key==='complete'?0:-5.5,2.5,'D',given);
   const points=h.polygonPoints&&key!=='complete'?h.polygonPoints.map(([x,y],i)=>P(x,y,'ABCD'[i],given)):D?[A,B,C,D]:[A,B,C];
   if(key==='complete'){
    const both={...given,locusAnswer:true};seg(A,B,both);seg(B,C,both);seg(C,D,both);
    const a=reflect(A,o),b=reflect(B,o),c=reflect(C,o),d=reflect(D,o);
    group('Šestiúhelník ABCDC′B′',()=>{seg(a,b,answer);seg(b,c,answer);seg(c,d,answer);});
   }else{
    poly(points,given);const copies=points.map(p=>reflect(p,o));poly(copies,answer);
   }
   return;
  }
  throw Error('Neznámá osová souměrnost: '+key);
 }
 return {catalogue,seed,build};
});
