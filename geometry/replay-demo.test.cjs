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
 assert.deepEqual(plan.map(x=>[x.type,x.tool]),[['line','parallel'],['line','perp'],['angle',undefined]]);
 const box={l:-5,r:5,t:-4,b:4};
 assert.deepEqual(D.visibleStraight(plan[0],box),[{x:-5,y:2},{x:5,y:2}]);
 assert.deepEqual(D.visibleStraight(plan[1],box),[{x:3,y:-4},{x:3,y:4}]);
 assert.deepEqual(D.visibleStraight(plan[2].end,box),[{x:0,y:0},{x:2,y:4}]);
 assert.deepEqual(D.visibleStraight({...plan[2].end,visualLength:Math.sqrt(5)},box),[{x:0,y:0},{x:1,y:2}]);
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
