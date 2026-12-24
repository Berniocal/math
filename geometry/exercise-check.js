/* Local geometric checking: no comparison of pixels, IDs, colours or construction history.
   All coordinates and tolerances are in centimetres, angles in radians. */
((root,factory)=>{const cjs=typeof module==='object'&&module.exports;const api=factory(cjs?require('./core'):root.Geometry);if(cjs)module.exports=api;else root.GeometryExerciseCheck=api;})(globalThis,G=>{
 'use strict';
 const LEN=.085, ANG=Math.PI/180*1.25, near=(a,b)=>G.dist(a,b)<=LEN;
 const unit=v=>G.len(v)>1e-8?G.mul(v,1/G.len(v)):null;
 const dir=c=>c?.a&&unit(G.sub(c.b,c.a)), sameDir=(u,v,oriented=false)=>!!u&&!!v&&Math.abs(G.cross(u,v))<=Math.sin(ANG)&&(!oriented||G.dot(u,v)>0);
 const lineDist=(p,c)=>G.dist(p,G.project(p,c.a,c.b));
 const label=s=>String(s||'').replace(/[{}]/g,'').replace(/'/g,'′').replace(/[₀₁₂₃₄₅₆₇₈₉]/g,c=>'₀₁₂₃₄₅₆₇₈₉'.indexOf(c));
 const visible=q=>!q.hidden&&!q.sketch&&!q.sketchAuto&&!q.exerciseSketch&&!q.exerciseRightMark;
 const keyOf=x=>x.key||x.id;
 function model(scene,resolvePoint,resolveCurve){
  const ps=new Map(), curves=[], polys=[], measures=[], objects=[];
  for(const p of scene.points){const q=resolvePoint(p.id);if(q&&Number.isFinite(q.x)&&Number.isFinite(q.y))ps.set(p.id,{...q,id:p.id,label:label(p.label),visible:visible(p)&&!p.helper,given:!!p.exerciseGiven});}
  const add=(o,c)=>{if(!c||c.a&&G.dist(c.a,c.b)<1e-7||c.c&&c.r<1e-7)return;const x={...c,id:o.id,label:label(o.label),result:o.exerciseResultHighlight===true,given:!!o.exerciseGiven};curves.push(x);return x;};
  for(const o of scene.objects.filter(visible)){
   const x={...o,label:label(o.label),result:o.exerciseResultHighlight===true,given:!!o.exerciseGiven};objects.push(x);
   if(o.type==='polygon'){
    const pts=o.vertices.map(id=>ps.get(id));
    if(pts.every(Boolean)){
     polys.push({pts,id:o.id,result:x.result});
     o.vertices.forEach((_,i)=>add(o,resolveCurve(o.id+':'+i)));
    }
   }else if(o.type==='angle'){
    add(o,resolveCurve(o.id+':arm'));add(o,resolveCurve(o.id));
    const pts=[o.arm,o.vertex,o.end].map(id=>ps.get(id));if(pts.every(Boolean))measures.push({...x,mode:'angle',pts});
   }else if(o.type==='measure'){
    const pts=o.refs.map(id=>ps.get(id));if(pts.every(Boolean))measures.push({...x,pts});
   }else add(o,resolveCurve(o.id));
  }
  const points=[...ps.values()].filter(p=>p.visible);
  const outlines=new Set();
  for(const o of objects.filter(o=>o.sideOutline)){
   const ids=o.sideOutline,signature=[...ids].sort().join('|');if(outlines.has(signature))continue;outlines.add(signature);
   const pts=ids.map(id=>ps.get(id));if(pts.every(Boolean))polys.push({pts,id:o.id,result:xResult(ids,objects)});
  }
  function xResult(ids,objects){return objects.some(o=>o.result&&o.sideOutline&&ids.every(id=>o.sideOutline.includes(id)));}
  return {ps,points,curves,polys,measures,objects};
 }
 function matchCurve(a,b,{allowCover=false}={}){
  if(!a||!b)return false;
  if(a.c){
   if(!b.c||!near(a.c,b.c)||Math.abs(a.r-b.r)>LEN)return false;
   if(a.type==='circle')return b.type==='circle'||b.type==='arc'&&Math.abs(b.sweep)>=G.TAU-ANG;
   if(b.type==='circle')return false;
   if(a.type!==b.type||Math.abs(Math.abs(a.sweep)-Math.abs(b.sweep))>ANG)return false;
   return [0,.5,1].every(t=>{const p=G.radial(a.c,a.r,a.start+a.sweep*t);return G.onArc(p,b)||[b.start,b.start+b.sweep].some(z=>near(p,G.radial(b.c,b.r,z)));});
  }
  if(!b.a||!sameDir(dir(a),dir(b),a.type==='ray'))return false;
  if(a.type==='line')return b.type==='line'&&lineDist(a.a,b)<=LEN;
  if(a.type==='ray')return b.type==='ray'&&near(a.a,b.a);
  if(b.type!=='segment')return false;
  if(near(a.a,b.a)&&near(a.b,b.b)||near(a.a,b.b)&&near(a.b,b.a))return true;
  return allowCover&&[a.a,a.b].every(p=>G.dist(p,G.closestOnCurve(p,b))<=LEN);
 }
 const seg=(a,b)=>({type:'segment',a,b});
 const line=(a,b)=>({type:'line',a,b});
 const ray=(a,b)=>({type:'ray',a,b});
 const circle=(c,r)=>({type:'circle',c,r});
 const angle=(a,v,b)=>Math.acos(Math.max(-1,Math.min(1,G.dot(unit(G.sub(a,v))||{x:0,y:0},unit(G.sub(b,v))||{x:0,y:0}))));
 const pointMatch=(m,p)=>m.points.some(q=>near(q,p));
 const curveMatch=(m,c,opts)=>m.curves.some(q=>matchCurve(c,q,opts));
 const value=m=>m.mode==='distance'?G.dist(...m.pts):angle(...m.pts);
 function matchMeasure(a,b){if(a.mode!==b.mode)return false;const p=a.pts,q=b.pts;
  if(a.mode==='distance')return matchCurve(seg(...p),seg(...q));
  return Math.abs(value(a)-value(b))<=ANG&&near(p[1],q[1])&&(
   sameDir(dir(ray(p[1],p[0])),dir(ray(q[1],q[0])),true)&&sameDir(dir(ray(p[1],p[2])),dir(ray(q[1],q[2])),true)||
   sameDir(dir(ray(p[1],p[0])),dir(ray(q[1],q[2])),true)&&sameDir(dir(ray(p[1],p[2])),dir(ray(q[1],q[0])),true));
 }
 const findPoint=(m,name)=>m.points.find(q=>q.label===label(name));
 const actualPoint=(m,p)=>p&&findPoint(m,p.label);
 const namedCurve=(m,o)=>m.curves.find(q=>q.label&&q.label===o.label&&q.type===o.type);
 const success=(n=1)=>({complete:true,checked:n,message:'✓ Úloha splněna'});
 const fail=(message='Výsledek zatím nesplňuje všechny podmínky zadání.')=>({complete:false,message});
 const uncertain=(message='Tuto polohu zadaných útvarů zatím nelze spolehlivě ověřit. Zkus předkreslené zadání.')=>({complete:false,uncertain:true,message});
 function transform(a,b,u,v,flip=1){
  const U=unit(u),V=unit(v);if(!U||!V)return null;
  const f=p=>{const d=G.sub(p,a),x=G.dot(d,U),y=G.cross(U,d)*flip;return G.add(b,{x:V.x*x-V.y*y,y:V.y*x+V.x*y});};
  f.flip=flip;return f;
 }
 const identity=p=>p;identity.flip=1;
 function moveCurve(c,f){
  if(c.a)return {...c,a:f(c.a),b:f(c.b)};
  const center=f(c.c),start=f(G.radial(c.c,c.r,c.start||0));
  return {...c,c:center,r:G.dist(center,start),start:Math.atan2(start.y-center.y,start.x-center.x),sweep:(c.sweep||G.TAU)*(f.flip||1)};
 }
 const moveMeasure=(m,f)=>({...m,pts:m.pts.map(f)});
 const corresponding=(ref,actual)=>ref.label?actualPoint(actual,ref):null;
 // Determine rigid placements from meaningful landmarks, never from a comparison of screen offsets.
 function placements(given,actual,targets,locked=false){
  if(locked)return [identity];
  const pair=[],dirs=[],ans=[identity],seen=new Set();
  const add=(x,y)=>{if(x&&y&&!pair.some(([a,b])=>G.dist(a,x)<1e-6&&G.dist(b,y)<1e-6))pair.push([x,y]);};
  const addDir=(a,b,u,v)=>{for(const flip of [1,-1]){const f=transform(a,b,u,v,flip);if(!f)continue;const sig=[f({x:0,y:0}),f({x:1,y:0}),f({x:0,y:1})].map(q=>Math.round(q.x*1000)+','+Math.round(q.y*1000)).join('|');if(!seen.has(sig)){seen.add(sig);ans.push(f);}}};
  for(const p of given.points)add(p,corresponding(p,actual));
  for(const c of given.curves){
   const same=actual.curves.filter(d=>d.type===c.type&&(!c.label||d.label===c.label));
   if(c.c){for(const d of same.filter(d=>Math.abs(d.r-c.r)<=LEN).slice(0,12))add(c.c,d.c);}
   else if(c.a){
    for(const d of same.slice(0,12)){
     if(c.type==='segment'&&Math.abs(G.dist(c.a,c.b)-G.dist(d.a,d.b))>2*LEN)continue;
     if(c.type==='line'){dirs.push([c,d]);continue;}
     add(c.a,d.a);addDir(c.a,d.a, G.sub(c.b,c.a),G.sub(d.b,d.a));
     if(c.type==='segment'){add(c.a,d.b);addDir(c.a,d.b,G.sub(c.b,c.a),G.sub(d.a,d.b));}
    }
   }
  }
  // With only lines, their feet/intersections supply the missing frame.
  for(const [a,b] of dirs){
   const u=dir(a),v=dir(b);
   addDir(a.a,b.a,u,v);addDir(a.a,b.a,u,G.mul(v,-1));
   for(const [p,q] of pair.slice(0,25)){if(Math.abs(lineDist(p,a)-lineDist(q,b))<=2*LEN){
    addDir(p,q,u,v);addDir(p,q,u,G.mul(v,-1));
   }}
   for(const [c,d] of dirs){
    if(c===a||d===b)continue;const x=G.intersections(a,c)[0],y=G.intersections(b,d)[0];
    if(x&&y){addDir(x,y,u,v);addDir(x,y,u,G.mul(v,-1));}
   }
  }
  for(const [a,b] of pair.slice(0,40)){
   addDir(a,b,{x:1,y:0},{x:1,y:0});
   for(const [c,d] of pair.slice(0,40))if(G.dist(a,c)>LEN&&Math.abs(G.dist(a,c)-G.dist(b,d))<=2*LEN)addDir(a,b,G.sub(c,a),G.sub(d,b));
  }
  // A single given point permits arbitrary rotation. A result curve supplies direction.
  if(pair.length&&pair.length<=12)for(const [a,b] of pair)for(const t of targets.curves.slice(0,12))if(t.a)for(const q of actual.curves.slice(0,60))if(q.type===t.type&&q.a){
   addDir(a,b,dir(t),dir(q));addDir(a,b,dir(t),G.mul(dir(q),-1));
  }
  return ans.slice(0,2500);
 }
 function givenMatches(given,m,f){
  // Named points may be unnamed in a student's drawing if geometry determines the role.
  return given.points.every(p=>pointMatch(m,f(p)))&&given.curves.every(c=>curveMatch(m,moveCurve(c,f)));
 }
 function closedPolygon(m,pts){return pts.every((p,i)=>curveMatch(m,seg(p,pts[(i+1)%pts.length])));}
 // Find a whole congruent polygon in either orientation, regardless of separately
 // drawn edges or a polygon tool. Preserve all pairwise distances, including diagonals.
 function polygonMatches(m,pts){
  const a=pts[0],b=pts[1],length=G.dist(a,b),out=[],seen=new Set();
  for(const c of m.curves)if(c.type==='segment'&&Math.abs(length-G.dist(c.a,c.b))<=2*LEN){
   for(const [x,y] of [[c.a,c.b],[c.b,c.a]])for(const flip of [1,-1]){
    const f=transform(a,x,G.sub(b,a),G.sub(y,x),flip),p=pts.map(f);
    if(!closedPolygon(m,p))continue;
    const names=pts.map(q=>q.label),named=names.map(n=>n&&findPoint(m,n));
    if(named.every(Boolean)&&named.some((q,i)=>!near(q,p[i])))continue;
    const k=p.map(q=>Math.round(q.x/LEN)+','+Math.round(q.y/LEN)).sort().join('|');
    if(!seen.has(k)){seen.add(k);out.push(p);}
   }
  }
  return out;
 }
 function sameShape(a,b){return a.length===b.length&&b.some((_,start)=>[1,-1].some(sign=>a.every((q,j)=>a.every((r,k)=>Math.abs(G.dist(q,r)-G.dist(b[(start+sign*j+b.length)%b.length],b[(start+sign*k+b.length)%b.length]))<=LEN))));}
 function freePolygons(ref,actual){
  const groups=[];
  for(const p of ref.polys.filter(p=>p.result))if(!groups.some(q=>sameShape(p.pts,q)))groups.push(p.pts);
  if(!groups.length)return null;
  const hits=groups.map(p=>polygonMatches(actual,p));
  return hits.every(h=>h.length)?success(groups.length):fail('Správně sestrojeno '+hits.filter(h=>h.length).length+' z '+groups.length+' geometricky odlišných řešení.');
 }
 function answerTargets(ref,scene){
  const marked=new Set(scene.points.filter(p=>p.exerciseResultHighlight==='point').map(p=>p.id));
  return {points:ref.points.filter(p=>marked.has(p.id)),curves:ref.curves.filter(c=>c.result),measures:ref.measures.filter(m=>m.result)};
 }
 function checkTargets(t,m,f=identity){
  const pts=t.points.every(p=>pointMatch(m,f(p))),curves=t.curves.every(c=>curveMatch(m,moveCurve(c,f))),measures=t.measures.every(a=>m.measures.some(b=>matchMeasure(moveMeasure(a,f),b)));
  return pts&&curves&&measures;
 }
 function checkRegular(p,ref,given,m,locked){
  const n=Number(p.id.slice(4)),expected=given.curves.find(c=>c.c),r=expected?.r;
  for(const c of m.curves.filter(c=>c.type==='circle'&&Math.abs(c.r-r)<=LEN&&(!locked||near(c.c,expected.c)))){
   const on=m.curves.filter(e=>e.type==='segment'&&[e.a,e.b].every(x=>Math.abs(G.dist(x,c.c)-r)<=LEN));
   for(const e of on)for(const s of [-1,1]){
    const phi=Math.atan2(e.a.y-c.c.y,e.a.x-c.c.x),p=Array.from({length:n},(_,i)=>G.radial(c.c,c.r,phi+s*i*G.TAU/n));
    if(closedPolygon(m,p))return success();
   }
  }
  return fail('Zkontroluj poloměr kružnice, počet vrcholů, stejné oblouky a všechny strany.');
 }
 function checkBasic(p,ref,g,m){
  const key=(p.key||p.id.slice(4)).replace(/^(midpoint|angle-bisector|ratio|extend|shorten)-\d+(?:-\d+)?$/,'$1'),by=name=>{const r=g.points.find(q=>q.label===mapped(p,name))||ref.points.find(q=>q.label===mapped(p,name));return r&&actualPoint(m,r);};
  const A=by('A'),B=by('B'),C=by('C'),V=by('V');
  const rt=name=>g.points.find(q=>q.label===mapped(p,name));
  const lengthOK=(a,b,x,y)=>Math.abs(G.dist(a,b)-G.dist(x,y))<=LEN;
  if(/^angle-\d+$/.test(key)||key==='angle-bisector'){
   const v=V,a=A,b=B;
   if(!a||!v||G.dist(a,v)<LEN||!curveMatch(m,ray(v,a)))return null;
   const wanted=key==='angle-bisector'?angle(rt('A'),rt('V'),rt('B')):Number(key.slice(6))*Math.PI/180;
   if(key==='angle-bisector'){
    if(!b||!curveMatch(m,ray(v,b))||Math.abs(angle(a,v,b)-wanted)>ANG)return fail('Zkontroluj velikost zadaného úhlu.');
    const u=unit(G.sub(a,v)),w=unit(G.sub(b,v)),x=G.add(v,G.add(u,w));
    return curveMatch(m,ray(v,x))||curveMatch(m,line(v,x))?success():fail('Osa zatím nepůlí zadaný úhel.');
   }
   return m.curves.some(c=>c.type==='ray'&&near(c.a,v)&&Math.abs(angle(a,v,c.b)-wanted)<=ANG)?success():fail('Zkontroluj velikost úhlu a obě ramena.');
  }
  if(!A||!B||!rt('A')||!rt('B'))return null;
  if(['midpoint','ratio','extend','shorten'].some(k=>key===k||key.startsWith(k+'-'))){
   if(!lengthOK(A,B,rt('A'),rt('B'))||!curveMatch(m,seg(A,B),{allowCover:true}))return fail('Nejprve zkontroluj délku zadané úsečky.');
   if(key.startsWith('midpoint')){
    const M=G.mul(G.add(A,B),.5),d=G.sub(B,A);
    return pointMatch(m,M)&&curveMatch(m,line(M,G.add(M,{x:-d.y,y:d.x})))?success():fail('Chybí správný střed nebo kolmá osa úsečky.');
   }
   const X=ref.points.find(q=>q.label===mapped(p,'X'));if(!X)return null;
   const t=G.project(X,rt('A'),rt('B')).t,q=G.add(A,G.mul(G.sub(B,A),t));
   return pointMatch(m,q)?success():fail('Zkontroluj polohu dělicího bodu a požadovaný poměr.');
  }
  if(!C||!rt('C')||!['altitude','median','midline','incircle','circumcircle','circumcircle-right','circumcircle-obtuse'].includes(key))return null;
  if(!closedPolygon(m,[A,B,C])||!lengthOK(B,C,rt('B'),rt('C')))return fail('Zkontroluj zadaný trojúhelník.');
  // New worksheets specify all side lengths, older ones only BC.
  if((p.prompt.match(/\bcm\b/g)||[]).length>=3&&(!lengthOK(A,B,rt('A'),rt('B'))||!lengthOK(A,C,rt('A'),rt('C'))))return fail('Délky zadaných stran nesouhlasí.');
  const mid=(a,b)=>G.mul(G.add(a,b),.5),altA=G.project(A,B,C),altB=G.project(B,A,C),checkSeg=(a,b)=>curveMatch(m,seg(a,b))||curveMatch(m,line(a,b));
  if(key==='median'){
   const a=mid(B,C),b=mid(A,C),T=G.mul(G.add(G.add(A,B),C),1/3);
   return checkSeg(A,a)&&checkSeg(B,b)&&pointMatch(m,T)?success():fail('Zkontroluj obě těžnice a těžiště.');
  }
  if(key==='altitude'){
   const H=G.intersections(line(A,altA),line(B,altB))[0];
   return checkSeg(A,altA)&&checkSeg(B,altB)&&pointMatch(m,altA)&&pointMatch(m,altB)&&H&&pointMatch(m,H)?success():fail('Zkontroluj obě výšky, jejich paty a ortocentrum.');
  }
  if(key==='midline')return closedPolygon(m,[mid(A,B),mid(B,C),mid(A,C)])?success():fail('Zkontroluj všechny tři střední příčky.');
  if(key.startsWith('circumcircle')){
   return m.curves.some(c=>c.type==='circle'&&[A,B,C].every(q=>Math.abs(G.dist(c.c,q)-c.r)<=LEN)&&pointMatch(m,c.c))?success():fail('Opsaná kružnice musí procházet všemi třemi vrcholy.');
  }
  if(key==='incircle'){
   const sides=[line(A,B),line(B,C),line(C,A)],a=G.dist(B,C),b=G.dist(A,C),c=G.dist(A,B),I=G.mul(G.add(G.add(G.mul(A,a),G.mul(B,b)),G.mul(C,c)),1/(a+b+c));
   return m.curves.some(k=>k.type==='circle'&&near(k.c,I)&&sides.every(l=>Math.abs(lineDist(k.c,l)-k.r)<=LEN)&&pointMatch(m,k.c))?success():fail('Vepsaná kružnice se musí dotýkat všech tří stran uvnitř trojúhelníku.');
  }
  return null;
 }
 const mapped=(p,s)=>label(s.replace(/[A-Z]/g,c=>p.variantSpec?.names?.[c]||c));
 function checkTransform(p,ref,g,m){
  const [chapter,...rest]=p.id.split('-'),key=rest.join('-');
  if(!['axis','cen','pos','rot','hom'].includes(chapter)||!['point','point-negative','point-measured','point-on-line','point-enlarge','point-reduce','point-preimage','segment','line','ray','angle','triangle','quadrilateral','circle'].includes(key))return null;
  const r=n=>findPoint(ref,mapped(p,n)),a=n=>findPoint(m,mapped(p,n)),sourcePoint=q=>q&&actualPoint(m,q);
  let forward,rf;
  const S=r('S'),s=a('S');let factor=1;
  if(chapter==='axis'){
   const o=g.curves.find(c=>c.type==='line'&&c.label==='o'),axis=o&&namedCurve(m,o);
   if(!axis)return null;
   const reflect=(q,l)=>G.sub(G.mul(G.project(q,l.a,l.b),2),q);
   forward=q=>reflect(q,axis);rf=q=>reflect(q,o);forward.flip=rf.flip=-1;
  }else if(chapter==='pos'){
   const P=r('P'),Q=r('Q'),pa=a('P'),qa=a('Q');
   if(!P||!Q||!pa||!qa)return null;
   if(Math.abs(G.dist(P,Q)-G.dist(pa,qa))>LEN)return fail('Zkontroluj délku orientované úsečky posunutí.');
   if(!curveMatch(m,seg(pa,qa)))return fail('Chybí zadaná orientovaná úsečka.');
   forward=q=>G.add(q,G.sub(qa,pa));rf=q=>G.add(q,G.sub(Q,P));
  }else{
   const center=key==='triangle'&&chapter==='hom'?r('C'):S, actual=key==='triangle'&&chapter==='hom'?a('C'):s;
   if(!center||!actual)return null;
   let theta=0;
   const pair=g.points.map(q=>[q,findPoint(ref,q.label+'′')]).find(([q,w])=>w&&G.dist(q,center)>LEN);
   if(chapter==='cen')factor=-1;
   else if(chapter==='rot'||chapter==='hom'){
    let u,v;
    if(key==='point-preimage'){u=r('A′');v=r('A');}else if(pair){[u,v]=pair;}
    if(!u||!v)return null;
    const d=G.sub(u,center),e=G.sub(v,center);
    if(chapter==='rot')theta=Math.atan2(G.cross(d,e),G.dot(d,e));
    else factor=G.dot(d,e)/G.dot(d,d);
   }
   const f=(c,q)=>{const d=G.sub(q,c),co=Math.cos(theta),si=Math.sin(theta);return G.add(c,G.mul({x:d.x*co-d.y*si,y:d.x*si+d.y*co},factor));};
   rf=q=>f(center,q);forward=q=>f(actual,q);
  }
  if(key.startsWith('point')){
   const n=key==='point-preimage'?'A′':'A',q=a(n);
   if(!q)return null;
   if(near(q,forward(q))&&chapter!=='pos')return fail('Zadaný bod nesmí splývat se svým obrazem v této úloze.');
   return pointMatch(m,forward(q))?success():fail('Zkontroluj polohu obrazu vzhledem k danému zobrazení.');
  }
  const answer=ref.curves.filter(c=>c.result),source=[];
  if(!answer.length)return null;
  for(const t of answer){
   const src=g.curves.find(c=>matchCurve(moveCurve(c,rf),t));
   if(!src)return null;
   let found;
   if(src.c){
    const sc=g.points.find(q=>near(q,src.c)),ac=sourcePoint(sc);
    found=m.curves.find(c=>c.type===src.type&&c.c&&(!src.label||c.label===src.label)&&(!ac||near(c.c,ac))&&Math.abs(c.r-src.r)<=LEN);
   }else if(src.type==='line'){
    found=namedCurve(m,src);
   }else{
    const x=g.points.find(q=>near(q,src.a)),y=g.points.find(q=>near(q,src.b)),u=sourcePoint(x),v=sourcePoint(y);
    if(u&&v){const want={...src,a:u,b:v};if(src.type==='segment'&&Math.abs(G.dist(u,v)-G.dist(src.a,src.b))>LEN)return fail('Délka zadané strany či úsečky nesouhlasí.');
     found=m.curves.find(c=>matchCurve(want,c));}
   }
   if(!found)return null;source.push(found);
  }
  // A correctly transformed rhombus is not a solution to a square task.
  // For fully specified quadrilaterals, the four sides alone do not
  // determine the given shape. Check both named diagonals as well, without
  // imposing the reference drawing's position, rotation or handedness.
  // Older variant URLs can describe a generic or under-specified input.
  if(key==='quadrilateral'&&p.shapeType&&(!p.variantSpec||p.variantSpec.specifiedGeometry)){
   for(const [x,y] of [['A','C'],['B','D']]){
    const u=r(x),v=r(y),au=a(x),av=a(y);
    if(!u||!v||!au||!av)return null;
    if(Math.abs(G.dist(u,v)-G.dist(au,av))>LEN)return fail('Zkontroluj tvar a úhly zadaného čtyřúhelníku.');
   }
  }
  if(key==='angle'&&source.length===2){
   const [u,v]=source,expected=g.curves.filter(c=>c.type==='ray');
   if(expected.length>=2&&Math.abs(angle(u.b,u.a,v.b)-angle(expected[0].b,expected[0].a,expected[1].b))>ANG)return fail('Velikost zadaného úhlu nesouhlasí.');
  }
  return source.every(c=>curveMatch(m,moveCurve(c,forward)))?success():fail('Zkontroluj polohu, tvar a všechny strany či ramena obrazu.');
 }
 function check(exercise,ref,given,actual,scene,{locked=false,answer=''}={}){
  const id=exercise.id;
  if(id==='circ-common-nested')return answer==='none'&&givenMatches(given,actual,identity)||answer==='none'&&placements(given,actual,{curves:[]},locked).some(f=>givenMatches(given,actual,f))?success():fail('Urči, zda mají zadané kružnice společnou tečnu.');
  if(/^(?:cen|rot|hom)-fixed-point$|^(?:axis|cen|pos)-fixed-lines?$|^axis-fixed-point$/.test(id)){
   if(answer!=='same')return fail('Urči, zda obraz splývá se vzorem.');
  }
  if(id==='hom-find-coefficient'){
   const s=findPoint(ref,mapped(exercise,'S')),a=findPoint(ref,mapped(exercise,'A')),b=findPoint(ref,mapped(exercise,'A′')),number=Number(String(answer).replace(',','.')),ratio=String(answer).match(/^\s*([−-]?\d+)\s*\/\s*(\d+)\s*$/);
   const k=ratio?Number(ratio[1].replace('−','-'))/Number(ratio[2]):number;
   if(!s||!a||!b||!answer||!Number.isFinite(k)||Math.abs(k-G.dot(G.sub(b,s),G.sub(a,s))/G.dot(G.sub(a,s),G.sub(a,s)))>.005)return fail('Zadej správný koeficient stejnolehlosti.');
  }
  const t=answerTargets(ref,scene);
  if(/^(axis|cen|pos|rot|hom)-angle$/.test(id))t.measures=[];
  if(!t.points.length&&!t.curves.length&&!t.measures.length)return uncertain('Výsledek této úlohy nelze automaticky potvrdit.');
  if(id.startsWith('reg-'))return checkRegular(exercise,ref,given,actual,locked);
  if(/^(tri|quad)-/.test(id)&&!exercise.positioned)return freePolygons(ref,actual)||uncertain();
  if(locked&&!givenMatches(given,actual,identity))return fail('Zkontroluj, zda jsou zadané útvary stále na svém místě.');
  if(id.startsWith('bas-')){const b=checkBasic(exercise,ref,given,actual);if(b)return b;}
  if(!locked){const t=checkTransform(exercise,ref,given,actual);if(t)return t;}
  const fs=locked&&/^(tri|quad)-/.test(id)?placements(given,given,t).filter(f=>givenMatches(given,given,f)&&given.points.every(q=>near(q,f(q)))):placements(given,actual,t,locked);
  let input=false;
  for(const f of fs){
   if(!givenMatches(given,actual,f))continue;input=true;
   if(checkTargets(t,actual,f))return success();
  }
  if(!input&&!locked&&!given.points.length&&!given.curves.length&&freePolygons(ref,actual))return freePolygons(ref,actual);
  if(!input)return locked?fail('Zkontroluj, zda jsou zadané útvary stále na svém místě.'):uncertain();
  return fail();
 }
 return {model,check,matchCurve,checkRegular,polygonMatches,givenMatches,placements,answerTargets,LEN,ANG};
});
