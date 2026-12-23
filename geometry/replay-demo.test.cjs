const {test}=require('node:test');
const assert=require('node:assert/strict');
const D=require('./replay-demo.js');

test('only new drawing actions become animations, in native construction order',()=>{
 const points=[{id:'p1',x:0,y:0,label:'A'},{id:'p2',x:6,y:0,label:'B'},{id:'p3',x:0,y:4,helper:true}];
 const existing={id:'a',type:'segment',a:'p1',b:'p2'};
 const source={points,objects:[existing]};
 const objects=[existing,{id:'b',type:'arc',center:'p1',through:'p3',startFromThrough:true,sweep:Math.PI/4},
  {id:'c',type:'segment',a:'p2',b:'p3'},{id:'d',type:'segment',a:'p1',b:'p2',sketch:true}];
 const plan=D.plan(source,{points,objects});
 assert.deepEqual(plan.map(x=>x.type),['arc','segment']);
 assert.equal(plan[0].start,Math.PI/2);
 assert.equal(D.trace(plan[0],.5).sweep,Math.PI/8);
 assert.deepEqual(D.trace(plan[1],.5).b,{x:3,y:2});
 assert.deepEqual(D.plan(source,source),[]);
});

test('place the instrument before ink, then progress monotonically to exact outline',()=>{
 const segment={type:'segment',duration:760,setup:.27};
 const arc={type:'arc',duration:1040,setup:.27};
 const items=[segment,arc];
 assert.equal(D.sample(items,0).progress,0);
 assert.equal(D.sample(items,180).progress,0);
 assert.ok(D.sample(items,180).settle>0&&D.sample(items,180).settle<1);
 assert.ok(D.sample(items,470).progress>D.sample(items,330).progress);
 assert.equal(D.sample(items,800).item,arc);
 assert.deepEqual(D.sample(items,800).done,[segment]);
 assert.equal(D.sample(items,1800).item,null);
 assert.equal(D.sample(items,1800).progress,1);
});

test('guide animation resolves actual parallels, perpendiculars and both angle rays',()=>{
 const points=[{id:'p',x:0,y:0},{id:'q',x:3,y:0},{id:'r',x:1,y:2},{id:'s',x:3,y:3}];
 const objects=[{id:'a',type:'segment',a:'p',b:'q'}];
 const next=[...objects,{id:'b',type:'parallel',base:'a',through:'r'},
  {id:'c',type:'perp',base:'b',through:'s'},
  {id:'d',type:'angle',vertex:'p',arm:'q',end:'r',angle:Math.atan2(2,1)}];
 const plan=D.plan({points,objects},{points,objects:next});
 assert.deepEqual(plan.map(x=>[x.type,x.tool]),[['line','parallel'],['line','perp'],['ray','ray'],['protractorMark',undefined],['ray','ray'],['angleMark',undefined]]);
 const box={l:-5,r:5,t:-4,b:4};
 assert.deepEqual(D.visibleStraight(plan[0],box),[{x:-5,y:2},{x:5,y:2}]);
 assert.deepEqual(D.visibleStraight(plan[1],box),[{x:3,y:-4},{x:3,y:4}]);
 assert.deepEqual(D.visibleStraight(plan[4],box),[{x:0,y:0},{x:2,y:4}]);
 assert.deepEqual(D.visibleStraight({...plan[4],visualLength:Math.sqrt(5)},box),[{x:0,y:0},{x:1,y:2}]);
 assert.equal(D.visibleStraight(plan[0],{...box,b:1}),null);
});

