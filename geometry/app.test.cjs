const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const G=require('./core.js');
class Node {
 constructor(id=''){this.id=id;this.value='';this.checked=true;this.dataset={};this.style={};this.children=[];this.events={};this.classList={toggle(){}};}
 setAttribute(k,v){this[k]=String(v);} appendChild(n){this.children.push(n);return n;} replaceChildren(){this.children=[];} addEventListener(k,fn){(this.events[k]??=[]).push(fn);} removeEventListener(){} setPointerCapture(){} hasPointerCapture(){return false;} querySelectorAll(){return [];} focus(){} select(){} getBoundingClientRect(){return {x:0,y:0,left:0,top:0,width:900,height:550};}
}
function app(){const nodes=new Map(),get=id=>{if(!nodes.has(id))nodes.set(id,new Node(id));return nodes.get(id);};
 const document={getElementById:get,querySelectorAll:()=>[],createElementNS:()=>new Node(),createElement:()=>new Node(),createTextNode:s=>({textContent:s}),addEventListener(){},documentElement:new Node()};
 const window={Geometry:G,GeometryAdvanced:require('./advanced.js'),GeometryExerciseVariants:require('./exercise-variants.js'),GeometryNotes:require('./notes.js'),GeometryPictures:require('./pictures.js'),GeometryShapes:require('./shapes.js'),addEventListener(){}};const context=vm.createContext({window,document,localStorage:{getItem:()=>null,setItem(){}},ResizeObserver:class{observe(){}},requestAnimationFrame:()=>1,setTimeout:()=>1,console,Math,Blob,URL,URLSearchParams,location:{hash:''},innerHeight:900});
 let source=fs.readFileSync(__dirname+'/app.js','utf8');source=source.replace(/\}\)\(\);\s*$/,"globalThis.api={getState:()=>state,setState:s=>{state=s;invalidate();},initial,rulerLength,point,curve,createPoint,addObject,makeTwoPoint,makeConstraint,parts,snap,validData,normalize,undo,redo,transact,deleteSelection,select:id=>selected=id,setTool,editProperty,makeAngle,segmentEndpoint,lockSegment,measurementSummary,recordConstruction,showReplay,leaveReplay,validConstruction,beginShape,prepareShape,placementPoints,commitShape,rotatePlacement,rotateSelected,labelDescriptor,labelVisible,setPointLabels,setCurveLabels,snapRotation,parallelInstrumentGeometry,selectedIds,clearDrawing,setElementVisibility,pointIsShown,curves,applyGlobalLabels,roundedMeasurement,fractionDigits,markForPoint,toggleSketch,indexedCurveLabel,perpendicularMark,constructionBaseName,appendNotation,render};})();");vm.runInContext(source,context);context.api.node=get;return context.api;
}
function triangle(a){const s=a.initial();s.nextId=5;s.points=[{id:'p1',x:-3,y:1,label:'A',owner:'o4',style:{color:'#355fe0',width:2}},{id:'p2',x:3,y:1,label:'B',owner:'o4',style:{color:'#355fe0',width:2}},{id:'p3',x:1,y:-3,label:'C',owner:'o4',style:{color:'#355fe0',width:2}}];s.objects=[{id:'o4',type:'polygon',vertices:['p1','p2','p3'],label:'ABC',color:'#355fe0',width:2,dash:'solid',sideLabels:['c','a','b']}];a.setState(s);return s;}
const near=(p,q)=>assert.ok(G.dist(p,q)<1e-7,JSON.stringify({p,q}));
test('median and its midpoint are named and remain attached when the triangle moves',()=>{
 const a=app(),s=triangle(a);const mid=a.snap({x:0,y:1});assert.equal(mid.dep.kind,'ratio');assert.equal(mid.dep.t,.5);
 const o=a.makeTwoPoint('segment',{existing:'p3',...a.point('p3')},mid);assert.equal(o.label,'t_c');const p=s.points.find(p=>p.id===o.b);assert.equal(p.label,'S_{AB}');near(a.point(p.id),{x:0,y:1});
 for(const p of s.points.filter(p=>p.owner)){p.x+=2;p.y-=3;}near(a.point(o.b),{x:2,y:-2});
 assert.ok(a.validData(s));
});
test('height uses an exact foot on the supporting side and names both objects',()=>{
 const a=app(),s=triangle(a),o=a.makeConstraint('perp','o4:1',{existing:'p1',...a.point('p1')});assert.equal(o.label,'v_a');assert.equal(s.points.find(p=>p.id===o.foot).label,'A_0');const base=a.curve('o4:1'),height=a.curve(o.id);assert.ok(Math.abs(G.dot(G.sub(base.b,base.a),G.sub(height.b,height.a)))<1e-8);near(a.point(o.foot),G.project(a.point('p1'),base.a,base.b));assert.ok(a.validData(s));
});
test('both diagonals receive e/f, and fractions can be disabled independently',()=>{
 const a=app(),s=triangle(a);s.points.push({id:'p5',x:-3,y:-3,label:'D',owner:'o4',style:{color:'#355fe0',width:2}});s.nextId=6;s.objects[0].vertices.push('p5');s.objects[0].sideLabels=['','','',''];
 const ac=a.makeTwoPoint('segment',{existing:'p1',...a.point('p1')},{existing:'p3',...a.point('p3')});assert.equal(ac.label,'e');const bd=a.makeTwoPoint('segment',{existing:'p2',...a.point('p2')},{existing:'p5',...a.point('p5')});assert.equal(bd.label,'f');
 s.settings.parts=[2,3,4,5,8];assert.ok(a.parts().some(p=>p.dep.t===.125));s.settings.snapParts=false;assert.equal(a.parts().length,0);
});
test('intersection points recompute, invalid intersections disappear, and circles support snapping',()=>{
 const a=app(),s=a.initial();a.setState(s);const p=(x,y)=>a.createPoint({x,y}),h=a.addObject({type:'line',a:p(-3,0),b:p(3,0)}),v=a.addObject({type:'line',a:p(1,-3),b:p(1,3)});const hit=a.snap({x:1.01,y:.01});assert.equal(hit.dep.kind,'intersection');const id=a.createPoint(hit);near(a.point(id),{x:1,y:0});s.points.find(p=>p.id===v.a).x=2;s.points.find(p=>p.id===v.b).x=2;near(a.point(id),{x:2,y:0});
 s.points.find(p=>p.id===v.a).x=-3;s.points.find(p=>p.id===v.a).y=1;s.points.find(p=>p.id===v.b).x=3;s.points.find(p=>p.id===v.b).y=1;assert.equal(a.point(id),null);
 const c=a.addObject({type:'circle',center:p(0,0),through:p(2,0)});assert.equal(G.intersections(a.curve(c.id),a.curve(h.id)).length,2);
});
test('undo/redo and cascading deletion preserve construction integrity',()=>{
 const a=app(),s=triangle(a);a.transact(()=>a.makeConstraint('perp','o4:1',{existing:'p1',...a.point('p1')}));assert.equal(a.getState().objects.length,2);a.undo();assert.equal(a.getState().objects.length,1);a.redo();assert.equal(a.getState().objects.length,2);a.select('o4');a.deleteSelection();assert.equal(a.getState().objects.length,0);assert.equal(a.getState().points.length,0);a.undo();assert.ok(a.validData(a.getState()));assert.equal(a.getState().objects.length,2);
});
test('a height also recognizes a separately drawn supporting line and coincident feet keep aliases',()=>{
 const a=app(),s=triangle(a);const base=a.makeTwoPoint('line',{existing:'p1',...a.point('p1')},{existing:'p2',...a.point('p2')});const h=a.makeConstraint('perp',base.id,{existing:'p3',...a.point('p3')});assert.equal(h.label,'v_c');
 const b=app(),bs=triangle(b);bs.points.find(p=>p.id==='p3').x=0;const midpoint=b.createPoint({x:0,y:1,dep:{kind:'ratio',edge:'o4:0',t:.5}});const h2=b.makeConstraint('perp','o4:0',{existing:'p3',...b.point('p3')});assert.equal(h2.foot,midpoint);assert.equal(bs.points.find(p=>p.id===midpoint).label,'S_{AB}');assert.ok(bs.points.find(p=>p.id===midpoint).aliases.includes('C_0'));
});
function mouse(a,type,x,y,extra={}){const e={button:0,pointerId:1,clientX:450+x*44,clientY:275+y*44,preventDefault(){},target:{closest(){return null;}},...extra};for(const fn of a.node('plot').events[type]||[])fn(e);}
test('compass previews a full turn without holding and commits on the third click in either direction',()=>{
 for(const direction of [1,-1]){const a=app();a.setTool('arc');mouse(a,'pointerdown',0,0);mouse(a,'pointerdown',2,0);mouse(a,'pointerup',2,0);for(let i=1;i<=32;i++){const angle=direction*i*2*Math.PI/32;mouse(a,'pointermove',2*Math.cos(angle),2*Math.sin(angle));}assert.equal(a.getState().objects.length,0);mouse(a,'pointerdown',2,0);const s=a.getState();assert.equal(s.objects.length,1);assert.equal(s.objects[0].type,'circle');assert.ok(Math.abs(a.curve(s.objects[0].id).r-2)<1e-8);assert.ok(a.validData(s));}
});
test('third click commits the signed arc, without resetting its start on pointerdown',()=>{
 const a=app();a.setTool('arc');mouse(a,'pointerdown',0,0);mouse(a,'pointerdown',2,0);for(let i=1;i<=8;i++){const angle=-i*Math.PI/16;mouse(a,'pointermove',2*Math.cos(angle),2*Math.sin(angle));}mouse(a,'pointerdown',0,-2);const o=a.getState().objects[0];assert.equal(o.type,'arc');assert.ok(Math.abs(o.sweep+Math.PI/2)<1e-7);assert.equal(a.curve(o.id).start,0);
});
test('arc snaps to fractions including two fifths; it can also be disabled',()=>{
 for(const enabled of [true,false]){
  const a=app(),s=a.initial();a.setState(s);s.settings.snapGrid=false;s.settings.snapArcFractions=enabled;a.setTool('arc');mouse(a,'pointerdown',0,0);mouse(a,'pointerdown',3,0);
  const target=2*G.TAU/5+.035;for(let i=1;i<=12;i++){const angle=target*i/12;mouse(a,'pointermove',3*Math.cos(angle),3*Math.sin(angle));}
  mouse(a,'pointerdown',3*Math.cos(target),3*Math.sin(target));const o=s.objects[0];assert.ok(Math.abs(o.sweep-(enabled?2*G.TAU/5:target))<1e-7);
 }
});
test('a point snaps along a line or segment and keeps its dependency, not just its rounded coordinates',()=>{
 const a=app(),s=a.initial();a.setState(s);s.settings.snapGrid=false;s.settings.snapParts=false;
 const p=(x,y)=>a.createPoint({x,y});const h=a.addObject({type:'line',a:p(-3,1),b:p(0,1)});
 const q=a.snap({x:2.4,y:1.04});assert.equal(q.kind,'object');near(q,{x:2.4,y:1});
 const chosen=a.createPoint(q);s.points.find(p=>p.id===h.b).y=2;near(a.point(chosen),{x:2.4,y:2.8});
 const seg=a.addObject({type:'segment',a:p(-3,-1),b:p(0,-1)});
 assert.equal(a.snap({x:-2.1,y:-.88}).dep.edge,seg.id);assert.equal(a.snap({x:1,y:-1}).kind,'free');
 s.settings.snapObjects=false;assert.equal(a.snap({x:-2.1,y:-.88}).kind,'free');assert.ok(a.validData(s));
});
test('circle center projects to a line, and arc tip snaps to its exact geometric intersection',()=>{
 const a=app(),s=a.initial();a.setState(s);s.settings.snapGrid=false;s.settings.snapParts=false;
 const p=(x,y)=>a.createPoint({x,y});const line=a.addObject({type:'line',a:p(1,-4),b:p(1,4)});
 a.setTool('circle');mouse(a,'pointerdown',.92,-3);mouse(a,'pointerdown',3,-3);
 const circle=s.objects.at(-1);near(a.point(circle.center),{x:1,y:-3});assert.equal(s.points.find(p=>p.id===circle.center).dep.edge,line.id);
 a.setTool('arc');mouse(a,'pointerdown',0,0);mouse(a,'pointerdown',2,0);mouse(a,'pointermove',1.08,1.79);mouse(a,'pointerdown',1.08,1.79);
 const arc=s.objects.at(-1),v=a.curve(arc.id),tip=G.radial(v.c,v.r,v.start+v.sweep);near(tip,{x:1,y:Math.sqrt(3)});
});
test('touch can turn the compass before releasing the third touch, without committing early',()=>{
 const a=app();a.setTool('arc');
 const touch=(type,x,y)=>mouse(a,type,x,y,{pointerType:'touch'});
 for(const x of [0,2]){touch('pointerdown',x,0);touch('pointerup',x,0);}
 touch('pointerdown',2,0);touch('pointermove',0,2);
 assert.equal(a.getState().objects.length,0);touch('pointerup',0,2);
 assert.ok(Math.abs(a.getState().objects[0].sweep-Math.PI/2)<1e-7);
});
test('fixed-length segment endpoints rotate and translate without changing five centimetres',()=>{
 const a=app();a.node('segmentMode').value='fixed';a.node('segmentLength').value='5';a.setTool('segment');mouse(a,'pointerdown',0,0);mouse(a,'pointerdown',3,4);const o=a.getState().objects[0];assert.equal(o.fixedLength,5);assert.equal(a.getState().points.find(p=>p.id===o.b).dep.kind,'distance');a.select(o.b);a.setTool('select');mouse(a,'pointerdown',3,4);mouse(a,'pointermove',-4,3);mouse(a,'pointerup',-4,3);assert.ok(Math.abs(G.dist(a.point(o.a),a.point(o.b))-5)<1e-7);assert.ok(a.validData(a.getState()));assert.match(a.getState().construction.steps[0].text,/\|AB\| = 5 cm/);
});
test('a protractor angle follows movement of its reference arm',()=>{
 const a=app();const v=a.createPoint({x:0,y:0}),arm=a.createPoint({x:3,y:0});let o;a.transact(()=>{o=a.makeAngle({existing:v,...a.point(v)},{existing:arm,...a.point(arm)},{angle:-Math.PI/3,degrees:60,radius:2,point:{x:1,y:-Math.sqrt(3)}});});const A=require('./advanced.js');assert.ok(Math.abs(A.angle(a.point(arm),a.point(v),a.point(o.end))*180/Math.PI-60)<1e-7);a.getState().points.find(p=>p.id===arm).y=2;assert.ok(Math.abs(A.angle(a.point(arm),a.point(v),a.point(o.end))*180/Math.PI-60)<1e-7);assert.ok(a.validData(a.getState()));
});
test('construction playback preserves complete final state and appearance changes do not create extra steps',()=>{
 const a=app();let o;a.transact(()=>{o=a.makeTwoPoint('segment',{x:0,y:0},{x:5,y:0});});assert.equal(a.getState().construction.steps.length,1);a.select(o.id);a.editProperty('showLengths',true);assert.equal(a.getState().construction.steps.length,1);assert.ok(a.validConstruction(a.getState().construction));a.showReplay(0);assert.equal(a.getState().objects.length,0);a.showReplay(1);assert.equal(a.getState().objects[0].showLengths,true);a.leaveReplay();assert.equal(a.getState().objects.length,1);a.undo();assert.equal(a.getState().objects[0].showLengths,undefined);assert.equal(a.getState().construction.steps.length,1);
});

