const test=require('node:test');
const assert=require('node:assert/strict');
const I=require('./pictures.js'),A=require('./advanced.js');
const picture={id:'i1',x:1,y:2,width:5,height:7,name:'zadani.jpg',src:'data:image/jpeg;base64,/9j/AAAA'};
test('pictures accept bounded embedded raster only and maintain their proportions',()=>{
 assert.ok(I.valid([picture]));assert.ok(!I.valid([picture,picture]));
 assert.ok(!I.valid([{...picture,src:'https://example.com/a.jpg'}]));
 assert.ok(!I.valid([{...picture,src:'data:image/svg+xml;base64,AAAA'}]));
 assert.deepEqual(I.resized(picture,10),{width:10,height:14});
});
test('embedded pictures survive a shared drawing without becoming construction steps',async()=>{
 const state={points:[],objects:[],pictures:[picture]};
 const {state:loaded}=await A.decode(await A.encode(state,{x:0,y:0,scale:44}));
 assert.deepEqual(loaded.pictures,[picture]);assert.equal(loaded.construction.steps.length,0);
});
