const {test}=require('node:test');
const assert=require('node:assert/strict');
const G=require('./core'),N=require('./advanced'),B=require('./basic-exercises'),R=require('./homothety-exercises'),F=require('./exercise-results'),D=require('./replay-demo');
const by=(scene,label)=>scene.points.find(q=>q.label===label);
const obj=(scene,label)=>scene.objects.find(q=>q.label===label);
const solve=key=>B.build(R.catalogue.find(p=>p.key===key),{points:[],objects:[]},1);
const same=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' ≠ '+b);
const scaled=(S,A,X,n,d=1)=>{
 const a=G.sub(A,S),b=G.sub(X,S);same(b.x,a.x*n/d);same(b.y,a.y*n/d);
};
function curve(scene,o){
 if(o.a&&o.b)return {a:scene.points.find(q=>q.id===o.a),b:scene.points.find(q=>q.id===o.b)};
 if(o.center&&o.through){const c=scene.points.find(q=>q.id===o.center);return {c,r:G.dist(c,scene.points.find(q=>q.id===o.through))};}
 const base=curve(scene,scene.objects.find(q=>q.id===o.base)),at=scene.points.find(p=>p.id===o.through),u=G.sub(base.b,base.a);
 return {a:at,b:G.add(at,o.type==='perp'?{x:-u.y,y:u.x}:u)};
}
const onLine=(scene,p,name)=>{const c=curve(scene,obj(scene,name));same(G.cross(G.sub(p,c.a),G.sub(c.b,c.a)),0);};
const onSegment=(p,a,b)=>{same(G.cross(G.sub(p,a),G.sub(b,a)),0);assert.ok(G.dot(G.sub(p,a),G.sub(b,a))>0);assert.ok(G.dot(G.sub(p,b),G.sub(b,a))<0);};
test('stejnolehlost catalogue is ordered, native, chronological, serializable and highlights the result',()=>{
 assert.equal(R.catalogue.length,18);
 assert.equal(new Set(R.catalogue.map(x=>x.id)).size,18);
 assert.deepEqual([...new Set(R.catalogue.map(x=>x.cat))],['Základní obrazy','Určení stejnolehlosti','Konstrukční úlohy']);
 assert.equal(B.symmetryCatalogue('hom').length,18);
 for(const p of R.catalogue){
  const b=solve(p.key),final=F.addStep(p,b);
  assert.equal(final.construction.steps.at(-1).text,'Zvýraznění výsledku');
  assert.deepEqual(N.at(b.construction,b.construction.steps.length),b.scene,p.id);
  for(const rows of [b.scene.points,b.scene.objects]){
   const names=rows.filter(q=>q.label).map(q=>q.label);assert.equal(new Set(names).size,names.length,p.id);
  }
  const names=b.scene.points.filter(q=>q.label);for(let i=0;i<names.length;i++)for(let j=i+1;j<names.length;j++)assert.ok(!G.near(names[i],names[j]),p.id+' coincident '+names[i].label+' '+names[j].label);
  let prior=N.at(b.construction,0);
  for(const step of b.construction.steps){
   for(const stage of N.microPatches(step)){
    const usable=new Set([...prior.points,...prior.objects,...stage.p,...stage.o].map(x=>x.id));
    for(const q of stage.p)for(const id of [q.dep?.a,q.dep?.b,q.dep?.edge,q.dep?.from,q.dep?.vertex,q.dep?.arm].filter(Boolean))
     assert.ok(usable.has(id),p.id+' '+step.text+' '+id);
    for(const o of stage.o)for(const id of [o.a,o.b,o.center,o.through,o.base,...o.refs??[]].filter(Boolean))
     assert.ok(usable.has(id),p.id+' '+step.text+' '+id);
    prior=N.apply(prior,stage);
   }
  }
  assert.deepEqual(prior,b.scene,p.id);
  assert.deepEqual(N.expand(N.compact({...final.scene,construction:final.construction},{x:0,y:0,scale:42})).state.objects,final.scene.objects);
  const sketch=B.symmetryCatalogue('hom').find(x=>x.id===p.id).sketch;
  assert.ok(sketch.points.some(x=>x[4]===true),p.id);
 }
});
test('all elementary images preserve signed scale and actual equal-radius compass intersections',()=>{
 for(const [key,names,n,d] of [['point-enlarge',['A'],2,1],['point-reduce',['A'],2,3],['point-negative',['A'],-3,2],['segment',['A','B'],3,2],['ray',['A','B'],2,3],['angle',['A','V','B'],-2,1],['triangle',['A','B'],-1,2],['quadrilateral',['A','B','C','D'],3,2],['circle',['S_1','A'],-2,3],['line',['X'],-1,2]]){
  const {scene}=solve(key),S=by(scene,key==='triangle'?'C':'S');
  for(const name of names){
   const X=by(scene,name+'′');scaled(S,by(scene,name),X,n,d);
   assert.equal(X.dep.kind,'intersection');
   assert.ok(scene.objects.some(o=>o.id===X.dep.b&&o.type==='arc'));
  }
  if(key==='circle'){same(curve(scene,obj(scene,'k')).r,1.5);same(curve(scene,obj(scene,'k′')).r,1);}
  if(key==='line'){onLine(scene,by(scene,'X'),'p');onLine(scene,by(scene,'X′'),'p′');}
  if(key==='angle')same(N.angle(by(scene,'A'),by(scene,'V'),by(scene,'B')),N.angle(by(scene,'A′'),by(scene,'V′'),by(scene,'B′')));
 }
 const fixed=solve('fixed-point');assert.equal(fixed.scene.points.length,1);
 const b=solve('find-center');for(const name of ['A','B'])scaled(by(b.scene,'S'),by(b.scene,name),by(b.scene,name+'′'),-3,2);
 const c=solve('find-coefficient');scaled(by(c.scene,'S'),by(c.scene,'A'),by(c.scene,'A′'),-3,2);
});
test('advanced grouped transformations preserve chronology and animated compass/ruler geometry',()=>{
 const b=solve('endpoints-two-lines'),groups=b.construction.steps.filter(x=>x.text.includes('H('));
 assert.equal(groups.length,2);
 for(const [i,s] of groups.entries()){
  assert.ok(s.microsteps?.length>=3,s.text);
  assert.ok(s.patch.o.some(o=>o.type==='parallel'),s.text);
  assert.ok(s.patch.p.some(q=>q.dep?.kind==='intersection'),s.text);
  let current=N.at(b.construction,b.construction.steps.indexOf(s)),items=[];
  for(const patch of N.microPatches(s)){let next=N.apply(N.scene(current),patch);items.push(...D.plan(current,next));current=next;}
  assert.ok(items.some(x=>x.type==='line'||x.type==='ray'),s.text+' no ruler animation');
  assert.ok(items.some(x=>x.type==='arc'),s.text+' no compass animation');
 }
 for(const key of ['triangle-height','inscribed-square','common-tangents']){
  const b=solve(key),groups=b.construction.steps.filter(x=>x.text.includes('H('));
  assert.ok(groups.length>=1);
  for(const s of groups){assert.ok(s.microsteps?.length>=2,s.text);assert.ok(s.patch.p.some(q=>q.dep?.kind==='intersection'),s.text);}
 }
});
test('advanced constraints and all solution branches: similar triangle, inscribed square, external/internal tangents',()=>{
 const first=solve('endpoints-two-lines').scene,K=by(first,'K'),L=by(first,'L');
 onLine(first,K,'p');onLine(first,L,'q');scaled(by(first,'S'),K,L,3,2);
 const tri=solve('triangle-height').scene,a=by(tri,'A'),b=by(tri,'B'),c=by(tri,'C'),f=by(tri,'C_0');
 same(N.angle(a,c,b),Math.PI/3);same(G.dist(b,c)/G.dist(a,c),2/3);
 same(G.dist(c,f),3);onSegment(f,a,b);same(G.dot(G.sub(c,f),G.sub(b,a)),0);
 const s=solve('inscribed-square').scene,A=by(s,'A'),B0=by(s,'B'),C=by(s,'C'),v=['K','L','M','N'].map(x=>by(s,x));
 onSegment(v[0],A,B0);onSegment(v[1],A,B0);onSegment(v[2],B0,C);onSegment(v[3],A,C);
 for(let i=0;i<4;i++){same(G.dist(v[i],v[(i+1)%4]),G.dist(v[0],v[1]));same(G.dot(G.sub(v[(i+1)%4],v[i]),G.sub(v[(i+2)%4],v[(i+1)%4])),0);}
 for(const key of ['circle-centers','common-tangents']){
  const scene=solve(key).scene,S1=by(scene,'S_1'),S2=by(scene,'S_2'),E=by(scene,'S_3'),I=by(scene,'S_4');
  scaled(E,S1,S2,2,5);scaled(I,S1,S2,-2,5);
  same(curve(scene,obj(scene,'k_1')).r,2.5);same(curve(scene,obj(scene,'k_2')).r,1);
  if(key==='common-tangents'){
   const tangents=scene.objects.filter(o=>/^t_\d+$/.test(o.label));assert.equal(tangents.length,4);
   for(let i=1;i<=4;i++){const T=by(scene,'T_'+i),V=by(scene,'V_'+i),t=curve(scene,obj(scene,'t_'+i));
    same(G.dist(S1,T),2.5);same(G.dist(S2,V),1);onLine(scene,T,'t_'+i);onLine(scene,V,'t_'+i);
    same(G.dot(G.sub(T,S1),G.sub(t.b,t.a)),0);same(G.dot(G.sub(V,S2),G.sub(t.b,t.a)),0);
    scaled(i<=2?E:I,T,V,i<=2?2:-2,5);
   }
  }
 }
});

