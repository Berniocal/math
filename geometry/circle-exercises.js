/* Classical circle constructions using the worksheet's native tools. */
((root,factory)=>{
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;else root.GeometryCircleExercises=api;
})(globalThis,()=>{
 'use strict';
 const entries=[
  ['central-inscribed','Středový a obvodový úhel','Úhly v kružnici','Je dána kružnice <i>k</i> se středem S a poloměrem 3 cm. Menší oblouk AB odpovídá středovému úhlu 100°. Na větším oblouku zvolte bod X, vyznačte obvodový úhel AXB příslušný k menšímu oblouku a určete jeho velikost.'],
  ['chord-acute','Úsečka viděná pod ostrým úhlem','Úsečka pod daným úhlem','Je dána úsečka AB dlouhá 6 cm. Sestrojte množinu všech bodů, z nichž je úsečka AB vidět pod úhlem 55°.'],
  ['chord-right','Úsečka viděná pod pravým úhlem','Úsečka pod daným úhlem','Je dána úsečka AB dlouhá 6 cm. Sestrojte množinu všech bodů, z nichž je úsečka AB vidět pod pravým úhlem.'],
  ['chord-obtuse','Úsečka viděná pod tupým úhlem','Úsečka pod daným úhlem','Je dána úsečka AB dlouhá 6 cm. Sestrojte množinu všech bodů, z nichž je úsečka AB vidět pod úhlem 120°.'],
  ['tangent-at','Tečna v bodě kružnice','Tečny','Je dána kružnice <i>k</i> se středem S a poloměrem 3 cm. Na kružnici zvolte bod T a sestrojte v něm tečnu.'],
  ['tangent-from','Tečny z vnějšího bodu','Tečny','Je dána kružnice <i>k</i> se středem S a poloměrem 3 cm. Bod P leží 6 cm od S. Sestrojte všechny tečny kružnice <i>k</i> procházející bodem P.'],
  ['tangent-parallel','Tečny rovnoběžné s danou přímkou','Tečny','Je dána kružnice <i>k</i> se středem S a poloměrem 3 cm. Přímka <i>p</i> je od bodu S vzdálená 4 cm. Sestrojte obě tečny kružnice rovnoběžné s přímkou <i>p</i>.'],
  ['radius-through','Kružnice daného poloměru přes body A a B','Konstrukce kružnic','Je dána úsečka AB dlouhá 6 cm. Sestrojte všechny kružnice o poloměru 4 cm, které procházejí body A a B.'],
  ['radius-touch','Kružnice s daným poloměrem: vnější dotyk','Konstrukce kružnic','Je dána kružnice <i>k</i> se středem S a poloměrem 3 cm. Bod P leží 3,5 cm od S. Sestrojte všechny kružnice o poloměru 2 cm, které procházejí bodem P a mají s kružnicí <i>k</i> vnější dotyk.'],
  ['radius-touch-inner','Kružnice s daným poloměrem: vnitřní dotyk','Konstrukce kružnic','Je dána kružnice <i>k</i> se středem S a poloměrem 3 cm. Bod P leží 2,5 cm od S. Sestrojte všechny kružnice o poloměru 2 cm, které procházejí bodem P a mají s kružnicí <i>k</i> vnitřní dotyk.'],
 ];
 entries.push(
  ['find-center','Střed dané kružnice','Střed a konstrukce kružnice','Je dána kružnice <i>k</i> bez vyznačeného středu. Pravítkem a kružítkem sestrojte její střed S.'],
  ['through-three','Kružnice procházející třemi body','Střed a konstrukce kružnice','Jsou dány tři body A, B a C, které neleží na jedné přímce. Sestrojte střed S kružnice, která těmito body prochází, a narýsujte ji.'],
 );
 const relocated=new Set(['radius-through','radius-touch','radius-touch-inner']);
 const catalogue=entries.map(([key,title,cat,prompt])=>({id:'circ-'+key,key,title,cat,prompt,positioned:true,...(relocated.has(key)?{cat:'Konstrukční výzvy',locusGroup:6,distanceMode:-1}:{}),
   method:['central-inscribed','chord-acute','chord-obtuse'].includes(key)?'Úhloměr, pravítko a kružítko':'Pravítko a kružítko'}));
 function seed(key,h){
  const {point,obj}=h;
  if(key==='find-center'){
   const center=point({x:0,y:0}),through=point({x:3,y:0});
   const circle=obj('circle','k',{center:center.id,through:through.id,circleSketchRole:'given'},1.5);
   return {points:[center,through],objects:[circle]};
  }
  if(key==='through-three'){
   const points=[[-2.65,.7,'A'],[2.45,1.3,'B'],[.7,-2.7,'C']].map(([x,y,name])=>({...point({x,y},name),circleSketchRole:'given'}));
   return {points,objects:[]};
  }
  return null;
 }
 function build(key,h){
  const {G,scene,step,point,obj,line,fmt,arc,meet,derived,oneSidedAxis,givenSegment,markedMidpoint}=h;
  const P=(x,y,label='',dep=null)=>point({x,y},label,dep);
  const a=(p,q)=>Math.atan2(q.y-p.y,q.x-p.x);
  const length=(p,q)=>'|'+p.label+q.label+'|';
  const cm=n=>fmt(n)+' cm';
  const ref=(p,q)=>'|'+p.label+q.label+'|';
  const known={circleSketchRole:'given'},answer={locusAnswer:true,circleSketchRole:'result'},preview={circleSketchRole:'guide'};
  const addP=(q,text,role)=>{if(role)q.circleSketchRole=role;step(text,[q]);return q;};
  const shape=(c,r,name,{given=false,result=false,note='',through=null}={})=>{
   const handle=through||point(G.radial(c,r,0),'',{kind:'distance',from:c.id,length:r,angle:0});
   const o=obj('circle',name,{center:c.id,through:handle.id,...(given?known:result?answer:{})},given||result?1.5:1.05);
   step(name+'; ('+c.label+'; '+(through?length(c,through):cm(r))+')'+(note?'; '+note:''),[c,handle].filter(p=>!scene.points.includes(p)),[o]);
   return {type:'circle',c,r,key:o.id,name};
  };
  const atOn=(k,phi,label,isGiven=false)=>{
   const q=point(G.radial(k.c,k.r,phi),label,{kind:'curveAngle',edge:k.key,t:phi});
   return addP(q,label+'; '+label+' ∈ '+k.name,isGiven?'given':'guide');
  };
  const placed=(s,d,label)=>{
   const q=P(s.x+d,s.y,label,{kind:'distance',from:s.id,length:d,angle:0});
   return addP(q,label+'; '+length(s,q)+' = '+cm(d),'given');
  };
  const existingSegment=(p,q)=>line(p,q,'','segment',false,null);
  const lineGiven=(a,b,name,type='line')=>line(a,b,name,type,false,null,'solid',known);
  const tangent=(k,t,other,name,radial=null)=>{
   if(radial)return derived('perp',radial,t,name,false,answer,name+' ∩ '+k.name+' = {'+t.label+'}');
   return line(other,t,name,'line',false,name+' = ↔'+other.label+t.label+'; '+name+' ∩ '+k.name+' = {'+t.label+'}','solid',answer);
  };
  const angleLabel=(u,v,w)=>'∡'+u.label+v.label+w.label;
  const marking=(u,v,w,role,reason='')=>{
   const name=angleLabel(u,v,w),degrees=Math.abs(G.angleDelta(a(v,u),a(v,w)))*180/Math.PI;
   step('|'+name+'| = '+fmt(degrees)+'°'+(reason?'; '+reason:''),[],[obj('measure','',{mode:'angle',refs:[u.id,v.id,w.id],...(role==='result'?answer:known)},1.5)]);
  };
  function measureRay(u,v,deg,label,rayName=''){
   const turn=deg*Math.PI/180,heading=a(v,u)+turn;
   const helper=point(G.radial(v,3.2,heading),'',{kind:'angle',vertex:v.id,arm:u.id,angle:turn,radius:3.2});
   const radius=G.dist(v,u),w=point(G.radial(v,radius,heading),label,{kind:'angle',vertex:v.id,arm:u.id,angle:turn,radius});
   helper.protractorGuide={vertex:v.id,arm:u.id,angle:turn,untilPoint:w.id};
   step('|∡'+u.label+v.label+label+'| = '+Math.abs(deg)+'°',[helper]);
   return {w,ray:line(v,w,rayName,'ray',false,rayName?rayName+' = ↦'+v.label+w.label:null)};
  }
  function chordArc(A,B,S,side,name){
   let u=A,w=B,start=a(S,u),sweep=G.mod(a(S,w)-start,G.TAU),r=G.dist(S,u);
   if(Math.sign(G.radial(S,r,start+sweep/2).y)!==side){
    [u,w]=[w,u];start=a(S,u);sweep=G.mod(a(S,w)-start,G.TAU);
   }
   const o=obj('arc',name,{center:S.id,through:u.id,start,sweep,startFromThrough:true,...answer},1.5);
   step(name+'; ('+S.label+'; '+length(S,u)+'); '+name+' ∖ {A, B}',[],[o]);
  }
  if(key==='find-center'||key==='through-three'){
   const givenCircle=key==='find-center'?scene.objects.find(o=>o.circleSketchRole==='given'&&o.type==='circle'):null;
   const lookup=id=>scene.points.find(q=>q.id===id);
   let points;
   if(givenCircle){
    const c=lookup(givenCircle.center),r=G.dist(c,lookup(givenCircle.through));
    const k={type:'circle',c,r,name:givenCircle.label,key:givenCircle.id};
    points=[2.6,.38,-1.2].map((phi,i)=>atOn(k,phi,'ABC'[i]));
   }else points='ABC'.split('').map(name=>scene.points.find(q=>q.circleSketchRole==='given'&&q.label===name));
   const [A,B,C]=points,ab=existingSegment(A,B),bc=existingSegment(B,C);
   const {axis:o}=oneSidedAxis(ab,'U','o_1',C);
   const {axis:p}=oneSidedAxis(bc,'V','o_2',A);
   const S=meet(o,p,'S',undefined,'',{locusAnswer:true,circleSketchRole:'result'});
   if(!givenCircle)shape(S,G.dist(S,A),'k',{result:true,through:A});
   return;
  }
  if(key.startsWith('chord-')||key==='radius-through'){
   const A=P(-3,0,'A'),B=P(3,0,'B'),ab=line(A,B,'','segment',false,'','solid',known);
   if(key==='chord-right'){
    const M=markedMidpoint(A,B,ab,{x:0,y:2});
    const S=M;shape(S,3,'k',{result:true,through:B,note:'k ∖ {A, B}'});return;
   }
   if(key==='radius-through'){
    const l=shape(A,4,'k_1'),m=shape(B,4,'k_2');
    for(const [j,side] of [-1,1].entries()){
     const S=meet(l,m,'S_'+(j+1),q=>Math.sign(q.y)===side);
     shape(S,4,'k_'+(j+3),{result:true,through:A});
    }
    return;
   }
   const deg=key==='chord-acute'?55:120;
   const {w:T,ray:t}=measureRay(B,A,deg,'T','r');
   const n=derived('perp',t,A,'n'),{axis:o,mid:M}=oneSidedAxis(ab,'U','o',T,true);
   const S=meet(n,o,'S_1'),r=G.dist(M,S);
   const transfer=arc(M,r,{x:0,y:-S.y},ref(M,S));
   const other=meet(o,transfer,'S_2');
   chordArc(A,B,S,-1,'l_4');
   chordArc(A,B,other,1,'l_5');
   // One marked example on each true solution arc. Angle values belong to the
   // sketch, while the result highlight keeps only both open arcs.
   return;
  }
  const S=P(key.startsWith('radius-touch')||key==='tangent-from'?-2:0,0,'S'),R=3,k=shape(S,R,'k',{given:true});
  if(key==='central-inscribed'){
   const A=atOn(k,0,'A',true);
   line(S,A,'','ray',false,null);
   const {ray}=measureRay(A,S,-100,'U');
   const B=meet(k,ray,'B',undefined,'',{circleSketchRole:'given'});
   // The ray already contains SB; add only its angle mark, not a second line.
   marking(A,S,B,'given');
   const X=atOn(k,Math.PI*.78,'X');
   line(X,A,'','segment',false,null,'solid',preview);line(X,B,'','segment',false,null,'solid',preview);
   marking(A,X,B,'result','½ · |'+angleLabel(A,S,B)+'| = ½ · 100°');
   return;
  }
  if(key==='tangent-at'){
   const T=atOn(k,-.76,'T',true),st=existingSegment(S,T);
   tangent(k,T,null,'t',st);return;
  }
  if(key==='tangent-from'){
   const X=placed(S,6,'P'),sx=existingSegment(S,X);
   const M=markedMidpoint(S,X,sx,{x:0,y:2});
   const l=shape(M,3,'l',{through:X});
   for(const [i,s] of [-1,1].entries()){
    const T=meet(k,l,'T_'+(i+1),q=>Math.sign(q.y)===s);
    tangent(k,T,X,'t_'+(i+1));
   }
   return;
  }
  if(key==='tangent-parallel'){
   const p=lineGiven(P(-4,4),P(4,4),'p'),n=derived('perp',p,S,'n');
   for(const [i,s] of [-1,1].entries()){
    const T=meet(k,n,'T_'+(i+1),q=>Math.sign(q.y)===s);
    derived('parallel',p,T,'t_'+(i+1),false,answer,'t_'+(i+1)+' ∩ k = {'+T.label+'}');
   }
   return;
  }
  if(key.startsWith('radius-touch')){
   const outer=key==='radius-touch',X=placed(S,outer?3.5:2.5,'P'),l=shape(X,2,'l');
   const carrier=shape(S,outer?5:1,'l_1',{note:outer?'5 cm = 3 cm + 2 cm':'1 cm = 3 cm − 2 cm'});
   for(const [j,s] of [-1,1].entries()){
    const tag=j+1,C=meet(l,carrier,'S_'+tag,q=>Math.sign(q.y)===s);
    shape(C,2,'k_'+tag,{result:true,through:X});
   }
   return;
  }
  throw Error('Neznámá konstrukce kružnice.');
 }
 return {catalogue,build,seed};
});