function shapeApp(kind='square'){
 const a=app();a.node('quadType').value=kind;a.node('triangleAngle').value='any';a.node('isosceles').checked=false;a.node('equilateral').checked=false;a.node('vertexCount').value='5';a.node('shapeScale').value='1';a.node('placementRotation').value='0';a.node('exactSizes').checked=true;return a;
}
test('new drawings are black and unfilled, with segment names but no extra polygon name',()=>{
 const a=shapeApp();assert.equal(a.initial().defaults.color,'#000000');assert.equal(a.initial().defaults.fill,false);
 const old=a.initial();delete old.appearanceVersion;old.defaults.color='#355fe0';old.defaults.fill=true;assert.equal(a.normalize(old).defaults.color,'#000000');assert.equal(old.defaults.fill,false);
 const chosen=a.initial();chosen.defaults.color='#355fe0';assert.equal(a.normalize(chosen).defaults.color,'#355fe0');
 const s=triangle(a);assert.equal(a.labelDescriptor('o4'),null);const segment=a.makeTwoPoint('segment',{x:8,y:8},{x:10,y:9});assert.equal(segment.label,'');segment.label=s.points.find(p=>p.id===segment.a).label+s.points.find(p=>p.id===segment.b).label;assert.equal(a.labelDescriptor(segment.id).text,segment.label);segment.customLabel=true;assert.ok(a.labelDescriptor(segment.id));
});
test('exact rectangle placement follows the mouse, preserves dimensions and supports repeated colour',()=>{
 const a=shapeApp('rectangle');a.getState().defaults.color='#c00000';a.beginShape('quad');a.rotatePlacement(30);mouse(a,'pointermove',2,1);assert.equal(a.getState().objects.length,0);mouse(a,'pointerdown',2,1);const s=a.getState(),o=s.objects[0],p=o.vertices.map(id=>a.point(id));assert.equal(o.label,'');assert.equal(o.fill,false);assert.equal(o.color,'#c00000');p.forEach((_,i)=>assert.equal(s.points.find(v=>v.id===o.vertices[i]).style.color,'#c00000'));assert.ok(Math.abs(G.dist(p[0],p[1])-5)<1e-7);assert.ok(Math.abs(G.dist(p[1],p[2])-3)<1e-7);
 mouse(a,'pointerdown',-3,2);assert.equal(s.objects.length,2);assert.equal(s.objects[1].color,'#c00000');a.setTool('point');mouse(a,'pointerdown',9,4);assert.equal(s.points.at(-1).style.color,'#c00000');assert.ok(a.validConstruction(s.construction,s));
});
test('touch placement commits only at release and cancellation leaves the board unchanged',()=>{
 const a=shapeApp();a.beginShape('quad');mouse(a,'pointerdown',0,0,{pointerType:'touch'});assert.equal(a.getState().objects.length,0);mouse(a,'pointermove',3,2,{pointerType:'touch'});assert.equal(a.getState().objects.length,0);mouse(a,'pointerup',3,2,{pointerType:'touch'});const s=a.getState();assert.equal(s.objects.length,1);const p=s.objects[0].vertices.map(id=>a.point(id)),center=G.mul(p.reduce(G.add,{x:0,y:0}),.25);near(center,{x:3,y:2});
 mouse(a,'pointerdown',0,0,{pointerType:'touch'});mouse(a,'pointercancel',0,0,{pointerType:'touch'});assert.equal(s.objects.length,1);
});
test('invalid exact dimensions cannot be placed and can be corrected without reselecting a tool',()=>{
 const a=shapeApp('rectangle');a.beginShape('quad');const input=a.node('shapeDimensions').children[0].children[0];input.value='0';input.events.input[0]();mouse(a,'pointerdown',0,0);assert.equal(a.getState().objects.length,0);assert.equal(a.node('shapeError').hidden,false);input.value='7.5';input.events.input[0]();mouse(a,'pointerdown',0,0);const o=a.getState().objects[0];assert.ok(Math.abs(G.dist(a.point(o.vertices[0]),a.point(o.vertices[1]))-7.5)<1e-7);
});
test('proportional vertex resizing and rotation keep all side ratios and attached construction points',()=>{
 const a=shapeApp('rectangle');a.beginShape('quad');mouse(a,'pointerdown',0,0);a.setTool('select');const o=a.getState().objects[0],p=o.vertices.map(id=>a.point(id));a.getState().settings.snapGrid=false;const mid=a.createPoint({x:0,y:0,dep:{kind:'ratio',edge:o.id+':0',t:.5}});
 mouse(a,'pointerdown',p[0].x,p[0].y);mouse(a,'pointermove',p[0].x*1.5,p[0].y*1.5);mouse(a,'pointerup',p[0].x*1.5,p[0].y*1.5);let q=o.vertices.map(id=>a.point(id));assert.ok(Math.abs(G.dist(q[0],q[1])-7.5)<1e-7);assert.ok(Math.abs(G.dist(q[1],q[2])-4.5)<1e-7);a.select(o.id);a.rotateSelected(Math.PI/2);q=o.vertices.map(id=>a.point(id));near(a.point(mid),G.mul(G.add(q[0],q[1]),.5));assert.ok(Math.abs(G.dist(q[0],q[1])-7.5)<1e-7);assert.ok(a.validConstruction(a.getState().construction,a.getState()));a.undo();a.redo();assert.ok(a.validConstruction(a.getState().construction,a.getState()));
});
test('ruler steps up from 15 to 20, 25 and 30 cm',()=>{
 const a=app();assert.deepEqual([.2,15,15.2,20,20.2,25,25.2,30,40].map(a.rulerLength),[15,15,20,20,25,25,30,30,30]);
});
test('a shared 2.5 cm fixed compass radius places circles in one click and arcs in three',()=>{
 const a=app(),s=a.initial();s.settings.compassMode='fixed';s.settings.compassRadius=2.5;
 s.settings.snapGrid=false;s.settings.snapObjects=false;a.setState(s);
 a.setTool('circle');a.node('compassRadius').value='2.5';mouse(a,'pointerdown',0,0);mouse(a,'pointerdown',7,0);
 assert.equal(s.objects.length,2);
 for(const o of s.objects){assert.equal(a.curve(o.id).r,2.5);assert.ok(s.points.find(p=>p.id===o.through).helper);}
 a.setTool('arc');assert.equal(a.node('compassRadius').value,'');a.node('compassRadius').value='2.5';mouse(a,'pointerdown',-7,0);
 mouse(a,'pointerdown',-3,0);assert.equal(s.objects.length,2);
 mouse(a,'pointermove',-4,2);mouse(a,'pointerdown',-7,4);
 const o=s.objects.at(-1),v=a.curve(o.id);
 assert.equal(o.type,'arc');assert.equal(v.r,2.5);assert.ok(Math.abs(v.sweep-Math.PI/2)<1e-8);
 assert.ok(a.validData(s));
});
test('point and line labels are initially on and can be changed independently for an object',()=>{
 const a=app(),s=triangle(a),t=s.objects[0];assert.equal(a.initial().defaults.pointLabelsVisible,true);assert.equal(a.initial().defaults.labelVisible,true);
 a.select(t.id);a.setCurveLabels(false);
 assert.ok(a.labelVisible(a.labelDescriptor(t.vertices[0])));
 assert.ok(!a.labelVisible(a.labelDescriptor(t.id+':side:0')));
 a.setPointLabels(false);assert.ok(!a.labelVisible(a.labelDescriptor(t.vertices[0])));
 a.setCurveLabels(true);assert.ok(a.labelVisible(a.labelDescriptor(t.id+':side:0')));assert.ok(!a.labelVisible(a.labelDescriptor(t.vertices[0])));
 const seg=a.makeTwoPoint('segment',{x:7,y:0},{x:9,y:0});
 assert.equal(a.labelDescriptor(seg.id).text,a.labelDescriptor(seg.a).text+a.labelDescriptor(seg.b).text);
 a.select(seg.id);a.setPointLabels(false);assert.equal(a.labelVisible(a.labelDescriptor(seg.id)),false);
 assert.ok(!a.labelVisible(a.labelDescriptor(seg.a)));assert.ok(!a.labelVisible(a.labelDescriptor(seg.b)));
 const old=a.initial();old.appearanceVersion=3;old.defaults.labelVisible=false;
 assert.equal(a.normalize(old).defaults.labelVisible,true);assert.equal(old.defaults.pointLabelsVisible,true);
});
test('rotation snaps to signed quarters, thirds and fifths but keeps the original angle with Alt',()=>{
 const a=app(),deg=n=>n*Math.PI/180,check=(n,out,shift=false,alt=false)=>assert.ok(Math.abs(a.snapRotation(deg(n),2,shift,alt)-deg(out))<1e-8);
 check(88,90);check(-92,-90);check(118,120);check(146,144);check(358,360);
 check(447,450);check(83,83);check(88,88,false,true);check(44,45,true);
});
test('parallel guide stays fixed and the set square slides only along its perpendicular axis',()=>{
 const a=app(),base={a:{x:1,y:2},b:{x:4,y:6}},anchor={x:2,y:4};
 const f=a.parallelInstrumentGeometry(base,{x:6,y:3},anchor),h=a.parallelInstrumentGeometry(base,{x:-5,y:2},anchor);
 near(f.origin,G.project(anchor,base.a,base.b));near(f.origin,h.origin);near(f.guide,h.guide);
 assert.ok(Math.abs(G.dot(f.leg,f.guide))<1e-10);
 assert.ok(Math.abs(G.dot(G.sub(f.corner,h.corner),f.leg))<1e-10);
});
test('drawing defaults and individual overrides are independent and history restores the selection',()=>{
 const a=app(),s=triangle(a);
 const edge=a.makeTwoPoint('segment',{x:5,y:5},{x:7,y:5});
 const shown=id=>a.labelVisible(a.labelDescriptor(id));
 a.select(null);a.setPointLabels(false);a.setCurveLabels(false);
 assert.equal(shown('p1'),false);assert.equal(shown(edge.a),false);assert.equal(shown(edge.id),false);
 a.select('o4');a.setPointLabels(true);assert.equal(shown('p1'),true);assert.equal(shown(edge.a),false);
 a.undo();assert.equal(shown('p1'),false);assert.equal(a.selectedIds()[0],'o4');
 a.redo();assert.equal(shown('p1'),true);assert.equal(a.selectedIds()[0],'o4');
 a.select(edge.id);a.setCurveLabels(true);assert.equal(shown(edge.id),true);assert.equal(shown(edge.a),false);
 a.setCurveLabels(null);assert.equal(shown(edge.id),false);
 a.undo();a.setCurveLabels(true);a.redo();assert.equal(shown(edge.id),false,'no-op leaves redo available');
 a.select('o4');a.setPointLabels(null);assert.equal(shown('p1'),false);
});
test('clear from playback starts a blank construction and undo restores the entire drawing',()=>{
 const a=app();const drawing=a.getState();
 a.transact(()=>a.makeTwoPoint('segment',{x:0,y:0},{x:2,y:0}));
 a.transact(()=>a.makeTwoPoint('segment',{x:0,y:1},{x:2,y:1}));
 const original=JSON.stringify(drawing);
 assert.equal(drawing.construction.steps.length,2);
 a.showReplay(0);assert.equal(a.getState().objects.length,0);
 a.clearDrawing();const blank=a.getState();
 assert.equal(blank.construction.steps.length,0);assert.equal(blank.construction.base.objects.length,0);assert.equal(blank.objects.length,0);
 a.undo();assert.equal(JSON.stringify(a.getState()),original);
 a.redo();assert.equal(JSON.stringify(a.getState()),JSON.stringify(blank));
 a.transact(()=>a.makeTwoPoint('segment',{x:0,y:0},{x:1,y:0}));
 assert.equal(a.getState().construction.steps.length,1);
 assert.ok(a.validConstruction(a.getState().construction,a.getState()));
});
test('line, parallels and perps use one namespace; 27th vertex gets a subscript',()=>{
 const a=app();
 const first=a.makeTwoPoint('line',{x:0,y:0},{x:2,y:0});
 for(let i=1;i<=13;i++)a.makeConstraint(i%2?'parallel':'perp',first.id,{x:1,y:i});
 const names=a.getState().objects.map(o=>o.label);
 assert.deepEqual(Array.from(names.slice(0,3)),['p','q','r']);
 assert.equal(new Set(names).size,names.length);assert.equal(names[11],'p_1');
 for(let i=0;i<30;i++)a.createPoint({x:i,y:20});
 assert.equal(a.getState().points.filter(p=>!p.helper)[26].label,'A_1');
});
test('hiding complete elements suppresses drawing, labels and snapping but preserves dependent geometry and undo',()=>{
 const a=app(),s=triangle(a);
 const edge=a.makeTwoPoint('segment',{existing:'p1',x:-3,y:1},{x:6,y:1});
 a.select('o4');a.setCurveLabels(true);a.setElementVisibility(false);
 assert.equal(a.labelVisible(a.labelDescriptor('o4:side:0')),false);
 assert.equal(a.pointIsShown(s.points[0]),true,'shared vertex of visible segment stays');
 assert.equal(a.pointIsShown(s.points[1]),false);
 assert.equal(a.curves().some(c=>c.key.startsWith('o4:')),false);
 assert.ok(a.curve('o4:0'),'dependent geometry still resolves');
 assert.ok(a.curve(edge.id));a.undo();assert.equal(a.pointIsShown(a.getState().points[1]),true);a.redo();
 assert.equal(a.pointIsShown(a.getState().points[1]),false);a.setElementVisibility(true);
 assert.ok(a.labelVisible(a.labelDescriptor('o4:side:0')));
});
test('duplicate old line names are repaired without invalidating the saved construction',()=>{
 const a=app();
 a.transact(()=>a.makeTwoPoint('line',{x:0,y:0},{x:2,y:0}));const s=a.getState();
 a.transact(()=>a.makeConstraint('parallel',s.objects[0].id,{x:1,y:1}));
 s.objects[1].label='p';s.construction.steps[1].patch.o[0].label='p';
 assert.ok(a.validConstruction(s.construction,s));
 a.normalize(s);
 assert.equal(s.objects[0].label,'p');assert.equal(s.objects[1].label,'p_1');
 assert.ok(a.validConstruction(s.construction,s));
});
test('global label switches remove individual overrides without unhiding geometry',()=>{
 const a=app(),s=triangle(a),obj=s.objects[0];obj.hidden=true;
 obj.pointLabelOverride=true;obj.labelOverride=false;s.points[0].labelOverride=true;s.points[1].legacyLabelOverride=true;
 a.applyGlobalLabels('points',false);
 assert.equal(s.defaults.pointLabelsVisible,false);assert.equal(obj.pointLabelOverride,undefined);
 assert.ok(s.points.every(p=>p.labelOverride===undefined&&p.legacyLabelOverride===undefined));
 assert.equal(obj.labelOverride,false);
 a.applyGlobalLabels('names',true);
 assert.equal(obj.labelOverride,undefined);assert.equal(obj.hidden,true);
});
test('segment divisions include sixths and displayed measurements round from the exact value',()=>{
 const a=app();
 a.makeTwoPoint('segment',{x:0,y:0},{x:12,y:0});
 assert.ok(a.parts().some(p=>p.dep.t===1/6&&p.x===2));
 assert.ok(a.parts().some(p=>p.dep.t===1/8&&p.x===1.5));
 assert.equal(a.roundedMeasurement(47.187,2),'47,19');assert.equal(a.roundedMeasurement(47.187,1),'47,2');
 assert.equal(a.roundedMeasurement(47.187,0),'47');assert.equal(a.fractionDigits('47,187'),3);
});
test('a blank fixed radius is measured and kept only until the compass tool is reselected',()=>{
 const a=app(),s=a.initial();s.settings.snapGrid=false;s.settings.snapObjects=false;a.setState(s);
 a.setTool('circle');a.node('compassFixed').events.click[0]();
 mouse(a,'pointerdown',0,0);assert.equal(s.objects.length,0);
 mouse(a,'pointerdown',3,4);assert.equal(s.objects.length,1);assert.equal(a.node('compassRadius').value,'5');
 mouse(a,'pointerdown',12,0);assert.equal(s.objects.length,2);
 for(const o of s.objects)assert.ok(Math.abs(a.curve(o.id).r-5)<1e-8);
 a.setTool('line');a.setTool('arc');assert.equal(a.node('compassRadius').value,'');mouse(a,'pointerdown',-12,0);mouse(a,'pointerdown',-7,0);
 mouse(a,'pointermove',-8,3);mouse(a,'pointerdown',-12,5);
 assert.equal(s.objects.at(-1).type,'arc');assert.equal(a.curve(s.objects.at(-1).id).r,5);
});
test('Shift chooses the nearer straightedge axis without attaching to an off-axis snap',()=>{
 const a=app(),s=a.initial();s.settings.snapGrid=false;s.settings.snapLength=false;a.setState(s);
 a.createPoint({x:4,y:3});
 a.setTool('line');mouse(a,'pointerdown',0,1);mouse(a,'pointermove',4,3,{shiftKey:true});mouse(a,'pointerdown',4,3,{shiftKey:true});
 const line=s.objects.at(-1);assert.equal(a.point(line.a).y,a.point(line.b).y);assert.notEqual(line.b,s.points[0].id);
 a.setTool('segment');mouse(a,'pointerdown',0,-2);mouse(a,'pointerdown',4,3,{shiftKey:true});
 const seg=s.objects.at(-1);assert.equal(a.point(seg.a).x,a.point(seg.b).x);assert.notEqual(a.point(seg.a).y,a.point(seg.b).y);
 a.setTool('segment');mouse(a,'pointerdown',-4,-3);mouse(a,'pointerdown',-2,-1);
 const free=s.objects.at(-1);assert.notEqual(a.point(free.a).y,a.point(free.b).y);
});
test('circle construction uses k with a numeric subscript and compact center/radius notation',()=>{
 const a=app(),s=a.initial();s.settings.snapGrid=false;s.settings.snapPoints=false;s.settings.snapObjects=false;a.setState(s);
 a.setTool('point');mouse(a,'pointerdown',-10,0);
 a.setTool('circle');mouse(a,'pointerdown',0,0);mouse(a,'pointerdown',6,0);
 mouse(a,'pointerdown',20,0);mouse(a,'pointerdown',23,0);
 assert.equal(s.objects[0].label,'k_1');assert.equal(s.objects[1].label,'k_2');
 assert.equal(s.construction.steps[1].text,'k_1; (S; 6 cm)');
 assert.equal(s.construction.steps[2].text,'k_2; (S_1; 3 cm)');
 s.objects[0].label='l_1';s.construction.steps[1].patch.o[0].label='l_1';
 s.objects[1].customLabel=true;s.objects[1].label='l_2';s.construction.steps[2].patch.o[0].customLabel=true;s.construction.steps[2].patch.o[0].label='l_2';
 const fixed=a.normalize(s);assert.equal(fixed.objects[0].label,'k_1');assert.equal(fixed.objects[1].label,'l_2');assert(a.validConstruction(fixed.construction,fixed));
});
test('a parallel through a point names its base segment by endpoints, not its storage ID',()=>{
 const a=app(),s=a.initial();s.settings.snapGrid=false;s.settings.snapPoints=false;s.settings.snapObjects=false;a.setState(s);
 a.transact(()=>a.makeTwoPoint('segment',{x:0,y:0},{x:4,y:0}));
 const seg=s.objects[0];assert.equal(seg.label,'');
 a.transact(()=>a.makeConstraint('parallel',seg.id,{x:2,y:3}));
 const parallel=s.objects[1];assert.equal(parallel.label,'p');
 assert.match(s.construction.steps.at(-1).text,/p ∥ AB/);
 assert(!s.construction.steps.at(-1).text.includes(seg.id));
});
test('line definitions and arc endpoints are helpers, not visible standalone vertices',()=>{
 const a=app(),s=a.initial();s.settings.snapGrid=false;s.settings.snapPoints=false;s.settings.snapObjects=false;a.setState(s);
 const p=a.createPoint({x:0,y:0});let line;
 a.transact(()=>{line=a.makeTwoPoint('line',{x:0,y:0,existing:p},{x:5,y:2});});
 assert(a.pointIsShown(s.points.find(x=>x.id===p)));assert(!a.pointIsShown(s.points.find(x=>x.id===line.b)));
 assert.equal(s.construction.steps.at(-1).text,'p');
 a.setTool('arc');mouse(a,'pointerdown',10,0);mouse(a,'pointerdown',13,0);mouse(a,'pointermove',12,2);mouse(a,'pointerdown',10,3);
 const arc=s.objects.at(-1);assert.equal(arc.type,'arc');assert(a.pointIsShown(s.points.find(x=>x.id===arc.center)));assert(!a.pointIsShown(s.points.find(x=>x.id===arc.through)));
 assert.match(s.construction.steps.at(-1).text,/l_1; \(B; 3 cm\)/);
 a.select(line.id);a.deleteSelection();assert(!s.points.some(x=>x.id===line.b));assert(s.points.some(x=>x.id===p));
});
test('parallel guide has a true zero and equal scales on both sides; committed distances follow the detents',()=>{
 for(const y of [2.46,-2.46,2.77]){
  const a=app();const o=a.makeTwoPoint('line',{x:-4,y:0},{x:4,y:0});
  a.setTool('parallel');mouse(a,'pointerdown',1,0);mouse(a,'pointermove',1,y);mouse(a,'pointerdown',1,y);
  const c=a.curve(a.getState().objects.at(-1).id);assert.ok(Math.abs(c.a.y-(y===2.77?y:Math.sign(y)*2.5))<1e-8);
  const f=a.parallelInstrumentGeometry(a.curve(o.id),c.a,{x:1,y:0});
  near(f.origin,{x:1,y:0});assert.equal(Math.abs(f.offset),Math.abs(c.a.y));
 }
});
test('free and on-paper fixed compass snap near half cm, leave other lengths free, and preserve real targets',()=>{
 for(const mode of ['compassFree','compassFixed'])for(const x of [2.46,2.77]){
  const a=app();a.setTool('circle');for(const fn of a.node(mode).events.click)fn();mouse(a,'pointerdown',0,0);mouse(a,'pointerdown',x,0);
  assert.ok(Math.abs(a.curve(a.getState().objects[0].id).r-(x===2.46?2.5:x))<1e-8);
 }
 const a=app();a.createPoint({x:2.46,y:0});a.setTool('circle');mouse(a,'pointerdown',0,0);mouse(a,'pointerdown',2.45,0);
 assert.ok(Math.abs(a.curve(a.getState().objects[0].id).r-2.46)<1e-8);
});
test('an angle has two rays, no default degree label and consistent BAC notation in construction',()=>{
 const a=app(),v=a.createPoint({x:0,y:0}),b=a.createPoint({x:3,y:0}),r=3,angle=-153*Math.PI/180;
 let o;a.transact(()=>{o=a.makeAngle({existing:v,...a.point(v)},{existing:b,...a.point(b)},{angle,radius:r,point:{x:r*Math.cos(angle),y:r*Math.sin(angle)}});});
 assert.equal(o.showAngles,false);assert.equal(o.label,'');assert.equal(a.curve(o.id).type,'ray');assert.equal(a.curve(o.id+':arm').type,'ray');
 assert.equal(a.getState().construction.steps.at(-1).text,'∡BAC; |∡BAC| = 153°');
 const arm=a.curve(o.id+':arm');assert.equal(G.intersections(arm,{type:'line',a:{x:-2,y:-1},b:{x:-2,y:1}}).length,0);
 assert.equal(G.intersections(arm,{type:'line',a:{x:5,y:-1},b:{x:5,y:1}}).length,1);
 near(G.closestOnCurve({x:-2,y:0},arm),{x:0,y:0});
});
test('parallel construction records the exact perpendicular distance and hides only automatic anchors',()=>{
 const a=app(),s=a.initial();a.setState(s);let p,q,another;
 a.transact(()=>{p=a.makeTwoPoint('line',{x:0,y:0},{x:3,y:4});});
 a.transact(()=>{q=a.makeConstraint('parallel',p.id,{x:-8,y:6});});
 assert.equal(s.construction.steps.at(-1).text,'q; q ∥ p; |pq| = 10 cm');
 assert.ok(!a.pointIsShown(s.points.find(x=>x.id===q.through)));
 const source=s.points.find(x=>x.id===q.through);a.transact(()=>{source.x=-4;source.y=3;});
 assert.equal(s.construction.steps.at(-1).text,'q; q ∥ p; |pq| = 5 cm');
 let explicit;a.transact(()=>{explicit=a.createPoint({x:4,y:-3});});
 a.transact(()=>{another=a.makeConstraint('parallel',p.id,{existing:explicit,...a.point(explicit)});});
 assert.equal(another.through,explicit);assert.ok(a.pointIsShown(s.points.find(x=>x.id===explicit)));
 assert.equal(s.construction.steps.at(-1).text,'r; r ∥ p; |pr| = 5 cm');
 const legacy=a.getState(),automatic=legacy.points.find(x=>x.id===q.through);
 delete automatic.helper;automatic.label='B';automatic.labelVisible=true;
 const migrated=a.normalize(legacy);a.setState(migrated);a.recordConstruction();
 assert.ok(!a.pointIsShown(migrated.points.find(x=>x.id===q.through)));
 assert.ok(a.pointIsShown(migrated.points.find(x=>x.id===explicit)));
 assert.ok(a.validConstruction(migrated.construction,migrated));
});
test('a perpendicular has an anonymous anchor unless it goes through a separately drawn point',()=>{
 const a=app(),s=a.initial();a.setState(s);
 a.setTool('line');mouse(a,'pointerdown',-3,0);mouse(a,'pointerdown',3,0);
 a.setTool('perp');mouse(a,'pointerdown',0,0);mouse(a,'pointerdown',1,3);
 const free=s.objects.at(-1),anchor=s.points.find(x=>x.id===free.through);
 assert.equal(s.construction.steps.at(-1).text,'q; q ⟂ p');
 assert.equal(anchor.label,'');assert.ok(!a.pointIsShown(anchor));
 a.setTool('point');mouse(a,'pointerdown',-2,3);
 const explicit=s.points.at(-1);assert.equal(explicit.label,'A');
 a.setTool('perp');mouse(a,'pointerdown',-2,3);mouse(a,'pointerdown',0,0);
 assert.equal(s.objects.at(-1).through,explicit.id);
 assert.equal(s.construction.steps.at(-1).text,'r; r ⟂ p; A ∈ r');assert.ok(a.pointIsShown(explicit));
 delete anchor.helper;anchor.label='B';anchor.labelVisible=true;
 const migrated=a.normalize(s);a.setState(migrated);a.recordConstruction();
 assert.ok(!a.pointIsShown(migrated.points.find(x=>x.id===free.through)));
 assert.ok(a.pointIsShown(migrated.points.find(x=>x.id===explicit.id)));
 assert.equal(migrated.construction.steps[1].text,'q; q ⟂ p');
 assert.ok(a.validConstruction(migrated.construction,migrated));
});
test('a circle creates a separate, replayable midpoint or division step before using it',()=>{
 for(const [x,text] of [[0,'S_{AB}; S_{AB} – střed strany AB'],[-.6,'C; C ∈ AB; |AC| = 2/5 · |AB|'],[-1.5,'C; C ∈ AB; |AC| = 1/4 · |AB|'],[-1,'C; C ∈ AB; |AC| = 1/3 · |AB|']]){
  const a=app(),s=a.initial();a.setState(s);
  a.transact(()=>a.makeTwoPoint('segment',{x:-3,y:0},{x:3,y:0}));
  a.setTool('circle');mouse(a,'pointerdown',x,0);mouse(a,'pointerdown',x,-3);
  assert.deepEqual(Array.from(s.construction.steps.map(step=>step.text)),['AB; |AB| = 6 cm',text,x===0?'k_1; (S_{AB}; 3 cm)':'k_1; (C; 3 cm)']);
  const c=s.objects.at(-1),center=c.center,steps=s.construction.steps;
  assert.ok(a.validConstruction(s.construction,s));
  a.showReplay(2);assert.ok(a.pointIsShown(a.getState().points.find(p=>p.id===center)));assert.equal(a.getState().objects.length,1);a.leaveReplay();
  a.undo();assert.equal(a.getState().objects.length,1);a.redo();assert.equal(a.getState().construction.steps.length,3);
  if(x===0){
   // A version-25 drawing had the midpoint in the same patch as the circle.
   const legacy=a.getState(),old=legacy.construction.steps;
   old.splice(1,2,{text:steps[2].text,patch:{p:[...old[1].patch.p,...old[2].patch.p],o:old[2].patch.o,r:[]}});
   legacy.constructionPolicyVersion=7;a.setState(a.normalize(legacy));a.recordConstruction();
   assert.equal(a.getState().construction.steps[1].text,text);
   a.setTool('circle');mouse(a,'pointerdown',x,0);mouse(a,'pointerdown',x,-4);
   assert.equal(a.getState().construction.steps.filter(step=>step.text===text).length,1);
  }
 }
});
test('constructed triangle keeps midpoint, circle, parallel and an actual intersection before one finish step',()=>{
 const a=app(),s=a.initial();a.setState(s);
 a.transact(()=>a.makeTwoPoint('segment',{x:-3,y:0},{x:3,y:0}));
 a.setTool('circle');mouse(a,'pointerdown',0,0);mouse(a,'pointerdown',-3,0);
 a.setTool('parallel');mouse(a,'pointerdown',-2,0);mouse(a,'pointerdown',0,-2);
 a.setTool('segment');mouse(a,'pointerdown',-3,0);mouse(a,'pointerdown',Math.sqrt(5),-2);
 const vertex=s.points.find(x=>x.dep?.kind==='intersection');
 assert.ok(vertex);
 mouse(a,'pointerdown',3,0);mouse(a,'pointerdown',Math.sqrt(5),-2);
 const steps=s.construction.steps;
 // Naming the midpoint by its segment leaves C available for the vertex.
 assert.deepEqual(Array.from(steps.map(x=>x.text)),['AB; |AB| = 6 cm','S_{AB}; S_{AB} – střed strany AB','k_1; (S_{AB}; 3 cm)','p; p ∥ AB; |ABp| = 2 cm','C; C ∈ k_1 ∩ p','△ABC']);
 assert.equal(steps.at(-1).patch.o.length,2);
 assert.ok(a.validConstruction(s.construction,s));
 a.showReplay(steps.length-1);assert.equal(a.getState().objects.length,3);assert.ok(a.pointIsShown(a.getState().points.find(x=>x.id===vertex.id)));
 a.showReplay(steps.length);assert.equal(a.getState().objects.length,5);a.leaveReplay();
 a.undo();assert.ok(!a.getState().construction.steps.some(x=>x.text==='△ABC'));
 a.redo();assert.equal(a.getState().construction.steps.at(-1).text,'△ABC');
 a.setTool('point');mouse(a,'pointerdown',0,4);assert.equal(a.getState().construction.steps.at(-2).text,'△ABC');
});
test('four perimeter edges close a quadrilateral, not two triangles or a crossed loop',()=>{
 for(const [coords,expected] of [
   [[[0,0],[4,0],[4,3],[0,3]],'Čtyřúhelník ABCD'],
   [[[0,0],[4,3],[4,0],[0,3]],null],
   [[[0,0],[4,0],[3,1],[4,3]],'Čtyřúhelník ABCD']
 ]){
  const a=app(),s=a.initial();a.setState(s);const v=[];
  for(const [x,y] of coords)a.transact(()=>v.push(a.createPoint({x,y})));
  const side=(i,j)=>a.transact(()=>a.makeTwoPoint('segment',{existing:v[i],...a.point(v[i])},{existing:v[j],...a.point(v[j])}));
  for(const [i,j] of [[0,1],[1,2],[2,3],[3,0]])side(i,j);
  if(expected){
   assert.equal(s.construction.steps.at(-1).text,expected);assert.equal(s.construction.steps.at(-1).patch.o.length,4);
   side(0,2);assert.ok(!s.construction.steps.at(-1).text.startsWith('△'));assert.equal(s.construction.steps.at(-2).text,expected);
  }else assert.ok(s.construction.steps.every(x=>!x.text.startsWith('Čtyřúhelník')));
  assert.ok(a.validConstruction(s.construction,s));
 }
});
test('a collinear three-edge cycle is not a triangle',()=>{
 const a=app(),s=a.initial();a.setState(s);const v=[0,2,4].map(x=>a.createPoint({x,y:0}));
 for(const [i,j] of [[0,1],[1,2],[2,0]])a.transact(()=>a.makeTwoPoint('segment',{existing:v[i],...a.point(v[i])},{existing:v[j],...a.point(v[j])}));
 assert.ok(s.construction.steps.every(x=>!x.text.startsWith('△')));
});