test('integer enlargement and negative integers use successive compass arcs, not length-ratio parallels',()=>{
 const b=solve('point-enlarge'),s=b.scene,S=by(s,'S'),A=by(s,'A'),A1=by(s,'A′');
 assert.equal(s.objects.filter(o=>o.type==='parallel').length,0);
 const arcs=s.objects.filter(o=>o.type==='arc');assert.equal(arcs.length,1);
 assert.equal(arcs[0].center,A.id);same(curve(s,arcs[0]).r,G.dist(S,A));assert.equal(A1.dep.b,arcs[0].id);
 assert.ok(s.objects.some(o=>o.type==='ray'&&o.a===S.id&&o.b===A.id));
 const a=solve('angle').scene;
 for(const n of ['A','V','B']){
  const X=by(a,n),Y=by(a,n+'′'),S=by(a,'S'),l2=a.objects.find(o=>o.id===Y.dep.b),
    U=a.points.find(p=>p.id===l2.center),l1=a.objects.find(o=>o.id===U.dep.b);
  assert.equal(l1.center,S.id);same(curve(a,l1).r,G.dist(S,X));same(curve(a,l2).r,G.dist(S,X));
  same(G.dot(G.sub(U,S),G.sub(X,S)),-(G.dist(S,X)**2));
 }
 assert.equal(a.objects.filter(o=>o.type==='parallel').length,0);
});
test('half-unit is constructed by compass arcs and a midpoint tick then reused in the image transfer',()=>{
 for(const [key,names,k] of [['point-negative',['A'],-3],['segment',['A','B'],3],['line',['X'],-1],['triangle',['A','B'],-1],['quadrilateral',['A','B','C','D'],3]]){
  const b=solve(key),s=b.scene,S=by(s,key==='triangle'?'C':'S');
  for(const name of names){
   const X=by(s,name),Y=by(s,name+'′'),M=by(s,G.midpointLabel(S.label,X.label));
   assert.ok(M.rulerTick&&M.rulerGuide.arcs.length===2);same(G.dist(S,M),G.dist(S,X)/2);
   const midpointArcs=M.rulerGuide.arcs.map(id=>s.objects.find(o=>o.id===id));
   assert.deepEqual(new Set(midpointArcs.map(o=>o.center)),new Set([S.id,X.id]));
   same(curve(s,midpointArcs[0]).r,curve(s,midpointArcs[1]).r);
   let Y0=Y;
   for(let j=0;j<(k>0?1:Math.abs(k));j++){
    const a=s.objects.find(o=>o.id===Y0.dep.b);same(curve(s,a).r,G.dist(S,M));
    Y0=s.points.find(q=>q.id===a.center);
   }
   assert.equal(Y0.id,k>0?X.id:S.id);
  }
  assert.equal(s.objects.filter(o=>o.type==='parallel').length,key==='line'?1:0);
  assert.ok(b.construction.steps.some(step=>step.patch.p.some(p=>p.rulerGuide?.arcs?.length===2)));
 }
});
test('thirds are built on an auxiliary ray with two repeated compass transfers and only one projection per point',()=>{
 const b=solve('point-reduce'),s=b.scene,S=by(s,'S'),A=by(s,'A'),A1=by(s,'A′'),arcs=s.objects.filter(o=>o.type==='arc');
 assert.equal(arcs.length,3);assert.equal(s.objects.filter(o=>o.type==='parallel').length,1);
 const finalArc=s.objects.find(o=>o.id===A1.dep.b),D=s.points.find(q=>q.id===finalArc.center);
 same(G.dist(S,D),G.dist(S,A)/3);same(curve(s,finalArc).r,G.dist(S,D));
 assert.equal(s.objects.find(o=>o.id===D.dep.b).type,'parallel');
 same(curve(s,arcs[0]).r,curve(s,arcs[1]).r);
});
