const {test}=require('node:test');const assert=require('node:assert/strict');
const eq=require('./equivalent-forms.js'),ind=require('./test-dopocet.js'),lib=require('./exercise-library.js');
function rng(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
const close=(a,b)=>Math.abs(a-b)<=1e-7*Math.max(1,Math.abs(a),Math.abs(b));
function rows(raw){return raw.split(/[\n;]/).filter(Boolean).map(s=>ind.parse(s).expr);}
function verify(original,result,points){const before=rows(original),after=rows(result.calc);assert.equal(before.length,after.length);assert.notEqual(original,result.calc);assert.ok(result.scale!==0);
 for(let r=0;r<before.length;r++)for(const env of points){const a=ind.value(before[r],env,{}),b=ind.value(after[r],env,{});assert.equal(Number.isFinite(a),Number.isFinite(b),`${original}\n${result.calc} at ${JSON.stringify(env)}`);if(Number.isFinite(a))assert(close(b,a*(r===result.row?result.scale:1)),`${original}\n${result.calc} ${a} -> ${b} scale ${result.scale}`);}}
const points=[-5,-3,-2,-1,0,1,2,3,5].flatMap(x=>[-2,0,2].map(y=>({x,y,z:2-x})));
const modes=['simpler','same','harder'];
test('equivalent transformations preserve residual and domain for polynomial and non-polynomial forms',()=>{
 const samples=['x+4=8','2*x+4=8','x^2-5*x+6=0','(x+2)^2=9','((x+1)/(x-2))=4','0*((1)/(x))=0','sqrt(x)=x-2','logbase(2,x)=3','3*(x+2)-5=2*x+4','((x+1)/(3))=2*(x-2)','x+y=3\nx-y=1','x+y+z=1\n2*x-y=3\nx+3*z=5','x^2+y^2=25\ny=2*x+1','-x^2+2*x=3','x^0=1'];
 const kinds=new Set();for(const raw of samples)for(const mode of modes){for(let i=1;i<=30;i++){const out=eq.transform(raw,mode,rng(i*12347));if(!out){assert.equal(mode,'simpler');continue;}verify(raw,out,points);kinds.add(out.kind);if(mode==='harder')assert(out.delta>1.5);if(mode==='simpler'&&out.kind!=='factor')assert(out.delta<=.35);if(mode==='same')assert(Math.abs(out.delta)<=2.5);}}
 for(const k of ['add','subtract','multiply','divide','factor','simplify'])assert(kinds.has(k),`operation never generated: ${k}`);
});
test('solved equation catalogue examples and random variants keep every solution and definition domain',()=>{
 const random=rng(1135);let count=0;
 for(const spec of lib.catalogue){for(let i=0;i<6;i++){
   const task=lib.create(spec.id,spec.defaults,random);for(const mode of modes){const out=eq.transform(task.calc,mode,random);if(!out){assert.equal(mode,'simpler');continue;}verify(task.calc,out,points);count++;}
 }}
 console.log(`${count} equivalent catalogue variants checked independently`);
});
test('no misleading claim of simplification; invalid input safely rejected',()=>{
 assert.equal(eq.transform('x=2','simpler',rng(14)),null);
 for(const x of ['','x','x=','x=2=3','x<1<2','x=((2)','x=abc','x=alert(1)','x=2\n\ny=','x=2\n1=1\n2=2\n3=3'])assert.equal(eq.transform(x,'same',rng(1)),null,x);
 assert.equal(eq.transform('x=2','unknown',rng(1)),null);
 const a=eq.transform('2*x+4=8','harder',rng(54)),b=eq.transform('2*x+4=8','harder',rng(54));assert.deepEqual(a,b);
});
test('positive scaling never reverses inequality; swapping reverses it correctly',()=>{
 const source='2*x+4<=8';for(const mode of modes)for(let i=0;i<20;i++){
  const out=eq.transform(source,mode,rng(i*723));if(!out)continue;
  const m=out.calc.match(/^(.*?)(<=|>=|<|>)(.*)$/);assert(m);assert.equal(m[2],out.scale<0?'>=':'<=');
  for(const env of points){const v=ind.value(ind.parse(m[1]+'='+m[3]).expr,env,{});assert.equal(env.x<=2,m[2]==='<='?v<=1e-9:v>=-1e-9);}
 }
});

test('difficulty modes preserve or change the actual schoolwork structure intentionally',()=>{
 const fraction='((x+1)/(2))+3*(x-1)=9',bracket='2*(x+3)=10';
 for(let i=1;i<=200;i++){
   const simpleF=eq.transform(fraction,'simpler',rng(i*6719));assert.equal(simpleF.calc,'x+1+6*(x-1)=18');assert.equal(simpleF.kind,'multiply');assert.equal(simpleF.scale,2);
   const simpleB=eq.transform(bracket,'simpler',rng(i*7693));assert(['2*x+6=10','(x+3)=5'].includes(simpleB.calc),simpleB.calc);assert(['simplify','divide'].includes(simpleB.kind));
   for(const raw of [fraction,bracket]){
     const old=raw.split('='),same=eq.transform(raw,'same',rng(i*1187)),hard=eq.transform(raw,'harder',rng(i*1187));
     assert.equal(hard.force,'harder');assert(hard.calc.includes(old[0])&&hard.calc.includes(old[1]),hard.calc);
     if(raw===fraction)assert(same.calc.includes('((x+1)/(2))')&&same.calc.includes('3*(x-1)'),same.calc);
     else assert(same.calc.includes('(x+3)'),same.calc);
   }
 }
});
