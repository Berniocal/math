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
  const base={points:[],objects:[]};const r=R.build(p,f,base,A.diff,1,A.angleObject);
  assert.ok(r.construction.steps.length>=3,e.id);
  assert.ok(r.construction.steps.filter(x=>x.patch.p.length+x.patch.o.length+x.patch.r.length>0).length>=3,e.id);
  assert.deepEqual(A.at(r.construction,0),base);
  assert.deepEqual(A.diff(A.at(r.construction,r.construction.steps.length),r.scene),{p:[],o:[],r:[]});
  for(let i=1;i<=p.steps.length;i++){
   const {points,objects}=A.at(r.construction,i),keys=new Set(points.map(p=>p.id));
   for(const o of objects){
    assert.ok(['segment','arc','circle','angle','line','perp','parallel'].includes(o.type));
    for(const k of ['a','b','center','through','vertex','arm','end','foot'])if(o[k])assert.ok(keys.has(o[k]),e.id);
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
 const q=R.build(p,f,zero,A.diff,2,A.angleObject);
 assert.equal(A.at(q.construction,1).points[0].sketch,true);
 assert.ok(q.construction.steps.every(x=>x.patch.p.every(p=>!p.sketch)));
});
test('worksheet constructions are solid black and genuine angle steps use the angle tool model',()=>{
 let actual=0;
 for(const [catalog,library] of fixtures)for(const e of catalog.exercises){
  const [p,f]=get(e.id);
  if(!library.replays[e.id])continue;
  const r=R.build(p,f,{points:[],objects:[]},A.diff,1,A.angleObject);
  for(const step of r.construction.steps) for(const o of step.patch.o){
   assert.equal(o.color,'#000000');assert.equal(o.dash,'solid');
   if(o.type==='angle'){actual++;assert.ok(Math.abs(o.angle)>0&&Math.abs(o.angle)<=Math.PI);}
  }
 }
 assert.ok(actual>=25);
 const [p,f]=get('tri-sus'),r=R.build(p,f,{points:[],objects:[]},A.diff,1,A.angleObject);
 const set=A.at(r.construction,2),angle=set.objects.find(o=>o.type==='angle');
 assert.ok(Math.abs(Math.abs(angle.angle)*180/Math.PI-70)<.001);
 const vertex=set.points.find(p=>p.id===angle.vertex);
 assert.equal(vertex.label,'A');
});
test('label rectangles stay clear of strokes, not just other labels',()=>{
 const segments=[[{x:0,y:0},{x:110,y:100}],[{x:40,y:0},{x:40,y:110}]];
 const text=R.placeLabels([{x:40,y:40,w:64,h:18},{x:44,y:39,w:20,h:18}],segments,{x:0,y:0,right:130,bottom:120});
 for(const l of text)assert.ok(segments.every(([a,b])=>!R.hitsBox(a,b,l.box)));
 assert.ok(text[0].box.r<=text[1].box.l||text[0].box.l>=text[1].box.r||text[0].box.b<=text[1].box.t||text[0].box.t>=text[1].box.b);
});
test('the three repaired source drawings meet the problem measurements',()=>{
 const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' != '+b);
 const pos=(f,l)=>f.points.find(p=>p[2]===l);
 const len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const v=(a,b)=>({x:a[0]-b[0],y:a[1]-b[1]});
 const deg=(a,b,c)=>{const u=v(a,b),w=v(c,b);return Math.acos((u.x*w.x+u.y*w.y)/(Math.hypot(u.x,u.y)*Math.hypot(w.x,w.y)))*180/Math.PI;};
 const x=R.exactStages('tri-r-angles').at(-1), A0=pos(x,'A'),B0=pos(x,'B'),C0=pos(x,'C'),I=pos(x,'I');
 near(x.circles[0][2],1.5);near(deg(A0,B0,C0),55);near(deg(B0,C0,A0),65);
 for(const F of ['P','Q','R'])near(len(pos(x,F),I),1.5);
 const y=R.exactStages('quad-par-efw').at(-1),A1=pos(y,'A'),B1=pos(y,'B'),C1=pos(y,'C'),D1=pos(y,'D'),S=pos(y,'S');
 near(len(A1,C1),4.2);near(len(B1,D1),9.6);near(deg(A1,S,B1),110);
 const z=R.exactStages('quad-quad-3s2d').at(-1),A2=pos(z,'A'),B2=pos(z,'B'),C2=pos(z,'C'),D2=pos(z,'D');
 near(len(A2,B2),5);near(len(B2,C2),4);near(len(C2,D2),5);near(len(A2,C2),7);near(len(B2,D2),6);
});
