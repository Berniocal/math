const assert=require('node:assert/strict'),{test}=require('node:test');
const B=require('./basic-exercises'),L=require('./locus-combinations'),R=require('./exercise-results');
const solve=p=>B.build(p,{points:[],objects:[]},1);
const eps=1e-7;
const distance=(s,p)=>s.type==='point'?Math.hypot(s.c.x-p.x,s.c.y-p.y):
 s.type==='line'?Math.abs((s.vertical?p.x:p.y)-s.s):Math.abs(Math.hypot(s.c.x-p.x,s.c.y-p.y)-s.r);
const counts=[0,3,2,2,1,2,2,2,2,4,4,8,4,2,2,4,1,2,2,3,1,2,1,1,1,2];
test('classification separates the worksheet chapters without changing legacy URLs',()=>{
 const rows=B.catalogue.filter(p=>p.locusGroup!==undefined);
 assert.ok(rows.every(p=>B.find(p.id)===p&&p.key.startsWith('locus-')));
 assert.deepEqual([...new Set(rows.map(p=>p.locusGroup))].sort(),[0,1,2,3,4,5,6]);
 for(let group=1;group<=4;group++){
  assert.deepEqual([...new Set(rows.filter(p=>p.locusGroup===group).map(p=>p.distanceMode))].sort(),[0,1]);
 }
 assert.equal(B.find('bas-locus-two-line-distances').locusGroup,0);
 assert.equal(B.find('bas-locus-tangent-centers').distanceMode,1);
});
test('new problems retain all solutions, and highlight only matching loci or centers',()=>{
 const actual=[];
 for(const p of B.catalogue.filter(p=>L.cases[p.key])){
  const specs=L.cases[p.key][2],{scene}=solve(p),{objectIds,pointRoles}=R.selection(p,scene);
  const hits=scene.points.filter(x=>pointRoles.has(x.id));
  actual.push(hits.length);
  assert.ok(objectIds.size+hits.length>0,p.id);
  for(const x of hits)for(const s of specs)assert.ok(Math.abs(distance(s,x)-s.d)<eps,p.id+' '+s.name);
  assert.equal(p.prompt.includes('množinu všech středů kružnic'),p.distanceMode===1,p.id);
  if(p.distanceMode===1)assert.ok(hits.every(x=>x.label.startsWith('S_')));
  if(objectIds.size){
   assert.equal(p.key,'locus-parallel-distances');
   const line=scene.objects.find(o=>objectIds.has(o.id)),through=scene.points.find(x=>x.id===line.through);
   for(const s of specs)for(const x of [-10,0,10])assert.ok(Math.abs(distance(s,{x,y:through.y})-s.d)<eps);
  }
  assert.ok(p.sketch.points.some(x=>x[0]==='X')||p.sketch.edges.some(x=>!x[2]));
 }
 assert.deepEqual(actual,counts);
});
test('the final challenges produce actual tangent lines, circles and all four triangles',()=>{
 const G=require('./core'),C=require('./locus-challenges');
 const close=(a,b)=>assert.ok(Math.abs(a-b)<eps,a+' vs '+b);
 for(const [key] of C.entries){
  const p=B.find('bas-'+key),{scene}=solve(p),{objectIds}=R.selection(p,scene);
  const out=scene.objects.filter(o=>objectIds.has(o.id));
  const get=id=>scene.points.find(x=>x.id===id),named=n=>scene.points.find(x=>x.label===n);
  assert.equal(p.locusGroup,6);
  if(key.endsWith('tangents')){
   assert.equal(out.length,2);
   for(const line of out){const a=get(line.a),t=get(line.b),o=named('S');
    close(G.dist(o,t),2.5);close(G.dot(G.sub(o,t),G.sub(a,t)),0);}
  }else if(key.endsWith('right-triangle')){
   assert.equal(out.length,9);
   for(const q of scene.points.filter(x=>/^C_/.test(x.label))){
    const a=named('A'),b=named('B');
    close(Math.abs(q.y),2.4);close(G.dot(G.sub(a,q),G.sub(b,q)),0);
   }
   assert.equal(scene.points.filter(x=>/^C_/.test(x.label)).length,4);
  }else{
   assert.equal(out.length,1);
   const s=get(out[0].center),r=G.dist(s,get(out[0].through)),t=named('T');
   close(G.dist(s,t),r);close(Math.abs(s.y),r);close(s.x,t.x);
   if(key.endsWith('corner'))close(Math.abs(s.x),r);
   else close(G.dist(s,named('A')),r);
  }
 }
});
test('the entire loci chapter describes the givens in words, not in an analytic coordinate frame',()=>{
 const rows=B.catalogue.filter(p=>p.locusGroup!==undefined);
 assert.ok(rows.length>35);
 for(const p of rows){
  const words=p.prompt.replace(/<\/?i>/g,'');
  assert.match(words,/\bSestrojte\b/,p.id);
  assert.doesNotMatch(words,/souřadnic|os[auy] [xy]\b|\b[xy]\s*=|\[\s*[-−]?\d|rovnice přímky/i,p.id);
  assert.ok(!words.includes('undefined'),p.id);
 }
 const prompt=key=>B.find('bas-'+key).prompt.replace(/<\/?i>/g,'');
 assert.match(prompt('locus-parallel-point-tangent'),/Přímky p a q jsou rovnoběžné a vzdálené 6 cm\. Bod A leží mezi nimi, 2 cm od přímky p\./);
 assert.match(prompt('locus-crossing-point-tangent'),/Přímky p a q jsou kolmé\. Na přímce p leží bod A, 2 cm od průsečíku/);
 assert.match(prompt('locus-point-line-circle-tangent'),/na opačných stranách od přímky p, oba 1 cm od ní.*Paty kolmic z bodu A a ze středu S na p jsou od sebe vzdálené 3 cm/);
 assert.match(prompt('locus-parallel-distances'),/od přímky p 1 cm a od přímky q 3 cm/);
});
test('circle centres use S, while O at the intersection of two lines remains O',()=>{
 for(const p of B.catalogue){
  const {scene}=solve(p);
  assert.doesNotMatch(p.prompt,/\bstřed(?:em)? O\b/,p.id);
  for(const circle of scene.objects.filter(o=>o.type==='circle')){
   const center=scene.points.find(q=>q.id===circle.center);
   assert.notEqual(center.label,'O',p.id);
  }
  for(const [a] of p.sketch.circles){
   assert.notEqual(p.sketch.points.find(q=>q[0]===a)?.[3],'O',p.id);
  }
 }
 const l=B.find('bas-locus-crossing-lines'),b=solve(l);
 const O=b.scene.points.find(p=>p.label==='O');
 assert.equal(R.selection(l,b.scene).pointRoles.get(O.id),'excluded');
 const two=B.find('bas-locus-two-circles-tangent');
 assert.match(two.prompt,/S<sub>k<\/sub>.+S<sub>m<\/sub>/);
 const names=solve(two).scene.points.map(p=>p.label);
 for(const name of ['S_{k}','S_{m}','S_1','S_2'])assert.ok(names.includes(name),name);
});