test('points on lines and segments have perpendicular ticks and intersections have no mark',()=>{
 const a=app(),p={},h={type:'segment',a:{x:0,y:0},b:{x:4,y:0}},d={type:'line',a:{x:0,y:0},b:{x:3,y:4}},v={type:'line',a:{x:2,y:-1},b:{x:2,y:2}},none=new Set();
 const middle={x:2,y:0};
 near(a.markForPoint(p,middle,[h],none),{x:0,y:1});
 for(const end of [h.a,h.b])near(a.markForPoint(p,end,[h],none),{x:0,y:1});
 near(a.markForPoint(p,{x:1.5,y:2},[d],none),{x:-.8,y:.6});
 assert.equal(a.markForPoint(p,middle,[h,v],none),null);
 assert.equal(a.markForPoint({dep:{kind:'intersection'}},middle,[h],none),null);
 assert.equal(a.markForPoint({owner:'o1'},middle,[h],none),null);
 assert.equal(a.markForPoint(p,{x:5,y:0},[h],none),'cross');
});

test('Shift uses the actual 45-degree boundary even near offset snaps and preserves vertical fixed lengths',()=>{
 for(const [dx,dy,vertical] of [[4,3.98,false],[4,4,false],[4,4.02,true],[-2,-3,true],[-5,2,false]]){
  const a=app(),s=a.initial();s.settings.snapGrid=false;s.settings.snapLength=false;a.setState(s);
  a.setTool('line');mouse(a,'pointerdown',0,0);mouse(a,'pointerdown',dx,dy,{shiftKey:true});
  const l=s.objects.at(-1),start=a.point(l.a),end=a.point(l.b);
  assert.equal(vertical?start.x===end.x:start.y===end.y,true);
 }
 const a=app(),s=a.initial();s.settings.snapGrid=false;a.setState(s);
 const real=a.createPoint({x:1,y:-4});
 a.setTool('segment');a.node('segmentMode').value='fixed';a.node('segmentLength').value='5';
 mouse(a,'pointerdown',0,0);mouse(a,'pointerdown',1,-4,{shiftKey:true});
 const seg=s.objects.at(-1);assert.notEqual(seg.b,real);near(a.point(seg.b),{x:0,y:-5});
});
test('rotation snaps to each degree, pulling towards five and ten degree ticks at different ranges',()=>{
 const a=app(),rad=d=>d*Math.PI/180,deg=r=>Math.round(r*180/Math.PI*100)/100;
 const f=(d,shift=false,alt=false)=>deg(a.snapRotation(rad(d),2,shift,alt));
 assert.deepEqual([f(17.6),f(24.1),f(28.3),f(26.4),f(-51.5),f(358.4),f(361.6)],[18,25,30,26,-50,360,360]);
 assert.equal(f(38,false,true),38);
 assert.equal(f(38,true),45);
 assert.equal(f(-27.4,true,true),-27.4);
});
test('free angle uses the chosen arm first and mirrors across it in either half',()=>{
 for(const side of [-1,1]){
  const a=app();const arm=a.createPoint({x:3,y:0}),v=a.createPoint({x:0,y:0});
  a.setTool('angle');mouse(a,'pointerdown',3,0);mouse(a,'pointerdown',0,0);
  assert.equal(a.getState().points.length,2);
  assert.equal(a.getState().objects.length,0);
  mouse(a,'pointermove',2,side*-2);mouse(a,'pointermove',2,side*2);
  mouse(a,'pointerdown',2,side*2);
  const o=a.getState().objects[0];
  assert.equal(o.arm,arm);assert.equal(o.vertex,v);
  assert.ok(Math.abs(o.angle-side*Math.PI/4)<1e-8);
  assert.ok(a.validData(a.getState()));
 }
});
test('fixed decimal degree angles require only one side click after the arm and vertex',()=>{
 for(const side of [-1,1]){
  const a=app();a.setTool('angle');a.node('angleFixed').events.click[0]();
  a.node('angleValue').value='123,5';
  mouse(a,'pointerdown',4,0);mouse(a,'pointerdown',0,0);
  mouse(a,'pointerdown',1,0);assert.equal(a.getState().objects.length,0);
  mouse(a,'pointerdown',1,side*2);
  assert.equal(a.getState().objects.length,1);
  assert.ok(Math.abs(a.getState().objects[0].angle-side*123.5*Math.PI/180)<1e-8);
 }
});
test('sketch remains in the geometry and in the replay without a construction step',()=>{
 const a=app();let s,one,two;
 a.transact(()=>{one=a.makeTwoPoint('segment',{x:0,y:0},{x:2,y:0});});
 a.transact(()=>{two=a.makeTwoPoint('segment',{x:0,y:2},{x:2,y:2});});
 a.select(one.id);a.node('markSketch').events.click[0]();
 s=a.getState();assert.ok(s.objects[0].sketch);assert.equal(s.construction.steps.length,1);
 assert.equal(s.construction.base.objects[0].id,one.id);assert.ok(a.validConstruction(s.construction,s));
 a.showReplay(0);assert.equal(a.getState().objects[0].id,one.id);a.leaveReplay();
 a.select(one.id);a.node('markSketch').events.click[0]();
 s=a.getState();assert.equal(s.construction.steps.length,2);assert.ok(!s.objects[0].sketch);assert.ok(a.validConstruction(s.construction,s));
 a.undo();assert.ok(a.getState().objects[0].sketch);assert.equal(a.getState().construction.steps.length,1);
});
test('a passive sketch waits for a shared construction dependency without creating an extra step',()=>{
 const a=app();let base,sketch;
 a.transact(()=>{base=a.makeTwoPoint('segment',{x:0,y:0},{x:2,y:0});});
 a.transact(()=>{sketch=a.makeConstraint('parallel',base.id,{x:2,y:2});});
 a.select(sketch.id);a.node('markSketch').events.click[0]();
 const s=a.getState();assert.equal(s.construction.steps.length,1);assert.equal(s.construction.base.objects.length,0);
 assert.equal(s.construction.steps[0].patch.o.length,2);assert.doesNotMatch(s.construction.steps[0].text,/∥/);
 assert.ok(a.validConstruction(s.construction,s));
});
test('a sketch triangle and a construction triangle both have ABC, including after reload and share',()=>{
 const A=require('./advanced.js'),a=shapeApp();
 a.node('exactSizes').checked=false;
 a.beginShape('triangle');mouse(a,'pointerdown',-4,0);
 const sketch=a.getState().objects[0];
 a.toggleSketch([sketch.id]);
 assert.equal(a.getState().construction.steps.length,0);
 a.beginShape('triangle');mouse(a,'pointerdown',4,0);
 const s=a.getState(),drawing=s.objects[1];
 const labels=(s,o)=>Array.from(o.vertices,id=>s.points.find(p=>p.id===id).label).join('');
 assert.equal(labels(s,sketch),'ABC');assert.equal(labels(s,drawing),'ABC');
 assert.deepEqual(Array.from(drawing.sideLabels),['c','a','b']);
 assert.equal(s.construction.steps.length,1);assert.equal(s.construction.steps[0].text,'△ABC');
 assert.equal(s.construction.base.objects[0].id,sketch.id);
 assert.notDeepEqual(Array.from(sketch.vertices),Array.from(drawing.vertices));
 for(const saved of [JSON.parse(JSON.stringify(s)),A.expand(A.compact(s,{x:0,y:0,scale:44})).state]){
  a.normalize(saved);
  assert.equal(labels(saved,saved.objects.find(o=>o.id===sketch.id)),'ABC');
  assert.equal(labels(saved,saved.objects.find(o=>o.id===drawing.id)),'ABC');
  assert.ok(a.validConstruction(saved.construction,saved));
 }
 a.select(sketch.vertices[0]);a.editProperty('label','B');
 assert.equal(a.getState().points.find(p=>p.id===sketch.vertices[0]).label,'B_1');
 assert.equal(labels(s,drawing),'ABC');
 a.select(sketch.vertices[0]);a.editProperty('label','A');a.toggleSketch([sketch.id]);
 assert.equal(labels(s,sketch),'A_1B_1C_1');assert.equal(labels(s,drawing),'ABC');
 assert.deepEqual(Array.from(sketch.sideLabels),['c_1','a_1','b_1']);
 assert.ok(a.validConstruction(s.construction,s));
 a.undo();let restored=a.getState();assert.ok(restored.objects.find(o=>o.id===sketch.id).sketch);
 assert.equal(labels(restored,sketch),'ABC');a.redo();restored=a.getState();
 assert.equal(labels(restored,drawing),'ABC');assert.equal(labels(restored,sketch),'A_1B_1C_1');
});
test('sketch line and circle names are separate, normal circle indices remain sequential',()=>{
 const a=app();let s=a.getState();
 const line=()=>a.makeTwoPoint('line',{x:0,y:0},{x:2,y:0});
 let p,q;
 a.transact(()=>{p=line();});a.toggleSketch([p.id]);
 a.transact(()=>{q=line();});
 assert.equal(p.label,'p');assert.equal(q.label,'p');
 a.toggleSketch([q.id]);assert.equal(p.label,'p');assert.equal(q.label,'p_1');
 a.toggleSketch([q.id]);assert.equal(p.label,'p');assert.equal(q.label,'p_1');
 assert.equal(a.indexedCurveLabel('k'),'k_1');
 const circle=(label, x)=>a.addObject({type:'circle',center:a.createPoint({x,y:1}),through:a.createPoint({x:x+2,y:1}),label});
 let old;
 a.transact(()=>{old=circle('k_1',0);});a.toggleSketch([old.id]);
 let current;
 a.transact(()=>{current=circle(a.indexedCurveLabel('k'),4);});
 assert.equal(current.label,'k_1');assert.equal(a.indexedCurveLabel('k'),'k_2');
 assert.equal(a.indexedCurveLabel('k',s.objects,true),'k_2');
 a.normalize(s);assert.equal(current.label,'k_1');assert.equal(old.label,'k_1');assert.ok(a.validConstruction(s.construction,s));
});
test('a segment transferred without its already shared point does not free that point label',()=>{
 const a=app();let left,right;
 a.transact(()=>{left=a.makeTwoPoint('segment',{x:0,y:0},{x:2,y:0});});
 a.transact(()=>{right=a.makeTwoPoint('segment',{x:2,y:0,existing:left.b},{x:3,y:2});});
 a.toggleSketch([left.id]);
 const s=a.getState(),p=id=>s.points.find(q=>q.id===id);
 assert.equal(p(left.a).sketchAuto,true);assert.ok(!p(left.b).sketchAuto);
 const id=a.createPoint({x:-2,y:4});assert.equal(p(id).label,'A');
 assert.equal(p(right.a).label,'B');
});
test('removing a stand-alone measurement preserves its points and undo restores its formatting',()=>{
 const a=app();
 a.transact(()=>{a.createPoint({x:-2,y:0});a.createPoint({x:2,y:0});});
 const original=a.getState().points.map(p=>p.id);
 a.setTool('measureLength');
 mouse(a,'pointerdown',-2,0);mouse(a,'pointerdown',2,0);
 const m=a.getState().objects[0];
 assert.equal(m.type,'measure');assert.equal(m.dash,'dashed');
 a.select(m.id);a.editProperty('width',4);a.editProperty('dash','dashdot');a.editProperty('color','#c00000');
 a.deleteSelection();
 assert.equal(a.getState().objects.length,0);
 assert.deepEqual(a.getState().points.map(p=>p.id),original);
 a.undo();
 assert.deepEqual(Array.from(a.getState().objects[0].refs),Array.from(original));
 assert.equal(a.getState().objects[0].dash,'dashdot');
 assert.equal(a.getState().objects[0].width,4);
 assert.equal(a.getState().objects[0].color,'#c00000');
 assert.ok(a.validConstruction(a.getState().construction,a.getState()));
});
test('a rotated triangle height marks the right angle on the triangle side, independent of supporting line direction',()=>{
 for(const reverse of [false,true])for(const reflection of [-1,1]){
  const a=app(),s=triangle(a),verts=s.points;
  const transform=({x,y})=>({x:(x*.6-y*.8)*reflection,y:x*.8+y*.6});
  verts.forEach((v,i)=>Object.assign(v,transform([{x:1,y:-3},{x:-2,y:0},{x:5,y:0}][i])));
  const [A,B,C]=verts.map(p=>({existing:p.id,...a.point(p.id)}));
  const l=a.makeTwoPoint('line',reverse?C:B,reverse?B:C);
  const h=a.makeConstraint('perp',l.id,A);a.recordConstruction();a.render();
  const mark=a.perpendicularMark(h),dot=G.radial(mark.vertex,1,mark.start+mark.sweep/2);
  const originalAxis=G.sub(C,B),towardC=G.dot(G.sub(dot,mark.vertex),originalAxis);
  assert.ok(towardC>0,'interior arc lies toward C, whichever direction the base was drawn');
  assert.ok(G.dot(G.sub(dot,mark.vertex),G.sub(A,mark.vertex))>0);
  assert.ok(Math.abs(Math.abs(mark.sweep)-Math.PI/2)<1e-8);
  const offset=a.labelDescriptor(h.foot).offset;
  assert.ok(G.dot(offset,G.sub(dot,mark.vertex))<0,'foot label does not cover arc or dot');
  assert.ok(s.construction.steps.some(step=>step.text.includes(reverse?'↔CB':'↔BC')));
 }
});
test('a perpendicular never draws an angle against a missing part of the selected ray or segment',()=>{
 const a=app();
 const b=a.makeTwoPoint('segment',{x:0,y:0},{x:4,y:0});
 assert.equal(a.perpendicularMark(a.makeConstraint('perp',b.id,{x:6,y:3})),null);
 const h=a.makeConstraint('perp',b.id,{x:4,y:-3}),m=a.perpendicularMark(h);
 assert.ok(G.radial(m.vertex,1,m.start+m.sweep*.5).x<4);
 const ray=a.makeAngle({x:0,y:0},{x:3,y:0},{angle:Math.PI/2,radius:3,point:{x:0,y:3}});
 assert.match(a.constructionBaseName(ray.id+':arm'),/^↦[A-Z]+$/);
 assert.equal(a.perpendicularMark(a.makeConstraint('perp',ray.id+':arm',{x:-2,y:3})),null);
});
test('shared viewing never writes the regular autosave, and editing a copy uses tab storage',()=>{
 const source=fs.readFileSync(__dirname+'/app.js','utf8');
 const def=source.slice(source.indexOf('function draftStore(){'),source.indexOf('let sharedMode='))+source.slice(source.indexOf('function saveLocal(){'),source.indexOf('let pendingPicture='));
 const writes=[],storage=area=>({setItem:(key,val)=>writes.push([area,key,JSON.parse(val)])});
 const ctx={STORAGE:'draft',COPY_STORAGE:'copy',practiceKey:null,sharedMode:null,location:{hash:'#g2=test'},localStorage:storage('local'),sessionStorage:storage('session'),state:{test:'shared'},replaySource:null,view:{x:1},storageOK:true,status(){}};
 const save=vm.runInNewContext(def+'\nsaveLocal',ctx);
 save();ctx.sharedMode='view';ctx.location.hash='';save();
 assert.deepEqual(writes,[]);
 ctx.sharedMode='copy';ctx.location.hash='#kopie';save();
 assert.deepEqual(writes.map(x=>x.slice(0,2)),[['session','copy']]);
 ctx.sharedMode=null;ctx.location.hash='';save();
 assert.deepEqual(writes.map(x=>x.slice(0,2)),[['session','copy'],['local','draft']]);
 ctx.practiceKey='draft.cviceni.tri-sss';save();
 assert.deepEqual(writes.map(x=>x.slice(0,2)),[['session','copy'],['local','draft'],['session','draft.cviceni.tri-sss']]);
});
test('parallel marks are paired perpendicular double ticks on the construction and its base only',()=>{
 const a=app(),s=a.initial();a.setState(s);
 const p=(x,y)=>a.createPoint({x,y});
 const base=a.addObject({type:'segment',a:p(-3,0),b:p(3,0)});
 a.addObject({type:'line',a:p(-3,3),b:p(3,3)});
 const parallel=a.makeConstraint('parallel',base.id,{x:1,y:1});
 a.makeConstraint('perp',base.id,{x:2,y:2});
 function marks(){a.render();const crawl=n=>[n,...(n.children||[]).flatMap(crawl)];return crawl(a.node('plot')).filter(n=>n['data-parallel-mark']);}
 const drawn=marks();assert.deepEqual(drawn.map(n=>n['data-parallel-mark']),[base.id,parallel.id]);
 for(const n of drawn){
  const strokes=[...n.d.matchAll(/M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)/g)];
  assert.equal(strokes.length,2);
  for(const [,x1,y1,x2,y2] of strokes){assert.equal(+x1,+x2);assert.equal(Math.abs(+y2-y1),10);}
  assert.notEqual(strokes[0][1],strokes[1][1]);assert.equal(n['pointer-events'],'none');
 }
 parallel.hidden=true;assert.equal(marks().length,0);
});

