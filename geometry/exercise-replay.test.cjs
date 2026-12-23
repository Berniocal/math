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
   assert.equal(o.color,'#000000');assert.equal(o.dash,o.setSquareBisector?'dashdot':'solid');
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

test('required measurements and final boundaries match all 71 assignments',()=>{
 // Read the measurements independently from the displayed assignments.
 const spec={
  'tri-sss':'a6 b5 c4.5',
  'tri-sus':'b5 c4 BAC70',
  'tri-usu':'a6 ABC55 BCA65',
  'tri-ssu':'a5 b7 BAC35',
  'tri-abva':'a6 b5 va4',
  'tri-acva':'a6 c5 va4',
  'tri-ab-ta':'a6 b5 ta4.5',
  'tri-a-beta-va':'a6 ABC50 va4',
  'tri-a-alpha-va':'a6 BAC74 va3.5',
  'tri-b-alpha-va':'b5 BAC69 va3.3',
  'tri-b-beta-va':'b5 ABC69 va3.3',
  'tri-a-beta-ta':'a6 ABC50 ta4.5',
  'tri-a-alpha-ta':'a6 BAC74 ta3.5',
  'tri-b-alpha-ta':'b5 BAC69 ta3.6',
  'tri-b-beta-ta':'b5 ABC69 ta3.6',
  'tri-b-gamma-ta':'b5 BCA40 ta3.6',
  'tri-a-va-ta':'a6 va4 ta5',
  'tri-a-va-tb':'a6 va4 tb5',
  'tri-b-va-ta':'b5 va3.3 ta3.6',
  'tri-b-va-tb':'b5 va3.3 tb5',
  'tri-b-va-tc':'b5 va3.3 tc5.2',
  'tri-a-tb-tc':'a6 tb5 tc4.8',
  'tri-a-ta-tb':'a6 ta4.2 tb4.8',
  'tri-3tez':'ta4.1 tb4.7 tc5',
  'tri-circum-ab':'a6 b5 R4',
  'tri-circum-angles':'R4 ABC55 BCA65',
  'tri-r-angles':'r1.5 ABC55 BCA65',
  'tri-r-a-beta':'a6 r1.4 ABC50',
  'tri-circum-a-va':'a6 R4 va3.5',
  'tri-bc-va':'b5 c4.5 va3.5',
  'tri-bc-ta':'b5 c4.5 ta4',
  'quad-sq-a':'a5 square',
  'quad-sq-e':'e4 square',
  'quad-rec-ab':'a7 b4 rectangle',
  'quad-rtrap-acv':'a9 c5 va4 righttrap',
  'quad-itrap-acv':'a10 c6 va4 itrap',
  'quad-rec-ae':'a2.6 e7.8 rectangle',
  'quad-rho-ae':'a4 e7 rho',
  'quad-rho-ef':'e8 f6 rho',
  'quad-par-abalpha':'a7 b4.5 DAB65 par',
  'quad-rho-aalpha':'a5 DAB60 rho',
  'quad-par-ave':'a4.5 e3 va2 par',
  'quad-rec-ew':'e6 w120 rectangle',
  'quad-par-efw':'e4.2 f9.6 w110 par',
  'quad-par-aef':'a4 e8 f7 par',
  'quad-par-abe':'a6 b2.5 e7 par',
  'quad-itrap-adbeta':'a4.6 d6 ABC70 itrap',
  'quad-itrap-acbeta':'a4.6 c4 ABC72 itrap',
  'quad-itrap-abalpha':'a10 b5 DAB60 itrap',
  'quad-itrap-acb':'a10 c6 b5 itrap',
  'quad-trap-acvb':'a9 c5 b4.5 va3.5 trap',
  'quad-trap-acvdelta':'a4.8 c1.8 va3.2 CDA106 trap',
  'quad-trap-acba':'a9 c5 b4.5 DAB60 trap',
  'quad-trap-abcd':'a8 b2.8 c4.7 d4 trap',
  'quad-rtrap-efehfh':'a7.3 d2.5 f6.8 ABC90 trap',
  'quad-trap-aad-e':'a6 d4 e5.7 DAB52 trap',
  'quad-trap-cvef':'c7.5 e4.8 f7.8 va4 trap',
  'quad-kite-abe':'a5 b4 e6 kite',
  'quad-kite-abf':'a5 b4 f6 kite',
  'quad-quad-bcdgd':'b3 c7 d8.2 BCD120 CDA38',
  'quad-quad-mnop':'d6 c4 ADC95 DAB45 BCD66',
  'quad-quad-4se':'a5 b4 c6 d5.5 e7',
  'quad-quad-4sf':'a4.7 b2.4 c4.6 d3.6 f3.8',
  'quad-quad-acdeef':'a7.6 c5 d2 e6.7 f7',
  'quad-quad-3s2d':'a5 b4 c5 e7 f6',
  'quad-quad-adeg-dac':'a3.6 d4 e7 BCD59 DAC60',
  'quad-quad-de-angles-f':'d6.5 e7.5 f6 DAC35 CAB23',
  'quad-quad-rightv':'d2 f8 a6.5 e4 BCD90',
  'quad-quad-abcag':'a6 b5 c7.5 DAB90 BCD78',
  'quad-rho-ev':'e4 va3.7 rho',
  'quad-cyclic-rabc':'a6 b5 c4 R5',
 };
 const diff=(a,b)=>[a.x-b.x,a.y-b.y],mag=([x,y])=>Math.hypot(x,y);
 const dist=(a,b)=>mag(diff(a,b)),cross=([x,y],[X,Y])=>x*Y-y*X,dot=([x,y],[X,Y])=>x*X+y*Y;
 const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
 const angle=(a,b,c)=>{const u=diff(a,b),v=diff(c,b);return Math.atan2(Math.abs(cross(u,v)),dot(u,v))*180/Math.PI;};
 const h=(a,b,c)=>Math.abs(cross(diff(a,b),diff(c,b)))/dist(a,b);
 const approx=(a,b,tol=.004)=>Math.abs(a-b)<tol;
 const parallel=(a,b,c,d)=>Math.abs(cross(diff(a,b),diff(c,d)))<.001;
 const crosses=(a,b,c,d)=>{
  const side=(a,b,c)=>cross(diff(b,a),diff(c,a));
  return side(a,b,c)*side(a,b,d)<0&&side(c,d,a)*side(c,d,b)<0;
 };
 for(const [catalog] of fixtures)for(const e of catalog.exercises){
  const [p,f]=get(e.id),r=R.build(p,f,{points:[],objects:[]},A.diff,1,A.angleObject);
  const pts=new Map(r.scene.points.map(p=>[p.id,p]));
  const outlines=r.construction.steps.flatMap(s=>s.outlines);
  assert.ok(outlines.length&&spec[e.id],e.id);
  for(const {vertices,edges} of outlines){
   assert.ok(edges.every(id=>r.scene.objects.some(o=>o.id===id)),e.id);
   const v=vertices.map(id=>pts.get(id)),[a,b,c,d]=v;
   const byName=Object.fromEntries(v.map((p,i)=>['ABCD'[i],p]));
   const AB=dist(a,b),BC=dist(b,c),AC=dist(a,c),area2=Math.abs(cross(diff(b,a),diff(c,a)));
   const values={a:BC,b:AC,c:AB,va:h(b,c,a),ta:dist(a,mid(b,c)),tb:dist(b,mid(a,c)),tc:dist(c,mid(a,b)),
    R:AB*BC*AC/(2*area2),r:area2/(AB+BC+AC)};
   const types={};
   if(d){
    assert.ok(!crosses(a,b,c,d)&&!crosses(a,d,b,c),e.id);
    const CD=dist(c,d),AD=dist(a,d),BD=dist(b,d),u=diff(c,a),w=diff(d,b);
    Object.assign(values,{a:AB,b:BC,c:CD,d:AD,e:AC,f:BD,va:h(a,b,d),w:Math.atan2(Math.abs(cross(u,w)),dot(u,w))*180/Math.PI});
    const trap=parallel(a,b,c,d),par=trap&&parallel(a,d,b,c),right=approx(angle(d,a,b),90,.05);
    Object.assign(types,{trap,par,rho:par&&approx(AB,BC),square:par&&right&&approx(AB,BC),rectangle:par&&right,
     itrap:trap&&approx(BC,AD),righttrap:trap&&(right||approx(angle(a,b,c),90,.05)),
     kite:(approx(AB,AD)&&approx(BC,CD))||(approx(AB,BC)&&approx(AD,CD))});
    if(e.id==='quad-cyclic-rabc'){
     const center=r.scene.points.find(p=>p.label==='S');
     assert.ok(v.every(p=>approx(dist(p,center),5)),e.id);
     values.R=dist(a,center);
    }
   }
   for(const term of spec[e.id].split(' ')){
    const pair=term.match(/^([A-Za-z]+)([\d.]+)$/);
    if(!pair){assert.ok(types[term],e.id+' '+term);continue;}
    const [,key,raw]=pair,expected=Number(raw);
    let actual=key.length===3?angle(...[...key].map(n=>byName[n])):values[key];
    if(key==='w'&&Math.abs(180-actual-expected)<Math.abs(actual-expected))actual=180-actual;
    assert.ok(approx(actual,expected,key.length===3||key==='w'?.055:.004),e.id+' '+key+' '+actual+' ≠ '+expected);
   }
  }
 }
});
test('radius-transfer arcs retain all their named contacts and persist in every catalogue replay',()=>{
 const mod=a=>(a%(2*Math.PI)+2*Math.PI)%(2*Math.PI);
 let arcCount=0,fullCount=0;
 for(const [catalog] of fixtures)for(const e of catalog.exercises){
  const [p,f]=get(e.id),source=R.exactStages(e.id,f)||f,frames=R.compassStages(source);
  const end=frames.at(-1),witnesses=source.flatMap(f=>f.points.filter(q=>q[2]));
  for(const frame of source)for(const [x,y,r] of frame.circles)assert.ok(end.circles.some(c=>c[0]===x&&c[1]===y&&c[2]===r),e.id);
  for(const [x,y,r,mode,start,sweep] of end.circles){
   if(mode==='given'||mode==='thinCircle'){assert.ok(!Number.isFinite(sweep),e.id);fullCount++;}
   if(!Number.isFinite(sweep))continue;
   arcCount++;
   const on=witnesses.filter(([a,b])=>Math.abs(Math.hypot(a-x,b-y)-r)<.002);
   assert.ok(on.length&&on.every(([a,b])=>mod(Math.atan2(b-y,a-x)-start)<sweep),e.id);
  }
  const r=R.build(p,f,{points:[],objects:[]},A.diff,1,A.angleObject),last=new Set(r.scene.objects.map(o=>o.id));
  for(const step of r.construction.steps)for(const o of step.patch.o)if((o.type==='circle'||o.type==='arc')&&!o.exerciseRightMark)assert.ok(last.has(o.id),e.id);
 }
 assert.ok(arcCount>50&&fullCount>0);
});
test('two noncongruent solutions are closed in order in each of the three base-height examples',()=>{
 for(const id of ['tri-bc-va','tri-abva','tri-acva']){
  const [p,f]=get(id),r=R.build(p,f,{points:[],objects:[]},A.diff,1,A.angleObject);
  const outlines=r.construction.steps.flatMap(s=>s.outlines),at=x=>r.scene.points.find(p=>p.id===x);
  assert.equal(outlines.length,2,id);
  const labels=outlines.map(out=>out.vertices.map(v=>at(v).label).join(''));
  const sides=outlines.map(({vertices})=>{
   const vs=vertices.map(at);return vs.map((v,i)=>Math.hypot(v.x-vs[(i+1)%3].x,v.y-vs[(i+1)%3].y)).sort((a,b)=>a-b).map(a=>a.toFixed(5)).join();
  });
  assert.equal(new Set(sides).size,2,id);
  if(id==='tri-bc-va'){
   assert.deepEqual(labels,['AB₁C₁','AB₂C₁']);
   assert.equal(r.scene.objects.filter(o=>o.type==='arc'&&!o.exerciseRightMark).length,2);
  }
 }
});

