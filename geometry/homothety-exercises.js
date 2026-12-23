/* Stejnolehlost: exact synthetic constructions by compass, ruler and parallels.
 * Sources: Realisticky 3.4.11–3.4.14, MFF UK Geometrická zobrazení.
 * All coordinates below merely instantiate the givens or the geometry of a
 * physical construction; a new image point always comes from an intersection.
 */
((root,factory)=>{
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;else root.GeometryHomothetyExercises=api;
})(globalThis,()=>{
 'use strict';
 const entries=[
 ['point-enlarge','Zvětšení bodu','Základní obrazy','Jsou dány různé body S a A. Sestrojte obraz bodu A ve stejnolehlosti se středem S a koeficientem 2.'],
 ['point-reduce','Zmenšení bodu','Základní obrazy','Jsou dány různé body S a A. Pravítkem a kružítkem sestrojte obraz bodu A ve stejnolehlosti se středem S a koeficientem 2/3.'],
 ['point-negative','Záporný koeficient','Základní obrazy','Jsou dány různé body S a A. Sestrojte obraz bodu A ve stejnolehlosti se středem S a koeficientem −3/2.'],
 ['fixed-point','Samodružný bod','Základní obrazy','Je dán střed stejnolehlosti S a koeficient 3. Určete obraz bodu S.'],
 ['segment','Obraz úsečky','Základní obrazy','Je dána úsečka AB dlouhá 3 cm a bod S mimo její přímku. Sestrojte její obraz ve stejnolehlosti se středem S a koeficientem 3/2.'],
 ['line','Obraz přímky','Základní obrazy','Je dána přímka <i>p</i> a bod S mimo ni. Sestrojte její obraz ve stejnolehlosti se středem S a koeficientem −1/2.'],
 ['ray','Obraz polopřímky','Základní obrazy','Je dána polopřímka AB a bod S mimo její nositelku. Sestrojte její obraz ve stejnolehlosti se středem S a koeficientem 2/3.'],
 ['angle','Obraz úhlu','Základní obrazy','Je dán úhel AVB a bod S mimo jeho ramena. Sestrojte obraz celého úhlu ve stejnolehlosti se středem S a koeficientem −2.'],
 ['triangle','Obraz trojúhelníku se samodružným vrcholem','Základní obrazy','Je dán trojúhelník ABC. Sestrojte jeho obraz ve stejnolehlosti se středem ve vrcholu C a koeficientem −1/2.'],
 ['quadrilateral','Obraz čtyřúhelníku','Základní obrazy','Je dán čtyřúhelník ABCD a bod S vně čtyřúhelníku. Sestrojte jeho obraz ve stejnolehlosti se středem S a koeficientem 3/2.'],
 ['circle','Obraz kružnice','Základní obrazy','Je dána kružnice <i>k</i> se středem S₁ a poloměrem 1,5 cm a bod S vně kružnice. Sestrojte její obraz ve stejnolehlosti se středem S a koeficientem −2/3.'],
 ['find-center','Určení středu stejnolehlosti','Určení stejnolehlosti','Jsou dány úsečky AB a A′B′, které si odpovídají v jedné stejnolehlosti. Sestrojte její střed S.'],
 ['find-coefficient','Určení koeficientu','Určení stejnolehlosti','Je dána úsečka AS dlouhá 4 cm. Na polopřímce opačné k SA leží bod A′ vzdálený 6 cm od S. Určete koeficient stejnolehlosti se středem S, v níž se A zobrazí na A′.'],
 ['circle-centers','Středy stejnolehlostí dvou kružnic','Určení stejnolehlosti','Jsou dány dvě kružnice <i>k</i>₁ a <i>k</i>₂ o poloměrech 2,5 cm a 1 cm. Jejich středy jsou od sebe vzdáleny 6 cm. Určete vnější i vnitřní střed stejnolehlosti, v níž se první kružnice zobrazí na druhou.'],
 ['endpoints-two-lines','Dvojice bodů na dvou přímkách','Konstrukční úlohy','Jsou dány různoběžné přímky <i>p</i>, <i>q</i> a bod S mimo obě. Najděte bod K na přímce <i>p</i>, jehož obraz L ve stejnolehlosti se středem S a koeficientem 3/2 leží na přímce <i>q</i>. Sestrojte úsečku KL.'],
 ['triangle-height','Trojúhelník určený poměrem stran a výškou','Konstrukční úlohy','Sestrojte trojúhelník ABC, je-li úhel ACB 60°, poměr délek stran <i>a</i> : <i>b</i> = 2 : 3 a výška na stranu <i>c</i> měří 3 cm.'],
 ['inscribed-square','Čtverec vepsaný do trojúhelníku','Konstrukční úlohy','Je dán ostroúhlý trojúhelník ABC. Vepište do něj čtverec KLMN tak, aby vrcholy K a L ležely na straně AB a vrcholy M a N postupně na stranách BC a AC.'],
 ['common-tangents','Společné tečny pomocí stejnolehlosti','Konstrukční úlohy','Jsou dány dvě kružnice <i>k</i>₁ a <i>k</i>₂ o poloměrech 2,5 cm a 1 cm. Jejich středy jsou od sebe vzdáleny 6 cm. Pomocí středů stejnolehlostí sestrojte všechny jejich společné tečny.'],
 ];
 const catalogue=entries.map(([key,title,cat,prompt])=>({id:'hom-'+key,key,title,cat,prompt,positioned:key!=='triangle-height',method:'Pravítko a kružítko'}));
 function seed(){return null;}
 function build(key,h){
  const {G,scene,step,point,obj,line,fmt,arc,meet,derived,group}=h;
  const given={circleSketchRole:'given'},result={circleSketchRole:'result',locusAnswer:true},image={circleSketchRole:'result'},guide={};
  let lineNo=0,helperNo=0;
  const P=(x,y,name='',role=given,dep=null)=>({...point({x,y},name,dep),...role});
  const addP=(p,text=p.label)=>{step(text,[p]);return p;};
  const knownP=(x,y,name)=>addP(P(x,y,name));
  const len=(a,b)=>'|'+a.label+b.label+'|';
  const cm=n=>fmt(n)+' cm';
  const coef=(n,d=1)=>(n<0?'−':'')+Math.abs(n)+(d===1?'':'/'+d);
  const target=(X,S,n,d)=>G.add(S,G.mul(G.sub(X,S),n/d));
  const segment=(a,b,role=given,note=null)=>line(a,b,'','segment',false,note,'solid',note&&note.includes(' cm')&&role.circleSketchRole==='given'?{...role,circleSketchLength:G.dist(a,b)}:role);
  const namedLine=(a,b,name,role=guide)=>line(a,b,name,'line',false,a.label&&b.label?name+' = ↔'+a.label+b.label:null,'solid',role);
  const ray=(a,b,role=given)=>line(a,b,'','ray',false,null,'solid',role);
  const fresh=()=> 'p_'+(++lineNo);
  const center=()=>knownP(0,0,'S');
  function markAngle(a,v,b,role=given,value=null,arms=false){
   const name='∡'+a.label+v.label+b.label;
   step(name+(value!==null?'; |'+name+'| = '+fmt(Math.abs(value))+'°':''),[],[obj('measure','',{mode:'angle',refs:[a.id,v.id,b.id],circleSketchAngleValue:value==null?null:Math.abs(value),circleSketchArms:arms,measureLabels:{angle:{text:''}},...role},1.5)]);
  }
  function outline(v,role=given,existing=[],title=null){
   const used=new Set(existing.map(o=>[o.a.id,o.b.id].sort().join(',')));
   const objects=v.map((a,i)=>{const b=v[(i+1)%v.length];return used.has([a.id,b.id].sort().join(','))?null:obj('segment','',{a:a.id,b:b.id,sideOutline:v.map(q=>q.id),...role},1.5);}).filter(Boolean);
   step(title||(v.length===3?'△':'Čtyřúhelník ')+v.map(q=>q.label).join(''),v.filter(p=>!scene.points.includes(p)),objects);
  }
  function chooseOn(p,t,label,role=guide){
   return addP({...point(G.add(p.a,G.mul(G.sub(p.b,p.a),t)),label,{kind:'ratio',edge:p.key,t}),...role},label+'; '+label+' ∈ '+p.name);
  }
  function drawCircle(S,r,label,role=given,through=null){
   const handle=through||point(G.radial(S,r,0),'',{kind:'distance',from:S.id,length:r,angle:0});
   const o=obj('circle',label,{center:S.id,through:handle.id,...role},role.circleSketchRole?1.5:1.05);
   step(label+'; ('+S.label+'; '+(through?len(S,through):cm(r))+')',[S,handle].filter(p=>!scene.points.includes(p)),[o]);
   return {type:'circle',c:S,r,key:o.id,name:label};
  }
  // Rational signed scale: construct two measured lengths on an arbitrary
  // auxiliary carrier. Every later image follows by a parallel to the joining
  // line and a true intersection. Reuse this construction for every vertex.
  const scales=new Map();
  function scaleBasis(S,n,d,heading=-.72){
   const code=S.id+':'+n+'/'+d,prev=scales.get(code);if(prev)return prev;
   const inverse=scales.get(S.id+':'+Math.sign(n)*d+'/'+Math.abs(n));
   if(inverse){const reuse={U:inverse.V,V:inverse.U,carrier:inverse.carrier};scales.set(code,reuse);return reuse;}
   const j=++helperNo,name=fresh(),U=point(G.radial(S,d,heading),'U_'+j,{kind:'distance',from:S.id,length:d,angle:heading});
   const carrier=line(S,U,name,'line',false,name+' = ↔'+S.label+U.label+'; '+len(S,U)+' = '+cm(d),'solid',guide);
   const v=G.radial(S,Math.abs(n),heading+(n<0?Math.PI:0)),l=arc(S,Math.abs(n),v,cm(Math.abs(n)));
   const V=meet(carrier,l,'V_'+j,q=>G.near(q,v,1e-6),len(S,{label:'V_'+j})+' : '+len(S,U)+' = '+Math.abs(n)+' : '+d,guide);
   const basis={U,V,carrier};scales.set(code,basis);return basis;
  }
  function carrier(a,b){
   const existing=scene.objects.find(o=>o.type==='line'&&(o.a===a.id&&o.b===b.id||o.a===b.id&&o.b===a.id));
   return existing?{type:'line',a,b,key:existing.id,name:existing.label}:namedLine(a,b,fresh());
  }
  function scale(X,S,n,d,label=X.label+'′',role=image,explain=false){
   if(G.dist(X,S)<1e-8){step(X.label+'′; '+X.label+'′ = '+X.label);return X;}
   const basis=scaleBasis(S,n,d);
   // An auxiliary carrier is never collinear with any selected input ray.
   if(Math.abs(G.cross(G.sub(X,S),G.sub(basis.U,S)))<1e-7)throw Error('Pomocný směr je souběžný se zobrazovaným paprskem.');
   const sx=carrier(S,X),xu=carrier(X,basis.U),q=derived('parallel',xu,basis.V,fresh());
   const aim=target(X,S,n,d);
   return meet(sx,q,label,T=>G.near(T,aim,1e-6),len(S,{label})+' : '+len(S,X)+' = '+Math.abs(n)+' : '+d+(explain?'; '+(n>0?'stejná':'opačná')+' polopřímka vzhledem ke středu':''),role);
  }
  const mapPoint=(X,S,n,d,label=X.label+'′',role=image)=>group(label+'; H('+S.label+'; '+coef(n,d)+'): '+X.label+' → '+label,()=>scale(X,S,n,d,label,role));
  function mapLine(p,S,n,d,label=p.name+'′',grouped=true,role=guide){
   const run=()=>{const A=chooseOn(p,.37,'X'),X=scale(A,S,n,d,'X′',guide);return derived('parallel',p,X,label,false,role);};
   return grouped?group(label+'; H('+S.label+'; '+coef(n,d)+'): '+p.name+' → '+label,run):run();
  }
  function twoCircles(){
   const U=P(-3,0,'S_1'),V=P(3,0,'S_2'),base=segment(U,V,given,'|S_1S_2| = 6 cm');
   const k1=drawCircle(U,2.5,'k_1'),k2=drawCircle(V,1,'k_2');
   return {U,V,base,k1,k2};
  }
  function homothetyCenters(data,role,grouped=false){
   const {U,V,base,k1,k2}=data;
   const u=derived('perp',base,U,fresh()),v=derived('perp',base,V,fresh());
   const A=meet(k1,u,'A',q=>q.y<U.y),B=meet(k2,v,'B',q=>q.y<V.y),C=meet(k2,v,'C',q=>q.y>V.y);
   const baseLine=carrier(U,V);
   const find=(P,L,sign)=>meet(namedLine(A,P,fresh()),baseLine,L,undefined,'κ = '+(sign>0?'2/5':'−2/5'),role);
   const E=grouped?group('S_3; H(S_3; 2/5): k_1 → k_2',()=>find(B,'S_3',1)):find(B,'S_3',1);
   const I=grouped?group('S_4; H(S_4; −2/5): k_1 → k_2',()=>find(C,'S_4',-1)):find(C,'S_4',-1);
   return {E,I};
  }
  function midpoint(edge){
   const lab=G.midpointLabel(edge.a.label,edge.b.label),q=point(G.mul(G.add(edge.a,edge.b),.5),lab,{kind:'ratio',edge:edge.key,t:.5});
   return addP(q,lab+'; '+lab+' – střed úsečky '+edge.name);
  }
  function givenTriangle(){
   const A=P(-4,2,'A'),B=P(4,2,'B'),C=P(0,-4,'C'),ab=segment(A,B);
   addP(C);const bc=segment(B,C),ac=segment(A,C);return {A,B,C,ab,bc,ac};
  }
  if(['point-enlarge','point-reduce','point-negative'].includes(key)){
   const A=knownP(-2.6,.7,'A'),S=center(),[n,d]=key==='point-enlarge'?[2,1]:key==='point-reduce'?[2,3]:[-3,2];
   scale(A,S,n,d,'A′',result,true);return;
  }
  if(key==='fixed-point'){
   const S=P(0,0,'S',{...given,locusAnswer:true});addP(S);step('S′; S′ = S');return;
  }
  if(key==='segment'){
   const A=P(-3.7,-1.7,'A'),B=P(-.7,-1.7,'B');segment(A,B,given,'|AB| = 3 cm');
   const S=center(),X=scale(A,S,3,2),Y=scale(B,S,3,2);segment(X,Y,result);return;
  }
  if(key==='line'){
   const p=namedLine(point({x:-4,y:-2}),point({x:2,y:-1}),'p',given),S=center();
   mapLine(p,S,-1,2,'p′',false,result);return;
  }
  if(key==='ray'){
   const A=P(-4,-2.5,'A'),B=P(-1,-1.4,'B');ray(A,B);
   const S=center(),X=scale(A,S,2,3),Y=scale(B,S,2,3);ray(X,Y,result);return;
  }
  if(key==='angle'){
   const A=P(-3.1,-2.6,'A'),V=P(-2.9,-1,'V'),B=P(-.6,-1.8,'B');
   ray(V,A);ray(V,B);markAngle(A,V,B);
   const S=center(),X=scale(A,S,-2,1),W=scale(V,S,-2,1),Y=scale(B,S,-2,1);
   ray(W,X,result);ray(W,Y,result);markAngle(X,W,Y,result);return;
  }
  if(key==='triangle'){
   const A=P(-3,-2,'A'),B=P(-.6,-2.3,'B');segment(A,B);const C=knownP(0,0,'C');segment(B,C);segment(A,C);
   const X=scale(A,C,-1,2),Y=scale(B,C,-1,2);step('C′; C′ = C');outline([X,Y,C],result);return;
  }
  if(key==='quadrilateral'){
   const a=[P(-3.2,-2.3,'A'),P(-.8,-2.6,'B'),P(-.6,-.9,'C'),P(-3.4,-.8,'D')];
   segment(a[0],a[1]);for(let i=2;i<a.length;i++){addP(a[i]);segment(a[i-1],a[i]);}segment(a.at(-1),a[0]);
   const S=center();outline(a.map(X=>scale(X,S,3,2)),result);return;
  }
  if(key==='circle'){
   const U=P(-2.5,-.4,'S_1'),k=drawCircle(U,1.5,'k'),S=center();
   const a=.75,X=addP(point(G.radial(U,1.5,a),'A',{kind:'curveAngle',edge:k.key,t:a}),'A; A ∈ k');
   const V=scale(U,S,-2,3,'S_1′'),Y=scale(X,S,-2,3,'A′',guide);drawCircle(V,G.dist(V,Y),'k′',result,Y);return;
  }
  if(key==='find-center'){
   const A=P(-2.4,-1.5,'A'),B=P(-.6,-2.6,'B'),X=P(3.6,2.25,'A′'),Y=P(.9,3.9,'B′');
   segment(A,B);segment(X,Y);const p=carrier(A,X),q=carrier(B,Y);
   meet(p,q,'S',undefined,'',result);return;
  }
  if(key==='find-coefficient'){
   const S=P(0,0,'S'),A=P(-4,0,'A'),X=P(6,0,'A′');
   segment(A,S,{...given,locusAnswer:true},'|AS| = 4 cm');
   segment(S,X,{...given,locusAnswer:true},'|SA′| = 6 cm');step('κ = −|SA′| / |SA| = −6/4 = −3/2');return;
  }
  if(key==='circle-centers'){
   homothetyCenters(twoCircles(),result);return;
  }
  if(key==='endpoints-two-lines'){
   const p=namedLine(point({x:-2,y:-3}),point({x:-2,y:3}),'p',given),q=namedLine(point({x:-5,y:2}),point({x:2,y:.6}),'q',given);
   const S=center(),r=mapLine(p,S,3,2,'p′');
   const L=meet(r,q,'L',undefined,'',image),K=mapPoint(L,S,2,3,'K');segment(K,L,result);return;
  }
  if(key==='triangle-height'){
   // An auxiliary 60-degree triangle with sides 2,3; exact height
   // of the desired figure fixes the homothety by its altitude foot.
   const C=knownP(0,0,'C'),U=point({x:3,y:0},'A_p',{kind:'distance',from:C.id,length:3,angle:0});
   const ca=line(C,U,'','ray',false,len(C,U)+' = 3 cm','solid',guide),w=arc(C,2,G.radial(C,2,-Math.PI/6),'2 cm',Math.PI/6+.13);
   // 60° direction via an equilateral compass triangle with radius 2.
   const T=meet(w,ca,'T',q=>q.x>0);
   const a=arc(T,2,G.radial(C,2,-Math.PI/3),'2 cm');
   const V=meet(w,a,'B_p',q=>q.y<0),cb=ray(C,V,guide);
   markAngle(U,C,V,guide,60);
   const ab=segment(U,V,guide),alt=derived('perp',ab,C,fresh()),M=meet(ab,alt,'M');
   const c=group('AB; H(C; 3 cm / '+len(C,M)+'): '+U.label+V.label+' → AB',()=>{
    const r=arc(C,3,G.radial(C,3,Math.atan2(M.y-C.y,M.x-C.x)),'3 cm');
    const F=meet(alt,r,'C_0',p=>G.dot(G.sub(p,C),G.sub(M,C))>0,'',image);
    const p=derived('parallel',ab,F,fresh());
    const A=meet(ca,p,'A',undefined,'',image),B=meet(cb,p,'B',undefined,'',image);
    segment(C,F,{...image,circleSketchRole:'given',circleSketchLength:3,circleSketchLabel:'v_c'},'|CC_0| = 3 cm');
    return {A,B,F};
   });
   const {A,B}=c;outline([A,B,C],result);markAngle(A,C,B,given,60);
   return;
  }
  if(key==='inscribed-square'){
   const {A,B,C,ab,bc,ac}=givenTriangle();
   // An arbitrary horizontal section inside the triangle is the top side
   // of a trial square. Scale that square until its lower side meets AB.
   const P0=chooseOn(ac,2/3,'P'),p=derived('parallel',ab,P0,fresh()),Q=meet(p,bc,'Q');
   const u=derived('perp',p,P0,fresh()),v=derived('perp',p,Q,fresh()),r=G.dist(P0,Q);
   const l=arc(P0,r,{x:P0.x,y:P0.y+r},len(P0,Q)),D=meet(l,u,'D',t=>t.y>P0.y);
   const dp=derived('parallel',p,D,fresh()),E=meet(dp,v,'E');
   outline([D,E,Q,P0],guide);
   const vertices=group('KLMN; H(C; |CK| / |CD|): '+D.label+E.label+Q.label+P0.label+' → KLMN',()=>{
    const cd=carrier(C,D),K=meet(cd,ab,'K',undefined,'',image);
    const k=derived('parallel',u,K,fresh()),N=meet(k,ac,'N',undefined,'',image);
    const m=derived('parallel',p,N,fresh()),M=meet(m,bc,'M',undefined,'',image);
    const z=derived('parallel',v,M,fresh()),L=meet(z,ab,'L',undefined,'',image);
    return [K,L,M,N];
   });
   outline(vertices,result);return;
  }
  if(key==='common-tangents'){
   const data=twoCircles(),{U,V,k1,k2}=data,{E,I}=homothetyCenters(data,guide,true);
   let count=0;
   for(const [j,H] of [E,I].entries()){
    const uh=segment(U,H,guide),M=midpoint(uh),th=drawCircle(M,G.dist(M,H),'k_'+(j+3),guide,H);
    for(const s of [-1,1]){
     const i=++count,T=meet(k1,th,'T_'+i,p=>Math.sign(p.y)===s,'',image);
     const t=namedLine(H,T,'t_'+i,result);
     // Its contact point on the second circle follows by perpendicularity.
     const foot=derived('perp',t,V,fresh()),W=meet(foot,t,'V_'+i,undefined,'',image);
    }
   }return;
  }
  throw Error('Neznámá úloha stejnolehlosti '+key);
 }
 return {catalogue,build,seed};
});
