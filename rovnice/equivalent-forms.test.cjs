const {test}=require('node:test');const assert=require('node:assert/strict');
const eq=require('./equivalent-forms.js'),ind=require('./test-dopocet.js'),lib=require('./exercise-library.js');
function rng(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
const close=(a,b)=>Math.abs(a-b)<=1e-7*Math.max(1,Math.abs(a),Math.abs(b));
function rows(raw){return raw.split(/[\n;]/).filter(Boolean).map(s=>ind.parse(s.replace(/<=|>=|<|>/,'=')).expr);}
function verify(original,result,points){const before=rows(original),after=rows(result.calc);assert.equal(before.length,after.length);assert.notEqual(original,result.calc);assert.ok(result.scale!==0);
 for(let r=0;r<before.length;r++)for(const env of points){const a=ind.value(before[r],env,{}),b=ind.value(after[r],env,{});assert.equal(Number.isFinite(a),Number.isFinite(b),original+' -> '+result.calc+' domain '+JSON.stringify(env));if(Number.isFinite(a))assert(close(b,a*(result.rowScales?.[r]??(r===result.row?result.scale:1))),original+' -> '+result.calc+' '+a+' '+b+' '+result.scale);}}
const points=[-5,-3,-2,-1,0,1,2,3,5].flatMap(x=>[-2,0,2].map(y=>({x,y,z:2-x})));
const modes=['simpler','same','harder'];
function independentBounds(raw,min,max){
 const walk=n=>{
  if(n.type==='number'){const v=Math.abs(n.value);assert(v===0||v>=min&&v<=max,raw+' number '+v+' outside '+min+'..'+max);}
  if(n.type==='binary'){walk(n.left);if(n.op!=='^')walk(n.right);}
  if(n.type==='unary')walk(n.arg);
  if(n.args)n.args.forEach(walk);
 };
 rows(raw).forEach(walk);
 assert(eq.respectsLimits(raw,{min,max}),raw+' implicit coefficient outside limit');
}
function shapeCheck(raw){
 assert(eq.hasNaturalDenominators(raw),raw+' bad denominator');
 function walk(n,d=0){if(n.type!=='binary')return n.type==='unary'?walk(n.arg,d):{depth:d,groups:0,fractions:0};
  const sum=a=>a.type==='binary'&&['+','-'].includes(a.op);
  const a=n.op==='*'&&sum(n.left)||n.op==='^'&&n.left.type==='binary'?1:0,b=n.op==='*'&&sum(n.right)?1:0,f=n.op==='/'?1:0;
  const u=walk(n.left,d+a+f),v=walk(n.right,d+b+f);return {depth:Math.max(u.depth,v.depth),groups:u.groups+v.groups+a+b,fractions:u.fractions+v.fractions+f};}
 for(const row of rows(raw)){
  const s=walk(row);assert(s.depth<=2&&s.groups<=2&&s.fractions<=3,raw+' unnecessarily nested '+JSON.stringify(s));
  const wholeFraction=n=>n?.type==='unary'?wholeFraction(n.arg):n?.op==='/';
  if(wholeFraction(row.left)&&wholeFraction(row.right)){
   const a=ind.value(row.left.right,{},{}),b=ind.value(row.right.right,{},{});assert(false,raw+' both whole sides are fractions');
  }
 }
}
test('exact equivalent transformations preserve residual and domain even at poles',()=>{
 const samples=['x+4=8','2*x+4=8','x^2-5*x+6=0','(x+2)^2=9','((x+1)/(x-2))=4','0*((1)/(x))=0','sqrt(x)=x-2','logbase(2,x)=3','3*(x+2)-5=2*x+4','((x+1)/(3))=2*(x-2)','x+y=3\nx-y=1','x+y+z=1\n2*x-y=3\nx+3*z=5','x^2+y^2=25\ny=2*x+1','-x^2+2*x=3','x^0=1'];
 let count=0;const kinds=new Set();
 for(const raw of samples)for(const mode of modes)for(let i=1;i<=12;i++){const out=eq.transform(raw,mode,rng(i*12347),{min:1,max:20});if(!out)continue;verify(raw,out,points);kinds.add(out.kind);count++;
  independentBounds(out.calc,1,20);if(!raw.includes('\n'))shapeCheck(out.calc);if(mode==='harder')assert(out.delta>=1.5);if(mode==='simpler'&&out.kind!=='factor')assert(out.delta<0);if(mode==='same')assert(Math.abs(out.delta)<=5.5);}
 assert(count>=275,count);for(const k of ['rewriteBracket','rewrite','factor','simplify'])assert(kinds.has(k),k);
 console.log(count+' exact/sample domain comparisons');
});
test('all catalogue families checked under strict coefficient ranges; unsatisfiable ranges never give invalid output',()=>{
 const random=rng(1135);let count=0;const ranges=[[1,5],[2,10],[1,20],[3,12]];
 for(const spec of lib.catalogue.filter(p=>!['inequalities','inequalitySystems'].includes(p.chapter)))for(let i=0;i<3;i++){const task=lib.create(spec.id,spec.defaults,random);for(const mode of modes){const [min,max]=ranges[(i+spec.id.length)%ranges.length];const out=eq.transform(task.calc,mode,random,{minCoeff:min,maxCoeff:max});if(!out)continue;verify(task.calc,out,points);independentBounds(out.calc,min,max);if(!task.calc.includes('\n'))shapeCheck(out.calc);count++;}}
 assert(count>=150,count);console.log(count+' bounded equivalent catalogue variants checked independently');
 assert.equal(eq.respectsLimits('x=2',{min:2,max:5}),false);assert.equal(eq.respectsLimits('2*x^2=4',{min:2,max:4}),true);
 assert.equal(eq.respectsLimits('2*x=8',{min:2,max:4}),false);assert.equal(eq.respectsLimits('((2*x)/(5))=4',{min:1,max:4}),false);
 assert.equal(eq.respectsLimits('2*x=0',{min:2,max:4}),true);
 assert.equal(eq.respectsLimits('2*x*y=4',{min:2,max:10}),true);assert.equal(eq.respectsLimits('x*y=4',{min:2,max:10}),false);
 assert.equal(eq.respectsLimits('2*(x*y)=4',{min:2,max:10}),true);assert.equal(eq.respectsLimits('((2*x)/(3))*y=4',{min:2,max:10}),true);
 const multi=eq.transform('2*x*y=4','same',rng(47),{min:2,max:10});assert(multi);verify('2*x*y=4',multi,points);independentBounds(multi.calc,2,10);
});
test('simple shapes genuinely simplify and never merely multiply whole sides repeatedly',()=>{
 for(let i=1;i<=40;i++){
  const raw='((4*x+8)/(4))=((12)/(4))',s=eq.transform(raw,'simpler',rng(i),{min:1,max:20});
  assert(s);assert(!s.calc.includes('/'),s.calc);verify(raw,s,points);
  const fraction='((x+1)/(2))+3*(x-1)=9',f=eq.transform(fraction,'simpler',rng(i),{min:1,max:20});assert(f);assert(!f.calc.includes('/'),f.calc);verify(fraction,f,points);
  const bracket='2*(x+3)=10',b=eq.transform(bracket,'simpler',rng(i),{min:1,max:20});assert(b);verify(bracket,b,points);
 }
 assert.equal(eq.transform('x=2','simpler',rng(14),{min:1,max:20}),null);
});
test('harder is varied, natural and bounded; history stops repeated wrapping',()=>{
 for(const raw of ['x+3=7','2*(x+3)=10','3*x+4=2*x+8','((x+1)/(2))+3*(x-1)=9','((4*x+8)/(4))=((12)/(4))','x^2-5*x+6=0']){
  const seen=new Set(),random=rng(1143);
  for(let i=0;i<20;i++){const out=eq.transform(raw,'harder',random,{min:1,max:20},[...seen]);if(!out)continue;assert(!seen.has(out.calc));seen.add(out.calc);verify(raw,out,points);shapeCheck(out.calc);independentBounds(out.calc,1,20);}
  assert(seen.size>=10,raw+' '+seen.size);
  let current=raw,history=[raw];for(let i=0;i<12;i++){
   const mode=i%3===0?'harder':i%3===1?'same':'simpler';const out=eq.transform(current,mode,random,{min:1,max:10},mode==='simpler'?[]:history);
   if(!out)continue;verify(current,out,points);shapeCheck(out.calc);independentBounds(out.calc,1,10);current=out.calc;history.push(current);
  }
 }
});
test('invalid input, impossible limits, and inequality direction',()=>{
 for(const x of ['','x','x=','x=2=3','x<1<2','x=((2)','x=abc','x=alert(1)','x=2\n\ny=','x=2\n1=1\n2=2\n3=3'])assert.equal(eq.transform(x,'same',rng(1)),null,x);
 assert.equal(eq.transform('x=2','unknown',rng(1)),null);
 const source='2*x+4<=8';for(const mode of modes)for(let i=0;i<12;i++){
  const out=eq.transform(source,mode,rng(i*723),{min:1,max:20});if(!out)continue;
  const m=out.calc.match(/^(.*?)(<=|>=|<|>)(.*)$/);assert(m);assert.equal(m[2],out.scale<0?'>=':'<=');
  for(const env of points){const v=ind.value(ind.parse(m[1]+'='+m[3]).expr,env,{});assert.equal(env.x<=2,m[2]==='<='?v<=1e-9:v>=-1e-9);}
 }
});
test('linear residual can be hidden in two binomials with cancelling quadratic terms',()=>{
 for(const [raw,min,max] of [['x+3=7',1,10],['2*x=8',2,10],['3*x+2=8',1,5]]){
  const random=rng(9817),history=[],products=[],other=[];
  for(let i=0;i<36;i++){const out=eq.transform(raw,'harder',random,{min,max},history);
   if(!out)continue;history.push(out.calc);verify(raw,out,points);shapeCheck(out.calc);independentBounds(out.calc,min,max);
   if(out.kind==='rewriteProducts'){assert(/\)\*\(/.test(out.calc),out.calc);assert(/x\^2/.test(out.calc),out.calc);products.push(out.calc);}else other.push(out.calc);
  }
  assert(products.length>=3,raw+' missing cancelling products: '+products.length);
  assert(other.length>=3,raw+' no variety: '+other.length);
 }
});
test('a bracket can open while another part of the same equation is factored',()=>{
 const raw='2*(x+3)=6*x+9',random=rng(9801),history=[];let found;
 for(let i=0;i<35;i++){const out=eq.transform(raw,'same',random,{min:1,max:20},history);if(!out)continue;history.push(out.calc);verify(raw,out,points);independentBounds(out.calc,1,20);if(out.kind==='mixed'){found=out;break;}}
 assert(found,'mixed transformation missing');assert.match(found.calc,/2\*x\+6=3\*\(2\*x\+3\)/);
});
test('generated fractions never use unit, zero or negative constant denominators',()=>{
 for(const bad of ['x/1=2','x/(-1)=2','((x+2)/((1)))=3','x/(2-3)=1','x/(3-3)=1','x/(-4)=2','x/2=1\ny/1=2','sqrt(x)/(-1)=2'])assert.equal(eq.hasNaturalDenominators(bad),false,bad);
 for(const good of ['x/2=1','x/(x-1)=2','-((x+2)/(3))=1','x/(1+x)=2','x/10=1','x/(2^2)=1'])assert.equal(eq.hasNaturalDenominators(good),true,good);
 for(const raw of ['x/1=2','x/(-1)=2','x/(-3)=2','sqrt(x)/(-1)=2','((x+3)/(2))=4','((x+3)/(2))+3*(x-1)=9']){
  const random=rng(3171);let count=0;
  for(const mode of modes)for(let i=0;i<15;i++){const out=eq.transform(raw,mode,random,{min:1,max:10});if(!out)continue;count++;assert(eq.hasNaturalDenominators(out.calc),out.calc);verify(raw,out,points);independentBounds(out.calc,1,10);}
  assert(count>0,raw);
 }
 const clean=eq.transform('sqrt(x)/(-1)=-2','simpler',rng(17),{min:1,max:10});assert(clean);assert(!clean.calc.includes('/'),clean.calc);verify('sqrt(x)/(-1)=-2',clean,points);
});
test('harder shapes distribute real reduced fractions across individual members',()=>{
 const raw='6*x+7=3*x+5',random=rng(8129),history=[],fractional=[];
 for(let i=0;i<60;i++){const out=eq.transform(raw,'harder',random,{min:1,max:10},history);if(!out)continue;history.push(out.calc);verify(raw,out,points);shapeCheck(out.calc);independentBounds(out.calc,1,10);
  if(out.kind==='rewriteFractions')fractional.push(out);
 }
 assert(fractional.length>=6,JSON.stringify(fractional));
 assert(fractional.some(o=>o.direct&&o.dividedBy===3),JSON.stringify(fractional));
 assert(fractional.some(o=>o.twoSided),JSON.stringify(fractional));
 assert(fractional.some(o=>o.differentDenominators),JSON.stringify(fractional));
 assert(fractional.some(o=>o.calc.includes('2*x')&&o.calc.includes('((7)/(3))')&&o.calc.includes('((5)/(3))')),JSON.stringify(fractional));
 // Exactly one whole-side fraction is still allowed, provided the other
 // side is a mixed expression; two whole-side fractions are not.
 const r=rng(3021),outputs=[];
 for(let i=0;i<40;i++){const o=eq.transform('x+3=7','harder',r,{min:1,max:10},outputs.map(v=>v.calc));if(o){outputs.push(o);verify('x+3=7',o,points);shapeCheck(o.calc);}}
 assert(outputs.some(o=>o.kind==='rewriteFractions'&&(/\)\)=/.test(o.calc)||/=\(\(/.test(o.calc))),JSON.stringify(outputs));
});

test('repeated denominators become genuinely different reduced fractions, not cosmetic extensions',()=>{
 const raw='2*x+((y-6)/(7))=((3*x^2+12*x)/(7))-3';
 const first='-((11*x+11)/(10))=-x-((y)/(10))-((4)/(5))';
 function denominators(raw){
  const ds=[];
  function walk(n){if(n.type==='unary')return walk(n.arg);if(n.type!=='binary')return;
   if(n.op==='/'){
    const d=ind.value(n.right,{},{});assert(d>1&&Number.isInteger(d),raw);
    ds.push(d);
    // Evaluate the integer numerator at multiple integer points: a common
    // divisor of every coefficient would divide every value as well.
    const gcd=(a,b)=>{a=Math.abs(a);b=Math.abs(b);while(b)[a,b]=[b,a%b];return a;};
    const values=[...Array(5)].flatMap((_,x)=>[...Array(5)].map((_,y)=>ind.value(n.left,{x,y,z:1},{})));
    assert.equal(values.reduce((g,n)=>gcd(g,n),d),1,'reducible: '+raw);
   }
   walk(n.left);walk(n.right);
  }
  rows(raw).forEach(walk);return ds;
 }
 const outputs=[];
 for(const mode of ['same','harder'])for(let i=0;i<12;i++){
  const out=eq.transform(raw,mode,rng(7231+i*897),{min:1,max:20},outputs);assert(out,mode);
  verify(raw,out,points);shapeCheck(out.calc);independentBounds(out.calc,1,20);
  const ds=denominators(out.calc);assert(ds.length>=2,out.calc);assert.equal(new Set(ds).size,ds.length,out.calc);outputs.push(out.calc);
 }
 const before=first+'\n'+raw;
 for(const mode of ['same','harder']){
  let cur=before;
  for(let n=0;n<(mode==='same'?2:1);n++){const out=eq.transform(cur,mode,rng(7821+n*11),{min:1,max:20});assert(out);verify(cur,out,points);const changed=out.calc.split('\n')[mode==='same'?1:out.row],ds=denominators(changed);assert(ds.length>=2&&new Set(ds).size===ds.length,changed);cur=out.calc;}
  if(mode==='same')for(const row of cur.split('\n')){const ds=denominators(row);assert.equal(new Set(ds).size,ds.length,row);}
 }
});

test('exact interval arithmetic for arbitrary linear inequalities in editor',()=>{
 const R=(p,q=1)=>({p,q});
 for(const [raw,want] of [
  ['-2*x>=-3',{a:null,b:R(3,2),lc:false,rc:true}],
  ['2*x>4\n3*x<=6',null],
  ['2*x>=4\n3*x<=6',{a:R(2),b:R(2),lc:true,rc:true}],
  ['x<5\nx>=-3',{a:R(-3),b:R(5),lc:true,rc:false}],
  ['x+2<x+3',{a:null,b:null,lc:false,rc:false}],
  ['2*x+2>2*x+3',null],
  ['x^2+2*x>x^2+1',{a:R(1,2),b:null,lc:false,rc:false}]
 ])assert.deepEqual(eq.linearInequalityInfo(raw)?.interval,want,raw);
 for(const raw of ['x^2>4','1/x>0','x+y>0','x>1\nx=2'])assert.equal(eq.linearInequalityInfo(raw),null,raw);
 for(const meta of lib.catalogue.filter(p=>p.chapter==='inequalities'||p.chapter==='inequalitySystems')){
  for(let i=0;i<15;i++){const task=lib.create(meta.id,meta.defaults,rng(i+10)),info=eq.linearInequalityInfo(task.calc);assert(info,task.calc);assert.deepEqual(info.interval,task.interval,task.calc);assert.deepEqual(info.rows.filter(r=>r.boundary).map(r=>r.boundary),task.boundaries,task.calc);}
 }
});
