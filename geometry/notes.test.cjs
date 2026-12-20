const test=require('node:test'),assert=require('node:assert/strict');
const N=require('./notes.js'),A=require('./advanced.js');
test('note formatting applies to the selected characters only, preserves emoji and allows literal markup',()=>{
 let runs=N.updateText([],'x2 + y3\n<strong>🙂</strong>');
 runs=N.format(runs,1,2,{script:'sup',color:'#123456',bold:true});
 runs=N.format(runs,6,7,{script:'sub',size:24});
 assert.equal(runs.map(r=>r.text).join(''),'x2 + y3\n<strong>🙂</strong>');
 assert.equal(runs[1].text,'2');assert.equal(runs[1].script,'sup');assert.equal(runs[1].color,'#123456');assert.ok(runs[1].bold);
 assert.equal(runs[3].text,'3');assert.equal(runs[3].script,'sub');assert.equal(runs[3].size,24);
 runs=N.updateText(runs,'x2 + y3\n<strong>🙂</strong>!');
 assert.equal(runs[1].script,'sup');assert.equal(runs[3].script,'sub');
 assert.ok(runs.map(r=>r.text).join('').endsWith('>!'));
});
test('notes round-trip through shared links; indices sit above and below baseline',async()=>{
 const runs=N.format(N.format(N.updateText([],'x2+y3'),1,2,{script:'sup'}),4,5,{script:'sub'});
 const note={id:'n1',left:false,x:1,y:2,runs,...N.box({width:200,height:84,background:'#faebcc',borderWidth:3,borderColor:'#333333'})};
 const state={points:[],objects:[],notes:[note],defaults:{},settings:{}};
 assert.ok(N.valid(state.notes));
 const {state:restored}=await A.decode(await A.encode(state,{x:0,y:0,scale:44}));
 assert.deepEqual(restored.notes,[note]);
 assert.ok(!N.valid([{...note,x:Infinity}]));
 const f=N.layout(note,120,(text,size)=>text.length*size*.5).fragments;
 assert.ok(f.find(r=>r.text==='2').y<f[0].y);
 assert.ok(f.find(r=>r.text==='3').y>f[0].y);
 const folded=N.layout({...note,runs:N.updateText([],'Abc def ghi\nJkl')},39,s=>s.length*8);
 assert.deepEqual(folded.fragments.map(r=>r.text),['Abc','def','ghi','Jkl']);
});
test('typing an index leaves the base letter and following text on the baseline',()=>{
 let runs=N.updateText([],'S');
 runs=N.updateText(runs,'SAB',{start:1,end:1,style:{script:'sub'}});
 runs=N.updateText(runs,'SAB = 2',{start:3,end:3,style:{script:''}});
 assert.deepEqual(runs.map(({text,script})=>[text,script]),[['S',''],['AB','sub'],[' = 2','']]);
 assert.equal(N.format(runs,1,1,{bold:true}),runs);
});
test('editing repeated letters preserves the formatting on the intended positions',()=>{
 let runs=N.format(N.updateText([],'AAA'),1,2,{script:'sup'});
 runs=N.updateText(runs,'AAAA',{start:1,end:1,style:{script:'sub'}});
 assert.deepEqual(runs.map(({text,script})=>[text,script]),[['A',''],['A','sub'],['A','sup'],['A','']]);
 runs=N.updateText(runs,'AAA',{start:2,end:2,type:'deleteContentBackward'});
 assert.deepEqual(runs.map(({text,script})=>[text,script]),[['A',''],['A','sup'],['A','']]);
});
test('italic side names in exercise text survive the normal note round-trip',()=>{
 const N=require('./notes.js');
 const draft={...N.box(),x:2,y:3,left:false,id:'n1',runs:[{text:'Strana '},{text:'b',italic:true},{text:' měří 5 cm.'}]};
 const [next]=N.normalize([draft]);assert.equal(next.runs[1].italic,true);
 const placed=N.layout(next,300,()=>7);assert.equal(placed.fragments.find(f=>f.text==='b').italic,true);
});