test('a free line and a point snapped to a parallel use symbols only',()=>{
 const a=app(),s=a.initial();s.settings.snapGrid=false;a.setState(s);
 let p,q;
 a.transact(()=>{p=a.makeTwoPoint('line',{x:-4,y:0},{x:4,y:0});});
 a.transact(()=>{q=a.makeConstraint('parallel',p.id,{x:0,y:3});});
 assert.equal(s.construction.steps[0].text,'p');
 assert.equal(s.construction.steps[1].text,'q; q ∥ p; |pq| = 3 cm');
 a.setTool('point');mouse(a,'pointerdown',1,3.06);
 assert.equal(s.points.find(p=>p.label==='A').dep.edge,q.id);
 assert.equal(s.construction.steps[2].text,'A; A ∈ q');
 mouse(a,'pointerdown',0,6);
 assert.equal(s.construction.steps[3].text,'B');
});
test('a point snapped to a circle uses membership, not a bare point or prose',()=>{
 const a=app(),s=a.initial();s.settings.snapGrid=false;a.setState(s);
 a.setTool('circle');mouse(a,'pointerdown',0,0);mouse(a,'pointerdown',3,0);
 const k=s.objects[0];a.setTool('point');mouse(a,'pointerdown',0,3.05);
 const p=s.points.at(-1);
 assert.equal(p.dep.kind,'curveAngle');assert.equal(p.dep.edge,k.id);
 assert.equal(s.construction.steps.at(-1).text,p.label+'; '+p.label+' ∈ '+k.label);
});

