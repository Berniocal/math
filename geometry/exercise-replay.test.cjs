const {test}=require('node:test');
const assert=require('node:assert/strict');
const A=require('./advanced.js');
const R=require('./exercise-replay.js');
const fixtures=['tri','quad'].map(k=>[require('./exercises/'+k+'.json'),require('./replays/'+k+'.json')]);
function get(id){
 for(const [x,r] of fixtures){
  const ex=x.exercises.find(p=>p.id===id);if(!ex)continue;
  const raw=r.replays[id];return Array.isArray(raw)?[ex,raw]:[{...ex,steps:raw.steps},raw.frames];
 }
}
test('all 71 replay into native changing drawing steps and reverse correctly',()=>{
 let n=0;
 for(const [cat,library] of fixtures)for(const e of cat.exercises){
  assert.ok(library.replays[e.id]);
  const [p,f]=get(e.id);
  const base={points:[],objects:[]};const r=R.build(p,f,base,A.diff,1);
  assert.equal(r.construction.steps.length,p.steps.length,e.id);
  assert.ok(r.construction.steps.filter(x=>x.patch.p.length+x.patch.o.length+x.patch.r.length>0).length>=3,e.id);
  assert.deepEqual(A.at(r.construction,0),base);
  assert.deepEqual(A.diff(A.at(r.construction,r.construction.steps.length),r.scene),{p:[],o:[],r:[]});
  for(let i=1;i<=p.steps.length;i++){
   const {points,objects}=A.at(r.construction,i),keys=new Set(points.map(p=>p.id));
   for(const o of objects){
    assert.ok(['segment','arc','circle'].includes(o.type));
    for(const k of ['a','b','center','through'])if(o[k])assert.ok(keys.has(o[k]),e.id);
   }
  }
  n++;
 }
 assert.equal(n,71);
});
test('b,c and height: the final stage contains both inequivalent solutions',()=>{
 const [p,f]=get('tri-bc-va');
 assert.equal(f.length,6);
 const z=f.at(-1),a=z.points.find(x=>x[2]==='A');
 const B=z.points.filter(x=>/^B/.test(x[2])),C=z.points.filter(x=>/^C/.test(x[2]));
 for(const b of B){assert.ok(Math.abs(Math.hypot(a[0]-b[0],a[1]-b[1])-4.5)<1e-5);assert.ok(Math.abs(Math.abs(a[1]-b[1])-3.5)<1e-5);}
 for(const c of C)assert.ok(Math.abs(Math.hypot(a[0]-c[0],a[1]-c[1])-5)<1e-5);
 assert.equal(B.length,2);assert.equal(C.length,2);
 const lengths=C.flatMap(c=>B.map(b=>Math.abs(c[0]-b[0]).toFixed(4)));
 assert.equal(new Set(lengths).size,2);
 assert.match(p.steps.at(-1).join(' '),/neshodn|zrcadlov/i);
});
test('the same sidebar can rewind a solution without adding the sketch to the construction steps',()=>{
 const [p,f]=get('tri-sss');
 const zero={points:[{id:'p1',x:10,y:15,label:'A',sketch:true}],objects:[]};
 const q=R.build(p,f,zero,A.diff,2);
 assert.equal(A.at(q.construction,1).points[0].sketch,true);
 assert.ok(q.construction.steps.every(x=>x.patch.p.every(p=>!p.sketch)));
});
