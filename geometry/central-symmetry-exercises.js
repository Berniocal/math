/* Central symmetry: explicit compass constructions, grouped advanced mappings. */
((root,factory)=>{
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;else root.GeometryCentralSymmetryExercises=api;
})(globalThis,()=>{
 'use strict';
 const entries=[
  ['point','Obraz bodu','Základní obrazy','Jsou dány různé body A a S. Pravítkem a kružítkem sestrojte obraz bodu A ve středové souměrnosti se středem S.'],
  ['fixed-point','Samodružný bod','Základní obrazy','Je dán střed souměrnosti S. Určete jeho obraz v této středové souměrnosti.'],
  ['segment','Obraz úsečky','Základní obrazy','Je dána úsečka AB dlouhá 4 cm a bod S, který neleží na její přímce. Sestrojte obraz úsečky AB ve středové souměrnosti se středem S.'],
  ['line','Obraz přímky','Základní obrazy','Je dána přímka <i>p</i> a bod S mimo ni. Sestrojte obraz přímky <i>p</i> ve středové souměrnosti se středem S.'],
  ['fixed-line','Samodružná přímka','Základní obrazy','Je dána přímka <i>p</i> procházející středem souměrnosti S. Sestrojte její obraz v této středové souměrnosti.'],
  ['ray','Obraz polopřímky','Základní obrazy','Je dána polopřímka AB a bod S mimo její nositelku. Sestrojte obraz této polopřímky ve středové souměrnosti se středem S.'],
  ['angle','Obraz úhlu','Základní obrazy','Je dán úhel AVB o velikosti 60° a bod S mimo jeho ramena. Sestrojte obraz tohoto úhlu ve středové souměrnosti se středem S.'],
  ['triangle','Obraz trojúhelníku','Základní obrazy','Je dán trojúhelník ABC se stranou AB dlouhou 3 cm a bod S vně trojúhelníku. Sestrojte jeho obraz ve středové souměrnosti se středem S.'],
  ['quadrilateral','Obraz čtyřúhelníku','Základní obrazy','Je dán čtyřúhelník ABCD se stranou AB dlouhou 3 cm a bod S vně čtyřúhelníku. Sestrojte jeho obraz ve středové souměrnosti se středem S.'],
  ['circle','Obraz kružnice','Základní obrazy','Je dána kružnice <i>k</i> se středem S₁ a poloměrem 1,5 cm a bod S, který neleží uvnitř této kružnice. Sestrojte její obraz ve středové souměrnosti se středem S.'],
  ['find-center','Určení středu souměrnosti','Střed a souměrný útvar','Jsou dány dva různé body A a A′, které jsou vzorem a obrazem v jedné středové souměrnosti. Sestrojte střed souměrnosti S.'],
  ['complete-parallelogram','Doplnění rovnoběžníku','Střed a souměrný útvar','Je dána strana AB rovnoběžníku ABCD a jeho střed souměrnosti S mimo přímku AB. Doplňte rovnoběžník.'],
  ['endpoints-line-circle','Úsečka mezi přímkou a kružnicí','Konstrukční úlohy','Je dána kružnice <i>k</i> se středem S₁ a poloměrem 2,5 cm, bod M vzdálený 3 cm od S₁ a přímka <i>p</i> kolmá na S₁M. Přímka <i>p</i> leží 4 cm od M na opačné straně než S₁. Sestrojte všechny úsečky KL, jejichž středem je M, bod K leží na kružnici <i>k</i> a L na přímce <i>p</i>.'],
  ['endpoints-two-lines','Úsečka mezi dvěma přímkami','Konstrukční úlohy','Jsou dány dvě různoběžné přímky <i>p</i> a <i>q</i> a bod M, který neleží na žádné z nich. Sestrojte úsečku KL se středem M, jejíž krajní body K a L leží postupně na přímkách <i>p</i> a <i>q</i>.'],
  ['parallelogram-circles','Rovnoběžník na dvou kružnicích','Konstrukční úlohy','Je dána úsečka S₁S₂ dlouhá 4 cm. Kružnice <i>k</i>₁ a <i>k</i>₂ se středy S₁ a S₂ mají poloměry 2,5 cm a 2 cm; bod M leží na této úsečce 3 cm od S₁. Sestrojte rovnoběžník ABCD se středem M, jehož vrcholy A a B leží na první a C a D na druhé kružnici.'],
  ['right-triangle-median','Pravoúhlý trojúhelník s danou těžnicí','Konstrukční úlohy','Je dána úsečka BS<sub>AC</sub> dlouhá 4 cm. Sestrojte všechny trojúhelníky ABC s pravým úhlem při vrcholu C, jejichž těžnicí strany <i>b</i> je tato úsečka a strana <i>c</i> měří 6 cm.'],
 ];
 const catalogue=entries.map(([key,title,cat,prompt])=>({id:'cen-'+key,key,title,cat,prompt,positioned:true,method:key==='angle'?'Pravítko, kružítko a úhloměr':'Pravítko a kružítko'}));
 function seed(){return null;}
 function build(key,h){
  const {G,scene,step,point,obj,line,fmt,arc,meet,derived,oneSidedAxis,group}=h;
  const given={circleSketchRole:'given'},result={circleSketchRole:'result',locusAnswer:true},image={circleSketchRole:'result'},guide={};
  let lineNo=0;
  const P=(x,y,name='',role=given,dep=null)=>({...point({x,y},name,dep),...role});
  const addP=(p,text=p.label)=>{step(text,[p]);return p;};
  const placed=(x,y,name)=>P(x,y,name);
  const knownP=(x,y,name)=>addP(placed(x,y,name));
  const len=(a,b)=>'|'+a.label+b.label+'|';
  const cm=n=>fmt(n)+' cm';
  const segment=(a,b,role=given,note=null)=>line(a,b,'','segment',false,note,'solid',typeof note==='string'&&note.includes(' cm')&&role.circleSketchRole==='given'?{...role,circleSketchLength:G.dist(a,b)}:role);
  const namedLine=(a,b,name,role=given)=>line(a,b,name,'line',false,a.label&&b.label?name+' = ↔'+a.label+b.label:null,'solid',role);
  const ray=(a,b,role=given)=>line(a,b,'','ray',false,null,'solid',role);
  const carrierName=()=> 'p_'+(++lineNo);
  const center=(name='S')=>knownP(0,0,name);
  const fixed=(S,role)=>{step(S.label+'′; '+S.label+'′ = '+S.label);return S;};
  function reflect(X,S,label=X.label+'′',role=image,explain=false,existingSupport=null){
   return h.describeGroup(label+'; S('+S.label+'): '+X.label+' → '+label,()=>{
   const r=G.dist(X,S);
   if(r<1e-8)return fixed(S,role);
   const name=existingSupport?.name||carrierName(),support=existingSupport||line(X,S,name,'line',false,name+' = ↔'+X.label+S.label+(explain?'; přímka prochází vzorem a středem souměrnosti':''),'solid',guide);
   const target=G.sub(G.mul(S,2),X),l=arc(S,r,target,len(S,X));
   return meet(support,l,label,p=>G.dot(G.sub(p,S),G.sub(X,S))<0,
    len(S,{label})+' = '+len(S,X)+(explain?'; S je středem úsečky '+X.label+label:''),role);
   });
  }
  function mapPoint(X,S,label=X.label+'′',role=image){
   return group(label+'; S('+S.label+'): '+X.label+' → '+label,()=>reflect(X,S,label,role));
  }
  function drawCircle(S,r,label,{role=given,through=null,note=null,steps=true}={}){
   const handle=through||point(G.radial(S,r,0),'',{kind:'distance',from:S.id,length:r,angle:0});
   const o=obj('circle',label,{center:S.id,through:handle.id,...role},role.circleSketchRole?1.5:1.05);
   const text=label+'; ('+S.label+'; '+(through?len(S,through):cm(r))+')'+(note?'; '+note:'');
   step(text,[S,handle].filter(p=>!scene.points.includes(p)),[o]);
   return {type:'circle',c:S,r,key:o.id,name:label};
  }
  function mapCircle(k,S,label=k.name+'′',centerLabel=k.c.label+'′',role=image,support=null){
   return group(label+'; S('+S.label+'): '+k.name+' → '+label,()=>{
    const T=reflect(k.c,S,centerLabel,role===result?image:guide,false,support);
    return drawCircle(T,k.r,label,{role});
   });
  }
  function outline(v,role=given,existing=[],title=null,givenSides=[]){
   const names=v.map(q=>q.label).join('');
   const previous=new Set(existing.map(o=>[o.a.id,o.b.id].sort().join(',')));
   const objects=v.map((a,i)=>{
    const b=v[(i+1)%v.length];
    if(previous.has([a.id,b.id].sort().join(',')))return null;
    const measured=givenSides.find(([x,y])=>[a.id,b.id].includes(x)&&[a.id,b.id].includes(y));
    return obj('segment','',{a:a.id,b:b.id,sideOutline:v.map(q=>q.id),...role,...(measured?{circleSketchRole:'given',circleSketchLength:measured[2],circleSketchLabel:'c'}:{})},1.5);
   }).filter(Boolean);
   step(title||(v.length===3?'△':'Čtyřúhelník ')+names,v.filter(p=>!scene.points.includes(p)),objects);
  }
  function markAngle(a,v,b,role=given,sketchValue=null){
   const name='∡'+a.label+v.label+b.label;
   step(name+(sketchValue!==null?'; |'+name+'| = '+sketchValue+'°':''),[],[obj('measure','',{mode:'angle',refs:[a.id,v.id,b.id],circleSketchAngleValue:sketchValue,measureLabels:{angle:{text:''}},...role},1.5)]);
  }
  function placeAt(edge,t,label,role=given,suffix=''){
   const q=point(G.add(edge.a,G.mul(G.sub(edge.b,edge.a),t)),label,{kind:'ratio',edge:edge.key,t});
   return addP({...q,...role},label+'; '+label+' ∈ '+edge.name+(suffix?'; '+suffix:''));
  }
  if(key==='point'){
   const A=knownP(-3,-1.7,'A'),S=center();
   reflect(A,S,'A′',result,true);return;
  }
  if(key==='fixed-point'){
   const S=P(0,0,'S',{...given,locusAnswer:true});
   addP(S);fixed(S,result);return;
  }
  if(key==='segment'){
   const A=placed(-4,-2,'A'),B=placed(0,-2,'B');segment(A,B,given,'|AB| = 4 cm');
   const S=center(),X=reflect(A,S),Y=reflect(B,S);
   segment(X,Y,result);return;
  }
  if(key==='line'||key==='fixed-line'){
   if(key==='fixed-line'){
    const A=point({x:-4,y:-1}),S=P(0,0,'S',given),p=namedLine(A,S,'p',{...given,locusAnswer:true});
    step('p′; S(S): p → p′; p′ = p');return;
   }
   const a=point({x:-4,y:-2}),b=point({x:2,y:-1}),p=namedLine(a,b,'p');
   const S=center(),A=placeAt(p,.25,'A',{circleSketchRole:'guide'}),X=reflect(A,S);
   derived('parallel',p,X,'p′',false,result);return;
  }
  if(key==='ray'){
   const A=placed(-4,-2.5,'A'),B=placed(-1,-1.4,'B');ray(A,B);
   const S=center(),X=reflect(A,S),Y=reflect(B,S);ray(X,Y,result);return;
  }
  if(key==='angle'){
   const A=placed(-4,-3.4,'A'),V=placed(-3.8,-1,'V'),B=h.givenAngle(A,V,h.givenAngleDegrees,given);
   const S=center(),X=reflect(A,S),W=reflect(V,S),Y=reflect(B,S);
   ray(W,X,result);ray(W,Y,result);markAngle(X,W,Y,result,h.givenAngleDegrees);return;
  }
  if(key==='triangle'||key==='quadrilateral'){
   const v=h.polygonPoints?h.polygonPoints.map(([x,y],i)=>placed(x,y,'ABCD'[i])):[placed(-4.1,-3,'A'),placed(-1.1,-3,'B'),placed(-1.5,-.65,'C')];
   if(!h.polygonPoints&&key==='quadrilateral')v.push(placed(-4.3,-1.3,'D'));
   segment(v[0],v[1],given,'|AB| = 3 cm');for(let i=2;i<v.length;i++){addP(v[i]);segment(v[i-1],v[i]);}segment(v.at(-1),v[0]);
   const S=center(),w=v.map(q=>reflect(q,S));outline(w,result);return;
  }
  if(key==='circle'){
   const U=placed(-2.8,-.4,'S_1'),k=drawCircle(U,1.5,'k'),S=center();
   const T=reflect(U,S,'S_1′');drawCircle(T,k.r,'k′',{role:result});return;
  }
  if(key==='find-center'){
   const A=knownP(-3,-1.2,'A'),X=knownP(3,1.2,'A′');
   const ab=segment(A,X,{circleSketchRole:'guide'}),{axis}=oneSidedAxis(ab,'U','o',null);
   meet(ab,axis,'S',undefined,'S – střed úsečky '+A.label+X.label,result);return;
  }
  if(key==='complete-parallelogram'){
   const A=placed(-3,-2.5,'A'),B=placed(1,-2.5,'B'),ab=segment(A,B,{...given,locusAnswer:true});
   const S=center(),C=reflect(A,S,'C'),D=reflect(B,S,'D');
   outline([A,B,C,D],result,[ab]);return;
  }
  if(key==='endpoints-line-circle'){
   const U=placed(-3,0,'S_1'),k=drawCircle(U,2.5,'k'),M=placed(0,0,'M');
   const um=line(U,M,'n','line',false,'n = ↔S_1M; |S_1M| = 3 cm','solid',guide);
   const q=point({x:4,y:0},'P',{kind:'distance',from:M.id,length:4,angle:0});
   addP(q,'P; P ∈ n; |MP| = 4 cm');
   const p=derived('perp',um,q,'p',false,given);
   const k2=mapCircle(k,M,'k′','S_1′',guide,um);
   for(const [i,s] of [-1,1].entries()){
    const j=i+1,L=meet(k2,p,'L_'+j,w=>Math.sign(w.y)===s,'',image),K=mapPoint(L,M,'K_'+j,image);
    segment(K,L,result);
   }return;
  }
  if(key==='endpoints-two-lines'){
   const p=namedLine(point({x:-5,y:-1}),point({x:0,y:-1.9}),'p'),
    q=namedLine(point({x:2,y:-4}),point({x:3,y:3}),'q'),M=center('M');
   const imageLine=group('p′; S(M): p → p′',()=>{
    const A=placeAt(p,.42,'A',guide),X=reflect(A,M,'A′',guide);
    return derived('parallel',p,X,'p′',false,guide);
   });
   const L=meet(imageLine,q,'L',undefined,'',image),K=mapPoint(L,M,'K',image);
   segment(K,L,result);return;
  }
  if(key==='parallelogram-circles'){
   const U=placed(-3,0,'S_1'),W=placed(1,0,'S_2'),base=segment(U,W,given,'|S_1S_2| = 4 cm');
   const k1=drawCircle(U,2.5,'k_1'),k2=drawCircle(W,2,'k_2');
   const M=placeAt(base,.75,'M',given,'|S_1M| = 3 cm');
   const k3=mapCircle(k1,M,'k_1′','S_1′',guide);
   const C=meet(k2,k3,'C',w=>w.y<0,'',image),D=meet(k2,k3,'D',w=>w.y>0,'',image);
   const A=mapPoint(C,M,'A',image),B=mapPoint(D,M,'B',image);
   outline([A,B,C,D],result);return;
  }
  if(key==='right-triangle-median'){
   const B=placed(0,-4,'B'),M=placed(0,0,G.midpointLabel('A','C')),bm=segment(B,M,{...given,circleSketchLabel:'t_b'},'|'+B.label+M.label+'| = 4 cm');
   const W=mapPoint(B,M,'B′',guide);
   const mw=segment(M,W,guide);
   const H=placeAt(mw,.5,G.midpointLabel(M.label,W.label),guide);
   const t=drawCircle(H,G.dist(M,W)/2,'k_1',{role:guide,through:W});
   const k=drawCircle(B,6,'k_2',{role:guide});
   for(const [i,s] of [-1,1].entries()){
    const j=i+1,A=meet(t,k,'A_'+j,w=>Math.sign(w.x)===s,'',image),C=mapPoint(A,M,'C_'+j,image);
    outline([A,B,C],result,[],null,[[A.id,B.id,6]]);markAngle(A,C,B,{...result,circleSketchRole:'given'},90);
   }return;
  }
  throw Error('Neznámá úloha středové souměrnosti '+key);
 }
 return {catalogue,build,seed};
});
