const {test}=require('node:test');
const assert=require('node:assert/strict');
const lib=require('./exercise-library.js');
const E=require('./test-dopocet.js');
const close=(a,b)=>Math.abs(a-b)<1e-6*Math.max(1,Math.abs(a),Math.abs(b));
const env=(vals)=>Object.fromEntries(['x','y','z'].map((k,i)=>[k,vals[i]??0]));
const fn=raw=>{const p=E.parse(raw);return vals=>E.value(p.expr,env(vals),{});};
function polynomialRoots(f){
 const c=f(0),b=(f(1)-f(-1))/2,a=(f(1)+f(-1))/2-c;
 assert(close(f(2),4*a+2*b+c),'not at most quadratic');assert(close(f(-2),4*a-2*b+c));
 if(Math.abs(a)<1e-9){assert(Math.abs(b)>1e-9,'identity/contradiction is not a single-root family');return [-c/b];}
 const D=b*b-4*a*c;if(D< -1e-8)return [];
 if(Math.abs(D)<1e-8)return [-b/(2*a)];
 return [(-b-Math.sqrt(D))/(2*a),(-b+Math.sqrt(D))/(2*a)].sort((x,y)=>x-y);
}
function solveLinear(fs,n){
 const zero=new Array(n).fill(0),mat=fs.map(f=>{let e=f(zero);return [...Array(n)].map((_,i)=>{let v=zero.slice();v[i]=1;return f(v)-e;}).concat(-e)});
 for(let c=0;c<n;c++){let p=c;for(let i=c+1;i<n;i++)if(Math.abs(mat[i][c])>Math.abs(mat[p][c]))p=i;assert(Math.abs(mat[p][c])>1e-8,'degenerate system');[mat[p],mat[c]]=[mat[c],mat[p]];let d=mat[c][c];for(let j=c;j<=n;j++)mat[c][j]/=d;for(let i=0;i<n;i++)if(i!==c){let d=mat[i][c];for(let j=c;j<=n;j++)mat[i][j]-=d*mat[c][j];}}
 return [mat.map(r=>r[n])];
}
function independent(task){
 const fs=task.calc.split('\n').map(fn),dim=task.solutions[0]?.length??1;
 if(fs.length===1)return polynomialRoots(x=>fs[0]([x])).map(x=>[x]);
 if(task.chapter==='linearSystems')return solveLinear(fs,dim);
 // One linear row and one quadratic: eliminate the variable with independent nonzero coefficient.
 const l=fs[0],const0=l([0,0]),A=l([1,0])-const0,B=l([0,1])-const0;
 assert(close(l([2,3]),const0+2*A+3*B));assert(Math.abs(A)+Math.abs(B)>1e-9);
 const vals=Math.abs(B)>1e-9?x=>[x,(-const0-A*x)/B]:y=>[(-const0-B*y)/A,y];
 return polynomialRoots(u=>fs[1](vals(u))).map(vals);
}
function check(task){
 const expected=task.solutions.map(r=>r.map(lib.rootValue));const actual=independent(task);
 assert.equal(actual.length,expected.length,task.id+' solution count '+task.calc);
 for(const a of actual)assert(expected.some(b=>a.every((v,i)=>close(v,b[i]))),task.id+' wrong complete solution '+task.calc);
 for(const step of task.steps){if(!step.calc)continue;for(const row of step.calc.split('\n')){const f=fn(row);for(const root of expected)assert(close(f(root),0),task.id+' invalid step '+row+' root '+root+' initial '+task.calc);}}
 assert.ok(task.steps.length>=1);
}
function rng(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
test('50 families, all four ordered chapters and default examples',()=>{assert.equal(lib.catalogue.length,50);assert.deepEqual(lib.chapters.map(c=>c[0]),['linear','linearSystems','quadratic','mixedSystems']);assert.deepEqual(lib.chapters.map(([c])=>lib.catalogue.filter(p=>p.chapter===c).length),[17,10,15,8]);assert.equal(new Set(lib.catalogue.map(p=>p.id)).size,50);for(const p of lib.catalogue)check(lib.create(p.id,p.defaults,rng(15)));});
test('all families independently solved across thousands of variants and all applicable equivalent steps',()=>{
 let total=0;for(let j=0;j<lib.catalogue.length;j++){const p=lib.catalogue[j],r=rng(j+1);let ok=0;
 for(let i=0;i<150;i++){let vals=p.labels.map((_,k)=>{let n=Math.floor(r()*17)-8;return k%2===0&&i%4===0&&p.chapter!=='linearSystems'&&p.chapter!=='mixedSystems'?n+'/2':String(n)});
 let x;try{x=lib.create(p.id,vals,r)}catch(e){if(!/nenulov|Nenulov|nulov|různé hodnoty|úplné kvadratické/.test(e.message))throw e;continue;}
 check(x);ok++;total++;}
 assert(ok>=90,p.id+': '+ok+' valid variants');
 }console.log(total+' validated generated equations/systems');
});
test('invalid roots are rejected without generating false exercises',()=>{assert.throws(()=>lib.create('lin-add',['1/0']));assert.throws(()=>lib.create('quad-full',['1','-1']));assert.throws(()=>lib.create('sm-parabola',['1','2','1','3']));assert.throws(()=>lib.create('sl-add',['1/2','2']));});

test('new single-fraction and bracket patterns keep their requested structure and exact roots',()=>{for(const id of ['lin-fraction-bracket','lin-frac-plus-bracket']){const p=lib.create(id,['-5/2'],rng(22));assert.equal((p.calc.match(/\//g)||[]).length,1);assert.match(p.calc,/\d+\*\(x[+-]\d+\)/);check(p);}});

test('all system answers use square brackets and semicolons, including final explicit tuples',()=>{
 for(const p of lib.catalogue.filter(p=>['linearSystems','mixedSystems'].includes(p.chapter))){
  const task=lib.create(p.id,p.defaults,rng(15));
  const answer=lib.answerTex(task);
  assert.equal(answer,'K=\\left\\{'+task.solutions.map(row=>'['+row.map(lib.rootText).join(';\\,')+']').join(';\\,')+'\\right\\}',p.id);
  for(const step of task.steps.filter(s=>/uspořádané dvojice|výslednou trojici/.test(s.text))){
   assert.match(step.tex,/\[x(?:_1)?;/,p.id);
   assert.doesNotMatch(step.tex,/\(x(?:_1)?;/,p.id);
  }
 }
 assert.equal(lib.answerTex({solutions:[[lib.parse('2')]]}),'K=\\left\\{2\\right\\}');
});