test('screen label placement keeps clear of strokes, notes, and previous labels',()=>{
 const A={x:0,y:50},B={x:100,y:50},note={l:0,r:45,t:0,b:70};
 const labels=[{x:55,y:50,w:14,h:14},{x:55,y:50,w:13,h:14},{x:80,y:26,w:16,h:20}];
 const q=R.placeReadableLabels(labels,[[A,B,3]],{x:0,y:0,right:100,bottom:100},[note]);
 const box=(p,i)=>({l:p.x-labels[i].w/2,r:p.x+labels[i].w/2,t:p.y-labels[i].h/2,b:p.y+labels[i].h/2});
 assert.ok(q.every((p,i)=>p&&!R.hitsBox({x:0,y:47},{x:100,y:47},box(p,i))&&!R.hitsBox({x:0,y:53},{x:100,y:53},box(p,i))));
 assert.ok(q.every((p,i)=>box(p,i).l>note.r));
 assert.notDeepEqual(q[0],q[1]);assert.deepEqual(q[2],{x:80,y:26});
});

test('midpoint extensions reuse eligible rays or use a real line and a compass arc, not a transform',()=>{
 const cases=[
  ['tri-bc-ta','C','M','B'],['tri-b-va-ta','B_1','M_1','C'],['tri-b-va-ta','B_2','M_2','C'],['tri-b-alpha-ta','B','M','C'],
  ['tri-a-va-tb','A_1','N_1','C'],['tri-a-va-tb','A_2','N_2','C'],['tri-b-gamma-ta','B_1','M_1','C'],['tri-b-gamma-ta','B_2','M_2','C'],['tri-a-ta-tb','A','N','C'],['tri-b-beta-ta','C′','A','C'],
  ['tri-b-va-tc','B_1','M_1','A'],['tri-b-va-tc','B_2','M_2','A'],['tri-3tez','A','S','B'],['tri-3tez','T′','S','T'],
  ['quad-par-aef','C','S','A'],['quad-par-aef','D','S','B']
 ];
 for(const [id,target,middle,source] of cases){
  const [p,f]=get(id),r=R.build(p,f,{points:[],objects:[]},A.diff,1,A.angleObject);
  const pts=new Map(r.scene.points.map(q=>[q.id,q]));
  const P=r.scene.points.find(q=>q.label===target),d=P.worksheetTransfer;
  const M=pts.get(d.center),X=pts.get(d.source);
  assert.equal(M.label,middle,id);assert.equal(X.label,source,id);
  const line=r.scene.objects.find(o=>o.id===d.line),arc=r.scene.objects.find(o=>o.id===d.arc);
  assert.ok(['line','perp','parallel'].includes(line.type)||line.type==='angle'&&['arm','end'].includes(d.arm),id);assert.equal(arc.type,'arc',id);
  if(id==='tri-b-beta-ta'){
   assert.equal(d.arm,'arm');assert.equal(line.vertex,X.id);assert.equal(line.arm,M.id);
   assert.ok(!r.scene.objects.some(o=>o.type==='line'&&o.a===X.id&&o.b===M.id));
  }
  assert.equal(arc.worksheetRadiusRef,X.id,id);
  assert.ok(Math.hypot(P.x+X.x-2*M.x,P.y+X.y-2*M.y)<.003,id);
  assert.ok(arc.sweep<Math.PI&&arc.sweep>0,id);
 }
});

