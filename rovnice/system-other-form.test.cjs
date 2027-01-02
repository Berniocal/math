const {test}=require('node:test'),assert=require('node:assert/strict');
const eq=require('./equivalent-forms.js'),ind=require('./test-dopocet.js'),lib=require('./exercise-library.js');
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const limits={min:1,max:20};
const lines=s=>String(s).trim().split(/[\n;]/).filter(Boolean);
const points=[-3,-2,-1,0,1,2,3].flatMap(x=>[-3,-2,-1,0,1,2,3].flatMap(y=>[-2,0,2].map(z=>({x,y,z}))));
const close=(a,b)=>Math.abs(a-b)<=1e-8*Math.max(1,Math.abs(a),Math.abs(b));
const inv={'=':'=','<':'>','>':'<','<=':'>=','>=':'<='};
function parse(row){const m=row.match(/^(.*?)(<=|>=|<|>|=)(.*)$/);assert(m,row);return {op:m[2],expr:ind.parse(m[1]+'='+m[3]).expr}}
function verify(original,out,range){assert(out);assert.notEqual(out.calc,original);assert(eq.respectsLimits(out.calc,range));assert(eq.hasNaturalDenominators(out.calc));const a=lines(original),b=lines(out.calc);assert.equal(a.length,b.length);assert.equal(out.rowScales.length,a.length);const changed=[];
 for(let i=0;i<a.length;i++){
  if(a[i]!==b[i])changed.push(i);const k=out.rowScales[i];assert(Number.isFinite(k)&&k!==0);
  const lhs=eq.comparisonLines(a[i]).map(parse),rhs=eq.comparisonLines(b[i]).map(parse);assert.equal(lhs.length,rhs.length);
  for(let j=0;j<lhs.length;j++){
   assert.equal(rhs[j].op,k<0?inv[lhs[j].op]:lhs[j].op);
   let proportional=true;
   for(const p of points){const x=ind.value(lhs[j].expr,p,{}),y=ind.value(rhs[j].expr,p,{});assert.equal(Number.isFinite(x),Number.isFinite(y));if(Number.isFinite(x))assert(close(y,k*x),original+' -> '+out.calc+' residual '+x+' vs '+y);
    if(lhs.length===1){const l1=ind.value(lhs[j].expr.left,p,{}),r1=ind.value(lhs[j].expr.right,p,{}),l2=ind.value(rhs[j].expr.left,p,{}),r2=ind.value(rhs[j].expr.right,p,{});if(!close(l2,k*l1)||!close(r2,k*r1))proportional=false;}
   }
   if(a[i]!==b[i]&&lhs.length===1&&k!==1)assert(!proportional,'trivial pure scaling '+a[i]+' -> '+b[i]);
  }
  if(a[i]!==b[i])assert(!['multiply','divide','swap'].includes(out.rowChanges[i]));
 }
 assert.deepEqual(out.rows,changed);return changed.length;
}
test('all independently changeable rows change, including repeat clicks and three-row systems',()=>{
 const samples=['2*x+3*y=7\n4*x-y=1','x+y+z=1\n2*x-y=3\nx+3*z=5','x^2+y^2=25\ny=2*x+1','x^2+y^2=25\nx^2-y^2=7','((x+1)/(3))+y=7\n2*x-((y-2)/(5))=4','2*x>4\n3*x<=9','2*x>=-4\n3*x<12\n-2*x<=8','-3<x<5','-5<=2*x<9>=x-3'];
 let total=0;for(const [i,s] of samples.entries()){let cur=s,history=[cur],random=rng(97+i*137);for(let n=0;n<12;n++){const o=eq.transform(cur,'same',random,limits,history);assert(o,cur);assert(!history.includes(o.calc));assert.equal(verify(cur,o,limits),lines(cur).length);if(eq.linearInequalityInfo(cur))assert.deepEqual(eq.linearInequalityInfo(cur).interval,eq.linearInequalityInfo(o.calc).interval);history.push(o.calc);cur=o.calc;total++;}}
 console.log('verified repeated full-system transformations',total);
});
test('every solved system family, narrow and normal coefficient ranges',()=>{
 let count=0,partial=0,refused=0;for(const meta of lib.catalogue.filter(p=>p.chapter.endsWith('Systems')))for(let i=0;i<5;i++){
  const random=rng(31+i*896+meta.id.length*77),t=lib.create(meta.id,meta.defaults,random),range=[{min:1,max:20},{min:1,max:5},{min:2,max:12},{min:1,max:30},{min:3,max:9}][i];const o=eq.transform(t.calc,'same',random,range);if(!o){refused++;continue}const n=verify(t.calc,o,range);count++;if(n<lines(t.calc).length)partial++;if(meta.chapter==='inequalitySystems')assert.deepEqual(eq.linearInequalityInfo(t.calc).interval,eq.linearInequalityInfo(o.calc).interval,t.calc+' -> '+o.calc);
 }assert(count>80,count);console.log({catalogueCases:count,limitedPartial:partial,appropriatelyRefused:refused});
});
test('strict ranges retain a row with no meaningful change and reject invalid full systems',()=>{
 const raw='x=1\n0=0',range={min:1,max:1};const out=eq.transform(raw,'same',()=>.5,range);assert.equal(verify(raw,out,range),1);assert.equal(lines(out.calc)[1],'0=0');assert.match(out.label,/1 z 2/);
 assert.equal(eq.transform('0=0\n1=1','same',rng(87),range),null);assert.equal(eq.transform('x=100\n0=0','same',rng(87),range),null);assert.equal(eq.transform('x=1\ny=','same',rng(87),range),null);
 const tiny=eq.transform('x=1\ny=1','same',()=>.5,range);assert.equal(verify('x=1\ny=1',tiny,range),2);
});
