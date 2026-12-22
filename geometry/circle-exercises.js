/* Classical circle constructions using the worksheet's native tools. */
((root,factory)=>{
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;else root.GeometryCircleExercises=api;
})(globalThis,()=>{
 'use strict';
 const entries=[
  ['central-inscribed','Středový a obvodový úhel','Úhly v kružnici','Je dána kružnice <i>k</i> se středem S a poloměrem 3 cm. Menší oblouk AB odpovídá středovému úhlu 100°. Na větším oblouku zvolte bod X, vyznačte obvodový úhel AXB příslušný k menšímu oblouku a určete jeho velikost.'],
  ['inscribed-central','Středový úhel z obvodového úhlu','Úhly v kružnici','Je dána kružnice <i>k</i> se středem S a poloměrem 3 cm. Na kružnici vyznačte obvodový úhel AXB o velikosti 40° a sestrojte k němu příslušný středový úhel ASB. Určete jeho velikost.'],
  ['tangent-chord-angle','Úhel mezi tečnou a tětivou','Úhly v kružnici','Je dána kružnice <i>k</i> o poloměru 3 cm. Sestrojte tětivu AB příslušnou ke středovému úhlu 120° a tečnu v bodě A. Určete ostrý úhel mezi tečnou a tětivou a porovnejte jej s příslušným obvodovým úhlem.'],
  ['chord-acute','Úsečka viděná pod ostrým úhlem','Úsečka pod daným úhlem','Je dána úsečka AB dlouhá 6 cm. Sestrojte množinu všech bodů, z nichž je úsečka AB vidět pod úhlem 55°.'],
  ['chord-right','Úsečka viděná pod pravým úhlem','Úsečka pod daným úhlem','Je dána úsečka AB dlouhá 6 cm. Sestrojte množinu všech bodů, z nichž je úsečka AB vidět pod pravým úhlem.'],
  ['chord-obtuse','Úsečka viděná pod tupým úhlem','Úsečka pod daným úhlem','Je dána úsečka AB dlouhá 6 cm. Sestrojte množinu všech bodů, z nichž je úsečka AB vidět pod úhlem 120°.'],
  ['tangent-at','Tečna v bodě kružnice','Tečny','Je dána kružnice <i>k</i> se středem S a poloměrem 3 cm. Na kružnici zvolte bod T a sestrojte v něm tečnu.'],
  ['tangent-from','Tečny z vnějšího bodu','Tečny','Je dána kružnice <i>k</i> se středem S a poloměrem 3 cm. Bod P leží 6 cm od S. Sestrojte všechny tečny kružnice <i>k</i> procházející bodem P.'],
  ['tangent-parallel','Tečny rovnoběžné s danou přímkou','Tečny','Je dána kružnice <i>k</i> se středem S a poloměrem 3 cm. Přímka <i>p</i> je od bodu S vzdálená 4 cm. Sestrojte obě tečny kružnice rovnoběžné s přímkou <i>p</i>.'],
  ['tangent-perpendicular','Tečny kolmé k přímce','Tečny','Je dána kružnice <i>k</i> se středem S a poloměrem 3 cm a přímka <i>p</i>, která je od S vzdálena 4 cm. Sestrojte všechny tečny kružnice kolmé k přímce <i>p</i>.'],
  ['tangent-angle','Tečny svírající daný úhel s přímkou','Tečny','Je dána kružnice <i>k</i> se středem S a poloměrem 3 cm a přímka <i>p</i> vzdálená 4 cm od S. Sestrojte všechny tečny kružnice, které svírají s přímkou <i>p</i> úhel 40°.'],
  ['common-separated','Společné tečny – kružnice vně sebe','Společné tečny dvou kružnic','Jsou dány kružnice <i>k</i>₁ a <i>k</i>₂ s poloměry 2,5 cm a 1,5 cm. Vzdálenost jejich středů je 7 cm. Sestrojte všechny společné tečny obou kružnic.'],
  ['common-external-touch','Společné tečny – vnější dotyk','Společné tečny dvou kružnic','Jsou dány kružnice s poloměry 2,5 cm a 1,5 cm, které se navzájem vně dotýkají. Sestrojte všechny jejich společné tečny.'],
  ['common-intersect','Společné tečny – protínající se kružnice','Společné tečny dvou kružnic','Jsou dány dvě kružnice s poloměry 2,5 cm a 1,5 cm, jejichž středy jsou od sebe vzdáleny 3 cm. Sestrojte všechny jejich společné tečny.'],
  ['common-internal-touch','Společné tečny – vnitřní dotyk','Společné tečny dvou kružnic','Jsou dány dvě kružnice s poloměry 2,5 cm a 1,5 cm. Menší se větší vnitřně dotýká. Sestrojte jejich společnou tečnu.'],
  ['common-nested','Společné tečny – kružnice uvnitř sebe','Společné tečny dvou kružnic','Jsou dány kružnice s poloměry 2,5 cm a 1,5 cm, jejichž středy mají vzdálenost 0,5 cm. Narýsujte obě kružnice a rozhodněte, zda mají společné tečny.'],
  ['secant-parallel-length','Tětivy dané délky rovnoběžné s přímkou','Tětivy','Je dána kružnice <i>k</i> se středem S a poloměrem 3 cm a přímka <i>p</i> vzdálená 4 cm od S. Sestrojte všechny tětivy kružnice dlouhé 4 cm, které jsou rovnoběžné s přímkou <i>p</i>.'],
  ['secant-point-length','Tětivy dané délky procházející bodem','Tětivy','Je dána kružnice <i>k</i> se středem S a poloměrem 3 cm. Uvnitř ní leží bod P vzdálený 2,7 cm od S. Sestrojte všechny tětivy dlouhé 4 cm, které procházejí bodem P.'],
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
   method:['central-inscribed','inscribed-central','tangent-chord-angle','tangent-angle','chord-acute','chord-obtuse'].includes(key)?'Úhloměr, pravítko a kružítko':'Pravítko a kružítko'}));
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
  const {G,scene,step,point,obj,line,fmt,arc,meet,derived,oneSidedAxis,markedMidpoint}=h;
  const P=(x,y,label='',dep=null)=>point({x,y},label,dep);
  const a=(p,q)=>Math.atan2(q.y-p.y,q.x-p.x);
  const length=(p,q)=>'|'+p.label+q.label+'|';
  const cm=n=>fmt(n)+' cm';
  const ref=(p,q)=>'|'+p.label+q.label+'|';
  const known={circleSketchRole:'given'},answer={locusAnswer:true,circleSketchRole:'result'},preview={circleSketchRole:'guide'};
  const addP=(q,text,role)=>{if(role)q.circleSketchRole=role;step(text,[q]);return q;};
  const shape=(c,r,name,{given=false,result=false,note='',through=null,radiusRef=null}={})=>{
   if(given&&c.label)c.circleSketchRole='given';
   const handle=through||point(G.radial(c,r,0),'',{kind:'distance',from:c.id,length:r,angle:0});
   const o=obj('circle',name,{center:c.id,through:handle.id,...(given?known:result?answer:{})},given||result?1.5:1.05);
   step(name+'; ('+c.label+'; '+(radiusRef||(through?length(c,through):cm(r)))+')'+(note?'; '+note:''),[c,handle].filter(p=>!scene.points.includes(p)),[o]);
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
  const knownMidpoint=(base)=>{
   const q=point(G.mul(G.add(base.a,base.b),.5),G.midpointLabel(base.a.label,base.b.label),{kind:'ratio',edge:base.key,t:.5});
   q.rulerTick=true;
   return addP(q,q.label+'; '+q.label+' – střed úsečky '+base.name);
  };
  const lineGiven=(a,b,name,type='line')=>line(a,b,name,type,false,null,'solid',known);
  const tangent=(k,t,other,name,radial=null)=>{
   if(radial)return derived('perp',radial,t,name,false,answer,name+' ∩ '+k.name+' = {'+t.label+'}');
   return line(other,t,name,'line',false,name+' = ↔'+other.label+t.label+'; '+name+' ∩ '+k.name+' = {'+t.label+'}','solid',answer);
  };
  const angleLabel=(u,v,w)=>'∡'+u.label+v.label+w.label;
  const marking=(u,v,w,role,reason='',sketchArms=false)=>{
   const name=angleLabel(u,v,w),degrees=Math.abs(G.angleDelta(a(v,u),a(v,w)))*180/Math.PI;
   step('|'+name+'| = '+fmt(degrees)+'°'+(reason?'; '+reason:''),[],[obj('measure','',{mode:'angle',refs:[u.id,v.id,w.id],...(sketchArms?{circleSketchArms:true}:{}),...(role==='result'?answer:known)},1.5)]);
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
  if(key.startsWith('common-')){
   const d=({'common-separated':7,'common-external-touch':4,'common-intersect':3,'common-internal-touch':1,'common-nested':.5})[key];
   const r1=2.5,r2=1.5,S1=P(-d/2,0,'S_1'),k1=shape(S1,r1,'k_1',{given:true});
   const S2=placed(S1,d,'S_2'),k2=shape(S2,r2,'k_2',{given:true});
   const axis=d===r1-r2?line(S1,S2,'p','line',false,'p = ↔S_1S_2','solid',preview):line(S1,S2,'','segment',false,key==='common-nested'?'|S_1S_2| = 0,5 cm < 2,5 cm − 1,5 cm':null,'solid',preview);
   if(d<r1-r2){step('∅',[]);return;}
   let tangentNo=0;
   const touching=()=>{
    const T=meet(k1,axis,'T_'+(++tangentNo),undefined,'',{circleSketchRole:'result'});
    const name='t_'+tangentNo;
    derived('perp',axis,T,name,false,answer,name+' ∩ k_1 = '+name+' ∩ k_2 = {'+T.label+'}');
   };
   if(d===r1-r2){
    // The point of internal tangency lies beyond S2.
    const T=meet(k1,axis,'T_1',q=>q.x>S1.x,'',{circleSketchRole:'result'});
    derived('perp',axis,T,'t_1',false,answer,'t_1 ∩ k_1 = t_1 ∩ k_2 = {T_1}');return;
   }
   const M=knownMidpoint(axis),thales=shape(M,d/2,'k_3',{through:S2});
   const solveTangents=(outer)=>{
    const r=outer?r1-r2:r1+r2,carrier=shape(S1,r,outer?'k_4':'k_5',{note:cm(r)+' = '+cm(r1)+(outer?' − ':' + ')+cm(r2)});
    for(const side of [-1,1]){
     const j=++tangentNo,U=meet(carrier,thales,'U_'+j,q=>Math.sign(q.y)===side);
     const radial=line(S1,U,'','ray',false,null);
     const T=meet(k1,radial,'T_'+j,q=>G.dot(G.sub(q,S1),G.sub(U,S1))>0,'',{circleSketchRole:'result'});
     const normal=derived('parallel',radial,S2,'n_'+j);
     const V=meet(k2,normal,'V_'+j,q=>Math.sign(G.dot(G.sub(q,S2),G.sub(U,S1)))===(outer?1:-1),'',{circleSketchRole:'result'});
     const t='t_'+j;
     line(T,V,t,'line',false,t+' = ↔'+T.label+V.label+'; '+t+' ∩ k_1 = {'+T.label+'}; '+t+' ∩ k_2 = {'+V.label+'}','solid',answer);
    }
   };
   solveTangents(true);
   if(d>r1+r2)solveTangents(false);
   else if(d===r1+r2)touching();
   return;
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
  if(key==='inscribed-central'){
   const X=atOn(k,Math.PI,'X',true),A=atOn(k,0,'A');
   line(X,A,'','ray',false,null);
   const {ray}=measureRay(A,X,-40,'Y'),B=meet(k,ray,'B',q=>G.dist(q,X)>1e-6,'',{circleSketchRole:'given'});
   // AX and BX are the measured arms; no duplicate rays.
   marking(A,X,B,'given');
   line(S,B,'','segment',false,null);
   marking(A,S,B,'result','2 · |'+angleLabel(A,X,B)+'| = 2 · 40°',true);
   return;
  }
  if(key==='tangent-chord-angle'){
   const A=atOn(k,0,'A',true);
   const sa=line(S,A,'','ray',false,null);const {ray}=measureRay(A,S,-120,'U');
   const B=meet(k,ray,'B',undefined,'',{circleSketchRole:'given'});
   marking(A,S,B,'given');
   line(A,B,'','segment',false,null,'solid',preview);
   const t=derived('perp',sa,A,'t',false,{...answer});
   const aToB=G.sub(B,A);
   const tParam=Math.sign(aToB.y)*.7,T=point(G.add(t.a,G.mul(G.sub(t.b,t.a),tParam)),'T',{kind:'ratio',edge:t.key,t:tParam});
   addP(T,'T; T ∈ t','guide');
   marking(T,A,B,'result','½ · |'+angleLabel(A,S,B)+'| = ½ · 120°');
   const X=atOn(k,Math.PI*.78,'X');
   line(X,A,'','segment',false,null,'solid',preview);line(X,B,'','segment',false,null,'solid',preview);
   marking(A,X,B,'result','|'+angleLabel(A,X,B)+'| = |'+angleLabel(T,A,B)+'|');
   return;
  }
  if(key==='tangent-perpendicular'||key==='tangent-angle'||key==='secant-parallel-length'){
   const p=lineGiven(P(-4,4),P(4,4),'p'),n=derived('parallel',p,S,'n');
   if(key==='tangent-perpendicular'){
    for(const [i,s] of [-1,1].entries()){
     const T=meet(k,n,'T_'+(i+1),q=>Math.sign(q.x)===s,'',{circleSketchRole:'result'});
     derived('perp',p,T,'t_'+(i+1),false,answer,'t_'+(i+1)+' ∩ k = {'+T.label+'}');
    }
    return;
   }
   if(key==='tangent-angle'){
    const A=meet(k,n,'A',q=>q.x>0);
    for(const [i,deg] of [40,-40].entries()){
     const j=i+1,{ray}=measureRay(A,S,deg,'X_'+j,'q_'+j),normal=derived('perp',ray,S,'m_'+j);
     for(const [z,s] of [-1,1].entries()){
      const ix=2*i+z+1,T=meet(k,normal,'T_'+ix,q=>Math.sign(q.y)===s,'',{circleSketchRole:'result'});
      derived('parallel',ray,T,'t_'+ix,false,answer,'t_'+ix+' ∩ k = {'+T.label+'}');
     }
    }
    return;
   }
   // The two parallel chords have endpoints at the intersections of the
   // original circle with perpendiculars at the half-chord distance.
   const carrier=shape(S,2,'k_1',{note:'2 cm = 4 cm : 2'});
   const vertical=[];
   for(const [i,s] of [-1,1].entries()){
    const M=meet(n,carrier,'M_'+(i+1),q=>Math.sign(q.x)===s);
    const o=derived('perp',n,M,'m_'+(i+1));
    vertical.push([-1,1].map((side,j)=>meet(k,o,(i===0?'A_':'B_')+(j+1),q=>Math.sign(q.y)===side,'',{circleSketchRole:'result'})));
   }
   for(let j=0;j<2;j++){
    const A=vertical[0][j],B=vertical[1][j],ab=A.label+B.label;
    line(A,B,'','segment',false,'|'+ab+'| = 4 cm; '+ab+' ∥ p','solid',{...answer,circleSketchLength:4});
   }
   return;
  }
  if(key==='secant-point-length'){
   const X=placed(S,2.7,'P'),sp=line(S,X,'','segment',false,null);
   const transfer=arc(S,2,{x:S.x+2,y:S.y},'2 cm = 4 cm : 2');
   const U=meet(sp,transfer,'U'),n=derived('perp',sp,U,'n');
   const V=meet(k,n,'V',q=>q.y<0);line(U,V,'','segment',false,null);
   const inner=shape(S,G.dist(U,V),'k_1',{radiusRef:'|UV|'});
   // Draw the auxiliary circle with the transported perpendicular leg
   // rather than a decimal approximated radius in its written procedure.
   const M=knownMidpoint(sp),thales=shape(M,G.dist(M,X),'k_2',{through:X});
   for(const [i,s] of [-1,1].entries()){
    const j=i+1,T=meet(inner,thales,'T_'+j,q=>Math.sign(q.y)===s);
    const t=line(X,T,'t_'+j,'line',false,null);
    const A=meet(k,t,'A_'+j,q=>G.dot(G.sub(q,T),G.sub(X,T))<0,'',{circleSketchRole:'result'});
    const B=meet(k,t,'B_'+j,q=>G.dot(G.sub(q,T),G.sub(X,T))>0,'',{circleSketchRole:'result'});
    const ab=A.label+B.label;
    line(A,B,'','segment',false,'|'+ab+'| = 4 cm; P ∈ '+ab,'solid',{...answer,circleSketchLength:4});
   }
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