test('the midpoint and its perpendicular bisector use the two agreed word exceptions',()=>{
 const a=app(),s=a.initial();a.setState(s);
 const A=a.createPoint({x:-3,y:0},{label:'A'}),C=a.createPoint({x:3,y:0},{label:'C'});
 let ac;a.transact(()=>{ac=a.makeTwoPoint('segment',{x:-3,y:0,existing:A},{x:3,y:0,existing:C});});
 a.setTool('point');mouse(a,'pointerdown',0,0);
 const m=s.points.find(p=>p.label==='S_{AC}');
 assert.equal(s.construction.steps.at(-1).text,'S_{AC}; S_{AC} – střed strany AC');
 a.transact(()=>a.makeConstraint('perp',ac.id,{x:0,y:0,existing:m.id}));
 assert.equal(s.construction.steps.at(-1).text,'o; o – osa úsečky AC');
 a.transact(()=>a.makeConstraint('perp',ac.id,{x:1,y:0}));
 assert.equal(s.construction.steps.at(-1).text,'p; p ⟂ AC');
});

test('free circles and arcs hide new radius handles but retain deliberately selected existing points',()=>{
 const a=app(),s=a.initial();s.settings.snapGrid=false;s.settings.snapPoints=true;s.settings.snapObjects=false;a.setState(s);
 a.setTool('circle');mouse(a,'pointerdown',0,0);mouse(a,'pointerdown',3,0);
 let c=s.objects[0],p=s.points.find(x=>x.id===c.through),center=s.points.find(x=>x.id===c.center);
 assert.equal(p.label,'');assert.equal(p.helper,true);assert(!a.pointIsShown(p));assert(a.pointIsShown(center));assert.equal(center.label,'S');
 assert.equal(a.curve(c.id).r,3);assert.equal(s.construction.steps[0].text,'k_1; (S; 3 cm)');
 a.setTool('point');mouse(a,'pointerdown',10,3);const existing=s.points.at(-1);
 a.setTool('circle');mouse(a,'pointerdown',10,0);mouse(a,'pointerdown',10,3);
 c=s.objects[1];assert.equal(c.through,existing.id);assert(a.pointIsShown(existing));assert.equal(existing.label,'A');
 a.setTool('arc');mouse(a,'pointerdown',20,0);mouse(a,'pointerdown',23,0);mouse(a,'pointermove',22,2);mouse(a,'pointerdown',20,3);
 const arc=s.objects[2];assert.equal(arc.type,'arc');assert(!a.pointIsShown(s.points.find(x=>x.id===arc.through)));
 assert(a.validConstruction(s.construction,s));
 // An automatic circumference point from before the fix is safe to migrate;
 // an explicit point from a prior step must keep its name and visibility.
 p.label='Z';p.helper=false;p.labelVisible=true;let oldBirth=s.construction.steps[0].patch.p.find(x=>x.id===p.id);Object.assign(oldBirth,p);
 const old=a.normalize(s);assert(old.points.find(x=>x.id===p.id).helper);assert(!old.points.find(x=>x.id===existing.id).helper);
});
test('new ordinary segments have hidden names independently of past global display changes',()=>{
 const a=app(),s=a.initial();a.setState(s);
 const one=a.makeTwoPoint('segment',{x:0,y:0},{x:4,y:0});
 assert(!a.labelVisible(a.labelDescriptor(one.id)));
 assert(a.pointIsShown(s.points.find(x=>x.id===one.a)));
 a.applyGlobalLabels('names',true);assert(a.labelVisible(a.labelDescriptor(one.id)));
 const two=a.makeTwoPoint('segment',{x:0,y:2},{x:4,y:2});
 assert(!a.labelVisible(a.labelDescriptor(two.id)));
 a.select(two.id);a.setCurveLabels(true);assert(a.labelVisible(a.labelDescriptor(two.id)));
 a.setCurveLabels(false);assert(!a.labelVisible(a.labelDescriptor(two.id)));
});

test('parallel notation keeps the original sign but draws upright strokes independently of surrounding italic labels',()=>{
 const a=app(),n=a.node('notation-test');
 a.appendNotation(n,'p; p ∥ ↦AX; S_{AC} ∈ p',{italic:new Set(['p'])});
 const signs=n.children.filter(c=>c.className==='parallel-symbol');
 assert.equal(signs.length,1);assert.equal(signs[0].children[0].textContent,'∥');
 assert.equal(n.children.filter(c=>c.textContent==='p').length,3);
 const status=a.node('status-test');a.appendNotation(status,'q ∥ p ∥ r');
 assert.equal(status.children.filter(c=>c.className==='parallel-symbol').length,2);
});