test('both analytic roots close separately and give different side lengths in eight additional worksheets',()=>{
 const expected={
  'tri-b-va-ta':[4.635,10.390],'tri-b-va-tb':[2.842,6.598],'tri-b-va-tc':[6.106,13.619],
  'tri-a-va-tb':[4.903,21.540],'tri-b-gamma-ta':[4.417,10.904],
  'tri-circum-ab':[1.377,7.991],'quad-par-ave':[3.021,7.027],'quad-trap-acvb':[3.691,7.673],
 };
 for(const [id,lengths] of Object.entries(expected)){
  const [p,f]=get(id),r=R.build(p,f,{points:[],objects:[]},A.diff,1,A.angleObject);
  const completed=r.construction.steps.filter(s=>s.outlines.length);
  assert.deepEqual(completed.map(s=>s.outlines.length),[1,1],id);
  const points=new Map(r.scene.points.map(q=>[q.id,q]));
  const measured=completed.map(s=>{
   const [a,b,c,d]=s.outlines[0].vertices.map(key=>points.get(key));
   const [x,y]=id==='quad-trap-acvb'?[a,d]:id==='tri-circum-ab'?[a,b]:id==='tri-a-va-tb'?[a,c]:[b,c];
   return Math.hypot(x.x-y.x,x.y-y.y);
  }).sort((a,b)=>a-b);
  measured.forEach((value,i)=>assert.ok(Math.abs(value-lengths[i])<.001,id+' '+value));
  if(id==='tri-b-va-tc'){
   const mid=points.values().find(p=>p.label==='N');
   const i=r.construction.steps.findIndex(s=>s.patch.p.some(p=>p.id===mid.id&&p.label));
   assert.ok(i>=0&&i<r.construction.steps.findIndex(s=>s.patch.o.some(o=>o.type==='perp'&&o.through===mid.id)),id);
  }
 }
});
test('side label boxes must be outside for both windings, including concave outlines',()=>{
 const rect=[{x:0,y:0},{x:120,y:0},{x:120,y:100},{x:0,y:100}];
 const top={l:45,r:75,t:-26,b:-8},inside={l:45,r:75,t:4,b:23};
 for(const [poly,index] of [[rect,0],[rect.slice().reverse(),2]]){
  const edge=R.polygonSideGeometry(poly,index);
  assert.ok(R.outsideSideBox(poly,edge,top));
  assert.ok(!R.outsideSideBox(poly,edge,inside));
  const [placed]=R.placeReadableLabels([{x:60,y:4,w:30,h:14,accept:box=>R.outsideSideBox(poly,edge,box)}],[],
   {x:-100,y:-100,right:200,bottom:200});
  assert.ok(placed.y+7<=-1);
 }
 const concave=[{x:0,y:0},{x:100,y:0},{x:100,y:25},{x:25,y:25},{x:25,y:75},{x:100,y:75},{x:100,y:100},{x:0,y:100}];
 const notch=R.polygonSideGeometry(concave,2);
 assert.ok(R.outsideSideBox(concave,notch,{l:48,r:62,t:33,b:43}));
 assert.ok(!R.outsideSideBox(concave,notch,{l:48,r:62,t:80,b:90}),'do not cross into another lobe');
});

