const test=require('node:test'),assert=require('node:assert/strict'),D=require('./drawings.js');
test('named copies preserve an independent snapshot, reject duplicate names and leave autosave alone',()=>{
 const data=new Map([['bernio.geometry.v1','original']]);const st={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 const d=D.shelf(st),snap={state:{points:[{x:1,y:2}]}};
 d.save(' Geometrie 1 ',snap);snap.state.points[0].x=7;d.save('Druhá úloha',snap);
 assert.deepEqual(d.list().map(e=>[e.name,e.drawing.state.points[0].x]),[['Druhá úloha',7],['Geometrie 1',1]]);
 assert.throws(()=>d.save('geometrie 1',snap),/už existuje/);
 assert.throws(()=>d.save('  ',snap),/Zadej název/);
 d.remove('Druhá úloha');assert.equal(d.list().length,1);assert.equal(data.get('bernio.geometry.v1'),'original');
});
