const {test}=require('node:test'),assert=require('node:assert/strict');
const E=require('./equivalent-forms'),I=require('./test-dopocet'),L=require('./exercise-library');
const bounds={min:1,max:20};
function must(raw,c){const r=E.manualTransform(raw,c,bounds);assert(!r.error,JSON.stringify({raw,c,r}));return r;}
function verify(raw,r){
 assert(E.respectsLimits(r.calc,bounds));assert(E.hasNaturalDenominators(r.calc));
 const rows=s=>s.split('\n'),before=rows(raw),after=rows(r.calc);assert.equal(before.length,after.length);
 const op=s=>s.match(/<=|>=|<|>|=/)[0],flip=s=>({'<':'>','>':'<','<=':'>=','>=':'<='})[s]||s;
 before.forEach((b,j)=>{
  const k=j===r.row?r.scale:1,a=after[j];assert.equal(op(a),k<0?flip(op(b)):op(b));
  const expr=x=>I.parse(x.replace(/<=|>=|<|>/,'=')).expr,x=expr(b),y=expr(a);
  for(const v of [-4,-2,-1,0,1,2,4])for(const w of [-2,1,3]){
   const env={x:v,y:w,z:v-w},p=I.value(x,env,{}),q=I.value(y,env,{});
   assert.equal(Number.isFinite(p),Number.isFinite(q),b+' → '+a+' at '+JSON.stringify(env));
   if(Number.isFinite(p))assert(Math.abs(q-k*p)<1e-7*Math.max(1,Math.abs(p),Math.abs(q)),b+' → '+a);
  }
 });
}
test('signed members retain grouping and fraction boundaries; compatible terms highlight actual exact changes',()=>{
 const rows=E.manualInspect('-(x+2)+4xy-(x-3)/2=8');
 assert.deepEqual(rows[0].left,['-(x+2)','4*x*y','-((x-3)/(2))']);
 assert(rows[0].leftInfo[0].grouped);assert(rows[0].leftInfo[2].fraction);
 const r=must('-(x+2)+4=8',{action:'moveSelected',indices:[0]});assert.equal(r.calc,'4=8+(x+2)');verify('-(x+2)+4=8',r);
 const raw='2*x+3*x+4*y=10',p=E.interactiveOptions(raw,{row:0,side:'left',indices:[0]},bounds);
 assert.equal(p.targets.find(t=>t.index===1).kind,'combine');assert.equal(p.targets.find(t=>t.index===2).kind,'factor');
 for(const t of p.targets)for(const o of t.options)verify(raw,o);
 const split='5*x+6*y=10',o=E.interactiveOptions(split,{row:0,side:'left',indices:[0]},bounds).targets.find(t=>t.index===1);
 assert.equal(o.kind,'factor');assert(o.options.some(x=>x.kind==='splitFactor'));verify(split,o.options[0]);
});
test('whole fraction actions preserve exact value and the definition domain',()=>{
 const examples=[
  ['(2*x+4)/6+(x-1)/3=2',{action:'fractionReduce',term:0},'((x+2)/(3))+((x-1)/(3))=2'],
  ['(2*x+4)/6=2',{action:'fractionExpand',term:0,operand:'2'},'((4*x+8)/(12))=2'],
  ['(-2*x+4)/6=2',{action:'fractionMinus',term:0},'-((2*x-4)/(6))=2'],
  ['(2*x+4)/6=2',{action:'fractionFactor',term:0,operand:'2'},'((2*(x+2))/(6))=2'],
  ['6*x/8+x/3=7',{action:'combineFractions',indices:[0,1]},'((13*x)/(12))=7'],
  ['1/(x-1)-1/(x-1)=0',{action:'combineFractions',indices:[0,1]},'((0)/(x-1))=0'],
  ['(2*x+4)/(2*x)=2',{action:'fractionReduce',term:0},'((x+2)/(x))=2']
 ];
 for(const [raw,c,want] of examples){const r=must(raw,c);assert.equal(r.calc,want);verify(raw,r);}
 const raw='1/(x-1)+1/(x+1)=2';verify(raw,must(raw,{action:'combineFractions',indices:[0,1]}));
 for(const action of ['fractionExpand','fractionReduce','fractionFactor','fractionMinus']){
  const r=E.manualTransform('x/(x-1)=2',{action,term:0,operand:'x'},bounds);assert(r.error);
 }
});
test('typed row operations execute immediately with inequality sign and row preserved',()=>{
 const raw='6*x+7<=8\n3*x-6>=0';
 for(const [text,want] of [[':2','3*x+((7)/(2))<=4'],['/-2','-3*x-((7)/(2))>=-4'],['+5','6*x+12<=13'],['−3x','3*x+7<=8-3*x']]){
  const r=E.manualInteractiveOperation(raw,0,text,bounds);assert(!r.error,r.error);assert.equal(r.calc.split('\n')[0],want);assert.equal(r.calc.split('\n')[1],'3*x-6>=0');verify(raw,r);
 }
 for(const v of ['*0','/x','+1/x','/0','x','*20'])assert(E.manualInteractiveOperation(raw,0,v,bounds).error,v);
});
test('interactive pair/context suggestions from catalogue are all exact checked transformations',()=>{
 let seed=8129,count=0;
 const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(const item of L.catalogue){
  const task=L.create(item.id,item.defaults,rng),rows=E.manualInspect(task.calc);if(E.chainParts(task.calc)?.ops.length>1)continue;assert(rows);
  for(const [row,v] of rows.entries())for(const side of ['left','right']){
   for(let i=0;i<Math.min(v[side].length,3);i++){
    const p=E.interactiveOptions(task.calc,{row,side,indices:[i]},bounds);
    for(const o of [...p.actions,...p.targets.flatMap(t=>t.options)]){
     assert.equal(must(task.calc,o.choice).calc,o.calc);verify(task.calc,o);count++;
    }
   }
  }
 }
 assert(count>350,count);console.log(count+' exact interactive transformations checked');
});

