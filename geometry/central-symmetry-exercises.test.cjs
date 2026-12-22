const {test}=require('node:test');
const assert=require('node:assert/strict');
const G=require('./core'),N=require('./advanced'),B=require('./basic-exercises'),C=require('./central-symmetry-exercises'),R=require('./exercise-results');
const byName=(scene,label)=>scene.points.find(q=>q.label===label);
const solve=key=>B.build(C.catalogue.find(p=>p.key===key),{points:[],objects:[]},1);
const same=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' ≠ '+b);
const reflect=(S,a,b)=>{same((a.x+b.x)/2,S.x);same((a.y+b.y)/2,S.y);};
const pointsOf=(scene,o)=>[o.a,o.b].map(id=>scene.points.find(q=>q.id===id));
function curve(scene,o){
 if(o.a&&o.b){const [a,b]=pointsOf(scene,o);return {a,b};}
 const base=curve(scene,scene.objects.find(x=>x.id===o.base)),at=scene.points.find(p=>p.id===o.through);
 const d=G.sub(base.b,base.a);return {a:at,b:G.add(at,o.type==='perp'?{x:-d.y,y:d.x}:d)};
}
const onLine=(p,c)=>same(G.cross(G.sub(p,c.a),G.sub(c.b,c.a)),0);

test('central symmetry chapter stages are chronological, editable and highlight only requested geometry',()=>{
 assert.equal(C.catalogue.length,16);
 assert.equal(new Set(C.catalogue.map(x=>x.id)).size,16);
 assert.ok(C.catalogue.every(x=>x.id.startsWith('cen-')&&x.prompt.startsWith('Je dán')||x.prompt.startsWith('Jsou dány')));
 for(const p of C.catalogue){
  const b=solve(p.key),final=R.addStep(p,b);
  assert.equal(final.construction.steps.at(-1).text,'Zvýraznění výsledku');
  assert.deepEqual(N.at(b.construction,b.construction.steps.length),b.scene,p.id);
  const names=new Set();
  for(const q of b.scene.points.filter(q=>q.label)){assert.ok(!names.has(q.label),p.id+' '+q.label);names.add(q.label);}
  const objectNames=new Set();
  for(const o of b.scene.objects.filter(o=>o.label)){assert.ok(!objectNames.has(o.label),p.id+' '+o.label);objectNames.add(o.label);}
  let prior=N.at(b.construction,0);
  for(const step of b.construction.steps){
   const parts=N.microPatches(step).map(patch=>({text:step.text,patch}));
   for(const stage of parts){
    const usable=new Set([...prior.points,...prior.objects,...stage.patch.p,...stage.patch.o].map(x=>x.id));
    for(const q of stage.patch.p)for(const id of [q.dep?.a,q.dep?.b,q.dep?.edge,q.dep?.from,q.dep?.vertex,q.dep?.arm].filter(Boolean))
     assert.ok(usable.has(id),p.id+' '+stage.text+' '+id);
    for(const o of stage.patch.o)for(const id of [o.a,o.b,o.center,o.through,o.base,...o.refs??[]].filter(Boolean))
     assert.ok(usable.has(id),p.id+' '+stage.text+' '+id);
    prior=N.apply(prior,stage.patch);
   }
  }
  assert.deepEqual(prior,b.scene,p.id);
  assert.deepEqual(N.expand(N.compact({...final.scene,construction:final.construction},{x:0,y:0,scale:42})).state.objects,final.scene.objects);
  if(p.cat==='Konstrukční úlohy'){
   const groups=b.construction.steps.filter(x=>x.text.includes('S(')&&x.text.includes(' → '));
   assert.ok(groups.length>=2,p.id);
   assert.ok(groups.every(x=>Array.isArray(x.microsteps)&&x.microsteps.length>=2),p.id+' no grouped animation');
   assert.ok(groups.every(x=>x.patch.o.some(o=>o.type==='arc')),p.id+' missing physical reflection arc');
   assert.ok(groups.every(x=>x.patch.p.some(q=>q.dep?.kind==='intersection')),p.id+' no compass intersection');
  }
 }
});