test('a dependent point is animated at its resolved position and ink keeps original style',()=>{
 const A={id:'p1',x:0,y:0,label:'A'},B={id:'p2',x:-100,y:-100,label:'B',dep:{kind:'distance',from:'p1',length:5,angle:0}};
 const before={points:[A],objects:[]},seg={id:'o1',type:'segment',a:'p1',b:'p2',color:'#cc2288',dash:'dashed',width:4};
 const after={points:[A,B],objects:[seg]};
 const lookup=id=>id==='p1'?{x:0,y:0}:{x:5,y:0};
 const [stroke]=D.plan(before,after,lookup);
 assert.deepEqual(D.trace(stroke,1).b,{x:5,y:0});
 assert.deepEqual(stroke.appearance,{color:'#cc2288',dash:'dashed',width:4});
 assert.deepEqual(D.plan(before,{...after,objects:[]},lookup)[0].points,[{x:5,y:0}]);
});

test('already drawn rays and polygon sides are not redrawn; a line only adds the opposite part',()=>{
 const points=[{id:'p',x:0,y:0,label:'V'},{id:'a',x:5,y:0,label:'A'},{id:'b',x:-5,y:0,label:'B'},{id:'c',x:0,y:4,label:'C'}];
 const ray={id:'old',type:'ray',a:'p',b:'a'};
 const line={id:'ext',type:'line',a:'p',b:'a'};
 const first={points,objects:[ray]};
 const extension={points,objects:[ray,line]};
 const [newPart]=D.plan(first,extension);
 assert.equal(newPart.type,'ray');assert.equal(newPart.tool,'line');
 assert.ok(newPart.b.x<newPart.a.x);
 const closed={id:'end',type:'polygon',vertices:['a','b','c']};
 assert.equal(D.plan(extension,{points,objects:[ray,line,closed]}).length,2);
 const s=(a,b)=>({type:'segment',a:{x:a,y:0},b:{x:b,y:0}});
 assert.deepEqual(D.uncoveredStraight(s(0,10),[s(2,5),s(4,8)]),[s(0,2),s(8,10)]);
 assert.deepEqual(D.uncoveredStraight(s(0,10),[s(0,5),s(5,10)]),[]);
});

test('drawing an angle from an existing arm only animates new strokes',()=>{
 const points=[{id:'v',x:0,y:0,label:'V'},{id:'a',x:5,y:0,label:'A'},{id:'b',x:0,y:-4,label:'B'}];
 const first={id:'p',type:'line',a:'v',b:'a'},second={id:'q',type:'ray',a:'v',b:'b'};
 const angle={id:'o',type:'angle',vertex:'v',arm:'a',end:'b',angle:-Math.PI/2};
 const before={points:points.slice(0,2),objects:[first]},after={points,objects:[first,angle]};
 const items=D.plan(before,after);
 assert.deepEqual(items.map(p=>p.type),['protractorMark','ray','angleMark']);
 assert.deepEqual([items[0].c.x,items[0].c.y],[0,0]);
 assert.equal(items[0].sweep,-Math.PI/2);
 assert.deepEqual(D.plan({points,objects:[first,second]},{points,objects:[first,second,angle]}).map(x=>x.type),['angleMark']);
 assert.deepEqual(D.plan({points,objects:[first]},{points,objects:[first,angle]}).map(x=>x.type),['ray','angleMark'],'already known points are joined, not measured');
});

test('one symbolic image step animates perpendicular, point, compass arc and image point in physical order',()=>{
 const A=require('./advanced'),p={id:'p1',x:-2,y:0,label:'A'},x={id:'p2',x:0,y:-4,helper:true},y={id:'p3',x:0,y:4,helper:true},
 o={id:'o4',type:'line',a:x.id,b:y.id,label:'o'},perp={id:'o5',type:'perp',through:p.id,base:o.id,label:'q'},
 foot={id:'p6',x:0,y:0,label:'H'},handle={id:'p7',x:Math.sqrt(4)*Math.cos(.2),y:2*Math.sin(.2),helper:true},
 arc={id:'o8',type:'arc',center:foot.id,through:handle.id,start:-.2,sweep:.4},out={id:'p9',x:2,y:0,label:'A′'};
 const before={points:[p,x,y],objects:[o]};
 const phases=[{p:[],o:[perp],r:[]},{p:[foot],o:[],r:[]},{p:[handle],o:[arc],r:[]},{p:[out],o:[],r:[]}];
 const result=D.planPhases(before,phases,(prior,patch)=>A.apply(A.scene(prior),patch));
 assert.deepEqual(result.map(o=>o.type),['line','point','arc','point']);
 assert.ok(result[1].persist&&result[3].persist);
 assert.ok(result[0].tool==='perp'&&result[2].c.x===0);
 assert.equal(D.sample(result,result.reduce((n,x)=>n+x.duration,0)).item,null);
});

