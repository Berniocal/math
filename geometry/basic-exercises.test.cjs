const {test}=require('node:test');
const assert=require('node:assert/strict');
const G=require('./core.js');
const A=require('./advanced.js');
const B=require('./basic-exercises.js');
const solve=key=>B.build(B.catalogue.find(p=>p.key===key),{points:[],objects:[]},1);
const epsilon=1e-8,close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<epsilon,actual+' ≠ '+expected);
const named=(scene,label)=>scene.points.find(p=>p.label===label);

test('all basics provide a sketch and replay using chronological native objects',()=>{
 assert.equal(B.catalogue.filter(p=>p.locusGroup===undefined).length,19);
 for(const p of B.catalogue){
  assert.ok(p.sketch.points.length);
  const b=solve(p.key);
  let current=b.construction.base;
  for(const s of b.construction.steps){
   assert.ok(s.patch.p.length||s.patch.o.length);
   assert.ok(s.patch.o.length<=1||s.text.startsWith('△AB')&&s.patch.o.length===2&&s.patch.o.every(o=>o.type==='segment'));
   const before=new Set([...current.points,...current.objects].map(x=>x.id));
   for(const q of s.patch.p){
    for(const ref of [q.dep?.a,q.dep?.b,q.dep?.edge,q.dep?.from].filter(Boolean))
     assert.ok(before.has(ref),p.id+' '+s.text+' '+ref);
    before.add(q.id);
   }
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
test('the standalone segment axis retains both pairs of compass arcs',()=>{
 for(const key of ['midpoint']){
  const {scene}=solve(key),a=named(scene,'A'),b=named(scene,'B'),m=named(scene,G.midpointLabel('A','B'));
  close(G.dist(a,m),3);close(G.dist(b,m),3);
  const {construction:{steps}}=solve(key),arcs=scene.objects.filter(o=>o.type==='arc');
  assert.equal(arcs.length,4);
  assert.deepEqual(arcs.map(o=>o.center),[a.id,a.id,b.id,b.id]);
  assert.ok(scene.objects.some(o=>o.type==='line'&&o.dash==='dashdot'));
  const arcSteps=steps.map(s=>s.patch.o[0]?.type).flatMap((t,i)=>t==='arc'?[i]:[]);
  const intersections=steps.filter(s=>s.patch.p.some(p=>p.dep?.kind==='intersection'));
  assert.ok(intersections.slice(0,2).every(s=>steps.indexOf(s)>arcSteps[3]));
  for(let i=0;i<2;i++){
   const d=intersections[i].patch.p[0].dep;
   assert.deepEqual([d.a,d.b],[arcs[i].id,arcs[i+2].id]);
  }
  for(const i of [0,2]){
   const [u,v]=arcs.slice(i,i+2);
   assert.ok(Math.abs(G.angleDelta(u.start,v.start))>(u.sweep+v.sweep)/2);
  }
  const u=named(scene,'U'),w=named(scene,'W');
  close(G.dot(G.sub(u,w),G.sub(a,b)),0);
  close(G.dist(u,a),G.dist(u,b));close(G.dist(w,a),G.dist(w,b));
 }
});
test('an angle bisector makes equal angles; exact 60 and 30 degrees are obtained without a protractor',()=>{
 for(const key of ['angle-bisector','angle-60','angle-30','angle-90']){
  const {scene}=solve(key),v=named(scene,'V'),a=named(scene,'A'),b=named(scene,'B');
  const angle=(u,w)=>Math.abs(G.angleDelta(Math.atan2(u.y-v.y,u.x-v.x),Math.atan2(w.y-v.y,w.x-v.x)));
  if(key==='angle-bisector'){
   const x=named(scene,'X');close(angle(a,x),angle(x,b));
   const P=named(scene,'P'),Q=named(scene,'Q');
   assert.equal(P.dep.b,Q.dep.b);
   assert.equal(scene.objects.find(o=>o.id===P.dep.b).center,v.id);
  }else close(angle(a,b),Number(key.slice(6))*Math.PI/180);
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

test('basic sketches distinguish givens and outcomes without drawing the method',()=>{
 const get=id=>B.catalogue.find(p=>p.key===id).sketch;
 for(const {id,sketch:s} of B.catalogue){
  const pts=Object.fromEntries(s.points.map(p=>[p[0],p]));
  assert.ok(s.points.some(p=>p[4])||s.edges.some(e=>e[2]),id+' given');
  assert.ok(s.edges.some(e=>!e[2])||s.circles.some(e=>!e[2])||pts.X,id+' outcome');
  assert.ok(s.edges.every(([a,b])=>pts[a]&&pts[b]),id);
  assert.ok(s.circles.every(([a,b])=>pts[a]&&pts[b]),id);
 }
 const circle=get('locus-point');
 assert.deepEqual(circle.circles,[['S','T',false,'k']]);
 assert.equal(get('locus-line').edges.filter(e=>!e[2]&&['r','s'].includes(e[4])).length,2);
 for(const id of ['midpoint','locus-two-points'])
  assert.ok(get(id).edges.some(e=>e[4]==='o'&&e[6]==='dashdot'));
});

test('basic angle steps use native marks and the arc-shaped Czech notation',()=>{
 for(const degree of [30,45,60,90,120,135,150]){
  const baked=solve('angle-'+degree),last=baked.construction.steps.at(-1),angle=last.patch.o[0];
  assert.equal(last.text,'∡AVB; |∡AVB| = '+degree+'°');
  assert.equal(angle.type,'angle');
  assert.equal(angle.showAngles,false);
  assert.equal(angle.compassConstructed,true);
  close(Math.abs(angle.angle),degree*Math.PI/180);
  const previous=A.at(baked.construction,baked.construction.steps.length-1);
  const preview=require('./replay-demo.js').plan(previous,baked.scene);
  assert.deepEqual(preview.map(i=>i.type),['ray','angleMark']);
  assert.equal(preview.at(-1).noInstrument,true);
 }
 const b=solve('angle-bisector');
 assert.equal(b.construction.steps.at(-1).text,'↦VX; |∡AVX| = |∡XVB|');
 const shown=b.construction.steps.find(s=>s.text==='↦VB; ∡AVB');
 assert.equal(shown.patch.o[0].compassConstructed,undefined);
 close(Math.abs(shown.patch.o[0].angle),68*Math.PI/180);
 assert.equal(b.construction.steps.at(-1).patch.o[0].dash,'dashdot');
 assert.ok(B.find('bas-angle-bisector').sketch.edges.some(e=>e[6]==='dashdot'));
});

test('two labeled altitudes and two labeled medians intersect in their centers; all three midlines are drawn',()=>{
 const sketch=key=>B.catalogue.find(p=>p.key===key).sketch;
 const demo=require('./replay-demo.js');
 for(const [key,prefix,center] of [['altitude','v','H'],['median','t','T']]){
  const baked=solve(key),{scene}=baked,x=named(scene,center);
  assert.deepEqual(sketch(key).edges.map(e=>e[4]).filter(q=>q.startsWith(prefix+'_')),[prefix+'_a',prefix+'_b']);
  assert.ok(sketch(key).points.some(p=>p[3]===center));
  const results=scene.objects.filter(o=>o.label.startsWith(prefix+'_'));
  assert.deepEqual(results.map(o=>o.label),[prefix+'_a',prefix+'_b']);
  assert.deepEqual([x.dep.a,x.dep.b],results.map(o=>o.id));
  for(const [i,o] of results.entries()){
   const p=scene.points.find(p=>p.id===o.a),q=scene.points.find(p=>p.id===o.b);
   close(G.cross(G.sub(p,q),G.sub(x,q)),0);
   if(key==='altitude'){
    const [a,b]=['BC','AC'][i].split('').map(l=>named(scene,l));
    close(G.dot(G.sub(p,q),G.sub(a,b)),0);
   }else{
    close(G.dist(p,x)/G.dist(p,q),2/3);
   }
  }
  if(key==='median'){
   assert.deepEqual(scene.objects.filter(o=>o.type==='arc').map(o=>scene.points.find(p=>p.id===o.center).label),['B','C','A','C']);
   assert.ok(scene.objects.every(o=>o.type!=='line'&&o.type!=='perp'));
   const found=baked.construction.steps.flatMap((step,i)=>step.patch.p.some(p=>p.rulerTick)?[i]:[]);
   assert.equal(found.length,2);
   for(const i of found)
    assert.equal(demo.plan(A.at(baked.construction,i),A.at(baked.construction,i+1))[0].type,'rulerTick');
  }
 }
 const {scene}=solve('midline');
 const sections=scene.objects.filter(o=>o.type==='segment'&&o.width===2);
 assert.equal(sections.length,3);
 assert.equal(sketch('midline').edges.filter(e=>!e[2]).length,3);
 assert.equal(new Set(sections.flatMap(o=>[o.a,o.b])).size,3);
 const refs=[['A','B'],['B','C'],['A','C']].map(([a,b])=>G.dist(named(scene,a),named(scene,b))/2).sort((a,b)=>a-b);
 sections.map(o=>G.dist(scene.points.find(p=>p.id===o.a),scene.points.find(p=>p.id===o.b))).sort((a,b)=>a-b).forEach((value,i)=>close(value,refs[i]));
});

test('midpoint animation guides the pencil along the perpendicular through the actual compass crossings',()=>{
 const demo=require('./replay-demo.js');
 function previewAt(baked,i){return demo.plan(A.at(baked.construction,i),A.at(baked.construction,i+1))[0];}
 for(const key of ['median','midline']){
  const baked=solve(key),{steps}=baked.construction;
  const placements=steps.flatMap((step,i)=>step.patch.p.some(p=>p.rulerTick)?[i]:[]);
  assert.equal(placements.length,key==='median'?2:3);
  assert.ok(baked.scene.objects.every(o=>o.type!=='line'&&o.type!=='perp'),key);
  for(const i of placements){
   const p=steps[i].patch.p[0],guide=previewAt(baked,i);
   assert.equal(guide.type,'rulerTick');assert.equal(guide.instrument,'set-square');
   assert.equal(guide.crossings.length,1);const [x]=guide.crossings;
   assert.ok(p.rulerGuide.arcs.every((key,position)=>key===steps[i-2+position].patch.o[0].id),key);
   close(G.dist(x,guide.edge.a),G.dist(x,guide.edge.b));
   close(G.dot(G.sub(guide.edge.b,guide.edge.a),G.sub(x,p)),0);
   close(G.dist(p,guide.edge.a),G.dist(p,guide.edge.b));
  }
 }
 for(const key of ['midpoint']){
  const baked=solve(key),{steps}=baked.construction, axisIndex=steps.findIndex(s=>s.patch.o[0]?.compassAxis);
  assert.ok(axisIndex>0);
  const axis=previewAt(baked,axisIndex),mark=previewAt(baked,steps.length-1);
  assert.equal(axis.type,'line');assert.equal(axis.appearance.dash,'dashdot');
  assert.equal(mark.type,'rulerTick');assert.equal(mark.instrument,'straight');
  assert.deepEqual(axis.guideCrossings,mark.crossings);
  close(G.cross(G.sub(mark.at,axis.a),G.sub(axis.b,axis.a)),0);
  close(G.dot(G.sub(mark.edge.b,mark.edge.a),G.sub(axis.b,axis.a)),0);
  const axisEarly=A.at(baked.construction,axisIndex);
  assert.equal(axisEarly.objects.filter(x=>x.type==='arc').length,4);
  assert.ok(!axisEarly.objects.some(x=>x.compassAxis));
 }
});

test('each given segment, triangle and circle uses only the native steps it needs',()=>{
 for(const key of ['midpoint','ratio','extend','shorten','locus-thales']){
  const first=solve(key).construction.steps[0];
  assert.equal(first.text,'AB; |AB| = 6 cm');
  assert.deepEqual(first.patch.p.map(p=>p.label),['A','B']);
  assert.equal(first.patch.o[0].type,'segment');
 }
 for(const key of ['altitude','median','midline','incircle','circumcircle','circumcircle-right','circumcircle-obtuse']){
  const first=solve(key).construction.steps.slice(0,4);
  assert.deepEqual(first.map(s=>s.text),key==='circumcircle-right'?['AB','C','BC','AC; |AC| = 6 cm']:['AB','C','BC; |BC| = 6 cm','AC']);
  assert.deepEqual(first[0].patch.p.map(p=>p.label),['A','B']);
 }
 const first=solve('locus-circle-both').construction.steps[0];
 assert.equal(first.text,'k; (S; 4 cm)');
 assert.equal(first.patch.p[0].label,'S');
 assert.equal(first.patch.o[0].type,'circle');
});
test('fresh menu variants change all three ratios while a link fixes the same data and solution',()=>{
 let previous={};
 for(let i=0;i<24;i++){
  const p=B.vary(previous,()=>i/24).filter(p=>p.ratio);
  assert.equal(p.length,3);
  const next=Object.fromEntries(p.map(p=>[p.key,p.id]));
  for(const row of p){
   assert.notEqual(row.id,previous[row.key]);
   const again=B.find(row.id);assert.deepEqual(row,again);
   const ratio=row.ratio;assert.match(row.prompt,new RegExp(ratio.join(' : ')));
   const {scene}=B.build(row,{points:[],objects:[]},1),{x}=named(scene,'X');
   const a=named(scene,'A'),b=named(scene,'B'),length=G.dist(a,b);
   close(x,a.x+length*ratio[0]/(row.key==='ratio'?ratio[0]+ratio[1]:ratio[1]));
  }
  previous=next;
 }
 assert.equal(B.find('bas-extend-1-2'),null);
});
test('locus branches and triangle circles correspond to the mathematical conditions',()=>{
 for(const [key,radii] of [['locus-circle-both',[2.5,4,5.5]],['locus-circle-limit',[2.5,5]],['locus-circle-outer',[2,5]],['locus-tangent-centers',[2,3,4]]]){
  const baked=solve(key),s=baked.scene;
  const found=s.objects.filter(o=>o.type==='circle').map(o=>G.dist(s.points.find(p=>p.id===o.center),s.points.find(p=>p.id===o.through))).sort((a,b)=>a-b);
  assert.deepEqual(found,radii);
  if(key==='locus-circle-limit')assert.match(baked.construction.steps.at(-1).text,/k_1 ∪ \{S\}/);
 }
 const l=solve('locus-two-line-distances').scene;
 const xs=l.points.filter(p=>/^X_/.test(p.label));
 assert.equal(xs.length,4);
 for(const x of xs){close(Math.abs(x.y),3.2);close(Math.abs(x.x*Math.sin(75*Math.PI/180)+x.y*Math.cos(75*Math.PI/180)),1);}
 for(const key of ['circumcircle','circumcircle-right','circumcircle-obtuse','incircle']){
  const {scene:s}=solve(key),O=named(s,key==='incircle'?'S_{V}':'S_{O}'),A=named(s,'A'),B=named(s,'B'),C=named(s,'C');
  const circle=s.objects.find(o=>o.type==='circle'&&o.center===O.id);
  const r=G.dist(O,s.points.find(p=>p.id===circle.through));
  for(const [a,b] of [[A,B],[B,C],[C,A]])close(key==='incircle'?G.dist(O,G.project(O,a,b)):G.dist(O,a),r);
 }
});


test('exact-angle guides extend the given ray at most once and keep AVB across text, sketch and result',()=>{
 const D=require('./replay-demo.js'),both=[45,90,135,150];
 for(const d of [30,45,60,90,120,135,150]){
  const p=B.find('bas-angle-'+d);
  assert.equal(p.prompt,'Je dána polopřímka VA. Pravítkem a kružítkem sestrojte úhel AVB o velikosti '+d+'°.');
  assert.ok(p.sketch.angles.some(a=>a.slice(0,4).join(',')==='A,V,B,'+d));
  const b=solve(p.key),steps=b.construction.steps;
  assert.equal(steps[0].text,'↦VA');
  assert.equal(steps.filter(s=>s.patch.o.some(o=>o.type==='line')).length,Number(both.includes(d)));
  assert.equal(steps.filter(s=>s.patch.o.some(o=>o.type==='angle')).length,1);
  assert.ok(!steps.some(s=>/^↦VZ/.test(s.text)));
  if(both.includes(d)){
   const before=A.at(b.construction,1),after=A.at(b.construction,2),[piece]=D.plan(before,after);
   assert.equal(piece.type,'ray');assert.equal(piece.tool,'line');
   assert.ok(piece.b.x<piece.a.x,'the old right arm must not be redrawn');
  }
  const count=steps.length;
  assert.ok(count<={30:8,45:13,60:5,90:8,120:7,135:13,150:10}[d],p.id+' '+count);
 }
});

test('circumcentres are inside, at the hypotenuse midpoint, and outside respectively',()=>{
 const R=require('./exercise-results.js');
 for(const [key,relation] of [['circumcircle','inside'],['circumcircle-right','on'],['circumcircle-obtuse','outside'],['incircle','inside']]){
  const W=B.catalogue.find(p=>p.key===key),b=solve(key),s=b.scene,inc=key==='incircle';
  const O=named(s,inc?'S_{V}':'S_{O}'),k=s.objects.find(o=>o.label===(inc?'k_{V}':'k_{O}'));
  assert.ok(O&&k&&k.type==='circle'&&k.center===O.id);
  const pts=Array.from('ABC',u=>named(s,u));
  const cross=pts.map((p,i)=>G.cross(G.sub(pts[(i+1)%3],p),G.sub(O,p)));
  if(relation==='inside')assert.ok(cross.every(t=>t>epsilon)||cross.every(t=>t<-epsilon));
  if(relation==='outside')assert.ok(cross.some(t=>t>epsilon)&&cross.some(t=>t<-epsilon));
  if(relation==='on'){
   close(O.x,(pts[1].x+pts[2].x)/2);close(O.y,(pts[1].y+pts[2].y)/2);
   assert.equal(W.sketch.angles.length,1);
   assert.equal(s.objects.filter(o=>o.exerciseRightMark).length,1);
  }
  assert.ok(W.sketch.circles.some(([center,,given,name])=>center===O.label&&name===k.label&&!given));
  const target=R.selection(W,s);assert.ok(target.objectIds.has(k.id)&&target.pointRoles.has(O.id));
 }
});
test('all nonstandalone compass axes use one pair and align the marked set square with the side',()=>{
 const D=require('./replay-demo.js');
 for(const key of ['circumcircle','circumcircle-right','circumcircle-obtuse','locus-two-points','locus-equidistant-and-line','locus-challenge-right-triangle']){
  const b=solve(key),s=b.scene,steps=b.construction.steps;
  const placements=steps.flatMap((step,i)=>step.patch.o.some(o=>o.setSquareBisector)?[i]:[]);
  assert.equal(placements.length,key.startsWith('circumcircle')?2:1,key);
  for(const i of placements){
   const o=steps[i].patch.o[0],base=s.objects.find(q=>q.id===o.base);
   const p=s.points.find(q=>q.id===o.through);
   const pair=steps.slice(i-3,i-1).flatMap(q=>q.patch.o);
   assert.equal(o.dash,'dashdot');
   assert.deepEqual(pair.map(a=>[a.type,a.center]),[['arc',base.a],['arc',base.b]]);
   assert.deepEqual([p.dep.a,p.dep.b],pair.map(a=>a.id));
   const [sh]=D.plan(A.at(b.construction,i),A.at(b.construction,i+1));
   assert.ok(sh.setSquareGuide,key);
   const {edge,crossing}=sh.setSquareGuide;
   close(G.dist(edge.a,crossing),G.dist(edge.b,crossing));
   close(G.dot(G.sub(edge.b,edge.a),G.sub(crossing,G.project(crossing,edge.a,edge.b))),0);
   if(key.startsWith('circumcircle')){
    const opposite=s.points.find(q=>['A','B','C'].includes(q.label)&&![base.a,base.b].includes(q.id));
    const side=G.sub(edge.b,edge.a);
    assert.ok(G.cross(side,G.sub(opposite,edge.a))*G.cross(side,G.sub(crossing,edge.a))<0,key);
   }
  }
 }
});


test('every random acute angle is measured before the end point and second ray appear',()=>{
 const D=require('./replay-demo.js');
 for(const degrees of [...Array.from({length:41},(_,i)=>40+i),90]){
  const p=B.find(degrees===90?'bas-locus-challenge-corner':'bas-angle-bisector-'+degrees);
  const built=B.build(p,{points:[],objects:[]},1),{scene,construction:c}=built;
  const guide=c.steps[1].patch.p[0],{vertex,arm,angle}=guide.protractorGuide;
  assert.equal(c.steps[0].text,'↦VA');
  assert.equal(c.steps[1].text,'|∡AVB| = '+degrees+'°');
  assert.equal(c.steps[2].text,'↦VB; ∡AVB');
  assert.ok(c.steps[1].patch.o.length===0&&guide.helper);
  assert.equal(named(A.at(c,2),'B'),undefined);
  assert.equal(c.steps[2].patch.p[0].label,'B');
  assert.ok(c.steps[2].patch.o.some(o=>o.type==='angle'&&o.vertex===vertex&&o.arm===arm));
  close(angle,-degrees*Math.PI/180);
  assert.deepEqual(D.plan(A.at(c,1),A.at(c,2)).map(p=>p.type),['protractorMark']);
  assert.deepEqual(D.plan(A.at(c,2),A.at(c,3)).map(p=>p.type),['ray','angleMark']);
  const ray=c.steps[2].patch.o[0],V=named(scene,'V'),Bpoint=named(scene,'B');
  assert.equal(ray.end,Bpoint.id);close(G.cross(G.sub(guide,V),G.sub(Bpoint,V)),0);
  if(degrees!==90){
   const X=named(scene,'X');close(Math.atan2(X.y-V.y,X.x-V.x),angle/2);
   assert.equal(p.sketch.angles[0][3],degrees);
  }
  const expanded=A.expand(A.compact({...scene,construction:c},{x:0,y:0,scale:42})).state;
  assert.deepEqual(expanded.construction.steps[1].patch.p[0].protractorGuide,guide.protractorGuide);
 }
});

test('measurements and ratios vary without appearing in the title or changing shared assignments',()=>{
 let last={};
 for(let i=0;i<42;i++){
  const variants=B.vary(last,()=>i/42).filter(p=>p.ratio||p.value!==undefined);
  assert.equal(variants.length,5);
  for(const p of variants){
   assert.notEqual(last[p.key],p.id);assert.deepEqual(B.find(p.id),p);
   assert.ok(!/\d/.test(p.title),p.title);
   if(p.key==='midpoint'){
    assert.ok(p.value>=4&&p.value<=8);
    assert.ok(p.prompt.includes(p.value+' cm'));
    assert.equal(p.sketch.edges[0][5],p.value);
    const b=B.build(p,{points:[],objects:[]},1);
    close(G.dist(named(b.scene,'A'),named(b.scene,'B')),p.value);
   }else if(p.key==='angle-bisector'){
    assert.equal(p.title,'Osa úhlu');assert.ok(p.value>=40&&p.value<=80&&p.prompt.includes(p.value+'°'));
   }else assert.ok(p.prompt.includes(p.ratio.join(' : ')));
  }
  last=Object.fromEntries(variants.map(p=>[p.key,p.id]));
 }
 assert.equal(B.find('bas-angle-bisector-39'),null);
 assert.equal(B.find('bas-angle-bisector-81'),null);
 assert.equal(B.find('bas-midpoint-9'),null);
 assert.ok(B.find('bas-angle-bisector').prompt.includes('68°'));
 assert.ok(B.find('bas-midpoint').prompt.includes('6 cm'));
});
