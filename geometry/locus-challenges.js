/* Synthesis problems: infer the construction loci from the required figure. */
((root,factory)=>{
 const api=factory(typeof module==='object'&&module.exports?require('./core.js'):root.Geometry);
 if(typeof module==='object'&&module.exports)module.exports=api;else root.GeometryLocusChallenges=api;
})(globalThis,G=>{
 'use strict';
 const group='Konstrukční výzvy';
 const entries=[
  ['locus-challenge-tangents','Dvě tečny z jednoho bodu',group,'Je dána kružnice <i>k</i> se středem S a poloměrem 2,5 cm. Bod A leží 6 cm od jejího středu. Sestrojte všechny tečny ke kružnici <i>k</i>, které procházejí bodem A.'],
  ['locus-challenge-touchpoint','Kružnice s určeným bodem dotyku',group,'Na přímce <i>p</i> jsou body T a U vzdálené 2 cm. Bod A leží 4 cm od U na kolmici k přímce <i>p</i> vedené bodem U. Sestrojte kružnici procházející bodem A, která se přímky <i>p</i> dotýká v bodě T.'],
  ['locus-challenge-corner','Kružnice ve vrcholu pravého úhlu',group,'Je dán pravý úhel AVB. Na rameni VA je bod T vzdálený 3 cm od vrcholu V. Sestrojte kružnici, která se ramene VA dotýká v T a zároveň se dotýká ramene VB.'],
  ['locus-challenge-right-triangle','Pravoúhlý trojúhelník s danou výškou',group,'Je dána úsečka AB dlouhá 6 cm. Sestrojte všechny pravoúhlé trojúhelníky ABC s přeponou AB a výškou na stranu <i>c</i> dlouhou 2,4 cm.'],
 ];
 const specs=Object.fromEntries(entries.map(x=>[x[0],x]));
 const classify=()=>({cat:group,locusGroup:6,distanceMode:-1});
 const bounds=[[-7,-6],[8,6]];
 const xy=(x,y)=>({x,y});
 const tangencies=[-1,1].map(s=>xy(2.5**2/6,s*2.5*Math.sqrt(1-(2.5/6)**2)));
 const triangle=[[-1,-1],[1,-1],[-1,1],[1,1]].map(([x,y])=>xy(x*1.8,y*2.4));
 function build(key,h){
  const {scene,step,point,obj,line,free,arc,meet,derived,fmt,givenSegment,markedMidpoint,measuredArm,oneSidedAxis}=h;
  const circle=(c,r,name,result=false,note='')=>{
   const t=point({x:c.x+r,y:c.y},'',{kind:'distance',from:c.id,length:r,angle:0});
   const o=obj('circle',name,{center:c.id,through:t.id,locusAnswer:result});
   step(name+'; ('+c.label+'; '+(note||fmt(r)+' cm')+')',[...(scene.points.includes(c)?[]:[c]),t],[o]);
   return {type:'circle',c,r,name,key:o.id};
  };
  const maybeLine=(a,b,name,caption)=>line(a,b,name,'line',false,caption,'solid',{locusAnswer:true});
  if(key==='locus-challenge-tangents'){
   const S=point(xy(0,0),'S'),k=circle(S,2.5,'k'),A=free(6,0,'A');
   const sa=line(S,A,'','segment');
   const mid=markedMidpoint(S,A,sa,xy(3,-2)),q=circle(mid,3,'k_1',false,'|S'+mid.label+'|');
   tangencies.forEach((aim,i)=>{
    const T=meet(k,q,'T_'+(i+1),p=>G.near(p,aim,1e-7));
    maybeLine(A,T,'t_'+(i+1),'t_'+(i+1)+' = ↔AT_'+(i+1));
   });
  }else if(key==='locus-challenge-touchpoint'){
   const p=line(point(xy(-3,0)),point(xy(3,0)),'p','line',false,null);
   const T=point(xy(0,0),'T',{kind:'ratio',edge:p.key,t:.5});
   step('T; T ∈ p',[T]);
   const U=point(xy(2,0),'U',{kind:'ratio',edge:p.key,t:5/6});
   step('U; U ∈ p; |TU| = 2 cm',[U]);
   const qu=derived('perp',p,U,'q'),l=arc(U,4,xy(2,-4),'4 cm'),A=meet(qu,l,'A');
   const normal=derived('perp',p,T,'n'),at=line(A,T,'','segment',false,null);
   const M=markedMidpoint(A,T,at,xy(-1,-1));
   const o=derived('perp',at,M,'o',false,{dash:'dashdot'});
   const S=meet(normal,o,'S');circle(S,G.dist(S,T),'k',true,'|ST|');
  }else if(key==='locus-challenge-corner'){
   const V=point(xy(0,0),'V'),A=point(xy(5,0),'A');
   const arm=line(V,A,'','ray');
   const {vb:ab}=measuredArm(A,V,90); // the second given arm and its right-angle mark
   const T=point(xy(3,0),'T',{kind:'ratio',edge:arm.key,t:.6});
   step('T; T ∈ ↦VA; |VT| = 3 cm',[T]);
   const d=arc(V,3,xy(2,-2),'|VT|',.88),U=meet(d,ab,'U');
   const len=G.dist(T,U),L1=arc(T,len,xy(3,-3),'|TU|'),L2=arc(U,len,xy(3,-3),'|TU|');
   const X=meet(L1,L2,'X'),o=line(V,X,'','ray',false,'|∡AVX| = |∡XVB|','dashdot');
   const n=derived('perp',arm,T,'n');
   const S=meet(o,n,'S');circle(S,G.dist(S,T),'k',true,'|ST|');
  }else if(key==='locus-challenge-right-triangle'){
   const ab=givenSegment(xy(-3,0),xy(3,0)),{a:A,b:B}=ab;
   const {mid:S,axis:n}=oneSidedAxis(ab,'U','n',xy(0,-3),true);
   const k=circle(S,3,'k',false,'|A'+S.label+'|');
   for(const [j,y] of [-2.4,2.4].entries()){
    const l=arc(S,2.4,xy(0,y),'2,4 cm'),P=meet(n,l,'P_'+(j+1));
    const q=derived('parallel',ab,P,'p_'+(j+1));
    for(const [i,target] of triangle.slice(2*j,2*j+2).entries()){
     const C=meet(k,q,'C_'+(2*j+i+1),p=>G.near(p,target,1e-7));
     const edges=[obj('segment','',{a:B.id,b:C.id,locusAnswer:true}),obj('segment','',{a:C.id,b:A.id,locusAnswer:true})];
     step('△AB'+C.label,[],edges);
    }
   }
   scene.objects.find(o=>o.id===ab.key).locusAnswer=true;
  }
 }
 function sketchFor(key){
  const s={points:[],edges:[],circles:[],angles:[]};
  const v=(id,x,y,given=false,label=id)=>s.points.push([id,x*.14,y*.14,label,given]);
  const e=(a,b,given=false,label='',size=null,kind='segment')=>s.edges.push([a,b,given,false,label,size,'solid',false,kind]);
  const c=(s0,t,given,name)=>s.circles.push([s0,t,given,name]);
  if(key==='locus-challenge-tangents'){
   v('S',-3,0,true);v('A',3,0,true);v('K',-.5,0,false,'');c('S','K',true,'k');
   tangencies.forEach(({x,y},i)=>{const t='T_'+(i+1);v(t,x-3,y);e('A',t,false,'t_'+(i+1),null,'line');});
  }else if(key==='locus-challenge-touchpoint'){
   v('L',-5,0,false,'');v('R',3,0,false,'');e('L','R',true,'p',null,'line');
   v('T',0,0,true);v('U',2,0,true);v('A',2,-4,true);
   e('U','A',true,'',4);e('T','U',true,'',2);
   v('S',0,-2.5);c('S','T',false,'k');
  }else if(key==='locus-challenge-corner'){
   v('V',0,0,true);v('A',5,0,true);v('B',0,-5,true);v('T',3,0,true);
   e('V','A',true);e('V','B',true);s.angles.push(['A','V','B',90]);
   v('S',3,-3);c('S','T',false,'k');
  }else{
   v('A',-3,0,true);v('B',3,0,true);e('A','B',true,'',6);
   triangle.forEach(({x,y},i)=>{const C='C_'+(i+1);v(C,x,y);e('A',C);e('B',C);s.angles.push(['A',C,'B',90,false]);});
  }
  return s;
 }
 return {entries,specs,classify,build,sketchFor,bounds};
});