test('construct a reversed symbolic angle from its known arm, then measure, then draw the new ray',()=>{
 const V={id:'v',x:0,y:0,label:'P'},M={id:'m',x:5,y:0,label:'M'},X={id:'x',x:0,y:-4,label:'X'};
 const before={points:[V,M],objects:[{id:'p',type:'segment',a:V.id,b:M.id}]};
 const o={id:'angle',type:'angle',vertex:V.id,arm:X.id,end:M.id,angle:Math.PI/2};
 const after={points:[V,M,X],objects:[...before.objects,o]};
 const items=D.plan(before,after);
 assert.deepEqual(items.map(i=>i.type),['ray','protractorMark','ray','angleMark']);
 const mark=items[1];assert.equal(mark.sweep,-Math.PI/2);assert.equal(mark.markedPoint,X.id);
 assert.deepEqual(mark.arm,M);assert.deepEqual(mark.at,X);
 assert.deepEqual(items[2].b,X);assert.equal(items[3].noInstrument,true);
 const start=items[0].duration;assert.equal(D.sample(items,start+100).progress,0);
 assert.equal(D.sample(items,start+100).done.some(i=>i.markedPoint===X.id),false);
 assert.equal(D.sample(items,start+mark.duration+1).done[1],mark);
});

test('one patch or grouped microstep never draws the newly measured ray before the protractor mark',()=>{
 const A=require('./advanced'),V={id:'v',x:0,y:0,label:'V'},P={id:'a',x:5,y:0,label:'A'},B={id:'b',x:0,y:-4,label:'B'};
 const guide={id:'g',x:0,y:-4,helper:true,protractorGuide:{vertex:'v',arm:'a',untilPoint:'b',angle:-Math.PI/2}};
 const old={points:[V,P],objects:[{id:'o1',type:'ray',a:'v',b:'a'}]};
 const patch={p:[guide,B],o:[{id:'o2',type:'ray',a:'v',b:'b'}],r:[]};
 const after=A.apply(A.scene(old),patch),items=D.plan(old,after);
 assert.deepEqual(items.map(x=>x.type),['protractorMark','ray']);
 assert.equal(items[0].markedPoint,B.id);
 const phases=D.planPhases(old,[patch],(prior,p)=>A.apply(A.scene(prior),p));
 assert.deepEqual(phases.map(x=>x.type),['protractorMark','ray','point']);
 assert.ok(phases.at(-1).persist);
});

test('an angle annotation of a constructed or transformed figure does not reapply the protractor',()=>{
 const V={id:'v',x:0,y:0,label:'V'},P={id:'a',x:5,y:0,label:'A'},B={id:'b',x:0,y:-4,label:'B'};
 const old={points:[V,P,B],objects:[]};
 const measure={id:'o1',type:'measure',mode:'angle',refs:['a','v','b']};
 const plan=o=>D.plan(old,{...old,objects:[o]});
 assert.equal(plan(measure)[0].noInstrument,false,'manual measurement remains visual');
 assert.equal(plan({...measure,circleSketchRole:'result'})[0].noInstrument,true);
 assert.equal(plan({...measure,circleSketchAngleValue:90})[0].noInstrument,true);
 const o={id:'c',type:'angle',vertex:'v',arm:'a',end:'b',angle:-Math.PI/2,compassConstructed:true};
 assert.ok(!plan(o).some(x=>x.type==='protractorMark'));
});
