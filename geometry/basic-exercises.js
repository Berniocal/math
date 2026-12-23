/* Classical constructions using the same editable objects and replay as the board. */
((root,factory)=>{
 const cjs=typeof module==='object'&&module.exports;
 const api=factory(cjs?require('./core.js'):root.Geometry,cjs?require('./advanced.js'):root.GeometryAdvanced,cjs?require('./basic-loci.js'):root.GeometryBasicLoci,cjs?require('./basic-triangle-circles.js'):root.GeometryBasicTriangleCircles,cjs?require('./locus-combinations.js'):root.GeometryLocusCombinations,cjs?require('./locus-challenges.js'):root.GeometryLocusChallenges,cjs?require('./circle-exercises.js'):root.GeometryCircleExercises,cjs?require('./axis-symmetry-exercises.js'):root.GeometryAxisSymmetryExercises,cjs?require('./central-symmetry-exercises.js'):root.GeometryCentralSymmetryExercises,cjs?require('./translation-exercises.js'):root.GeometryTranslationExercises,cjs?require('./rotation-exercises.js'):root.GeometryRotationExercises,cjs?require('./homothety-exercises.js'):root.GeometryHomothetyExercises);
 if(typeof module==='object'&&module.exports)module.exports=api;else root.GeometryBasicExercises=api;
})(globalThis,(G,Native,Loci,Circles,Combinations,Challenges,CircleChapter,AxisChapter,CentralChapter,TranslationChapter,RotationChapter,HomothetyChapter)=>{
 'use strict';
 const entries=[
  ['midpoint','Osa a střed úsečky','Osy','Sestrojte osu úsečky AB dlouhé 6 cm a označte její střed.'],
  ['angle-bisector','Osa úhlu','Osy','Je dána polopřímka VA. Úhloměrem narýsujte ostrý úhel AVB o velikosti 68°. Potom pravítkem a kružítkem sestrojte jeho osu.'],
  ['angle-60','Úhel 60° bez úhloměru','Úhly','Je dána polopřímka VA. Pravítkem a kružítkem sestrojte úhel AVB o velikosti 60°.'],
  ['angle-30','Úhel 30° bez úhloměru','Úhly','Je dána polopřímka VA. Pravítkem a kružítkem sestrojte úhel AVB o velikosti 30°.'],
  ['angle-90','Úhel 90° bez úhloměru','Úhly','Je dána polopřímka VA. Pravítkem a kružítkem sestrojte úhel AVB o velikosti 90°.'],
  ['angle-45','Úhel 45° bez úhloměru','Úhly','Je dána polopřímka VA. Pravítkem a kružítkem sestrojte úhel AVB o velikosti 45°.'],
  ['angle-120','Úhel 120° bez úhloměru','Úhly','Je dána polopřímka VA. Pravítkem a kružítkem sestrojte úhel AVB o velikosti 120°.'],
  ['angle-135','Úhel 135° bez úhloměru','Úhly','Je dána polopřímka VA. Pravítkem a kružítkem sestrojte úhel AVB o velikosti 135°.'],
  ['angle-150','Úhel 150° bez úhloměru','Úhly','Je dána polopřímka VA. Pravítkem a kružítkem sestrojte úhel AVB o velikosti 150°.'],
  ['altitude','Výšky a ortocentrum trojúhelníku','Trojúhelník','Je dán trojúhelník ABC se stranou BC dlouhou 6 cm. Sestrojte výšky na strany <i>a</i> a <i>b</i>, vyznačte jejich paty a označte ortocentrum.'],
  ['median','Těžnice a těžiště trojúhelníku','Trojúhelník','Je dán trojúhelník ABC se stranou BC dlouhou 6 cm. Sestrojte těžnice stran <i>a</i> a <i>b</i> a označte těžiště.'],
  ['midline','Střední příčky trojúhelníku','Trojúhelník','Je dán trojúhelník ABC se stranou BC dlouhou 6 cm. Sestrojte všechny tři střední příčky.'],
  ...Circles.entries,
  ['ratio','Dělení úsečky v daném poměru','Poměry','Na úsečce AB dlouhé 6 cm sestrojte bod X tak, aby délky AX a XB byly v poměru 2 : 3.'],
  ['extend','Prodloužení úsečky v daném poměru','Poměry','Prodlužte úsečku AB dlouhou 6 cm za bod B tak, aby nová délka AX byla k původní délce AB v poměru 3 : 2.'],
  ['shorten','Zkrácení úsečky v daném poměru','Poměry','Na úsečce AB dlouhé 6 cm sestrojte bod X tak, aby délky AX a AB byly v poměru 2 : 3.'],
  ['locus-point','Daná vzdálenost od bodu','Množiny bodů dané vlastnosti · Vzdálenost','Sestrojte množinu všech bodů vzdálených 3 cm od bodu S.'],
  ['locus-two-points','Stejná vzdálenost od dvou bodů','Množiny bodů dané vlastnosti · Stejná vzdálenost','Jsou dány body A a B vzdálené 6 cm. Sestrojte množinu všech středů kružnic, které procházejí body A a B.'],
  ['locus-line','Daná vzdálenost od přímky','Množiny bodů dané vlastnosti · Vzdálenost','Sestrojte množinu všech bodů vzdálených 2 cm od přímky <i>p</i>.'],
  ...Loci.entries,
  ...Combinations.entries,
  ...Challenges.entries,
 ];
 const triangle={A:{x:-1,y:-3.3},B:{x:-3,y:1.8},C:{x:3,y:1.8}};
 const middle=(a,b)=>G.mul(G.add(a,b),.5);
 const ratioSets={
  ratio:[[2,3],[1,2],[3,2],[3,4],[4,3],[2,5]],
  extend:[[3,2],[4,3],[5,4],[5,3],[7,5],[7,4]],
  shorten:[[2,3],[1,2],[3,4],[3,5],[4,5],[5,7]],
 };
 const measureSets={'angle-bisector':Array.from({length:41},(_,i)=>40+i),midpoint:[4,5,6,7,8]};
 const defaults={'angle-bisector':68,midpoint:6};
 const sketchFor=(key,values=ratioSets[key]?.[0],value=defaults[key],coords=triangle)=>{
  if(Challenges.specs[key])return Challenges.sketchFor(key);
  if(Combinations.cases[key])return Combinations.sketchFor(key);
  if(Circles.entries.some(r=>r[0]===key))return Circles.sketchFor(key,coords===triangle?undefined:coords);
  if(Loci.entries.some(r=>r[0]===key))return Loci.sketchFor(key);
  const sketch={points:[],edges:[],circles:[],angles:[]};
  const point=(key,x,y,label=key,given=false)=>sketch.points.push([key,x,y,label,given]);
  const edge=(a,b,given=false,label='',length=null,dash='solid',kind='segment')=>sketch.edges.push([a,b,given,false,label,length,dash,false,kind]);
  if(key.startsWith('angle-')){
   const V={x:0,y:.30},x=.74,phi=key==='angle-bisector'?value*Math.PI/180:-Number(key.slice(6))*Math.PI/180;
   point('V',V.x,V.y,'V',true);point('A',V.x+x,V.y,'A',true);edge('V','A',true);
   if(key==='angle-bisector'){
    const B=G.radial(V,x,-phi);point('B',B.x,B.y,'B',true);edge('V','B',true);
    sketch.angles.push(['A','V','B',value]);const X=G.radial(V,x,-phi/2);
    point('X',X.x,X.y);edge('V','X',false,'o',null,'dashdot');
   }else{
    const B=G.radial(V,x,phi);point('B',B.x,B.y);edge('V','B');
    // The target angle is prescribed in the problem; the ray that realizes it is not.
    sketch.angles.push(['A','V','B',Number(key.slice(6))]);
   }
  }else if(['altitude','median','midline'].includes(key)){
   const {A,B,C}=coords,put=(key,p,label=key,given=false)=>point(key,p.x/5,p.y/5,label,given);
   put('A',A,'A',true);put('B',B,'B',true);put('C',C,'C',true);
   edge('A','B',true,'c');edge('B','C',true,'a',6);edge('C','A',true,'b');
   const Sa=middle(B,C),Sb=middle(A,C),Sc=middle(A,B);
   if(key==='altitude'){
    const F=G.project(A,B,C),J=G.project(B,A,C),rightAtB=coords!==triangle&&G.near(F,B,1e-8);
    if(rightAtB){
     sketch.points.find(p=>p[0]==='B')[3]='B = A_0 = H';
     sketch.edges.find(e=>e[0]==='A'&&e[1]==='B')[4]='v_a';
    }else{put('fa',F,'A_0');edge('A','fa',false,'v_a');}
    put('fb',J,'B_0');edge('B','fb',false,'v_b');
    sketch.angles.push(['A',rightAtB?'B':'fa','C',null,false],['B','fb','C',null,false]);
    if(!rightAtB){const [H]=G.intersections({type:'line',a:A,b:F},{type:'line',a:B,b:J});put('H',H);}
    if(coords!==triangle){
     for(const [id,X,Y,Z] of [['fa','B','C',F],['fb','A','C',J]]){const t=G.project(Z,coords[X],coords[Y]).t;if(t< -1e-8||t>1+1e-8)edge(id,t<0?X:Y);}
    }
   }else if(key==='median'){
    put('sa',Sa,G.midpointLabel('B','C'));put('sb',Sb,G.midpointLabel('A','C'));
    edge('A','sa',false,'t_a');edge('B','sb',false,'t_b');
    put('T',G.mul(G.add(G.add(A,B),C),1/3));
   }else{
    put('sa',Sa,G.midpointLabel('B','C'));put('sb',Sb,G.midpointLabel('A','C'));put('sc',Sc,G.midpointLabel('A','B'));
    edge('sa','sb');edge('sb','sc');edge('sc','sa');
   }
  }else if(key==='locus-point'){
   point('S',0,0,'S',true);point('T',.52,0,'');edge('S','T',true,'r',3);
   sketch.circles.push(['S','T',false,'k']);
  }else if(key==='locus-line'){
   for(const [name,y,isGiven] of [['p',0,true],['r',-.44,false],['s',.44,false]]){
    point(name+'L',-.7,y,'');point(name+'R',.7,y,'');edge(name+'L',name+'R',isGiven,name,null,'solid','line');
   }
   point('T',.36,0,'');point('U',.36,-.44,'');
   edge('T','U',true,'',2);sketch.angles.push(['U','T','pL',null,false]);
  }else{
   const a=-.72,b=key==='extend'?.30:.65;
   point('A',a,0,'A',true);point('B',b,0,'B',true);
   if(key==='midpoint'||key==='locus-two-points'){
    if(key==='midpoint')edge('A','B',true,'',value);
    // For the locus only A and B are given, not the joining segment.
    const m=(a+b)/2;point('M',m,0,key==='midpoint'?G.midpointLabel('A','B'):'');
    point('L',m,-.60,'');point('R',m,.60,'');edge('L','R',false,'o',null,'dashdot','line');
   }else{
    edge('A','B',true,'',6);
    const [num,den]=values;const fraction=key==='ratio'?num/(num+den):num/den,X=a+(b-a)*fraction;
    point('X',X,0);
    if(key==='extend')edge('B','X');
    if(key==='shorten'){
     point('D',a,.24,'');point('E',X,.24,'');edge('D','E',false,'AX');
     edge('A','D',false,'',null,'dashed');edge('X','E',false,'',null,'dashed');
    }
   }
  }
  if(coords!==triangle){const bound=Math.max(1,...sketch.points.flatMap(p=>[Math.abs(p[1]),Math.abs(p[2])]));if(bound>1)sketch.points=sketch.points.map(([k,x,y,...rest])=>[k,x/bound,y/bound,...rest]);}
  return sketch;
 };
 const catalogue=entries.map(([key,title,cat,prompt])=>{
  return {id:'bas-'+key,key,title,cat,prompt,...(Challenges.specs[key]?Challenges.classify():Combinations.classify(key)),
   positioned:true,method:['angle-bisector','locus-two-line-distances','locus-challenge-corner'].includes(key)?'Úhloměr, pravítko a kružítko':'Pravítko a kružítko',sketch:sketchFor(key)};
 });
 function variant(key,num,den){
  const base=catalogue.find(x=>x.key===key),ratio=num+' : '+den;
  if(!base||!ratioSets[key]?.some(x=>x[0]===num&&x[1]===den))return null;
  const question=key==='ratio'?'Na úsečce AB dlouhé 6 cm sestrojte bod X tak, aby délky AX a XB byly v poměru '+ratio+'.':
   key==='extend'?'Prodlužte úsečku AB dlouhou 6 cm za bod B tak, aby nová délka AX byla k původní délce AB v poměru '+ratio+'.':
   'Na úsečce AB dlouhé 6 cm sestrojte bod X tak, aby délky AX a AB byly v poměru '+ratio+'.';
  return {...base,id:'bas-'+key+'-'+num+'-'+den,
   prompt:question,ratio:[num,den],sketch:sketchFor(key,[num,den])};
 }
 function measureVariant(key,value){
  const base=catalogue.find(x=>x.key===key);
  if(!base||!measureSets[key]?.includes(value))return null;
  const prompt=key==='midpoint'?'Sestrojte osu úsečky AB dlouhé '+value+' cm a označte její střed.':
   'Je dána polopřímka VA. Úhloměrem narýsujte ostrý úhel AVB o velikosti '+value+'°. Potom pravítkem a kružítkem sestrojte jeho osu.';
  return {...base,id:'bas-'+key+'-'+value,value,prompt,sketch:sketchFor(key,undefined,value)};
 }
 const nativeChapter=id=>id.startsWith('circ-')?CircleChapter:id.startsWith('axis-')?AxisChapter:id.startsWith('cen-')?CentralChapter:id.startsWith('pos-')?TranslationChapter:id.startsWith('rot-')?RotationChapter:id.startsWith('hom-')?HomothetyChapter:null;
 function find(id){
  const chapter=nativeChapter(id);if(chapter)return chapter.catalogue.find(x=>x.id===id)||chapter.legacy?.find(x=>x.id===id)||null;
  const measured=/^bas-(angle-bisector|midpoint)-(\d+)$/.exec(id);
  if(measured)return measureVariant(measured[1],Number(measured[2]));
  const m=/^bas-(ratio|extend|shorten)-(\d+)-(\d+)$/.exec(id);
  return m?variant(m[1],Number(m[2]),Number(m[3])):catalogue.find(x=>x.id===id)||null;
 }
 function vary(previous={},random=Math.random){
  return catalogue.map(x=>{
   if(measureSets[x.key]){
    const pool=measureSets[x.key].filter(v=>'bas-'+x.key+'-'+v!==previous[x.key]);
    return measureVariant(x.key,pool[Math.min(pool.length-1,Math.floor(Math.max(0,random())*pool.length))]);
   }
   if(!ratioSets[x.key])return x;
   const pool=ratioSets[x.key].filter(([a,b])=>'bas-'+x.key+'-'+a+'-'+b!==previous[x.key]);
   const [a,b]=pool[Math.min(pool.length-1,Math.floor(Math.max(0,random())*pool.length))];
   return variant(x.key,a,b);
  });
 }
 function framing(p){
  if(p?.id&&nativeChapter(p.id)||p?.triangleCoords)return circleFraming(p);
  const bounds=Circles.framing(p?.key)|| (Challenges.specs[p?.key]?Challenges.bounds:Combinations.cases[p?.key]?Combinations.framing(p.key):p?.ratio?[[-6,-9],[9,5.5]]:Loci.entries.some(r=>r[0]===p?.key)?[[-8,-8],[8,8]]:p?.key?.startsWith('angle-')?[[-8,-7],[6,4]]:[[-6,-6],[8,5.5]]);
  return [{points:bounds,edges:[],circles:[],arcs:[]}];
 }
 function build(problem,base,nextId){
  const chosen=find(problem.sourceId||problem.id);
  if(!chosen)throw Error('Neznámá základní konstrukce.');
  const key=chosen.key,values=chosen.ratio||ratioSets[key]?.[0],value=chosen.value??defaults[key];
  const scene={points:base.points.slice(),objects:base.objects.slice()},steps=[];
  const id=prefix=>prefix+(nextId++);
  const step=(text,p=[],o=[])=>{scene.points.push(...p);scene.objects.push(...o);steps.push({text,patch:{p,o,r:[]}});};
  // One symbolic transformation, many chronological physical construction operations.
  const group=(text,fn)=>{const first=steps.length,before=Native.scene(scene),result=fn();
   const microsteps=steps.splice(first);if(!microsteps.length)return result;
   const patch=Native.diff(before,scene);
   const phases=microsteps.flatMap(s=>s.microsteps||[[s.patch.p.map(p=>p.id),s.patch.o.map(o=>o.id)]]).filter(([p,o])=>p.length||o.length);
   if(patch.r.length)throw Error('Zobrazení nesmí odstraňovat prvky.');
   const microtexts=microsteps.flatMap(s=>s.microtexts||[s.text]).filter(Boolean);
   const entry={text,patch,microsteps:phases,microtexts};Native.microPatches(entry);steps.push(entry);return result;};
  // Mark a full physical construction without changing the source-level steps;
  // the worksheet groups these after extracting its explicitly given objects.
  const describeGroup=(text,fn)=>{const first=steps.length,result=fn(),count=steps.length-first;
   if(count)steps.at(-1).transformGroup={text,count};return result;};
  const point=({x,y},label='',dep=null)=>({id:id('p'),x,y,label,helper:!label,labelOverride:!!label,labelVisible:!!label,style:{color:'#000000',width:1.55,dash:'solid'},...(dep?{dep}:{})});
  const free=(x,y,label)=>{const a=point({x,y},label);if(label)step(label,[a]);return a;};
  const obj=(type,label,fields,width=1.05)=>({id:id('o'),type,label,labelOverride:!!label,width,color:'#000000',dash:'solid',fill:false,...fields});
  const line=(a,b,name='',type='line',result=false,extra='',dash='solid',visual={})=>{
   const o=obj(type,name,{a:a.id,b:b.id,dash,...visual},result?2:1.05),ab=a.label+b.label;
   const title=type==='segment'?ab:type==='ray'?'↦'+ab:name;
   const description=extra===null?'':extra||(
    type==='segment'?'|'+ab+'| = '+fmt(G.dist(a,b))+' cm':
    type==='ray'?'':name+' = ↔'+ab);
   step(title+(description?'; '+description:''),[a,b].filter(p=>!scene.points.includes(p)),[o]);
   return {type,a,b,key:o.id,name:name||(type==='ray'?'↦':'')+ab};
  };
  const givenSegment=(a,b,names=['A','B'],known=true)=>line(point(a,names[0]),point(b,names[1]),'','segment',false,known?'':null);
  const givenTriangle=(coords,known='BC')=>{
   const ab=givenSegment(coords.A,coords.B,['A','B'],false),{a:A,b:B}=ab,C=free(coords.C.x,coords.C.y,'C');
   const bc=line(B,C,'','segment',false,known==='BC'?'|BC| = '+fmt(G.dist(B,C))+' cm':null),ac=line(A,C,'','segment',false,known==='AC'?'|AC| = '+fmt(G.dist(A,C))+' cm':null);
   return {A,B,C,ab,bc,ac};
  };
  const angle=(a,v,b,known=null,result=false,measured=false)=>{
   const u=G.sub(a,v),w=G.sub(b,v),turn=Math.atan2(G.cross(u,w),G.dot(u,w)),name='∡'+a.label+v.label+b.label;
   const o=Native.angleObject(v.id,a.id,b.id,turn,{...obj('angle','',{reuseWorksheetArm:true,...(known!==null&&!measured?{compassConstructed:true}:{})},result?2:1.05)});
   const text=measured?'↦'+v.label+b.label+'; '+name:name+(known===null?'':'; |'+name+'| = '+known+'°');
   step(text,[b].filter(p=>!scene.points.includes(p)),[o]);
   return {type:'ray',a:v,b,key:o.id,name:'↦'+v.label+b.label};
  };
  // One given angle = one symbolic step. Its native preview draws the initial
  // ray, places a protractor tick, then draws the second ray.
  function givenAngle(A,V,degrees,role={circleSketchRole:'given'},radius=2.65){
   const turn=degrees*Math.PI/180,heading=Math.atan2(A.y-V.y,A.x-V.x)+turn;
   const B={...point(G.radial(V,radius,heading),'B',{kind:'angle',vertex:V.id,arm:A.id,angle:turn,radius}),...role};
   const name='∡'+A.label+V.label+B.label,display=Math.abs(degrees);
   const o=Native.angleObject(V.id,A.id,B.id,turn,{...obj('angle','',{...role,circleSketchAngleValue:display},1.5)});
   step(name+'; |'+name+'| = '+display+'°',[A,V,B].filter(p=>!scene.points.includes(p)),[o]);
   return B;
  }
  function measuredArm(A,V,degrees){
   const radians=-degrees*Math.PI/180,heading=Math.atan2(A.y-V.y,A.x-V.x)+radians;
   const radius=G.dist(V,A),B=point(G.radial(V,radius,heading),'B',{kind:'angle',vertex:V.id,arm:A.id,angle:radians,radius});
   const helper=point(G.radial(V,radius,heading),'',{kind:'angle',vertex:V.id,arm:A.id,angle:radians,radius});
   helper.protractorGuide={vertex:V.id,arm:A.id,angle:radians,untilPoint:B.id};
   step('|∡'+A.label+V.label+'B| = '+degrees+'°',[helper]);
   return {B,vb:angle(A,V,B,degrees,false,true)};
  }
  // A given numerical direction, measured from an already drawn arm. The
  // temporary graduation mark is a distinct step; the endpoint and straight
  // stroke only appear afterwards. Degrees are signed in screen coordinates.
  function measuredStraight(A,V,degrees,label,radius=G.dist(V,A),options={}){
   const {name='',type='ray',role={},text='|∡'+A.label+V.label+label+'| = '+Math.abs(degrees)+'°'}=options;
   const turn=degrees*Math.PI/180,heading=Math.atan2(A.y-V.y,A.x-V.x)+turn;
   const at=G.radial(V,radius,heading),dep={kind:'angle',vertex:V.id,arm:A.id,angle:turn,radius};
   const end={...point(at,label,dep),...role},helper=point(at,'',dep);
   helper.protractorGuide={vertex:V.id,arm:A.id,angle:turn,untilPoint:end.id};
   step(text,[helper]);
   const edge=line(V,end,name,type,false,null,'solid',role);
   return {end,edge};
  }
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
  const meet=(a,b,label,predicate=()=>true,suffix='',visual={})=>{
   const hits=G.intersections(a,b),branch=hits.findIndex(predicate);
   if(branch<0||hits.filter(predicate).length!==1)throw Error('Nejednoznačný průsečík '+label);
   const p={...point(hits[branch],label,{kind:'intersection',a:a.key,b:b.key,branch}),...visual};
   step(label+'; '+label+' ∈ '+a.name+' ∩ '+b.name+(suffix?'; '+suffix:''),[p]);return p;
  };
  const derived=(type,base,at,name,result=false,visual={},suffix='')=>{
   const d=G.sub(base.b,base.a),p=type==='perp';
   const o=obj(type,name,{base:base.key,through:at.id,...visual},result?2:1.05);
   step(name+'; '+name+(p?' ⟂ ':' ∥ ')+base.name+'; '+at.label+' ∈ '+name+(suffix?'; '+suffix:''),[],[o]);
   return {type:'line',a:at,b:G.add(at,p?{x:-d.y,y:d.x}:d),key:o.id,name};
  };
  const crossArcs=(a,b,aim,side,ref,r)=>meet(arc(a,r,aim,ref),arc(b,r,aim,ref),side);
  function midpoint(a,b,r,axis,names,drawAxis=false){
   const ref=fmt(r)+' cm',c1={type:'circle',c:a,r},c2={type:'circle',c:b,r};
   const [u,v]=G.intersections(c1,c2).sort((p,q)=>p.y-q.y||p.x-q.x);
   // Draw both strokes from one endpoint without switching the compass center
   // back and forth. Only mark the two crossings once all four arcs are drawn.
   const upperA=arc(a,r,u,ref),lowerA=arc(a,r,v,ref),upperB=arc(b,r,u,ref),lowerB=arc(b,r,v,ref);
   const p=meet(upperA,upperB,names[0]),q=meet(lowerA,lowerB,names[1]);
   const o=line(p,q,names[2],'line',drawAxis,names[2]+' ⟂ '+axis.name+'; '+names[2]+' = ↔'+p.label+q.label,'dashdot',{compassAxis:true});
   const name=G.midpointLabel(a.label,b.label);
   return meet(axis,o,name,undefined,'střed úsečky '+axis.name,
    {rulerTick:true,rulerGuide:{edge:axis.key,through:[p.id,q.id]}});
  }
  function oneSidedArcs(a,b,outside){
   const r=G.dist(a,b)*.62,ref=fmt(r)+' cm',d=G.sub(b,a);
   const hits=G.intersections({type:'circle',c:a,r},{type:'circle',c:b,r});
   const side=outside&&G.cross(d,G.sub(outside,a));
   const aim=side?hits.find(p=>G.cross(d,G.sub(p,a))*side<0):hits.sort((p,q)=>p.y-q.y||p.x-q.x)[0];
   return [arc(a,r,aim,ref,.31),arc(b,r,aim,ref,.31)];
  }
  function markedMidpoint(a,b,base,opposite){
   const m=middle(a,b),[left,right]=oneSidedArcs(a,b,opposite);
   const name=G.midpointLabel(a.label,b.label);
   const p={...point(m,name,{kind:'ratio',edge:base.key,t:.5}),rulerTick:true,rulerGuide:{edge:base.key,arcs:[left.key,right.key]}};
   step(name+'; '+name+' – střed strany '+base.name,[p]);
   return p;
  }
  function oneSidedAxis(base,pointName,axisName,opposite,markMidpoint=false,result=false){
   const {a,b}=base,[left,right]=oneSidedArcs(a,b,opposite),crossing=meet(left,right,pointName);
   const axis=derived('perp',base,crossing,axisName,result,{dash:'dashdot',setSquareBisector:true});
   const mid=markMidpoint?meet(base,axis,G.midpointLabel(a.label,b.label)):null;
   return {axis,mid,crossing};
  }
  function namedSegment(a,b,name){
   const o=obj('segment',name,{a:a.id,b:b.id},2);
   step(name+'; '+a.label+b.label,[],[o]);
   return {type:'segment',a,b,key:o.id,name};
  }
  function baseArm(bothDirections=false){
   const V=point({x:-3,y:1},'V'),A=point({x:1,y:1},'A');
   const ray=line(V,A,'','ray');
   return {V,A,arm:bothDirections?line(V,A,'p'):ray};
  }
  function bisectorCrossing(V,a,b,label){
   const aim=G.add(V,G.add(G.sub(a,V),G.sub(b,V)));
   const r=G.dist(a,b),hits=G.intersections({type:'circle',c:a,r},{type:'circle',c:b,r});
   const inside=hits.sort((u,v)=>G.dist(u,aim)-G.dist(v,aim))[0];
   return crossArcs(a,b,inside,label,measure(a,b),r);
  }
  function bisector(V,p,q,arms,target){
   const d=2,u=G.sub(p,V),v=G.sub(q,V),half=Math.abs(Math.atan2(G.cross(u,v),G.dot(u,v)))/2;
   const heading=G.add(G.mul(u,1/G.len(u)),G.mul(v,1/G.len(v)));
   const first=arc(V,d,G.add(V,heading),fmt(d)+' cm',half+.15);
   const a=meet(arms[0],first,'P'),b=meet(arms[1],first,'Q');
   const x=bisectorCrossing(V,a,b,target);
   return line(V,x,'','ray',true,'|∡'+p.label+V.label+x.label+'| = |∡'+x.label+V.label+q.label+'|','dashdot');
  }
  function oppositeFrom(V,A,p,l,label='Z'){
   return meet(p,l,label,q=>G.dot(G.sub(q,V),G.sub(A,V))<0);
  }
  function perpendicularFrom(V,A,p,result=false){
   const d=G.dist(V,A),ref=measure(V,A);
   // One compass stroke centered at V supplies Z and, for the two bisectors,
   // the point at the same distance on the new perpendicular.
   const l=arc(V,d,G.radial(V,d,result?-Math.PI:-3*Math.PI/4),ref,result?.34:.95);
   const Z=oppositeFrom(V,A,p,l),r=d*1.5;
   const aim=G.intersections({type:'circle',c:A,r},{type:'circle',c:Z,r}).find(q=>q.y<V.y);
   const X=crossArcs(A,Z,aim,result?'B':'D',fmt(r)+' cm',r);
   if(result){angle(A,V,X,90,true);return;}
   const name='↦'+V.label+X.label;
   const ray=line(V,X,'','ray',false,name+' ⟂ '+p.name);
   return {M:meet(ray,l,'M'),Z};
  }
  function angle120From(V,A){
   const r=G.dist(V,A),ref=measure(V,A),at=degrees=>G.radial(V,r,-degrees*Math.PI/180);
   // One arc contains both points at 60° and 120°.
   const l=arc(V,r,at(90),ref,.73);
   const M=meet(l,arc(A,r,at(60),ref),'M');
   const B=meet(l,arc(M,r,at(120),ref),'B');
   angle(A,V,B,120,true);
  }
  function angle150From(V,A,p){
   const r=G.dist(V,A),ref=measure(V,A),at=degrees=>G.radial(V,r,-degrees*Math.PI/180);
   // Construct 30° from the opposite direction rather than first constructing 120° from A.
   // Z and the equilateral-triangle vertex use the same arc centered at V.
   const l=arc(V,r,at(150),ref,.75);
   const Z=oppositeFrom(V,A,p,l);
   const N=meet(l,arc(Z,r,at(120),ref),'N');
   angle(A,V,bisectorCrossing(V,N,Z,'B'),150,true);
  }
  const native=nativeChapter(chosen.id);
  const extension=native?native:Challenges.specs[key]?Challenges:Combinations.cases[key]?Combinations:Circles.entries.some(row=>row[0]===key)?Circles:Loci.entries.some(row=>row[0]===key)?Loci:null;
  if(extension){
   const given=native?.seed?.(key,{point,obj})||null;
   if(given){scene.points.push(...given.points);scene.objects.push(...given.objects);}
   const start=given?{...base,points:scene.points.slice(),objects:scene.objects.slice()}:base;
   extension.build(key,{G,scene,step,group,describeGroup,point,free,obj,line,angle,measure,fmt,arc,meet,derived,midpoint,oneSidedAxis,markedMidpoint,namedSegment,givenSegment,givenTriangle,measuredArm,measuredStraight,givenAngle,givenAngleDegrees:problem.givenAngle??60,rotationDegrees:problem.rotationDegrees,riverPoints:problem.riverPoints,polygonPoints:problem.polygonPoints,triangleCoords:problem.triangleCoords});
   return {scene,construction:{base:start,steps},nextId};
  }
  switch(key){
  case 'midpoint': case 'locus-two-points':{
   const len=key==='midpoint'?value:6,ab=givenSegment({x:-len/2,y:0},{x:len/2,y:0});
   if(key==='midpoint')midpoint(ab.a,ab.b,len/2+1,ab,['U','W','o'],true);
   else oneSidedAxis(ab,'U','o',null,true,true);
   break;
  }
  case 'angle-bisector':{
   const {V,A,arm}=baseArm(),{B,vb}=measuredArm(A,V,value);
   bisector(V,A,B,[arm,vb],'X');break;
  }
  case 'angle-60':case 'angle-30':{
   const {V,A}=baseArm(),aim=G.radial(V,G.dist(V,A),-Math.PI/3);
   const b=crossArcs(V,A,aim,key==='angle-60'?'B':'C',measure(V,A),G.dist(V,A));
   angle(A,V,key==='angle-60'?b:bisectorCrossing(V,A,b,'B'),key==='angle-60'?60:30,true);
   break;
  }
  case 'angle-90':case 'angle-45':case 'angle-135':{
   const {V,A,arm}=baseArm(true);
   const perp=perpendicularFrom(V,A,arm,key==='angle-90');
   if(perp){
    const toward=key==='angle-45'?A:perp.Z;
    angle(A,V,bisectorCrossing(V,perp.M,toward,'B'),key==='angle-45'?45:135,true);
   }
   break;
  }
  case 'angle-120':case 'angle-150':{
   const {V,A,arm}=baseArm(key==='angle-150');
   if(key==='angle-120')angle120From(V,A);else angle150From(V,A,arm);
   break;
  }
  case 'altitude':case 'median':case 'midline':{
   const {A,B,C,ab,bc,ac}=givenTriangle(problem.triangleCoords||triangle);
   if(key==='altitude'){
    const support=(edge,X)=>{const t=G.project(X,edge.a,edge.b).t;return problem.triangleCoords&&(t< -1e-8||t>1+1e-8)?line(edge.a,edge.b,edge===bc?'r_1':'r_2','line',false,null):edge;};
    if(problem.triangleCoords&&G.near(G.project(A,B,C),B,1e-8)){
     // AB already is the altitude v_a at the right angle B. Do not redraw
     // the same segment or create two coincident points for its foot and H.
     const alias=(p,n,answer=false)=>({...p,aliases:[...(p.aliases||[]),n],...(answer?{locusAnswer:true}:{})});
     const update=(text,p,o=[])=>{
      for(const q of p)scene.points[scene.points.findIndex(x=>x.id===q.id)]=q;
      for(const q of o)scene.objects[scene.objects.findIndex(x=>x.id===q.id)]=q;
      steps.push({text,patch:{p,o,r:[]}});
     };
     const b0=alias(B,'A_0'),height={...scene.objects.find(o=>o.id===ab.key),label:'v_a',labelOverride:true};
     update('v_a; v_a = AB; A_0 = B',[b0],[height]);
     const q=derived('perp',ac,B,'q'),J=meet(ac,q,'B_0');namedSegment(B,J,'v_b');
     update('H; H = B',[alias(b0,'H',true)]);
    }else{
     const a=support(bc,A),p=derived('perp',a,A,'p'),F=meet(a,p,'A_0'),va=namedSegment(A,F,'v_a');
     const b=support(ac,B),q=derived('perp',b,B,'q'),J=meet(b,q,'B_0'),vb=namedSegment(B,J,'v_b');
     if(problem.triangleCoords)meet(p,q,'H');else meet(va,vb,'H');
    }
   }else if(key==='median'){
    const Sa=markedMidpoint(B,C,bc,A),ta=namedSegment(A,Sa,'t_a');
    const Sb=markedMidpoint(A,C,ac,B),tb=namedSegment(B,Sb,'t_b');
    meet(ta,tb,'T');
   }else{
    const Sa=markedMidpoint(B,C,bc,A),Sb=markedMidpoint(A,C,ac,B),Sc=markedMidpoint(A,B,ab,C);
    line(Sa,Sb,'','segment',true,Sa.label+Sb.label+' ∥ AB');
    line(Sb,Sc,'','segment',true,Sb.label+Sc.label+' ∥ BC');
    line(Sc,Sa,'','segment',true,Sc.label+Sa.label+' ∥ AC');
   }
   break;
  }
  case 'ratio':case 'extend':case 'shorten':{
   const ab=givenSegment({x:-3,y:1.8},{x:3,y:1.8}),{a:A,b:B}=ab;
   const u=G.radial(A,1.3,-1.05),P=point(u,'P_1'),arm=line(A,P,'','ray');
   const [m,n]=values,span=key==='ratio'?m+n:Math.max(m,n),pts=[A,P];
   for(let i=2;i<=span;i++){
    const aim=G.add(A,G.mul(G.sub(P,A),i)),a=arc(pts.at(-1),G.dist(A,P),aim,measure(A,P));
    pts.push(meet(a,arm,'P_'+i));
   }
   const ref=key==='ratio'?m+n:n,selected=m;
   const p=line(pts[ref],B,'p'),q=derived('parallel',p,pts[selected],'q');
   const target=key==='extend'?line(A,B,'r','line'):ab;
   const X=meet(q,target,'X',undefined,(key==='ratio'?'|AX| : |XB| = ':'|AX| : |AB| = ')+m+' : '+n);
   if(key!=='ratio'){
    const a=key==='extend'?B:A,result=obj('segment','',{a:a.id,b:X.id},2);
    scene.objects.push(result);steps.at(-1).patch.o.push(result);
   }
   break;
  }
  case 'locus-point':{
   const S=free(0,0,'S'),h=point({x:3,y:0},'',{kind:'distance',from:S.id,length:3,angle:0}),k=obj('circle','k',{center:S.id,through:h.id},2);
   step('k; (S; 3 cm)',[h],[k]);break;
  }
  case 'locus-line':{
   const h1=free(-3,0,''),h2=free(3,0,'');
   const p=line(h1,h2,'p','line',false,null);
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

 const circleRows=new Map();
 function circleData(p){
  const cacheKey=p.id+'|'+(p.givenAngle??60)+'|'+(p.rotationDegrees??35)+'|'+(p.riverPoints?.join(',')||'')+'|'+JSON.stringify(p.polygonPoints||p.triangleCoords||null);
  if(circleRows.has(cacheKey))return circleRows.get(cacheKey);
  const {scene}=build(p,{points:[],objects:[]},1),{points,objects}=scene;
  const symmetry=/^(axis|cen|pos|rot|hom)-/.test(p.id);
  const byId=new Map(points.map(q=>[q.id,q])),byObject=new Map(objects.map(o=>[o.id,o]));
  const sketch={points:[],edges:[],circles:[],arcs:[],angles:[]},mapped=new Set();
  const addP=(q,label=q.label,given=q.circleSketchRole==='given')=>{
   if(!mapped.has(q.id)){mapped.add(q.id);sketch.points.push([q.id,q.x/12,q.y/12,label,given]);}
   return q.id;
  };
  const sketchEdge=(a,b,given,name='',length=null,dash='solid',oriented=false,kind='segment')=>sketch.edges.push([addP(a),addP(b),given,false,name,length,dash,oriented,kind]);
  for(const q of points.filter(q=>q.circleSketchRole))addP(q);
  const curves=new Map();
  function curve(o){
   if(curves.has(o.id))return curves.get(o.id);
   let c;
   if(o.type==='circle'||o.type==='arc'){
    const m=byId.get(o.center),r=G.dist(m,byId.get(o.through));
    c={type:o.type,c:m,r,start:o.start??0,sweep:o.sweep??G.TAU};
   }else if(o.a&&o.b)c={a:byId.get(o.a),b:byId.get(o.b)};
   else if(o.base){
    const base=curve(byObject.get(o.base)),v=G.sub(base.b,base.a),at=byId.get(o.through);
    c={a:at,b:G.add(at,o.type==='perp'?{x:-v.y,y:v.x}:v)};
   }
   curves.set(o.id,c);return c;
  }
  for(const o of objects){
   if(!o.circleSketchRole)continue;
   const given=o.circleSketchRole==='given',c=curve(o);
   if(o.type==='circle'){
    sketch.circles.push([addP(c.c),addP(byId.get(o.through)),given,o.label]);
   }else if(o.type==='arc'){
    sketch.arcs.push([addP(c.c),addP(byId.get(o.through)),c.sweep,given,o.label]);
   }else if(o.type==='segment'||o.type==='ray'){
    sketchEdge(c.a,c.b,given,o.circleSketchLabel??(o.type==='ray'?o.label:''),o.type==='segment'&&given&&!symmetry?G.dist(c.a,c.b):o.circleSketchLength??null,o.dash||'solid',!!o.orientedSegment);
   }else if(o.type==='polygon'){
    const vertices=o.vertices.map(id=>byId.get(id));for(let i=0;i<vertices.length;i++)sketchEdge(vertices[i],vertices[(i+1)%vertices.length],given);
   }else if(o.type==='angle'){
    const [a,v,b]=[o.arm,o.vertex,o.end].map(id=>byId.get(id));sketchEdge(v,a,given);sketchEdge(v,b,given);sketch.angles.push([addP(a),addP(v),addP(b),Object.hasOwn(o,'circleSketchAngleValue')?o.circleSketchAngleValue:Math.abs(Native.angle(a,v,b))*180/Math.PI,given]);
   }else if(c?.a&&c?.b){
    const u=G.mul(G.sub(c.b,c.a),1/G.dist(c.a,c.b)),at=o.through?byId.get(o.through):G.mul(G.add(c.a,c.b),.5);
    if(o.type==='line'&&o.a&&o.b&&!given){
     const left=G.add(c.a,G.mul(u,-.65)),right=G.add(c.b,G.mul(u,.65));
     sketchEdge({...left,id:o.id+'a',label:''},{...right,id:o.id+'b',label:''},false,o.label,null,o.dash,false,'line');
     for(const q of [c.a,c.b])if(q.label)addP(q);
    }else{
     sketchEdge({...G.add(at,G.mul(u,-3.65)),id:o.id+'a',label:''},{...G.add(at,G.mul(u,3.65)),id:o.id+'b',label:''},given,o.label,null,o.dash,false,'line');
     if(at.label)addP(at);
    }
   }else if(o.type==='measure'&&o.mode==='angle'){
    const [a,v,b]=o.refs.map(id=>byId.get(id));
    if(given&&!symmetry||o.circleSketchArms){sketchEdge(v,a,given);sketchEdge(v,b,given);}
    sketch.angles.push([addP(a),addP(v),addP(b),Object.hasOwn(o,'circleSketchAngleValue')?o.circleSketchAngleValue:Math.abs(Native.angle(a,v,b))*180/Math.PI,given]);
   }
  }
  if(p.id.startsWith('circ-')&&p.key.startsWith('chord-')){
   const A=points.find(q=>q.label==='A'),B=points.find(q=>q.label==='B');
   const upper=objects.find(o=>o.locusAnswer),c=curve(upper);
   const phi=upper.type==='circle'?-Math.PI/2:c.start+c.sweep/2;
   const X={...G.radial(c.c,c.r,phi),label:'X',id:'example-x'};
   sketchEdge(X,A,false);sketchEdge(X,B,false);
   sketch.angles.push([addP(A),addP(X),addP(B),Native.angle(A,X,B)*180/Math.PI,true]);
  }
  // Frame all finite strokes, including compass arcs, not the infinite
  // supporting lines. Their clipped drawing never covers the worksheet.
  const extent=points.map(q=>[q.x,q.y]);
  for(const o of objects){
   const c=curve(o);
   if(c?.c)for(let i=0;i<=36;i++){
    const q=G.radial(c.c,c.r,c.start+c.sweep*i/36);extent.push([q.x,q.y]);
   }
  }
  const framing=[{points:extent,edges:[],circles:[],arcs:[]}];
  const result={exercise:{...p,sketch},framing};
  circleRows.set(cacheKey,result);return result;
 }
 const circleFraming=p=>circleData(p).framing;
 const circleCatalogue=(locus=false)=>CircleChapter.catalogue.filter(p=>(p.locusGroup!==undefined)===locus).map(p=>circleData(p).exercise);
 const symmetryCatalogue=kind=>(kind==='axis'?AxisChapter:kind==='cen'?CentralChapter:kind==='pos'?TranslationChapter:kind==='rot'?RotationChapter:kind==='hom'?HomothetyChapter:null)?.catalogue.map(p=>circleData(p).exercise)||[];
 const starter=p=>{
  if(!['find-center','through-three'].includes(p.key)||!p.id.startsWith('circ-'))return null;
  const {construction:{base},nextId}=build(p,{points:[],objects:[]},1);
  // Only the givens, never the constructed centre, are copied into practice.
  return {points:base.points,objects:base.objects,nextId};
 };
 return {catalogue,find,vary,framing,build,circleCatalogue,symmetryCatalogue,starter,nativeData:circleData,variantSketch:p=>sketchFor(p.key,undefined,undefined,p.triangleCoords)};
});
