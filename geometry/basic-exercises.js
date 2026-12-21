/* Classical constructions using the same editable objects and replay as the board. */
((root,factory)=>{
 const api=factory(typeof module==='object'&&module.exports?require('./core.js'):root.Geometry);
 if(typeof module==='object'&&module.exports)module.exports=api;else root.GeometryBasicExercises=api;
})(globalThis,G=>{
 'use strict';
 const entries=[
  ['midpoint','Osa a střed úsečky','Osy','Je dáno: úsečka AB dlouhá 6 cm. Sestrojte její osu a označte střed úsečky.'],
  ['angle-bisector','Osa úhlu','Osy','Je dáno: ostrý úhel AVB. Pravítkem a kružítkem sestrojte jeho osu.'],
  ['angle-60','Úhel 60° bez úhloměru','Úhly','Je dáno: polopřímka ↦VA. Pravítkem a kružítkem sestrojte úhel AVX o velikosti 60°.'],
  ['angle-30','Úhel 30° bez úhloměru','Úhly','Je dáno: polopřímka ↦VA. Pravítkem a kružítkem sestrojte úhel AVX o velikosti 30°.'],
  ['angle-90','Úhel 90° bez úhloměru','Úhly','Je dáno: polopřímka ↦VA. Pravítkem a kružítkem sestrojte úhel AVX o velikosti 90°.'],
  ['altitude','Výška trojúhelníku','Trojúhelník','Je dáno: trojúhelník ABC. Sestrojte výšku na stranu <i>a</i> a vyznačte patu kolmice.'],
  ['median','Těžnice trojúhelníku','Trojúhelník','Je dáno: trojúhelník ABC. Sestrojte těžnici strany <i>a</i>.'],
  ['midline','Střední příčka trojúhelníku','Trojúhelník','Je dáno: trojúhelník ABC. Sestrojte střední příčku rovnoběžnou se stranou <i>a</i>.'],
  ['ratio','Dělení úsečky v poměru 2 : 3','Poměry','Je dáno: úsečka AB dlouhá 6 cm. Sestrojte na ní bod X tak, aby délky AX a XB byly v poměru 2 : 3.'],
  ['extend','Prodloužení úsečky v poměru 3 : 2','Poměry','Je dáno: úsečka AB dlouhá 6 cm. Prodlužte ji za bod B tak, aby nová délka AX byla k původní délce AB v poměru 3 : 2.'],
  ['shorten','Zkrácení úsečky v poměru 2 : 3','Poměry','Je dáno: úsečka AB dlouhá 6 cm. Sestrojte na ní bod X tak, aby délky AX a AB byly v poměru 2 : 3.'],
  ['locus-point','Daná vzdálenost od bodu','Množiny bodů','Je dáno: bod S. Sestrojte množinu všech bodů, které jsou od něj vzdálené 3 cm.'],
  ['locus-two-points','Stejná vzdálenost od dvou bodů','Množiny bodů','Je dáno: body A a B vzdálené 6 cm. Sestrojte množinu všech bodů, které jsou od obou bodů stejně vzdálené.'],
  ['locus-line','Daná vzdálenost od přímky','Množiny bodů','Je dáno: přímka p. Sestrojte množinu všech bodů, které jsou od ní vzdálené 2 cm.'],
 ];
 const sketchFor=key=>{
  const sketch={points:[['A',-.65,0,'A'],['B',.65,0,'B']],edges:[],circles:[],angles:[]};
  if(key.startsWith('angle-')){
   sketch.points=[['V',-.65,.30,'V'],['A',.50,.30,'A']];sketch.edges=[['V','A',true,false]];
   if(key==='angle-bisector'){
    sketch.points.push(['B',-.10,-.58,'B']);sketch.edges.push(['V','B',true,false]);sketch.angles.push(['A','V','B']);
   }
  }else if(['altitude','median','midline'].includes(key)){
   sketch.points=[['A',-.18,-.60,'A'],['B',-.65,.50,'B'],['C',.65,.50,'C']];
   sketch.edges=[['A','B',true,false,'c'],['B','C',true,false,'a'],['C','A',true,false,'b']];
  }else if(key==='locus-point'){
   sketch.points=[['S',0,0,'S']];
  }else if(key==='locus-line'){
   sketch.points=[['U',-.7,0,''],['V',.7,0,'']];sketch.edges=[['U','V',true,false,'p']];
  }else sketch.edges=[['A','B',true,false,'',6]];
  return sketch;
 };
 const catalogue=entries.map(([key,title,cat,prompt])=>({id:'bas-'+key,key,title,cat,prompt,positioned:true,method:'Pravítko a kružítko',sketch:sketchFor(key)}));
 function framing(){return [{points:[[-5.5,-5.5],[8,5.5]],edges:[],circles:[],arcs:[]}];}
 function build(problem,base,nextId){
  const key=problem.id.slice(4);
  if(!entries.some(([k])=>k===key))throw Error('Neznámá základní konstrukce.');
  const scene={points:base.points.slice(),objects:base.objects.slice()},steps=[];
  const id=prefix=>prefix+(nextId++);
  const step=(text,p=[],o=[])=>{scene.points.push(...p);scene.objects.push(...o);steps.push({text,patch:{p,o,r:[]}});};
  const point=({x,y},label='',dep=null)=>({id:id('p'),x,y,label,helper:!label,labelOverride:!!label,labelVisible:!!label,style:{color:'#000000',width:1.55,dash:'solid'},...(dep?{dep}:{})});
  const free=(x,y,label)=>{const a=point({x,y},label);if(label)step(label+'; bod',[a]);return a;};
  const obj=(type,label,fields,width=1.05)=>({id:id('o'),type,label,labelOverride:!!label,width,color:'#000000',dash:'solid',fill:false,...fields});
  const line=(a,b,name='',type='line',result=false,extra='')=>{
   const o=obj(type,name,{a:a.id,b:b.id},result?2:1.05),ab=a.label+b.label;
   step((type==='segment'?ab:type==='ray'?'↦'+ab:name)+'; '+(extra||(
    type==='segment'?'|'+ab+'| = '+fmt(G.dist(a,b))+' cm':
    type==='ray'?'polopřímka':name+' = ↔'+ab)),[a,b].filter(p=>p.helper&&!scene.points.includes(p)),[o]);
   return {type,a,b,key:o.id,name:name||(type==='ray'?'↦':'')+ab};
  };
  const measure=(a,b)=>'|'+a.label+b.label+'|';
  const fmt=n=>Number(n.toFixed(5)).toString().replace('.',',');
  let arcNo=0;
  const arc=(c,r,aim,reference,span=.36)=>{
   const ang=Math.atan2(aim.y-c.y,aim.x-c.x),start=ang-span;
   const helper=point(G.radial(c,r,start),'',{kind:'distance',from:c.id,length:r,angle:start});
   const name='l_'+(++arcNo),o=obj('arc',name,{center:c.id,through:helper.id,start,sweep:2*span,startFromThrough:true});
   step(name+'; ('+c.label+'; '+reference+')',[helper],[o]);
   return {type:'arc',c,r,start,sweep:2*span,key:o.id,name};
  };
  const meet=(a,b,label,predicate=()=>true,suffix='')=>{
   const hits=G.intersections(a,b),branch=hits.findIndex(predicate);
   if(branch<0||hits.filter(predicate).length!==1)throw Error('Nejednoznačný průsečík '+label);
   const p=point(hits[branch],label,{kind:'intersection',a:a.key,b:b.key,branch});
   step(label+'; '+label+' ∈ '+a.name+' ∩ '+b.name+(suffix?'; '+suffix:''),[p]);return p;
  };
  const derived=(type,base,at,name,result=false)=>{
   const d=G.sub(base.b,base.a),p=type==='perp';
   const o=obj(type,name,{base:base.key,through:at.id},result?2:1.05);
   step(name+'; '+name+(p?' ⟂ ':' ∥ ')+base.name+'; '+at.label+' ∈ '+name,[],[o]);
   return {type:'line',a:at,b:G.add(at,p?{x:-d.y,y:d.x}:d),key:o.id,name};
  };
  const crossArcs=(a,b,aim,side,ref,r)=>meet(arc(a,r,aim,ref),arc(b,r,aim,ref),side);
  function midpoint(a,b,r,axis,names,drawAxis=false){
   const ref=fmt(r)+' cm',c1={type:'circle',c:a,r},c2={type:'circle',c:b,r};
   const [u,v]=G.intersections(c1,c2);
   const p=crossArcs(a,b,u,names[0],ref,r),q=crossArcs(a,b,v,names[1],ref,r);
   const o=line(p,q,names[2],'line',drawAxis,names[2]+' ⟂ '+axis.name+'; '+(drawAxis?'osa úsečky '+axis.name:'↔'+p.label+q.label));
   const name=G.midpointLabel(a.label,b.label);
   return meet(axis,o,name,undefined,'střed úsečky '+axis.name);
  }
  function baseRay(){
   const V=free(-3,1,'V'),A=free(1,1,'A'),arm=line(V,A,'','ray');
   return {V,A,arm};
  }
  function bisector(V,p,q,arms,target){
   const d=2;
   const a=meet(arms[0],arc(V,d,p,fmt(d)+' cm'),'P');
   const b=meet(arms[1],arc(V,d,q,fmt(d)+' cm'),'Q');
   const aim=G.add(V,G.mul(G.add(G.sub(a,V),G.sub(b,V)),1.0));
   const r=G.dist(a,b),hits=G.intersections({type:'circle',c:a,r},{type:'circle',c:b,r});
   const inside=hits.sort((u,v)=>G.dist(u,aim)-G.dist(v,aim))[0];
   const x=crossArcs(a,b,inside,target,measure(a,b),r);
   line(V,x,'','ray',true,'osa úhlu '+p.label+V.label+q.label);
  }
  switch(key){
  case 'midpoint': case 'locus-two-points':{
   const a=free(-3,0,'A'),b=free(3,0,'B'),ab=line(a,b,'','segment');
   midpoint(a,b,4,ab,['U','W','o'],true);break;
  }
  case 'angle-bisector':{
   const {V,A,arm}=baseRay(),B=free(-1.5,-2.5,'B');
   bisector(V,A,B,[arm,line(V,B,'','ray')],'X');break;
  }
  case 'angle-60':case 'angle-30':{
   const {V,A,arm}=baseRay(),aim=G.radial(V,G.dist(V,A),-Math.PI/3);
   const b=crossArcs(V,A,aim,key==='angle-60'?'X':'B',measure(V,A),G.dist(V,A));
   const vb=line(V,b,'','ray',key==='angle-60','|∠AV'+b.label+'| = 60°');
   if(key==='angle-30')bisector(V,A,b,[arm,vb],'X');
   break;
  }
  case 'angle-90':{
   const V=free(-1,1,'V'),A=free(1,1,'A');
   line(V,A,'','ray');
   const p=line(V,A,'p','line',false,'p = ↔VA');
   const d=G.dist(V,A),opposite=G.sub(G.mul(V,2),A);
   const B=meet(p,arc(V,d,opposite,measure(V,A)),'B');
   const r=3,aim=G.intersections({type:'circle',c:A,r},{type:'circle',c:B,r}).find(q=>q.y<V.y);
   const X=crossArcs(A,B,aim,'X',fmt(r)+' cm',r);
   line(V,X,'','ray',true,'|∠AVX| = 90°');
   break;
  }
  case 'altitude':case 'median':case 'midline':{
   const A=free(-1,-3.3,'A'),B=free(-3,1.8,'B'),C=free(3,1.8,'C');
   const ab=line(A,B,'','segment'),bc=line(B,C,'','segment'),ac=line(A,C,'','segment');
   if(key==='altitude'){
    const p=derived('perp',bc,A,'p'),F=meet(bc,p,'A_0');line(A,F,'','segment',true,'výška na stranu a');
   }else if(key==='median'){
    const S=midpoint(B,C,4,bc,['U','W','o']);line(A,S,'','segment',true,'těžnice strany a');
   }else{
    const S=midpoint(A,B,3.4,ab,['U','W','o']),p=derived('parallel',bc,S,'p');
    // p cuts AC exactly at its midpoint, so no second bisector is necessary.
    const T=meet(p,ac,G.midpointLabel(A.label,C.label),undefined,'střed úsečky AC');
    line(S,T,'','segment',true,'střední příčka rovnoběžná se stranou a');
   }
   break;
  }
  case 'ratio':case 'extend':case 'shorten':{
   const A=free(-3,1.8,'A'),B=free(3,1.8,'B'),ab=line(A,B,'','segment');
   const u=G.radial(A,1.3,-1.05),P=free(u.x,u.y,'P_1'),arm=line(A,P,'','ray');
   const n=key==='ratio'?5:3,pts=[A,P];
   for(let i=2;i<=n;i++){
    const aim=G.add(A,G.mul(G.sub(P,A),i)),a=arc(pts.at(-1),G.dist(A,P),aim,measure(A,P));
    pts.push(meet(a,arm,'P_'+i));
   }
   const ref=key==='extend'?2:n,selected=key==='extend'?3:2;
   const p=line(pts[ref],B,'p'),q=derived('parallel',p,pts[selected],'q');
   const target=key==='extend'?line(A,B,'r','line'):ab;
   const X=meet(q,target,'X',undefined,key==='ratio'?'|AX| : |XB| = 2 : 3':key==='extend'?'|AX| : |AB| = 3 : 2':'|AX| : |AB| = 2 : 3');
   if(key!=='ratio')line(key==='extend'?B:A,X,'','segment',true,key==='extend'?'prodloužení úsečky AB':'zkrácená úsečka');
   break;
  }
  case 'locus-point':{
   const S=free(0,0,'S'),h=point({x:3,y:0},'',{kind:'distance',from:S.id,length:3,angle:0}),k=obj('circle','k',{center:S.id,through:h.id},2);
   step('k; (S; 3 cm)',[h],[k]);break;
  }
  case 'locus-line':{
   const h1=free(-3,0,''),h2=free(3,0,'');
   const p=line(h1,h2,'p','line',false,'daná přímka');
   const T=point({x:0,y:0},'T',{kind:'ratio',edge:p.key,t:.5});
   step('T; T ∈ p',[T]);
   const q=derived('perp',p,T,'q');
   for(const [dy,label,name] of [[-2,'U','r'],[2,'W','s']]){
    const a=arc(T,2,{x:0,y:dy},'2 cm'),X=meet(q,a,label);
    derived('parallel',p,X,name,true);
   }
   break;
  }
  }
  return {scene,construction:{base,steps},nextId};
 }
 return {catalogue,framing,build};
});
