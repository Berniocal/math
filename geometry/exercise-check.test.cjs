const {test}=require('node:test'),assert=require('node:assert/strict');
const G=require('./core'),B=require('./basic-exercises'),R=require('./exercise-results'),D=require('./exercise-givens'),C=require('./exercise-check'),V=require('./exercise-variants'),P=require('./regular-exercises');
function model(scene){
 const ps=new Map(scene.points.map(p=>[p.id,p])),os=new Map(scene.objects.map(o=>[o.id,o]));
 const point=id=>ps.get(id);
 function curve(k){const [id,i]=k.split(':'),o=os.get(id);if(!o)return null;const p=point;
  if(o.type==='polygon')return {type:'segment',a:p(o.vertices[+i]),b:p(o.vertices[(+i+1)%o.vertices.length])};
  if(o.type==='angle')return {type:'ray',a:p(o.vertex),b:p(i==='arm'?o.arm:o.end)};
  if(o.type==='circle'||o.type==='arc'){const c=p(o.center),a=p(o.through);return {type:o.type,c,r:G.dist(c,a),start:o.startFromThrough?Math.atan2(a.y-c.y,a.x-c.x):o.start||0,sweep:o.sweep??G.TAU};}
  if(o.type==='perp'||o.type==='parallel'){const c=curve(o.base),a=p(o.through),d=G.sub(c.b,c.a);return {type:'line',a,b:G.add(a,o.type==='perp'?{x:-d.y,y:d.x}:d)};}
  if(['line','segment','ray'].includes(o.type))return {type:o.type,a:p(o.a),b:p(o.b)};return null;
 }
 return C.model(scene,point,curve);
}
const rows=[...new Map([...B.catalogue,...B.circleCatalogue(),...B.circleCatalogue(true),...['axis','cen','pos','rot','hom'].flatMap(B.symmetryCatalogue),...P.catalogue].map(p=>[p.id,p])).values()];
function example(p,seed=0){
 p=V.prepare(p,seed,B);const b=V.baked(R.addStep(p,p.id.startsWith('reg-')?P.build(p,{points:[],objects:[]},1):B.build(p,{points:[],objects:[]},1)),p.variantSpec),given=D.split(p,b).starter;
 const ref=model(b.scene),g=model(given);
 return {p,b,given,ref,g,check:(scene,options={})=>C.check(p,ref,g,model(scene),b.scene,options)};
}
test('all native reference answers and variants checked, given-only drawings not marked complete',()=>{
 for(const seed of [0,3000004])for(const p of rows){
  const ex=example(p,seed),answer=p.id==='circ-common-nested'?'none':p.id==='hom-find-coefficient'?'-3/2':'same';
  assert.ok(ex.check(ex.b.scene,{locked:D.available(p),answer}).complete,p.id+' locked '+seed);
  assert.ok(ex.check(ex.b.scene,{answer}).complete,p.id+' free '+seed);
  assert.ok(!ex.check(ex.given,{locked:D.available(p)}).complete,p.id+' given only '+seed);
 }
});
test('wrong circle or wrong radius, hidden helpers and sketches cannot count as solution',()=>{
 const e=example(B.find('bas-locus-point')),b=structuredClone(e.b.scene),k=b.objects.find(o=>o.exerciseResultHighlight),through=b.points.find(q=>q.id===k.through);
 through.x+=.6;assert.equal(e.check(b,{locked:true}).complete,false);
 const sketch=structuredClone(e.b.scene);sketch.objects.find(o=>o.exerciseResultHighlight).sketch=true;
 assert.equal(e.check(sketch,{locked:true}).complete,false);
 const exact=structuredClone(e.b.scene);exact.objects.find(o=>o.exerciseResultHighlight).color='#ff0000';
 assert.equal(e.check(exact,{locked:true}).complete,true);
});
test('arbitrary self-drawn homothety positions and rotation directions are checked',()=>{
 const e=example(B.find('hom-point-reduce')),a={id:'a',label:'A',x:8,y:-3},s={id:'s',label:'S',x:2,y:3},x={id:'x',label:'X',x:6,y:-1};
 assert.ok(e.check({points:[a,s,x],objects:[]}).complete);
 assert.ok(!e.check({points:[a,s,{...x,x:6.5}],objects:[]}).complete);
 const r=example(B.find('rot-point')),rad=Math.PI/3,q={id:'x',label:'X',x:2+6*Math.cos(rad)-6*Math.sin(rad),y:3-6*Math.sin(rad)-6*Math.cos(rad)};
 assert.ok(r.check({points:[a,s,q],objects:[]}).complete);
 assert.ok(!r.check({points:[a,s,{...q,y:q.y+1}],objects:[]}).complete);
});
test('a square can be drawn rotated anywhere but not with a wrong side or missing edge',()=>{
 const e=example(P.catalogue.find(p=>p.id==='reg-4')),c={id:'s',label:'S',x:4,y:6},h={id:'h',helper:true,x:8,y:6};
 const pts=Array.from({length:4},(_,i)=>({...G.radial(c,4,.43+i*Math.PI/2),id:'p'+i,label:'ABCD'[i]}));
 const objects=[{id:'k',type:'circle',center:'s',through:'h'},...pts.map((p,i)=>({id:'s'+i,type:'segment',a:p.id,b:pts[(i+1)%4].id}))];
 assert.ok(e.check({points:[c,h,...pts],objects}).complete);
 assert.ok(!e.check({points:[c,h,...pts],objects:objects.slice(0,-1)}).complete);
 assert.ok(!e.check({points:[c,h,...pts],objects},{locked:true}).complete);
});
