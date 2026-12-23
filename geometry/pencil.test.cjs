const {test}=require('node:test'),assert=require('node:assert/strict'),A=require('./advanced');
test('freehand ink is an annotation at the start of replay, survives sharing and does not create geometric steps',()=>{
 const empty={points:[],objects:[]},stroke={id:'o1',type:'stroke',samples:[{x:1,y:2},{x:1.5,y:2.1},{x:2,y:3}],label:'',color:'#000000',width:1.5,dash:'solid'};
 const point={id:'p2',x:3,y:4,label:'A',style:{color:'#000000',width:1.5}};
 const describe=p=>p.p.map(x=>x.label).join(', ');
 let scene={points:[point],objects:[stroke]};
 const construction=A.reconcileConstruction({base:empty,steps:[]},scene,describe);
 assert.deepEqual(construction.base.objects,[stroke]);assert.equal(construction.steps.length,1);assert.equal(construction.steps[0].text,'A');
 const decoded=A.expand(A.compact({...scene,construction},{x:0,y:0,scale:42})).state;
 assert.deepEqual(decoded.objects,[stroke]);assert.deepEqual(A.at(decoded.construction,0).objects,[stroke]);
 const moved={...stroke,samples:stroke.samples.map(p=>({x:p.x+2,y:p.y+1}))};
 const update=A.reconcileConstruction(construction,{points:[point],objects:[moved]},describe);
 assert.deepEqual(update.base.objects,[moved]);assert.equal(update.steps.length,1);
 const removed=A.reconcileConstruction(update,{points:[point],objects:[]},describe);assert.equal(removed.base.objects.length,0);assert.equal(removed.steps.length,1);
});
