/* Rotation in the plane: real compass/ruler constructions, grouped advanced mappings.
 * Positive angles are counterclockwise on the paper (SVG/world y goes down).
 * Inspiration: Realisticky 3.4.08, 3.4.09; MFF UK Geometrická zobrazení, Otočení.
 */
((root,factory)=>{
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;else root.GeometryRotationExercises=api;
})(globalThis,()=>{
 'use strict';
 const entries=[
  ['point','Obraz bodu v kladném směru','Základní obrazy','Jsou dány různé body A a S. Pravítkem a kružítkem sestrojte obraz bodu A v otočení se středem S o úhel 60° proti směru hodinových ručiček.'],
  ['point-negative','Obraz bodu v záporném směru','Základní obrazy','Jsou dány různé body A a S. Sestrojte obraz bodu A v otočení se středem S o úhel −90° (po směru hodinových ručiček).'],
  ['point-measured','Otočení o zadaný úhel','Základní obrazy','Jsou dány různé body A a S. Úhloměrem, pravítkem a kružítkem sestrojte obraz bodu A při otočení o 35° proti směru hodinových ručiček kolem S.'],
  ['fixed-point','Samodružný bod','Základní obrazy','Je dán střed otočení S. Určete jeho obraz v otočení o 60°.'],
  ['segment','Obraz úsečky','Základní obrazy','Je dána úsečka AB dlouhá 4 cm a bod S mimo její přímku. Sestrojte obraz této úsečky v otočení se středem S o 90° v kladném směru.'],
  ['line','Obraz přímky','Základní obrazy','Je dána přímka <i>p</i> a bod S mimo ni. Sestrojte její obraz v otočení se středem S o 60° v kladném směru.'],
  ['ray','Obraz polopřímky','Základní obrazy','Je dána polopřímka AB a bod S mimo její nositelku. Sestrojte její obraz v otočení se středem S o −60°.'],
  ['angle','Obraz úhlu','Základní obrazy','Je dán úhel AVB o velikosti 60° a bod S mimo jeho ramena. Otočte celý úhel kolem bodu S o 90° v kladném směru.'],
  ['triangle','Obraz trojúhelníku','Základní obrazy','Je dán různostranný trojúhelník ABC se stranou AB dlouhou 3 cm a bod S vně trojúhelníku. Sestrojte jeho obraz v otočení kolem bodu S o 60° v kladném směru.'],
  ['quadrilateral','Obraz čtyřúhelníku','Základní obrazy','Je dán čtyřúhelník ABCD se stranou AB dlouhou 3 cm a bod S vně čtyřúhelníku. Sestrojte jeho obraz v otočení kolem bodu S o −90°.'],
  ['circle','Obraz kružnice','Základní obrazy','Je dána kružnice <i>k</i> se středem S₁ a poloměrem 1,5 cm a bod S mimo ni. Sestrojte obraz kružnice v otočení se středem S o 60° v kladném směru.'],
  ['find-center','Určení středu otočení','Střed, úhel a doplnění obrazu','Jsou dány body A, B a jejich obrazy A′, B′ v témže otočení. Sestrojte střed tohoto otočení.'],
  ['find-angle','Určení úhlu otočení','Střed, úhel a doplnění obrazu','Jsou dány různé body S, A a A′. Bod A′ je obrazem bodu A v otočení se středem S. Určete velikost orientovaného úhlu otočení mezi −180° a 180°.'],
  ['complete-square','Doplnění čtverce ze středu','Střed, úhel a doplnění obrazu','Jsou dány různé body S a A. Sestrojte čtverec ABCD se středem S a vrcholem A, jehož vrcholy jsou označeny proti směru hodinových ručiček.'],
  ['endpoints-two-lines','Dvojice bodů na dvou přímkách','Konstrukční úlohy','Jsou dány různoběžné přímky <i>p</i>, <i>q</i> a bod S, který neleží na žádné z nich. Najděte bod K na přímce <i>p</i>, jehož obraz L v otočení se středem S o 60° leží na přímce <i>q</i>. Sestrojte úsečku KL.'],
  ['equilateral-lines','Rovnostranný trojúhelník na přímkách','Konstrukční úlohy','Jsou dány dvě různoběžné přímky <i>p</i>, <i>q</i> a bod A mimo ně. Sestrojte všechny rovnostranné trojúhelníky ABC, jejichž vrchol B leží na přímce <i>p</i> a vrchol C na přímce <i>q</i>.'],
  ['square-lines','Čtverec s vrcholy na přímkách','Konstrukční úlohy','Jsou dány dvě různoběžné přímky <i>p</i>, <i>q</i> a bod A mimo obě. Sestrojte čtverec ABCD, jehož vrcholy B, D leží postupně na přímkách <i>p</i>, <i>q</i> a vrcholy jsou pojmenovány proti směru hodinových ručiček.'],
  ['equilateral-circles','Rovnostranný trojúhelník na kružnicích','Konstrukční úlohy','Je dána kružnice <i>k</i>₁ se středem S₁ a poloměrem 2 cm, kružnice <i>k</i>₂ se středem S₂ a poloměrem 2 cm a bod A mimo kružnice. Sestrojte všechny rovnostranné trojúhelníky ABC, jejichž vrchol B leží na <i>k</i>₁, vrchol C na <i>k</i>₂ a vrcholy jsou pojmenovány proti směru hodinových ručiček.'],
 ];
 const catalogue=entries.map(([key,title,cat,prompt])=>({id:'rot-'+key,key,title,cat,prompt,positioned:true,method:key==='point-measured'||key==='find-angle'||key==='angle'?'Pravítko, kružítko a úhloměr':'Pravítko a kružítko'}));
 function seed(){return null;}
 function build(key,h){
  const {G,scene,step,point,obj,line,fmt,arc,meet,derived,oneSidedAxis,group}=h;
  const given={circleSketchRole:'given'},result={circleSketchRole:'result',locusAnswer:true},image={circleSketchRole:'result'},guide={};
  let lineNo=0,helperNo=0;
  const P=(x,y,name='',role=given,dep=null)=>({...point({x,y},name,dep),...role});
  const addP=(p,text=p.label)=>{step(text,[p]);return p;};
  const knownP=(x,y,name)=>addP(P(x,y,name));
  const len=(a,b)=>'|'+a.label+b.label+'|';
  const cm=n=>fmt(n)+' cm';
  const deg=n=>fmt(n)+'°';
  const radians=n=>-n*Math.PI/180;
  const rotated=(p,S,n)=>{const u=G.sub(p,S),t=radians(n);return G.add(S,{x:u.x*Math.cos(t)-u.y*Math.sin(t),y:u.x*Math.sin(t)+u.y*Math.cos(t)});};
  const segment=(a,b,role=given,note=null)=>line(a,b,'','segment',false,note,'solid',note&&note.includes(' cm')&&role.circleSketchRole==='given'?{...role,circleSketchLength:G.dist(a,b)}:role);
  const namedLine=(a,b,name,role=given)=>line(a,b,name,'line',false,a.label&&b.label?name+' = ↔'+a.label+b.label:null,'solid',role);
  const ray=(a,b,role=given)=>line(a,b,'','ray',false,null,'solid',role);
  const center=()=>knownP(0,0,'S');
  function markAngle(a,v,b,role=given,value=null,arms=false){
   const name='∡'+a.label+v.label+b.label;
   step(name+(value!==null?'; |'+name+'| = '+deg(Math.abs(value)):''),[],[obj('measure','',{mode:'angle',refs:[a.id,v.id,b.id],circleSketchAngleValue:value==null?null:Math.abs(value),circleSketchArms:arms,measureLabels:{angle:{text:''}},...role},1.5)]);
  }
  function rotation(X,S,n,label=X.label+'′',role=image,explain=false){
   const r=G.dist(X,S),target=rotated(X,S,n),turn=radians(n),ref=len(S,X);
   if(r<1e-8){step(X.label+'′; '+X.label+'′ = '+X.label);return X;}
   const name='↦'+S.label+X.label;
   // At most one existing support ray per center and vertex, reused if an inverse
   // construction follows a forward one using exactly that pair.
   const old=scene.objects.find(o=>o.type==='ray'&&o.a===S.id&&o.b===X.id);
   const support=old?{type:'ray',a:S,b:X,key:old.id,name}:line(S,X,'','ray',false,explain?'výchozí rameno otočení':null,'solid',guide);
   const startAngle=Math.atan2(X.y-S.y,X.x-S.x);
   const swing=()=>arc(S,r,G.radial(S,r,startAngle+turn/2),ref,Math.abs(turn)/2+.14);
   if(Math.abs(n)===60){
    const l=swing();
    const l2=arc(X,r,target,ref,.31);
    return meet(l,l2,label,q=>G.near(q,target,1e-6),len(S,{label})+' = '+ref+'; |∡'+X.label+S.label+label+'| = 60°'+(explain?'; '+(n>0?'kladný':'záporný')+' směr otočení':''),role);
   }
   if(Math.abs(n)===90){
    const p=derived('perp',support,S,'p_'+(++lineNo),false,guide),l=swing();
    return meet(l,p,label,q=>G.near(q,target,1e-6),len(S,{label})+' = '+ref+'; |∡'+X.label+S.label+label+'| = 90°'+(explain?'; '+(n>0?'kladný':'záporný')+' směr otočení':''),role);
   }
   // Explicit protractor tick, then ruler-drawn new arm, then compass intersection.
   const nameU='U_'+(++helperNo),a=startAngle+turn;
   const U=point(G.radial(S,Math.max(1.3,r*.72),a),nameU,{kind:'angle',vertex:S.id,arm:X.id,angle:turn,radius:Math.max(1.3,r*.72)});
   const tick=point(G.radial(S,U.dep.radius,a),'',{kind:'angle',vertex:S.id,arm:X.id,angle:turn,radius:U.dep.radius});
   tick.protractorGuide={vertex:S.id,arm:X.id,angle:turn,untilPoint:U.id};
   step('|∡'+X.label+S.label+nameU+'| = '+deg(n),[tick]); // actual protractor animation
   const second=ray(S,U,guide),l=swing();
   return meet(l,second,label,undefined,len(S,{label})+' = '+ref,role);
  }
  const mapPoint=(X,S,n,label=X.label+'′',role=image)=>group(label+'; R('+S.label+'; '+deg(n)+'): '+X.label+' → '+label,()=>rotation(X,S,n,label,role));
  function drawCircle(S,r,label,role=given){
   const handle=point(G.radial(S,r,0),'',{kind:'distance',from:S.id,length:r,angle:0});
   const o=obj('circle',label,{center:S.id,through:handle.id,...role},role.circleSketchRole?1.5:1.05);
   step(label+'; ('+S.label+'; '+cm(r)+')',[S,handle].filter(p=>!scene.points.includes(p)),[o]);
   return {type:'circle',c:S,r,key:o.id,name:label};
  }
  function mapCircle(k,S,n,label,centerLabel,role=image){
   return group(label+'; R('+S.label+'; '+deg(n)+'): '+k.name+' → '+label,()=>{
    const T=rotation(k.c,S,n,centerLabel,guide);return drawCircle(T,k.r,label,role);
   });
  }
  function chooseOn(p,t,label,role=guide){
   return addP({...point(G.add(p.a,G.mul(G.sub(p.b,p.a),t)),label,{kind:'ratio',edge:p.key,t}),...role},label+'; '+label+' ∈ '+p.name);
  }
  function rotateLine(p,S,n,name,params,role=guide,grouped=true){
   const run=()=>{
    const A=scene.points.find(z=>!z.sketch&&!z.sketchAuto&&z.label===params[0])||chooseOn(p,.25,params[0]),B=scene.points.find(z=>!z.sketch&&!z.sketchAuto&&z.label===params[1])||chooseOn(p,.8,params[1]);
    const X=rotation(A,S,n,params[2]||params[0]+'′',guide),Y=rotation(B,S,n,params[3]||params[1]+'′',guide);
    return namedLine(X,Y,name,role);
   };
   return grouped?group(name+'; R('+S.label+'; '+deg(n)+'): '+p.name+' → '+name,run):run();
  }
  function outline(v,role=given,existing=[]){
   const seen=new Set(existing.map(o=>[o.a.id,o.b.id].sort().join(',')));
   const objects=v.map((a,i)=>{const b=v[(i+1)%v.length];return seen.has([a.id,b.id].sort().join(','))?null:obj('segment','',{a:a.id,b:b.id,sideOutline:v.map(q=>q.id),...role},1.5);}).filter(Boolean);
   step((v.length===3?'△':'Čtyřúhelník ')+v.map(q=>q.label).join(''),v.filter(p=>!scene.points.includes(p)),objects);
  }
  function twoLines(square=false){
   const p=namedLine(point({x:-2.3,y:-3.8}),point({x:-2.3,y:3.0}),'p'),
    q=namedLine(point({x:-4,y:square?2.4:-.2}),point({x:4,y:square?1.8:1.6}),'q');
   return {p,q};
  }
  if(['point','point-negative','point-measured'].includes(key)){
   const A=knownP(-3.2,0,'A'),S=center(),n=key==='point'?60:key==='point-negative'?-90:(h.rotationDegrees??35);
   const X=rotation(A,S,n,'A′',result,true);markAngle(A,S,X,{circleSketchRole:'given'},n,true);return;
  }
  if(key==='fixed-point'){
   const S=P(0,0,'S',{...given,locusAnswer:true});addP(S);step('S′; S′ = S');return;
  }
  if(key==='segment'){
   const A=P(-4,-2,'A'),B=P(0,-2,'B');segment(A,B,given,'|AB| = 4 cm');
   const S=center(),X=rotation(A,S,90),Y=rotation(B,S,90);segment(X,Y,result);markAngle(A,S,X,{circleSketchRole:'given'},90,true);return;
  }
  if(key==='line'){
   const p=namedLine(point({x:-4,y:-2}),point({x:2,y:-1}),'p'),S=center();
   rotateLine(p,S,60,'p′',['A','B'],result,false);markAngle(scene.points.find(z=>!z.sketch&&!z.sketchAuto&&z.label==='A'),S,scene.points.find(z=>!z.sketch&&!z.sketchAuto&&z.label==='A′'),{circleSketchRole:'given'},60,true);return;
  }
  if(key==='ray'){
   const A=P(-4,-2.5,'A'),B=P(-1,-1.4,'B');ray(A,B);
   const S=center(),X=rotation(A,S,-60),Y=rotation(B,S,-60);ray(X,Y,result);markAngle(A,S,X,{circleSketchRole:'given'},-60,true);return;
  }
  if(key==='angle'){
   const A=P(-4,-3.4,'A'),V=P(-3.8,-1,'V'),B=h.givenAngle(A,V,h.givenAngleDegrees,given);
   const S=center(),X=rotation(A,S,90),W=rotation(V,S,90),Y=rotation(B,S,90);
   ray(W,X,result);ray(W,Y,result);markAngle(X,W,Y,result,h.givenAngleDegrees);markAngle(A,S,X,{circleSketchRole:'given'},90,true);return;
  }
  if(key==='triangle'||key==='quadrilateral'){
   const v=h.polygonPoints?h.polygonPoints.map(([x,y],i)=>P(x,y,'ABCD'[i])):[P(-4.1,-3,'A'),P(-1.1,-3,'B'),P(-1.5,-.65,'C')];if(!h.polygonPoints&&key==='quadrilateral')v.push(P(-4.3,-1.3,'D'));
   segment(v[0],v[1],given,'|AB| = 3 cm');for(let i=2;i<v.length;i++){addP(v[i]);segment(v[i-1],v[i]);}segment(v.at(-1),v[0]);
   const S=center(),n=key==='triangle'?60:-90,w=v.map(q=>rotation(q,S,n));outline(w,result);markAngle(v[0],S,w[0],{circleSketchRole:'given'},n,true);return;
  }
  if(key==='circle'){
   const U=P(-2.8,-.4,'S_1'),k=drawCircle(U,1.5,'k'),S=center();
   const T=rotation(U,S,60,'S_1′');drawCircle(T,k.r,'k′',result);markAngle(U,S,T,{circleSketchRole:'given'},60,true);return;
  }
  if(key==='find-center'){
   const A=knownP(-3,-1,'A'),B=knownP(-1.5,-3,'B'),s0={x:0,y:0};
   const u=rotated(A,s0,60),v=rotated(B,s0,60),X=knownP(u.x,u.y,'A′'),Y=knownP(v.x,v.y,'B′');
   const a=segment(A,X,guide),b=segment(B,Y,guide);
   const o=oneSidedAxis(a,'U','o_1',B).axis,p=oneSidedAxis(b,'W','o_2',A).axis;
   meet(o,p,'S',undefined,'',result);return;
  }
  if(key==='find-angle'){
   const S=center(),A=knownP(-3,0,'A'),u=rotated(A,S,-60),X=knownP(u.x,u.y,'A′');
   ray(S,A,guide);ray(S,X,guide);
   const tick=point(G.radial(S,3.2,Math.atan2(X.y-S.y,X.x-S.x)),'',{kind:'angle',vertex:S.id,arm:A.id,angle:radians(-60),radius:3.2});
   tick.protractorGuide={vertex:S.id,arm:A.id,angle:radians(-60),untilPoint:X.id};
   step('φ = −60°',[tick]);markAngle(A,S,X,result,-60,true);return;
  }
  if(key==='complete-square'){
   const S=center(),A=knownP(-2.5,-1,'A');
   const B=rotation(A,S,90,'B'),C=rotation(B,S,90,'C'),D=rotation(C,S,90,'D');
   outline([A,B,C,D],result);return;
  }
  if(key==='endpoints-two-lines'){
   const {p,q}=twoLines(),S=center(),r=rotateLine(p,S,60,'p′',['U','V']);
   const L=meet(r,q,'L',undefined,'',image),K=mapPoint(L,S,-60,'K');
   segment(K,L,result);return;
  }
  if(key==='equilateral-lines'){
   const {p,q}=twoLines(),A=knownP(0,0,'A');
   for(const [i,n] of [60,-60].entries()){
    const k=i+1,r=rotateLine(p,A,n,'p_'+k+'′',['U','V','U_'+k+'′','V_'+k+'′']);
    const C=meet(r,q,'C_'+k,undefined,'',image),B=mapPoint(C,A,-n,'B_'+k);
    outline([A,B,C],result);
   }return;
  }
  if(key==='square-lines'){
   const {p,q}=twoLines(true),A=knownP(0,0,'A'),r=rotateLine(p,A,90,'p′',['U','V']);
   const D=meet(r,q,'D',undefined,'',image),B=mapPoint(D,A,-90,'B');
   // AB, AD form the square; their parallels give C.
   const ab=segment(A,B,{...image,locusAnswer:true}),ad=segment(A,D,{...image,locusAnswer:true});
   const u=derived('parallel',ab,D,'r'),v=derived('parallel',ad,B,'s');
   const C=meet(u,v,'C',undefined,'',image);
   outline([A,B,C,D],result,[ab,ad]);return;
  }
  if(key==='equilateral-circles'){
   const U=P(-3,-1,'S_1'),V=P(-.5,2.7,'S_2'),k1=drawCircle(U,2,'k_1'),k2=drawCircle(V,2,'k_2'),A=knownP(0,0,'A');
   const k=mapCircle(k1,A,60,'k_1′','S_1′',guide);
   const hits=G.intersections(k,k2);
   if(hits.length!==2)throw Error('Očekávány dva různé průsečíky kružnic');
   for(let i=0;i<2;i++){
    const C=meet(k,k2,'C_'+(i+1),q=>G.near(q,hits[i],1e-6),'',image),B=mapPoint(C,A,-60,'B_'+(i+1));
    outline([A,B,C],result);
   }return;
  }
  throw Error('Neznámá úloha otočení '+key);
 }
 return {catalogue,build,seed};
});