test('screenshot mixed integer/fraction common denominator respects coefficient limit',()=>{
 const raw='1/5*x^2+3>=1/5*(x-1)*(x+5)+5-6/5*x';
 const sel={row:0,side:'right',indices:[1]};
 const target=E.interactiveOptions(raw,sel,bounds).targets.find(t=>t.index===2);
 assert.equal(target.kind,'combine');
 const factored=target.options.find(x=>x.kind==='combineFractionsFactored');assert(factored);
 assert.match(factored.calc,/5\*5-6\*x/);verify(raw,factored);
 const wide={min:1,max:30};
 const simple=E.interactiveOptions(raw,sel,wide).targets.find(t=>t.index===2).options[0];
 assert.match(simple.calc,/25-6\*x/);assert(E.respectsLimits(simple.calc,wide));
 const simplify=E.manualTransform(factored.calc,{row:0,side:'right',action:'fractionSimplify',term:1},wide);
 assert.equal(simplify.calc,simple.calc);
 assert(E.manualTransform(raw,{...sel,indices:[1,2],action:'combineFractions'},bounds).error);
});
test('denominator options are genuine different denominators, all exact and bounded',()=>{
 const inputs=['1/5*x^2+3>=1/5*(x-1)*(x+5)+5-6/5*x','(x+2)/5+y/5=3','x/5+y/5=2\n3*x/5-2*y/5=4','3+x/(x-1)=8'];
 const candidates=E.denominatorOptions(inputs[0],bounds);
 assert(candidates.some(x=>x.kind==='fractionShift'&&x.calc.includes('((7*x)/(10))')&&x.calc.includes('((x)/(2))')));
 for(const raw of inputs)for(const r of E.denominatorOptions(raw,bounds)){
  verify(raw,r);assert.equal(E.manualTransform(raw,r.choice,bounds).calc,r.calc);
  assert(!/\/(?:\(1\)|\(-1\)|\(0\))/.test(r.calc));
 }
 assert.deepEqual(E.denominatorOptions(inputs.at(-1),bounds),[]);
 assert.deepEqual(E.denominatorOptions('x/5=2',{min:1,max:5}),[]);
 const chain='-3<((x+1)/(5))<=7';
 const old=E.linearInequalityInfo(chain);
 const options=E.denominatorOptions(chain,bounds);assert(options.length);
 for(const r of options){assert.deepEqual(E.linearInequalityInfo(r.calc),old);assert(E.respectsLimits(r.calc,bounds));}
});