test('each basic image preserves central symmetry and arbitrary shapes are drawn from corresponding points',()=>{
 for(const [key,names] of [['point','A'],['segment','AB'],['ray','AB'],['angle','AVB'],['triangle','ABC'],['quadrilateral','ABCD'],['circle',['S_1']]]){
  const {scene}=solve(key),S=byName(scene,'S');
  for(const name of names)reflect(S,byName(scene,name),byName(scene,name+'′'));
  if(key==='circle'){
   const circles=scene.objects.filter(o=>o.type==='circle');
   assert.equal(circles.length,2);
   for(const k of circles)same(G.dist(scene.points.find(p=>p.id===k.center),scene.points.find(p=>p.id===k.through)),1.5);
  }
  if(key==='angle'){
   const a=byName(scene,'A'),v=byName(scene,'V'),b=byName(scene,'B'),
    x=byName(scene,'A′'),w=byName(scene,'V′'),y=byName(scene,'B′');
   same(N.angle(a,v,b),N.angle(x,w,y));
  }
 }
 const {scene}=solve('line'),p=curve(scene,scene.objects.find(o=>o.label==='p')),image=curve(scene,scene.objects.find(o=>o.label==='p′')),S=byName(scene,'S');
 same(G.cross(G.sub(p.a,p.b),G.sub(image.a,image.b)),0);
 onLine(byName(scene,'A'),p);onLine(byName(scene,'A′'),image);reflect(S,byName(scene,'A'),byName(scene,'A′'));
 assert.ok(R.selection(C.catalogue.find(x=>x.key==='fixed-point'),solve('fixed-point').scene).pointRoles.size===1);
 assert.ok(R.selection(C.catalogue.find(x=>x.key==='fixed-line'),solve('fixed-line').scene).objectIds.size===1);
 const find=solve('find-center').scene;
 reflect(byName(find,'S'),byName(find,'A'),byName(find,'A′'));
 const para=solve('complete-parallelogram').scene;
 reflect(byName(para,'S'),byName(para,'A'),byName(para,'C'));
 reflect(byName(para,'S'),byName(para,'B'),byName(para,'D'));
});

test('every line/circle endpoint construction yields all and only valid intersections',()=>{
 const {scene}=solve('endpoints-line-circle'),S=byName(scene,'S_1'),M=byName(scene,'M'),p=curve(scene,scene.objects.find(o=>o.label==='p'));
 const results=scene.objects.filter(o=>o.locusAnswer);
 assert.equal(results.length,2);
 for(let i=1;i<=2;i++){const K=byName(scene,'K_'+i),L=byName(scene,'L_'+i);reflect(M,K,L);same(G.dist(S,K),2.5);onLine(L,p);}
 assert.ok(!G.near(byName(scene,'K_1'),byName(scene,'K_2')));
 assert.equal(Math.sign(byName(scene,'L_1').y),-Math.sign(byName(scene,'L_2').y));
 const other=solve('endpoints-two-lines').scene,K=byName(other,'K'),L=byName(other,'L');
 reflect(byName(other,'M'),K,L);onLine(K,curve(other,other.objects.find(o=>o.label==='p')));onLine(L,curve(other,other.objects.find(o=>o.label==='q')));
});

test('circle-pair parallelogram and both right triangles satisfy every constraint',()=>{
 const {scene}=solve('parallelogram-circles'),A=byName(scene,'A'),B0=byName(scene,'B'),C0=byName(scene,'C'),D=byName(scene,'D'),
 M=byName(scene,'M'),S1=byName(scene,'S_1'),S2=byName(scene,'S_2');
 reflect(M,A,C0);reflect(M,B0,D);same(G.dist(S1,A),2.5);same(G.dist(S1,B0),2.5);same(G.dist(S2,C0),2);same(G.dist(S2,D),2);
 assert.ok(Math.abs(G.cross(G.sub(B0,A),G.sub(D,A)))>1);
 assert.equal(scene.objects.filter(o=>o.locusAnswer).length,4);
 const tri=solve('right-triangle-median').scene,b=byName(tri,'B'),m=byName(tri,G.midpointLabel('A','C'));
 same(G.dist(b,m),4);
 for(let i=1;i<=2;i++){const a=byName(tri,'A_'+i),c=byName(tri,'C_'+i);reflect(m,a,c);same(G.dist(a,b),6);same(G.dot(G.sub(a,c),G.sub(b,c)),0);}
 assert.ok(G.cross(G.sub(b,m),G.sub(byName(tri,'A_1'),m))*G.cross(G.sub(b,m),G.sub(byName(tri,'A_2'),m))<0);
});
