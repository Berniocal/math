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
