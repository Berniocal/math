/* Classical translations: parallel carrier, compass transfer, intersection.
   Educational inspiration: Realisticky.cz 3.4.6–7 and MFF UK Geometrická zobrazení. */
((root,factory)=>{
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;else root.GeometryTranslationExercises=api;
})(globalThis,()=>{
 'use strict';
 const entries=[
 ['point','Obraz bodu','Základní obrazy','Jsou dány tři různé body P, Q a A, které neleží na jedné přímce. Vzdálenost P a Q je 4 cm. Sestrojte bod A′, obraz bodu A v posunutí určeném orientovanou úsečkou PQ.'],
 ['point-on-line','Obraz bodu na nositelce','Základní obrazy','Je dána orientovaná úsečka PQ dlouhá 4 cm a bod A na její nositelce, mimo úsečku PQ. Sestrojte obraz bodu A v posunutí určeném touto úsečkou.'],
 ['segment','Obraz úsečky','Základní obrazy','Je dána orientovaná úsečka PQ dlouhá 4 cm a úsečka AB dlouhá 3 cm. Sestrojte obraz úsečky AB v posunutí určeném orientovanou úsečkou PQ.'],
 ['line','Obraz přímky','Základní obrazy','Je dána orientovaná úsečka PQ dlouhá 4 cm a přímka <i>p</i> různoběžná s přímkou PQ. Sestrojte obraz přímky <i>p</i> v posunutí určeném orientovanou úsečkou PQ.'],
 ['fixed-line','Samodružná přímka','Základní obrazy','Je dána orientovaná úsečka PQ dlouhá 4 cm a přímka <i>p</i> rovnoběžná s přímkou PQ. Určete a vyznačte obraz přímky <i>p</i> v posunutí určeném touto úsečkou.'],
 ['ray','Obraz polopřímky','Základní obrazy','Je dána orientovaná úsečka PQ dlouhá 4 cm a polopřímka AB. Sestrojte obraz této polopřímky v posunutí určeném orientovanou úsečkou PQ.'],
 ['angle','Obraz úhlu','Základní obrazy','Je dána orientovaná úsečka PQ dlouhá 4 cm a úhel AVB o velikosti 60°. Sestrojte obraz tohoto úhlu v posunutí určeném orientovanou úsečkou PQ.'],
 ['triangle','Obraz trojúhelníku','Základní obrazy','Je dána orientovaná úsečka PQ dlouhá 4 cm a trojúhelník ABC se stranou AB dlouhou 3 cm. Sestrojte obraz celého trojúhelníku v posunutí určeném orientovanou úsečkou PQ.'],
 ['quadrilateral','Obraz čtyřúhelníku','Základní obrazy','Je dána orientovaná úsečka PQ dlouhá 4 cm a čtyřúhelník ABCD se stranou AB dlouhou 3 cm. Sestrojte obraz čtyřúhelníku v posunutí určeném orientovanou úsečkou PQ.'],
 ['circle','Obraz kružnice','Základní obrazy','Je dána orientovaná úsečka PQ dlouhá 4 cm a kružnice <i>k</i> se středem S a poloměrem 1,5 cm. Sestrojte obraz kružnice v posunutí určeném orientovanou úsečkou PQ.'],
 ['find-shift','Určení posunutí','Určení posunutí a doplňování útvarů','Jsou dány různé body A a A′. Určete orientovanou úsečku, která udává posunutí zobrazující A na A′. Sestrojte v tomto posunutí také obraz bodu B.'],
 ['triangle-target','Posunutí trojúhelníku na daný bod','Určení posunutí a doplňování útvarů','Je dán trojúhelník ABC se stranou AB dlouhou 3 cm a bod D vně trojúhelníku. Sestrojte obraz trojúhelníku v posunutí, které zobrazí bod C na bod D.'],
 ['complete-parallelogram','Doplnění rovnoběžníku','Určení posunutí a doplňování útvarů','Jsou dány tři po sobě jdoucí vrcholy A, B a C rovnoběžníku ABCD. Doplňte čtvrtý vrchol pomocí posunutí.'],
 ['endpoints-two-lines','Úsečka mezi dvěma přímkami','Konstrukční úlohy','Jsou dány různoběžné přímky <i>p</i>, <i>q</i> a úsečka PQ. Sestrojte všechny úsečky AB shodné a rovnoběžné s PQ tak, aby A ležel na přímce <i>p</i> a B na přímce <i>q</i>.'],
 ['endpoints-line-circle','Úsečka mezi přímkou a kružnicí','Konstrukční úlohy','Je dána přímka <i>p</i>, kružnice <i>k</i> o poloměru 2,5 cm a orientovaná úsečka PQ. Sestrojte všechny úsečky AB, pro které A leží na <i>p</i>, B leží na <i>k</i> a orientované úsečky AB a PQ mají stejný směr i délku.'],
 ['chord','Tětiva daného směru a délky','Konstrukční úlohy','Je dána kružnice <i>k</i> o poloměru 3 cm a orientovaná úsečka PQ dlouhá 4 cm. Sestrojte všechny tětivy AB kružnice <i>k</i>, které jsou shodné a rovnoběžné s PQ a mají stejný orientovaný směr.'],
 ['equilateral-height','Rovnostranný trojúhelník s danou výškou','Konstrukční úlohy','Jsou dány různoběžné přímky <i>p</i>, <i>q</i> a přímka <i>r</i> kolmá na <i>p</i>. Sestrojte všechny rovnostranné trojúhelníky ABC, jejichž vrchol C leží na <i>p</i>, střed strany <i>c</i> leží na <i>q</i> a výška na stranu <i>c</i> je rovnoběžná s přímkou <i>r</i> a měří 3 cm.'],
 ['shortest-bridge','Nejkratší cesta přes řeku','Konstrukční úlohy','Rovnoběžné přímky <i>p</i> a <i>q</i> představují dva břehy řeky vzdálené 2 cm. Body A a B leží na opačných stranách řeky mimo vodní plochu. Určete polohu mostu XY kolmého na břehy (X na <i>p</i>, Y na <i>q</i>) tak, aby cesta z A přes most do B byla co nejkratší.'],
 ];
 const catalogue=entries.map(([key,title,cat,prompt])=>({id:'pos-'+key,key,title,cat,prompt,positioned:true,method:key==='angle'?'Pravítko, kružítko a úhloměr':'Pravítko a kružítko'}));
 function seed(){return null;}
 function build(key,h){
  const {G,scene,step,point,obj,line,arc,meet,derived,group,fmt}=h;
  const given={circleSketchRole:'given'},result={circleSketchRole:'result',locusAnswer:true},image={circleSketchRole:'result'},guide={};
  let parallelNo=0;
  const P=(x,y,n='',role=given,dep=null)=>({...point({x,y},n,dep),...role});
  const put=(p,t=p.label)=>{if(!scene.points.includes(p))step(t,[p]);return p;};
  const len=(a,b)=>'|'+a.label+b.label+'|';
  const cm=n=>fmt(n)+' cm';
  const seg=(a,b,role=guide,t=null)=>line(a,b,'','segment',false,t,'solid',role);
  const ray=(a,b,role=guide)=>line(a,b,'','ray',false,null,'solid',role);
  const namedLine=(a,b,n,role=guide)=>line(a,b,n,'line',false,a.label&&b.label?n+' = ↔'+a.label+b.label:null,'solid',role);
  const vector=(a,b,role=given,t=null)=>seg(a,b,{...role,orientedSegment:true},t||a.label+' → '+b.label);
  const notation=(v,input,output)=>'T('+v.a.label+v.b.label+'): '+input+' → '+output;
  const reverse=v=>({...v,a:v.b,b:v.a,name:v.b.label+v.a.label});
  const delta=v=>G.sub(v.b,v.a);
  const shift=(p,v)=>G.add(p,delta(v));
  const mapLabel=p=>p.label+'′';
  function move(p,v,label=mapLabel(p),role=image,explain=false,support=null){
   const q=shift(p,v),d=delta(v),r=G.len(d);
   if(r<1e-8)throw Error('Posunutí má mít nenulový vektor.');
   const carrier=support||derived('parallel',v,p,'p_'+(++parallelNo),false,guide);
   const l=arc(p,r,q,len(v.a,v.b));
   return meet(carrier,l,label,hit=>G.dot(G.sub(hit,p),d)>0,
    len(p,{label})+' = '+len(v.a,v.b)+'; '+notation(v,p.label,label)+(explain?'; ve stejném směru jako '+v.a.label+v.b.label:''),role);
  }
  function mapPoint(p,v,label=mapLabel(p),role=image,support=null){
   return group(label+'; '+notation(v,p.label,label),()=>move(p,v,label,role,false,support));
  }
  function mapLine(p,v,label=p.name+'′',role=guide){
   return group(label+'; '+notation(v,p.name,label),()=>{
    const x=point(G.add(p.a,G.mul(G.sub(p.b,p.a),.4)),'X_'+(++parallelNo),{kind:'ratio',edge:p.key,t:.4});
    put(x,x.label+'; '+x.label+' ∈ '+p.name);
    const y=move(x,v,mapLabel(x),guide);
    return derived('parallel',p,y,label,false,role);
   });
  }
  function circle(S,r,label,role=given){
   const Q=point(G.radial(S,r,0),'',{kind:'distance',from:S.id,length:r,angle:0}),o=obj('circle',label,{center:S.id,through:Q.id,...role},role.circleSketchRole?1.5:1.05);
   step(label+'; ('+S.label+'; '+cm(r)+')',[S,Q].filter(p=>!scene.points.includes(p)),[o]);
   return {type:'circle',c:S,r,key:o.id,name:label};
  }
  function mapCircle(k,v,label=k.name+'′',role=guide){
   return group(label+'; '+notation(v,k.name,label),()=>{
    const S=move(k.c,v,mapLabel(k.c),guide);
    return circle(S,k.r,label,role);
   });
  }
  function outline(v,role,existing=[]){
   const names=v.map(q=>q.label).join('');
   const previous=new Set(existing.map(o=>[o.a.id,o.b.id].sort().join(',')));
   if(role===given){
    seg(v[0],v[1],{...role,circleSketchLength:G.dist(v[0],v[1])},'|'+v[0].label+v[1].label+'| = '+cm(G.dist(v[0],v[1])));
    for(let i=2;i<v.length;i++){put(v[i]);seg(v[i-1],v[i],role);}seg(v.at(-1),v[0],role);
   }else{
    const objects=v.map((a,i)=>{
     const b=v[(i+1)%v.length];if(previous.has([a.id,b.id].sort().join(',')))return null;
     return obj('segment','',{a:a.id,b:b.id,sideOutline:v.map(q=>q.id),...role},1.5);
    }).filter(Boolean);
    step((v.length===3?'△':'Čtyřúhelník ')+names,v.filter(p=>!scene.points.includes(p)),objects);
   }
  }
  function angleMark(a,v,b,role,value=null){
   const name='∡'+a.label+v.label+b.label;
   step(name+(value===null?'':'; |'+name+'| = '+value+'°'),[],[obj('measure','',{mode:'angle',refs:[a.id,v.id,b.id],circleSketchAngleValue:value,measureLabels:{angle:{text:''}},...role},1.5)]);
  }
  if(key==='find-shift'){
   const A=put(P(-4,-2,'A')),A1=put(P(-.2,-1,'A′')),B=put(P(-2,2,'B'));
   const v=vector(A,A1,result);
   move(B,v,'B′',result,true);return;
  }
  if(key==='triangle-target'){
   const [A,B,C]=h.polygonPoints?h.polygonPoints.map(([x,y],i)=>P(x,y,'ABC'[i])):[P(-5,-1,'A'),P(-2,-1,'B'),P(-3.2,1.3,'C')],D=P(2.5,2,'D');
   outline([A,B,C],given);put(D);
   const v=vector(C,D,guide);
   const X=move(A,v,'A′',image),Y=move(B,v,'B′',image);
   step('C′; '+notation(v,'C','C′')+'; C′ = D');
   outline([X,Y,D],result);return;
  }
  if(key==='complete-parallelogram'){
   const A=P(-4,-2,'A'),B=P(0,-2,'B'),C=P(2,1,'C');
   const ab=seg(A,B,{...given,locusAnswer:true});put(C);const bc=seg(B,C,{...given,locusAnswer:true});
   const D=move(A,bc,'D',image,true,derived('parallel',bc,A,'p_1',false));
   outline([A,B,C,D],result,[ab,bc]);return;
  }
  if(key==='equilateral-height'){
   const p=namedLine(P(-6,0,''),P(6,0,''),'p',given),q=namedLine(P(-5,-4,''),P(5,4,''),'q',given);
   const r=namedLine(P(-6.8,-1.5,'P'),P(-6.8,1.5,'Q'),'r',given),v=vector(r.a,r.b,guide,'|PQ| = 3 cm; P → Q');
   const directions=[v,reverse(v)];
   for(let i=0;i<directions.length;i++){
    const j=i+1,d=directions[i],p1=mapLine(p,d,'p_'+j,guide);
    const S=meet(p1,q,G.midpointLabel('A_'+j,'B_'+j),undefined,'',image);
    const C=mapPoint(S,reverse(d),'C_'+j,image);
    const h=seg(C,S,guide,'|'+C.label+S.label+'| = 3 cm'),b=derived('perp',h,S,'c_'+j);
    // Construct a 60-degree angle at C using an equilateral auxiliary triangle:
    // equal arcs centred at C and S meet at E. The angle bisector is then
    // determined by equal-radius auxiliary arcs from S and E. No decimal
    // approximation or hidden protractor is used.
    const re=G.dist(C,S),hits=G.intersections({type:'circle',c:C,r:re},{type:'circle',c:S,r:re});
    const aim=hits.find(z=>Math.sign(z.x-C.x)===(i===0?1:-1));
    const a=arc(C,re,aim,len(C,S)),a1=arc(S,re,aim,len(C,S));
    const E=meet(a,a1,'E_'+j);
    const f=G.add(S,G.sub(E,C)),u=arc(S,re,f,len(C,S)),w=arc(E,re,f,len(C,S)),F=meet(u,w,'F_'+j);
    const t=namedLine(C,F,'t_'+j),A=meet(b,t,'A_'+j,undefined,'|∡'+S.label+C.label+'A_'+j+'| = 30°',image);
    const Btarget=G.sub(G.mul(S,2),A),l=arc(S,G.dist(S,A),Btarget,len(S,A));
    const B=meet(b,l,'B_'+j,z=>G.dot(G.sub(z,S),G.sub(A,S))<0,'',image);
    outline([A,B,C],result);
   }return;
  }
  if(key==='shortest-bridge'){
   const p=namedLine(P(-6,0,''),P(6,0,''),'p',given),P0=point({x:-5,y:0},'P',{kind:'ratio',edge:p.key,t:1/12});
   put(P0,'P; P ∈ p');const n=derived('perp',p,P0,'n');
   const l=arc(P0,2,{x:-5,y:-2},'2 cm'),Q=meet(n,l,'Q',u=>u.y<0,'',given);
   const q=derived('parallel',p,Q,'q',false,given),v=vector(P0,Q,guide,'|PQ| = 2 cm');
   const [ax,ay,bx,by]=h.riverPoints||[-3,2.4,4,-4.4];
   const A=put(P(ax,ay,'A')),B=put(P(bx,by,'B'));
   const B1=mapPoint(B,reverse(v),'B′',guide);
   const r=namedLine(A,B1,'r'),X=meet(p,r,'X',undefined,'',image),Y=mapPoint(X,v,'Y',image);
   seg(A,X,result);seg(X,Y,result);seg(Y,B,result);return;
  }
  const P0=P(-5,-4,'P'),Q=P(-1,-3,'Q');
  const elementary=['point','point-on-line','segment','line','fixed-line','ray','angle','triangle','quadrilateral','circle'].includes(key);
  if(elementary){const d=G.mul(G.sub(Q,P0),4/G.dist(Q,P0));Object.assign(Q,G.add(P0,d));}
  if(key==='chord'){Q.x=-1;Q.y=-4;}
  const v=vector(P0,Q,elementary?{...given,circleSketchLength:4}:given,elementary||key==='chord'?'|PQ| = 4 cm; P → Q':null);
  if(key==='point'||key==='point-on-line'){
   const A=key==='point'?put(P(-3,1.2,'A')):null;
   if(A){move(A,v,'A′',result,true);return;}
   const q=namedLine(P0,Q,'q',guide),X=point(G.add(P0,G.mul(delta(v),1.45)),'A',{kind:'ratio',edge:q.key,t:1.45});
   put({...X,...given},'A; A ∈ q');const X1=scene.points.at(-1);move(X1,v,'A′',result,true,q);return;
  }
  if(key==='segment'||key==='ray'){
   const A=P(-4,-1,'A'),B=P(key==='segment'?-4:-1.6,key==='segment'?2:1.6,'B');
   if(key==='segment')seg(A,B,{...given,circleSketchLength:3},'|AB| = 3 cm');else ray(A,B,given);
   const X=move(A,v),Y=move(B,v);if(key==='segment')seg(X,Y,result);else ray(X,Y,result);return;
  }
  if(key==='line'||key==='fixed-line'){
   const A=P(-3,-.4,'A'),B=key==='fixed-line'?P(3,1.1,'B'):P(-4,3,'B'),p=namedLine(A,B,'p',key==='fixed-line'?{...given,locusAnswer:true}:given);
   if(key==='fixed-line'){
    move(A,v,'A′',image,true,p);
    step('p′; '+notation(v,'p','p′')+'; p′ = p');return;
   }
   const X=move(A,v),Y=move(B,v);namedLine(X,Y,'p′',result);return;
  }
  if(key==='angle'){
   const A=P(-5,-1,'A'),V=P(-3,-.2,'V'),B=h.givenAngle(A,V,-h.givenAngleDegrees,given);
   const X=move(A,v),W=move(V,v),Y=move(B,v);ray(W,X,result);ray(W,Y,result);angleMark(X,W,Y,result,h.givenAngleDegrees);return;
  }
  if(key==='triangle'||key==='quadrilateral'){
   const A=P(-5,-1,'A'),B=P(-2,-1,'B'),C=P(-3,2.6,'C');
   const vs=h.polygonPoints?h.polygonPoints.map(([x,y],i)=>P(x,y,'ABCD'[i])):key==='triangle'?[A,B,C]:[A,B,C,P(-5.4,1.6,'D')];
   outline(vs,given);outline(vs.map(p=>move(p,v)),result);return;
  }
  if(key==='circle'){
   const S=P(-2.6,.6,'S'),k=circle(S,1.5,'k');const X=move(S,v,'S′',image);circle(X,k.r,'k′',result);return;
  }
  if(key==='endpoints-two-lines'){
   const p=namedLine(P(-5,-1,''),P(-1,1,''),'p',given),q=namedLine(P(1,-3,''),P(1,4,''),'q',given);
   const directions=[v,reverse(v)];
   for(let i=0;i<directions.length;i++){
    const d=directions[i],p1=mapLine(p,d,'p_'+(i+1),guide),B=meet(p1,q,'B_'+(i+1),undefined,'',image);
    const A=mapPoint(B,reverse(d),'A_'+(i+1),image);seg(A,B,result);
   }return;
  }
  if(key==='endpoints-line-circle'){
   const p=namedLine(P(-3,-1,''),P(-3,4,''),'p',given),S=P(1,1,'S'),k=circle(S,2.5,'k');
   const p1=mapLine(p,v,'p′',guide);
   for(const [i,s] of [-1,1].entries()){
    const B=meet(p1,k,'B_'+(i+1),hit=>Math.sign(hit.y-S.y)===s,'',image),A=mapPoint(B,reverse(v),'A_'+(i+1),image);seg(A,B,result);
   }return;
  }
  if(key==='chord'){
   const S=P(-2,1,'S'),k=circle(S,3,'k');
   const k1=mapCircle(k,v,'k′',guide);
   for(const [i,s] of [-1,1].entries()){
    const B=meet(k1,k,'B_'+(i+1),hit=>Math.sign(hit.y-S.y)===s,'',image),A=mapPoint(B,reverse(v),'A_'+(i+1),image);seg(A,B,result);
   }return;
  }
  throw Error('Neznámá úloha posunutí '+key);
 }
 return {catalogue,build,seed};
});
