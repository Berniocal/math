const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
function app(){
 const code=html.slice(html.indexOf('const graphPast='),html.indexOf('function load(){'));
 const nodes=new Map();
 const ctx=vm.createContext({el:id=>{if(!nodes.has(id))nodes.set(id,{setAttribute(){}});return nodes.get(id)},localStorage:{setItem(){}}});
 vm.runInContext(`
 const $=el;
 let s={type:'select',curves:[],drawColor:'#365fdb'},pending=[],selected=new Set(),drag=null,preview=null,intersectionCache=null,intersectionHover=null;
 function syncUI(){} function render(){}
 ${code}
 graphCommitted=graphSnapshot();
 globalThis.app={get:()=>s,pending,save,undo:()=>stepGraphHistory(),redo:()=>stepGraphHistory(true),depth:()=>[graphPast.length,graphFuture.length],setGraphPanel};`,ctx);
 return ctx.app;
}
const same=(v,e)=>assert.deepEqual(JSON.parse(JSON.stringify(v)),e);
test('graph undo restores edits and deletion; redo reapplies and a new edit clears the redo branch',()=>{
 const a=app();a.get().curves.push({id:1,color:'blue'});a.save();
 a.get().curves[0].color='red';a.save();
 a.get().curves=[];a.save();
 a.undo();same(a.get().curves,[{id:1,color:'red'}]);
 a.undo();same(a.get().curves,[{id:1,color:'blue'}]);
 a.redo();same(a.get().curves,[{id:1,color:'red'}]);
 a.get().curves[0].color='orange';a.save();
 a.redo();same(a.get().curves,[{id:1,color:'orange'}]);
});
test('typing and slider bursts coalesce; tool and panel changes do not become graph edits',()=>{
 const a=app();a.get().curves.push({id:1,label:''});a.save();
 a.get().type='point';a.setGraphPanel('graphFunctions');a.save();
 same(a.depth(),[1,0]);
 a.get().curves[0].label='a';a.save('label:1');
 a.get().curves[0].label='ab';a.save('label:1');
 same(a.depth(),[2,0]);a.undo();assert.equal(a.get().curves[0].label,'');
 assert.equal(a.get().type,'point');
});
test('undo erases a pending point before stepping back through the finished drawing',()=>{
 const a=app();a.get().curves.push({id:1});a.save();a.pending.push({x:1,y:2});
 a.undo();assert.equal(a.pending.length,0);assert.equal(a.get().curves.length,1);
 a.undo();assert.equal(a.get().curves.length,0);
});
