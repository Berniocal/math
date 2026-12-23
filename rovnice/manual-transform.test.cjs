const {test}=require('node:test');
const assert=require('node:assert/strict');
const E=require('./equivalent-forms'),ind=require('./test-dopocet'),L=require('./exercise-library');
const bounds={min:1,max:20};
function must(raw,c,limit=bounds){const r=E.manualTransform(raw,c,limit);assert(!r.error,JSON.stringify({raw,c,r}));return r;}
function residuals(raw){return raw.split(/\n|;/).map(s=>ind.parse(s.replace(/<=|>=|<|>/,'=')).expr);}
function check(raw,result){
 assert(E.respectsLimits(result.calc,bounds));assert(E.hasNaturalDenominators(result.calc));assert.notEqual(result.calc,raw);
 const old=residuals(raw),updated=residuals(result.calc);assert.equal(updated.length,old.length);
 const oldRows=raw.split(/\n|;/),afterRows=result.calc.split('\n'),op=s=>s.match(/<=|>=|<|>|=/)[0],flip=s=>({'<':'>','>':'<','<=':'>=','>=':'<='})[s]||s;
 for(let i=0;i<old.length;i++){
  const factor=i===result.row?result.scale:1;
  assert.equal(op(afterRows[i]),factor<0?flip(op(oldRows[i])):op(oldRows[i]));
  for(const x of [-4,-2,-1,0,1,2,3,4,5])for(const y of [-2,0,3]){
   const env={x,y,z:1-x},a=ind.value(old[i],env,{}),b=ind.value(updated[i],env,{});
   assert.equal(Number.isFinite(a),Number.isFinite(b),raw+' → '+result.calc+' domain '+JSON.stringify(env));
   if(Number.isFinite(a))assert(Math.abs(a*factor-b)<1e-7*Math.max(1,Math.abs(a),Math.abs(b)),raw+' → '+result.calc+' residual '+JSON.stringify(env));
  }
 }
}
test('manual chosen operations change only the requested algebraic piece',()=>{
 const samples=[
  ['2*x+4=8',{action:'add',operand:'2x'},'4*x+4=8+2*x'],
  ['2*(x+1)+4=8',{action:'subtract',operand:'4'},'2*(x+1)=4'],
  ['2*x+4=8',{action:'multiply',operand:'-2'},'-4*x-8=-16'],
  ['2*x+4=8',{action:'divide',operand:'2'},'x+2=4'],
  ['2*x+4=8',{action:'move',term:1},'2*x=4'],
  ['2*x-4+3=8',{action:'swapTerms',term:0,target:1},'-4+2*x+3=8'],
  ['6*x+9+2*y=8',{action:'factor',indices:[0,1],operand:'3'},'3*(2*x+3)+2*y=8'],
  ['2*x^2+4*x=0',{action:'factor',indices:[0,1],operand:'x'},'x*(2*x+4)=0'],
  ['3*(x+2)+5=2*x+7',{action:'expand',term:0},'3*x+6+5=2*x+7'],
  ['3*x+2*x+5=7',{action:'collect'},'5*x+5=7'],
  ['3*(x+1)+2*x+3*x=7',{action:'collect'},'3*(x+1)+5*x=7'],
  ['2*x+4=8',{action:'swapSides'},'8=2*x+4']
 ];
 for(const [raw,c,expected] of samples){const r=must(raw,c);assert.equal(r.calc,expected);check(raw,r);}
});
test('inequality direction and single-row systems preserve exact intervals and remaining rows',()=>{
 const sample='2*x+4<=8\n3*x-6>=0',before=E.linearInequalityInfo(sample).interval;
 for(const c of [{action:'divide',operand:'-2',row:0},{action:'multiply',operand:'-1',row:1},{action:'swapSides',row:1},{action:'move',term:1,row:0},{action:'factor',row:1,indices:[0,1],operand:'3'}]){
  const r=must(sample,c);assert.deepEqual(E.linearInequalityInfo(r.calc).interval,before);assert.equal(r.calc.split('\n')[1-c.row],sample.split('\n')[1-c.row]);check(sample,r);
 }
 const sys='2*x+y=8\nx-y=3';
 const r=must(sys,{action:'move',row:1,term:1});assert.equal(r.calc,'2*x+y=8\nx=3+y');check(sys,r);
});
test('never cancel domain-sensitive expressions or introduce a new domain or variable',()=>{
 for(const raw of ['1/x+x=1/x+2','(x+2)/(x-1)=3','sqrt(x)=x-1','0*(1/x)=0']){
  const options=E.manualSuggestions(raw,0,bounds);
  assert(options.length>0,raw);
  for(const r of options)check(raw,r);
 }
 for(const c of [{action:'divide',operand:'x'},{action:'multiply',operand:'0'},{action:'divide',operand:'0'},{action:'add',operand:'1/(x-1)'},{action:'add',operand:'y'},{action:'subtract',operand:'sqrt(x)'},{action:'factor',operand:'x',indices:[0,1]},{action:'swapTerms',term:0,target:0},{action:'move',term:99}]){
  const r=E.manualTransform('2*x+4=8',c,bounds);assert(r.error,JSON.stringify(c));
 }
 assert(E.manualTransform('2*x+4=8',{action:'multiply',operand:'4'},{min:1,max:10}).error);
 assert(E.manualTransform('2*x+4=8\ny=1',{action:'divide',operand:'2'},{min:2,max:10}).error);
 assert(E.manualTransform('x/0=3',{action:'swapSides'},bounds).error);
});
test('all suggested editor transformations obey the same safety and bounds checker',()=>{
 let seed=8129,count=0;
 const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(const item of L.catalogue){
  const task=L.create(item.id,item.defaults,rng);
  const rows=E.manualInspect(task.calc);if(E.chainParts(task.calc)?.ops.length>1)continue;assert(rows,task.calc);
  for(let row=0;row<rows.length;row++){
   const choices=E.manualSuggestions(task.calc,row,bounds);
   for(const r of choices){const again=must(task.calc,r.choice);assert.equal(r.calc,again.calc);check(task.calc,r);count++;}
  }
 }
 assert(count>300,count);
 console.log(count+' exact manual suggestion checks');
});
