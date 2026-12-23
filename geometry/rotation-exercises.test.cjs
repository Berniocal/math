const {test}=require('node:test');
const assert=require('node:assert/strict');
const G=require('./core'),N=require('./advanced'),B=require('./basic-exercises'),R=require('./rotation-exercises'),F=require('./exercise-results'),D=require('./replay-demo');
const by=(scene,label)=>scene.points.find(q=>q.label===label);
const obj=(scene,label)=>scene.objects.find(q=>q.label===label);
const solve=key=>B.build(R.catalogue.find(p=>p.key===key),{points:[],objects:[]},1);
const same=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' ≠ '+b);
const turned=(S,A,X,n)=>{
 const a=G.sub(A,S),b=G.sub(X,S);same(G.len(a),G.len(b));
 same(G.angleDelta(Math.atan2(G.cross(a,b),G.dot(a,b)),-n*Math.PI/180),0);
};
function curve(scene,o){
 if(o.a&&o.b)return {a:scene.points.find(q=>q.id===o.a),b:scene.points.find(q=>q.id===o.b)};
 const base=curve(scene,scene.objects.find(q=>q.id===o.base)),at=scene.points.find(p=>p.id===o.through),u=G.sub(base.b,base.a);
 return {a:at,b:G.add(at,o.type==='perp'?{x:-u.y,y:u.x}:u)};
}
const onLine=(scene,p,name)=>{const c=curve(scene,obj(scene,name));same(G.cross(G.sub(p,c.a),G.sub(c.b,c.a)),0);};
const equilateral=(A,B,C)=>{same(G.dist(A,B),G.dist(B,C));same(G.dist(B,C),G.dist(C,A));assert.ok(N.area([A,B,C])>.1);};
test('rotation catalogue is ordered, native, chronological, serializable and highlights only requested results',()=>{
 assert.equal(R.catalogue.length,18);
 assert.equal(new Set(R.catalogue.map(x=>x.id)).size,18);
 assert.deepEqual([...new Set(R.catalogue.map(x=>x.cat))],['Základní obrazy','Střed, úhel a doplnění obrazu','Konstrukční úlohy']);
 assert.equal(B.symmetryCatalogue('rot').length,18);
 for(const p of R.catalogue){
  const b=solve(p.key),final=F.addStep(p,b);
  assert.equal(final.construction.steps.at(-1).text,'Zvýraznění výsledku');
  assert.deepEqual(N.at(b.construction,b.construction.steps.length),b.scene,p.id);
  for(const rows of [b.scene.points,b.scene.objects]){
   const names=rows.filter(q=>q.label).map(q=>q.label);assert.equal(new Set(names).size,names.length,p.id);
  }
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
  const sketch=B.symmetryCatalogue('rot').find(x=>x.id===p.id).sketch;
  assert.ok(sketch.points.some(x=>x[4]===true),p.id);
  if(p.key==='find-angle')assert.ok(sketch.angles.some(x=>x[4]===false),p.id);else if(p.key!=='fixed-point')assert.ok(sketch.points.some(x=>x[4]===false),p.id);
 }
});
test('all elementary images preserve the signed angle, distance, segments and angles',()=>{
 for(const [key,names,n] of [['point',['A'],60],['point-negative',['A'],-90],['point-measured',['A'],35],['segment',['A','B'],90],['ray',['A','B'],-60],['angle',['A','V','B'],90],['triangle',['A','B','C'],60],['quadrilateral',['A','B','C','D'],-90],['circle',['S_1'],60],['line',['A','B'],60]]){
  const {scene}=solve(key),S=by(scene,'S');
  for(const name of names)turned(S,by(scene,name),by(scene,name+'′'),n);
  if(key==='circle'){for(const k of scene.objects.filter(q=>q.type==='circle'))same(G.dist(scene.points.find(p=>p.id===k.center),scene.points.find(p=>p.id===k.through)),1.5);}
  if(key==='line'){onLine(scene,by(scene,'A'),'p');onLine(scene,by(scene,'B'),'p');onLine(scene,by(scene,'A′'),'p′');onLine(scene,by(scene,'B′'),'p′');}
  if(key==='angle')same(N.angle(by(scene,'A'),by(scene,'V'),by(scene,'B')),N.angle(by(scene,'A′'),by(scene,'V′'),by(scene,'B′')));
 }
 const fixed=solve('fixed-point');assert.equal(fixed.scene.points.length,1);
 const b=solve('find-center');for(const name of ['A','B'])turned(by(b.scene,'S'),by(b.scene,name),by(b.scene,name+'′'),60);
 const c=solve('find-angle');turned(by(c.scene,'S'),by(c.scene,'A'),by(c.scene,'A′'),-60);
 const square=solve('complete-square').scene,S=by(square,'S');
 for(const [a,b] of [['A','B'],['B','C'],['C','D'],['D','A']])turned(S,by(square,a),by(square,b),90);
});
test('advanced rotations each have one numbered transformation with real sequential compass intersections',()=>{
 for(const p of R.catalogue.filter(p=>p.cat==='Konstrukční úlohy')){
  const b=solve(p.key),groups=b.construction.steps.filter(x=>x.text.includes('R('));
  assert.ok(groups.length>=2,p.id);
  for(const s of groups){
   assert.ok(s.microsteps?.length>=3,p.id+s.text);
   assert.ok(s.patch.o.some(o=>o.type==='arc'),p.id+s.text);
   assert.ok(s.patch.p.some(q=>q.dep?.kind==='intersection'),p.id+s.text);
   let current=N.at(b.construction,b.construction.steps.indexOf(s)),items=[];
   for(const patch of N.microPatches(s)){let next=N.apply(N.scene(current),patch);items.push(...D.plan(current,next));current=next;}
   assert.ok(items.some(x=>x.type==='arc'),p.id+s.text+' no compass animation');
   assert.ok(items.some(x=>x.type==='ray'||x.type==='line'),p.id+s.text+' no ruler animation');
  }
 }
 const b=solve('point-measured');const stages=b.construction.steps.flatMap((s,i)=>D.plan(N.at(b.construction,i),N.at(b.construction,i+1)));
 const mark=stages.findIndex(x=>x.type==='protractorMark'),after=stages.findIndex((x,i)=>i>mark&&x.type==='ray'),arc=stages.findIndex((x,i)=>i>after&&x.type==='arc');
 assert.ok(mark>=0&&after>mark&&arc>after,'protractor, ruler, then compass');
});
test('advanced explicit constraints and all solution branches',()=>{
 const first=solve('endpoints-two-lines').scene,K=by(first,'K'),L=by(first,'L');
 onLine(first,K,'p');onLine(first,L,'q');turned(by(first,'S'),K,L,60);
 const tl=solve('equilateral-lines').scene,A=by(tl,'A');
 for(let i=1;i<=2;i++){const B=by(tl,'B_'+i),C=by(tl,'C_'+i);onLine(tl,B,'p');onLine(tl,C,'q');equilateral(A,B,C);turned(A,B,C,i===1?60:-60);}
 assert.ok(!G.near(by(tl,'B_1'),by(tl,'B_2')));
 const sq=solve('square-lines').scene,a=by(sq,'A'),b=by(sq,'B'),c=by(sq,'C'),d=by(sq,'D');
 onLine(sq,b,'p');onLine(sq,d,'q');turned(a,b,d,90);
 same(G.dist(a,b),G.dist(b,c));same(G.dist(b,c),G.dist(c,d));same(G.dist(c,d),G.dist(d,a));same(G.dot(G.sub(c,b),G.sub(a,b)),0);
 const tc=solve('equilateral-circles').scene,AA=by(tc,'A');
 for(let i=1;i<=2;i++){const B=by(tc,'B_'+i),C=by(tc,'C_'+i);same(G.dist(by(tc,'S_1'),B),2);same(G.dist(by(tc,'S_2'),C),2);equilateral(AA,B,C);turned(AA,B,C,60);}
 assert.ok(!G.near(by(tc,'B_1'),by(tc,'B_2')));
});
