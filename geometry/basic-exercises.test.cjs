const {test}=require('node:test');
const assert=require('node:assert/strict');
const G=require('./core.js');
const A=require('./advanced.js');
const B=require('./basic-exercises.js');
const solve=key=>B.build(B.catalogue.find(p=>p.key===key),{points:[],objects:[]},1);
const epsilon=1e-8,close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<epsilon,actual+' ≠ '+expected);
const named=(scene,label)=>scene.points.find(p=>p.label===label);

test('all basics provide a sketch and replay using chronological native objects',()=>{
 assert.equal(B.catalogue.length,14);
 for(const p of B.catalogue){
  assert.ok(p.sketch.points.length);
  const b=solve(p.key);
  let current=b.construction.base;
  for(const s of b.construction.steps){
   assert.ok(s.patch.p.length||s.patch.o.length);
   assert.ok(s.patch.o.length<=1);
   const before=new Set([...current.points,...current.objects].map(x=>x.id));
   for(const q of s.patch.p)
    for(const ref of [q.dep?.a,q.dep?.b,q.dep?.edge,q.dep?.from].filter(Boolean))
     assert.ok(before.has(ref),p.id+' '+s.text+' '+ref);
   current=A.apply(current,s.patch);
   const now=new Set([...current.points,...current.objects].map(x=>x.id));
   for(const o of s.patch.o)
    for(const ref of [o.a,o.b,o.center,o.through,o.base].filter(Boolean))
     assert.ok(now.has(ref),p.id+' '+s.text+' '+ref);
  }
  assert.deepEqual(current,b.scene);
  assert.deepEqual(A.expand(A.compact({...b.scene,construction:b.construction},{x:0,y:0,scale:42})).state.objects,b.scene.objects);
 }
});
test('segment axes are constructed by four compass arcs and bisect at a right angle',()=>{
 for(const key of ['midpoint','locus-two-points']){
  const {scene}=solve(key),a=named(scene,'A'),b=named(scene,'B'),m=named(scene,G.midpointLabel('A','B'));
  close(G.dist(a,m),3);close(G.dist(b,m),3);
  assert.equal(scene.objects.filter(o=>o.type==='arc').length,4);
  const u=named(scene,'U'),w=named(scene,'W');
  close(G.dot(G.sub(u,w),G.sub(a,b)),0);
  close(G.dist(u,a),G.dist(u,b));close(G.dist(w,a),G.dist(w,b));
 }
});
test('an angle bisector makes equal angles; exact 60 and 30 degrees are obtained without a protractor',()=>{
 for(const key of ['angle-bisector','angle-60','angle-30','angle-90']){
  const {scene}=solve(key),v=named(scene,'V'),a=named(scene,'A'),x=named(scene,'X'),b=named(scene,'B');
  const angle=(u,w)=>Math.abs(G.angleDelta(Math.atan2(u.y-v.y,u.x-v.x),Math.atan2(w.y-v.y,w.x-v.x)));
  close(angle(a,x),key==='angle-bisector'?angle(x,b):(key==='angle-90'?Math.PI/2:key==='angle-60'?Math.PI/3:Math.PI/6));
  assert.ok(scene.objects.some(o=>o.type==='arc'));
 }
});
test('height, median, midsegment and Thales-ratio constructions are exact',()=>{
 const h=solve('altitude').scene,foot=named(h,'A_0'),b=named(h,'B'),c=named(h,'C');
 close(G.dot(G.sub(foot,named(h,'A')),G.sub(c,b)),0);
 close(G.project(foot,b,c).y,foot.y);
 const med=solve('median').scene,m=named(med,G.midpointLabel('B','C'));
 close(G.dist(m,named(med,'B')),G.dist(m,named(med,'C')));
 const mid=solve('midline').scene,s=named(mid,G.midpointLabel('A','B')),t=named(mid,G.midpointLabel('A','C'));
 close(G.dist(s,t),G.dist(named(mid,'B'),named(mid,'C'))/2);
 close(G.cross(G.sub(s,t),G.sub(named(mid,'B'),named(mid,'C'))),0);
 for(const [key,expected] of [['ratio',2.4],['extend',9],['shorten',4]]){
  const {scene}=solve(key);close(G.dist(named(scene,'A'),named(scene,'X')),expected);
 }
});
test('the two locus offsets are parallel and exactly two centimeters apart from the given line',()=>{
 const {scene}=solve('locus-line');
 const outs=scene.objects.filter(o=>o.type==='parallel');
 assert.equal(outs.length,2);
 close(scene.points.find(p=>p.id===outs[0].through).y,-2);
 close(scene.points.find(p=>p.id===outs[1].through).y,2);
 const point=solve('locus-point').scene;
 assert.equal(point.objects.length,1);
 close(G.dist(named(point,'S'),point.points.find(p=>p.helper)),3);
});