test('line labels favor a clear visible border and stay next to the correct stroke',()=>{
 const bounds={x:5,y:5,right:795,bottom:495};
 for(const [a,b] of [[{x:-900,y:230},{x:1200,y:230}],[{x:340,y:-700},{x:340,y:1300}],[{x:-500,y:-500},{x:1600,y:1100}]]){
  const stroke=[a,b,2],seats=R.lineLabelSeats([a,b],bounds,22,18);
  assert.ok(seats.seats.length>=2);
  const [first]=seats.seats;
  const [at]=R.placeReadableLabels([{...first,w:22,h:18,...seats}],[stroke],bounds,
   [{l:first.x-26,r:first.x+26,t:first.y-26,b:first.y+26}]);
  assert.ok(at&&Math.hypot(at.x-first.x,at.y-first.y)>35);
  assert.ok(Math.min(at.x-bounds.x,bounds.right-at.x,at.y-bounds.y,bounds.bottom-at.y)<40);
 }
 assert.equal(R.lineLabelSeats([{x:0,y:-11},{x:800,y:-11}],bounds,22,18),null);
});
test('the square, rhombus and kite guide use one compass pair and the marked set square',()=>{
 const D=require('./replay-demo.js'),G=require('./core.js');
 for(const id of ['quad-sq-e','quad-rho-ef','quad-kite-abf']){
  const [p,f]=get(id),r=R.build(p,f,{points:[],objects:[]},A.diff,1,A.angleObject);
  const i=r.construction.steps.findIndex(s=>s.patch.o.some(o=>o.setSquareBisector));
  assert.ok(i>=3,id);
  const old=A.at(r.construction,i),after=A.at(r.construction,i+1);
  const o=after.objects.find(o=>o.setSquareBisector),base=after.objects.find(p=>p.id===o.base);
  const arcs=old.objects.filter(o=>o.type==='arc');
  assert.equal(arcs.length,2,id);
  assert.deepEqual(new Set(arcs.map(o=>o.center)),new Set([base.a,base.b]),id);
  const shape=D.plan(old,after).find(piece=>piece.setSquareGuide);
  assert.ok(shape,id);
  const {edge,crossing}=shape.setSquareGuide;
  assert.ok(Math.abs(G.dist(edge.a,crossing)-G.dist(edge.b,crossing))<1e-8,id);
 }
});
test('atlas circle centres are S from their first replay step; vertex O of MNOP is not renamed',()=>{
 let checked=0;
 for(const [catalog,library] of fixtures)for(const e of catalog.exercises){
  for(const [key] of e.sketch.circles||[])assert.notEqual(e.sketch.points.find(p=>p[0]===key)?.[3],'O',e.id+' sketch');
  assert.doesNotMatch(e.prompt,/\bstřed(?:em)? O\b/,e.id);
  if(!library.replays[e.id])continue;
  const [p,f]=get(e.id),b=R.build(p,f,{points:[],objects:[]},A.diff,1,A.angleObject);
  for(const c of b.scene.objects.filter(o=>o.type==='circle')){
   const owner=b.scene.points.find(q=>q.id===c.center);
   assert.notEqual(owner.label,'O',e.id);
   if(owner.label==='S'||owner.label==='S_{V}'){
    checked++;
    for(const step of b.construction.steps){
     const patch=step.patch.p.find(q=>q.id===owner.id);
     if(patch)assert.equal(patch.label,owner.label,e.id);
    }
   }
  }
  if(e.id==='quad-quad-mnop')assert.ok(b.scene.points.some(p=>p.label==='O'));
 }
 assert.ok(checked>=8);
});
test('a sketch line finishes exactly at both edges of its own frame, never at the defining points',()=>{
 const box={x:10,y:20,right:340,bottom:260};
 for(const [a,b,ends] of [
  [{x:100,y:140},{x:140,y:140},[{x:10,y:140},{x:340,y:140}]],
  [{x:100,y:140},{x:100,y:120},[{x:100,y:260},{x:100,y:20}]],
  [{x:100,y:140},{x:120,y:160},[{x:10,y:50},{x:220,y:260}]],
 ])assert.deepEqual(R.sketchLineEnds(a,b,box),ends);
 assert.equal(R.sketchLineEnds({x:0,y:0},{x:0,y:100},box),null);
 const B=require('./basic-exercises'),recipes=[...B.catalogue,...B.circleCatalogue(false),...B.circleCatalogue(true),...['axis','cen','pos','rot','hom'].flatMap(B.symmetryCatalogue)];
 const count=id=>recipes.find(p=>p.id===id).sketch.edges.filter(e=>e[8]==='line').length;
 assert.equal(count('bas-midpoint'),1);assert.equal(count('bas-locus-line'),3);assert.equal(count('pos-shortest-bridge'),2);
 assert.equal(count('pos-segment'),0);assert.equal(count('pos-angle'),0);
});
