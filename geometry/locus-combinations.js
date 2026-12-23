/* Each condition produces its exact offset curves. Their common intersections
   are the solutions; equal prescribed distances also give a common radius. */
((root,factory)=>{
 const api=factory(typeof module==='object'&&module.exports?require('./core.js'):root.Geometry);
 if(typeof module==='object'&&module.exports)module.exports=api;else root.GeometryLocusCombinations=api;
})(globalThis,G=>{
 'use strict';
 const groups=['Základní množiny','Body a přímky','Přímky a kružnice','Kružnice a body','Body, přímky a kružnice','Obvodový úhel'];
 const modes=['Zadané vzdálenosti','Stejné vzdálenosti · středy kružnic'];
 const pt=(name,x,y,d)=>({type:'point',name,c:{x,y},d});
 const ln=(name,vertical,s,d)=>({type:'line',name,vertical,s,d,
  a:vertical?{x:s,y:-3}:{x:-4,y:s},b:vertical?{x:s,y:3}:{x:4,y:s}});
 const cir=(name,center,x,y,r,d)=>({type:'circle',name,center,c:{x,y},r,d});
 const cases={
  'locus-parallel-distances':[0,'Dvě rovnoběžky · různé vzdálenosti',[ln('p',false,0,1),ln('q',false,4,3)]],
  'locus-two-circles':[0,'Dvě kružnice · různé vzdálenosti',[cir('k','S_{k}',-3,0,3,2),cir('m','S_{m}',3,0,2,1)]],
  'locus-two-circles-tangent':[0,'Dotyk se dvěma kružnicemi',[cir('k','S_{k}',-3,0,2,1.5),cir('m','S_{m}',3,0,2.5,1.5)]],
  'locus-point-line-tangent':[1,'Kružnice procházející bodem a tečná k přímce',[pt('A',0,0,2),ln('p',false,-1,2)]],
  'locus-two-points-line-tangent':[1,'Kružnice procházející dvěma body a tečná k přímce',[pt('A',-3,0,5),pt('B',3,0,5),ln('p',false,-1,5)]],
  'locus-two-points-line-distances':[1,'Dva body a přímka · různé vzdálenosti',[pt('A',0,0,5),pt('B',3,0,4),ln('p',false,0,4)]],
  'locus-parallel-point-tangent':[1,'Dvě rovnoběžky a bod · středy kružnic',[ln('p',false,-2,3),ln('q',false,4,3),pt('A',0,0,3)]],
  'locus-parallel-point-distances':[1,'Dvě rovnoběžky a bod · různé vzdálenosti',[ln('p',false,0,3),ln('q',false,4,1),pt('A',0,0,5)]],
  'locus-crossing-point-tangent':[1,'Dvě různoběžky a bod · středy kružnic',[ln('p',false,0,2),ln('q',true,0,2),pt('A',2,0,2)]],
  'locus-crossing-point-distances':[1,'Dvě různoběžky a bod · různé vzdálenosti',[ln('p',false,0,4),ln('q',true,0,3),pt('A',0,0,5)]],
  'locus-line-circle-tangent':[2,'Dotyk s přímkou a kružnicí',[ln('p',false,0,2),cir('k','S',0,0,3,2)]],
  'locus-line-circle-distances':[2,'Přímka a kružnice · různé vzdálenosti',[ln('p',false,0,1),cir('k','S',0,0,4,2)]],
  'locus-parallel-circle-tangent':[2,'Dvě rovnoběžky a kružnice · středy kružnic',[ln('p',false,-2,2),ln('q',false,2,2),cir('k','S',0,0,3,2)]],
  'locus-parallel-circle-distances':[2,'Dvě rovnoběžky a kružnice · různé vzdálenosti',[ln('p',false,0,3),ln('q',false,4,1),cir('k','S',0,0,2,2.5)]],
  'locus-crossing-circle-tangent':[2,'Dvě různoběžky a kružnice · středy kružnic',[ln('p',false,-1,0.5),ln('q',true,1,0.5),cir('k','S',1.5,0,1,0.5)]],
  'locus-crossing-circle-distances':[2,'Dvě různoběžky a kružnice · různé vzdálenosti',[ln('p',false,0,4),ln('q',true,0,3),cir('k','S',0,0,3,2)]],
  'locus-line-two-circles-tangent':[2,'Přímka a dvě kružnice · středy kružnic',[ln('p',false,0,2),cir('k','S_{k}',0,2,1,2),cir('m','S_{m}',3,-3,3,2)]],
  'locus-line-two-circles':[2,'Přímka a dvě kružnice · různé vzdálenosti',[ln('p',false,0,4),cir('k','S_{k}',0,0,3,2),cir('m','S_{m}',3,0,3,1)]],
  'locus-point-circle-tangent':[3,'Kružnice procházející bodem a tečná ke kružnici',[pt('A',0,0,2),cir('k','S',3,0,3,2)]],
  'locus-point-circle-distances':[3,'Kružnice a bod · různé vzdálenosti',[pt('A',0,0,5),cir('k','S',3,0,3,1)]],
  'locus-two-points-circle-tangent':[3,'Dva body a kružnice · středy kružnic',[pt('A',-3,0,5),pt('B',3,0,5),cir('k','S',0,2,1,5)]],
  'locus-two-points-circle-distances':[3,'Dva body a kružnice · různé vzdálenosti',[pt('A',0,0,5),pt('B',3,0,4),cir('k','S',3,0,2,2)]],
  'locus-point-two-circles-tangent':[3,'Dvě kružnice a bod · středy kružnic',[pt('A',0,0,5),cir('k','S_{k}',3,-2,1,5),cir('m','S_{m}',-3,4,1,5)]],
  'locus-point-two-circles':[3,'Dvě kružnice a bod · různé vzdálenosti',[pt('A',0,0,5),cir('k','S_{k}',3,0,3,1),cir('m','S_{m}',0,4,1,2)]],
  'locus-point-line-circle-tangent':[4,'Bod, přímka a kružnice · středy kružnic',[pt('A',0,0,5),ln('p',false,-1,5),cir('k','S',3,-2,1,5)]],
  'locus-point-line-circle-distances':[4,'Bod, přímka a kružnice · různé vzdálenosti',[pt('A',0,0,5),ln('p',false,0,4),cir('k','S',3,0,3,1)]],
 };
 const same=specs=>specs.every(s=>s.d===specs[0].d);
 const cm=n=>String(n).replace('.',',')+' cm';
 const italic=s=>'<i>'+s+'</i>';
 const centerName=s=>s.center.replace(/_\{([a-z])\}/g,'<sub>$1</sub>');
 const join=parts=>parts.length>1?parts.slice(0,-1).join(', ')+' a '+parts.at(-1):parts[0];
 // The solver can use a coordinate frame. The assignment describes only the
 // same relative geometry, up to a rigid motion or reflection of the drawing.
 const given={
  'locus-parallel-distances':([p,q])=>parallel(p,q)+'.',
  'locus-two-circles':([k,m])=>twoCircles(k,m),
  'locus-two-circles-tangent':([k,m])=>twoCircles(k,m),
  'locus-point-line-tangent':([a,p])=>'Je dána přímka '+italic(p.name)+' a bod '+a.name+', který je od ní vzdálen '+cm(lineDistance(a.c,p))+'.',
  'locus-two-points-line-tangent':([a,b,p])=>'Body A a B jsou od sebe vzdálené '+cm(G.dist(a.c,b.c))+'. Přímka <i>p</i> je rovnoběžná s přímkou AB a je od ní vzdálená '+cm(lineDistance(a.c,p))+'.',
  'locus-two-points-line-distances':([a,b])=>'Na přímce <i>p</i> leží body A a B vzdálené '+cm(G.dist(a.c,b.c))+'.',
  'locus-parallel-point-tangent':([p,q,a])=>parallel(p,q)+'. Bod A leží mezi nimi, '+cm(lineDistance(a.c,p))+' od přímky <i>p</i>.',
  'locus-parallel-point-distances':([p,q])=>parallel(p,q)+'. Na přímce <i>p</i> leží bod A.',
  'locus-crossing-point-tangent':([p,q,a])=>'Přímky <i>p</i> a <i>q</i> jsou kolmé. Na přímce <i>p</i> leží bod A, '+cm(lineDistance(a.c,q))+' od průsečíku obou přímek.',
  'locus-crossing-point-distances':()=>'Kolmé přímky <i>p</i> a <i>q</i> se protínají v bodě A.',
  'locus-line-circle-tangent':([p,k])=>lineThroughCenter(p,k),
  'locus-line-circle-distances':([p,k])=>lineThroughCenter(p,k),
  'locus-parallel-circle-tangent':([p,q,k])=>parallel(p,q)+'. Střed '+centerName(k)+' kružnice '+circleRadius(k)+' leží uprostřed mezi nimi.',
  'locus-parallel-circle-distances':([p,q,k])=>parallel(p,q)+'. Střed '+centerName(k)+' kružnice '+circleRadius(k)+' leží na přímce <i>p</i>.',
  'locus-crossing-circle-tangent':([p,q,k])=>'Přímky <i>p</i> a <i>q</i> jsou kolmé. Střed '+centerName(k)+' kružnice '+circleRadius(k)+' je od přímky <i>p</i> vzdálen '+cm(lineDistance(k.c,p))+' a od přímky <i>q</i> '+cm(lineDistance(k.c,q))+'.',
  'locus-crossing-circle-distances':([p,q,k])=>'Kolmé přímky <i>p</i> a <i>q</i> se protínají ve středu '+centerName(k)+' kružnice '+italic(k.name)+' o poloměru '+cm(k.r)+'.',
  'locus-line-two-circles-tangent':([p,k,m])=>'Jsou dány kružnice '+circleData(k)+' a '+circleData(m)+'. Jejich středy leží na opačných stranách od přímky <i>p</i>: '+centerName(k)+' je od ní vzdálen '+cm(lineDistance(k.c,p))+' a '+centerName(m)+' '+cm(lineDistance(m.c,p))+'. Paty kolmic spuštěných z obou středů na <i>p</i> jsou od sebe vzdálené '+cm(Math.abs(k.c.x-m.c.x))+'.',
  'locus-line-two-circles':([p,k,m])=>twoCircles(k,m).replace(/\.$/,' a oba leží na přímce <i>p</i>.'),
  'locus-point-circle-tangent':([a,k])=>pointOnCircle(a,k),
  'locus-point-circle-distances':([a,k])=>pointOnCircle(a,k),
  'locus-two-points-circle-tangent':([a,b,k])=>'Body A a B jsou od sebe vzdálené '+cm(G.dist(a.c,b.c))+'. Střed '+centerName(k)+' kružnice '+circleRadius(k)+' leží na ose úsečky AB, '+cm(Math.abs(k.c.y-a.c.y))+' od přímky AB.',
  'locus-two-points-circle-distances':([a,b,k])=>'Body A a B jsou od sebe vzdálené '+cm(G.dist(a.c,b.c))+'. Střed '+centerName(k)+' kružnice <i>k</i> o poloměru '+cm(k.r)+' splývá s bodem B.',
  'locus-point-two-circles-tangent':([a,k,m])=>'Jsou dány kružnice '+circleData(k)+' a '+circleData(m)+'. Středy '+centerName(k)+' a '+centerName(m)+' leží na opačných stranách pomocné přímky vedené bodem A, ve vzdálenostech '+cm(Math.abs(k.c.y-a.c.y))+' a '+cm(Math.abs(m.c.y-a.c.y))+'. Paty kolmic z obou středů na pomocnou přímku leží po obou stranách od A, každá '+cm(Math.abs(k.c.x-a.c.x))+' od něj.',
  'locus-point-two-circles':([a,k,m])=>'Jsou dány kružnice '+circleData(k)+' a '+circleData(m)+'. Úsečky spojující bod A s oběma středy jsou na sebe kolmé. Vzdálenost bodu A od středu '+centerName(k)+' je '+cm(G.dist(a.c,k.c))+' a od středu '+centerName(m)+' '+cm(G.dist(a.c,m.c))+'.',
  'locus-point-line-circle-tangent':([a,p,k])=>'Bod A a střed '+centerName(k)+' kružnice <i>k</i> o poloměru '+cm(k.r)+' leží na opačných stranách od přímky <i>p</i>, oba '+cm(lineDistance(a.c,p))+' od ní. Paty kolmic z bodu A a ze středu '+centerName(k)+' na <i>p</i> jsou od sebe vzdálené '+cm(Math.abs(a.c.x-k.c.x))+'.',
  'locus-point-line-circle-distances':([a,p,k])=>pointOnCircle(a,k)+' Přímka <i>p</i> prochází bodem A i středem '+centerName(k)+'.',
 };
 const lineDistance=(p,s)=>Math.abs((s.vertical?p.x:p.y)-s.s);
 const parallel=(p,q)=>'Přímky '+italic(p.name)+' a '+italic(q.name)+' jsou rovnoběžné a vzdálené '+cm(Math.abs(p.s-q.s));
 const circleData=k=>italic(k.name)+' se středem '+centerName(k)+' a poloměrem '+cm(k.r);
 const circleRadius=k=>italic(k.name)+' o poloměru '+cm(k.r);
 const twoCircles=(k,m)=>'Jsou dány kružnice '+circleData(k)+' a '+circleData(m)+'. Jejich středy jsou od sebe vzdálené '+cm(G.dist(k.c,m.c))+'.';
 const lineThroughCenter=(p,k)=>'Přímka '+italic(p.name)+' prochází středem '+centerName(k)+' kružnice '+italic(k.name)+' o poloměru '+cm(k.r)+'.';
 const pointOnCircle=(a,k)=>'Bod '+a.name+' leží na kružnici '+circleData(k)+'.';
 function prompt(key,specs){
  const name=s=>s.type==='point'?'bodu '+s.name:s.type==='line'?'přímky '+italic(s.name):'kružnice '+italic(s.name);
  const passage=specs.filter(s=>s.type==='point').map(s=>s.name),tangencies=specs.filter(s=>s.type!=='point').map(name);
  return given[key](specs)+' '+(same(specs)?
   'Sestrojte množinu všech středů kružnic o poloměru '+cm(specs[0].d)+', které '+[
    passage.length?'procházejí '+(passage.length===1?'bodem ':'body ')+join(passage):'',
    tangencies.length?(passage.length?'dotýkají se ':'se dotýkají ')+join(tangencies):''].filter(Boolean).join(' a ')+'.':
   'Sestrojte všechny body, které jsou vzdálené '+join(specs.map(s=>'od '+name(s)+' '+cm(s.d)))+'.');
 }
 const entries=Object.entries(cases).map(([id,[group,title,specs]])=>[id,title,groups[group],prompt(id,specs)]);
 const old={
  'locus-point':[0,0],'locus-line':[0,0],'locus-two-points':[0,1],
  'locus-circle-both':[0,0],'locus-circle-limit':[0,0],'locus-circle-outer':[0,0],
  'locus-parallel-lines':[0,1],'locus-crossing-lines':[0,1],'locus-two-centers':[0,0],
  'locus-line-and-point':[1,0],'locus-equidistant-and-line':[1,0],'locus-thales':[5,-1],
  'locus-fixed-radius-centers':[0,1],'locus-two-line-distances':[0,0],'locus-tangent-centers':[0,1],
 };
 function classify(key){
  const classed=cases[key]?[cases[key][0],Number(same(cases[key][2]))]:old[key];
  return classed?{cat:groups[classed[0]],locusGroup:classed[0],distanceMode:classed[1]}:{};
 }
 const offset=(s,n)=>({type:'line',a:s.vertical?{x:s.s+n,y:-3}:{x:-4,y:s.s+n},
  b:s.vertical?{x:s.s+n,y:3}:{x:4,y:s.s+n},s:s.s+n});
 const loci=s=>s.type==='point'?[{type:'circle',c:s.c,r:s.d}]:s.type==='line'?[-s.d,s.d].map(n=>offset(s,n)):
  [s.r+s.d,...(s.r>s.d?[s.r-s.d]:[])].map(r=>({type:'circle',c:s.c,r}));
 const distance=(s,p)=>s.type==='point'?G.dist(s.c,p):s.type==='line'?Math.abs((s.vertical?p.x:p.y)-s.s):Math.abs(G.dist(s.c,p)-s.r);
 const accepts=(specs,p)=>specs.every(s=>Math.abs(distance(s,p)-s.d)<1e-7);
 function coincides(a,b){
  return a.type==='line'&&b.type==='line'&&G.len(G.sub(a.a,G.project(a.a,b.a,b.b)))<1e-7&&G.len(G.sub(a.b,G.project(a.b,b.a,b.b)))<1e-7;
 }
 function solve(specs,carriers){
  const lines=specs.length===2?carriers[0].flatMap(a=>carriers[1].some(b=>coincides(a,b))?[a]:[]):[];
  const solutions=[];
  for(let i=0;i<carriers.length;i++)for(let j=i+1;j<carriers.length;j++){
   for(const a of carriers[i])for(const b of carriers[j])for(const p of G.intersections(a,b)){
    if(accepts(specs,p)&&!solutions.some(hit=>G.near(p,hit.p,1e-7)))solutions.push({p,a,b});
   }
  }
  return {lines,solutions};
 }
 function build(key,h){
  const {step,point,obj,line,free,arc,meet,derived,fmt}=h,specs=cases[key][2],refs=[];
  const assumed=(p,s)=>point(p,s);
  const circle=(center,r,name,designation='')=>{
   const through=point({x:center.x+r,y:center.y},'',{kind:'distance',from:center.id,length:r,angle:0});
   const o=obj('circle',name,{center:center.id,through:through.id});
   step(name+'; ('+center.label+'; '+fmt(r)+' cm)'+designation,[...(refs.includes(center)?[]:[center]),through],[o]);
   return {type:'circle',c:center,r,name,key:o.id};
  };
  for(const s of specs){
   if(s.type==='point')refs.push(free(s.c.x,s.c.y,s.name));
   if(s.type==='line')refs.push(line(assumed(s.a),assumed(s.b),s.name,'line',false,null));
   if(s.type==='circle'){
    const c=assumed(s.c,s.center),k=circle(c,s.r,s.name);
    refs.push({...k,center:c});
   }
  }
  const compact=name=>name.replace(/_(\d+)/g,(_,n)=>[...n].map(x=>'₀₁₂₃₄₅₆₇₈₉'[+x]).join(''));
  const mathematical=specs.map(loci),answer=solve(specs,mathematical);
  if(answer.lines.length){
   // Distances sum to the gap in this problem, so the common locus is one
   // parallel in the strip (not both offsets of either given line).
   const s=specs[0],p=refs[0],t=point({x:0,y:s.s},'T',{kind:'ratio',edge:p.key,t:.5});
   step('T; T ∈ '+s.name,[t]);
   const v=derived('perp',p,t,'v'),l=arc(t,s.d,{x:0,y:answer.lines[0].s},cm(s.d));
   const u=meet(v,l,'U'),o=obj('parallel','o',{base:p.key,through:u.id,locusAnswer:true});
   step('o; o ∥ '+p.name+'; |op| = '+cm(s.d)+'; |oq| = '+cm(specs[1].d),[],[o]);
   return;
  }
  const carriers=specs.map((s,i)=>{
   const ref=refs[i];
   if(s.type==='point')return [circle(ref,s.d,'g_'+(2*i+1))];
   if(s.type==='circle'){
    refs.push(ref.center);
    return mathematical[i].map(({r},j)=>circle(ref.center,r,'g_'+(2*i+1+j),'; '+cm(s.r)+(j?' − ':' + ')+cm(s.d)+' = '+cm(r)));
   }
   const t=point(s.vertical?{x:s.s,y:0}:{x:0,y:s.s},'T_'+(i+1),{kind:'ratio',edge:ref.key,t:.5});
   step(t.label+'; '+compact(t.label)+' ∈ '+ref.name,[t]);
   const normal=derived('perp',ref,t,'v_'+(i+1));
   return mathematical[i].map((c,j)=>{
    const target=s.vertical?{x:c.s,y:0}:{x:0,y:c.s};
    const l=arc(t,s.d,target,cm(s.d)),u=meet(normal,l,'U_'+(2*i+j+1));
    return derived('parallel',ref,u,s.name+'_'+(j+1));
   });
  });
  const result=solve(specs,carriers);
  if(!result.solutions.length)throw Error('Chybí průsečík pro '+key);
  for(const [i,{p,a,b}] of result.solutions.entries()){
   const names=carriers.flat().filter(c=>c!==a&&c!==b&&(
    c.type==='circle'?Math.abs(G.dist(c.c,p)-c.r)<1e-7:G.near(G.project(p,c.a,c.b),p,1e-7)
   )).map(c=>c.name);
   const name=(same(specs)?'S_':'X_')+(i+1);
   meet(a,b,name,q=>G.near(q,p,1e-7),names.length?compact(name)+' ∈ '+names.map(compact).join(' ∩ '):'',{locusAnswer:true});
  }
 }
 function sketchFor(key){
  const specs=cases[key][2],answer=solve(specs,specs.map(loci)),s={points:[],edges:[],circles:[],angles:[]};
  const bounds=specs.flatMap(o=>o.c?[[o.c.x-(o.r||0),o.c.y-(o.r||0)],[o.c.x+(o.r||0),o.c.y+(o.r||0)]]:
   [[o.a.x,o.a.y],[o.b.x,o.b.y]]);
  bounds.push(...answer.solutions.flatMap(({p})=>[[p.x,p.y]]));
  const minX=Math.min(...bounds.map(p=>p[0])),maxX=Math.max(...bounds.map(p=>p[0])),minY=Math.min(...bounds.map(p=>p[1])),maxY=Math.max(...bounds.map(p=>p[1]));
  const cx=(minX+maxX)/2,cy=(minY+maxY)/2,scale=1.44/Math.max(1,maxX-minX,maxY-minY);
  const put=(id,p,label=id,given=false)=>s.points.push([id,(p.x-cx)*scale,(p.y-cy)*scale,label,given]);
  const ink=(id,a,b,given)=>{put(id+'a',a,'');put(id+'b',b,'');s.edges.push([id+'a',id+'b',given,false,id,null,'solid',false,'line']);};
  for(const o of specs){
   if(o.type==='point')put(o.name,o.c,o.name,true);
   if(o.type==='circle'){
    put(o.center,o.c,o.center,true);put(o.name+'H',{x:o.c.x+o.r,y:o.c.y},'');s.circles.push([o.center,o.name+'H',true,o.name]);
   }
   if(o.type==='line')ink(o.name,o.a,o.b,true);
  }
  answer.lines.forEach(o=>ink('o',o.a,o.b,false));
  answer.solutions.forEach(({p},i)=>put(i?'res'+i:'X',p,(same(specs)?'S_':'X_')+(i+1)));
  return s;
 }
 function framing(key){
  const specs=cases[key][2],all=specs.map(loci).flat();
  const polygons=[...all,...specs].flatMap(s=>s.c?[[s.c.x-(s.r||0),s.c.y-(s.r||0)],[s.c.x+(s.r||0),s.c.y+(s.r||0)]]:[[s.a.x,s.a.y],[s.b.x,s.b.y]]);
  const reach=same(specs)?specs[0].d:0;
  for(const {p} of solve(specs,specs.map(loci)).solutions)polygons.push([p.x-reach,p.y-reach],[p.x+reach,p.y+reach]);
  return [[Math.min(...polygons.map(p=>p[0]))-1,Math.min(...polygons.map(p=>p[1]))-1],[Math.max(...polygons.map(p=>p[0]))+1,Math.max(...polygons.map(p=>p[1]))+1]];
 }
 return {groups,modes,entries,cases,classify,build,sketchFor,framing};
});
