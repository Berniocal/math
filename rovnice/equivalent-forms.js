/* Exact, reversible changes of the form of an equation. Never divide by,
   multiply by, or cancel a variable expression: its zeroes could alter the
   solution set or definition domain. Rational polynomial rewrites are only
   used when every denominator is a nonzero constant. */
((host,factory)=>{const a=factory();if(typeof module==='object'&&module.exports)module.exports=a;else host.EquationEquivalentForms=a;})(globalThis,()=>{
 'use strict';
 const MAX=1000000000n,Z=0n,O=1n,vars=['x','y','z'];
 const gcd=(a,b)=>{a=a<Z?-a:a;b=b<Z?-b:b;while(b)[a,b]=[b,a%b];return a||O;};
 function q(n,d=O){if(d===Z)throw Error('zero denominator');if(d<Z){n=-n;d=-d;}const g=gcd(n,d);n/=g;d/=g;if(n>MAX||n< -MAX||d>MAX)throw Error('large coefficient');return {n,d};}
 const plus=(a,b)=>q(a.n*b.d+b.n*a.d,a.d*b.d),times=(a,b)=>q(a.n*b.n,a.d*b.d),neg=a=>q(-a.n,a.d),divide=(a,b)=>q(a.n*b.d,a.d*b.n),one=q(O),zero=q(Z);
 function numeric(s){const [whole='',fraction='']=s.split('.');return q(BigInt((whole+fraction)||'0'),10n**BigInt(fraction.length));}
 const key=e=>e.join(','),exps=k=>k.split(',').map(Number),constantKey='0,0,0';
 const pconst=c=>new Map(c.n?[[constantKey,c]]:[]);
 function combine(a,b,sg=1){const out=new Map(a);for(const [k,v] of b){const next=plus(out.get(k)||zero,sg<0?neg(v):v);if(next.n)out.set(k,next);else out.delete(k);}return out;}
 const scale=(p,c)=>new Map([...p].flatMap(([k,v])=>{let a=times(v,c);return a.n?[[k,a]]:[];}));
 function product(a,b){let out=new Map();for(const [ka,va] of a)for(const [kb,vb] of b){const e=exps(ka).map((v,i)=>v+exps(kb)[i]);if(e.reduce((x,y)=>x+y,0)>6)throw Error('high degree');const k=key(e);const next=plus(out.get(k)||zero,times(va,vb));if(next.n)out.set(k,next);else out.delete(k);if(out.size>40)throw Error('too many terms');}return out;}
 function pval(p){return !p.size?zero:p.size===1&&p.has(constantKey)?p.get(constantKey):null;}
 function polynomial(node){
  if(node.kind==='number')return pconst(numeric(node.v));
  if(node.kind==='variable'){const i=vars.indexOf(node.v);if(i<0)return null;return new Map([[key(vars.map((_,j)=>i===j?1:0)),one]]);}
  if(node.kind==='function')return null;
  if(node.kind==='unary'){const a=polynomial(node.a);return a?scale(a,node.op==='-'?q(-O):one):null;}
  const a=polynomial(node.a),b=polynomial(node.b);if(!a||!b)return null;
  if(node.op==='+')return combine(a,b);if(node.op==='-')return combine(a,b,-1);if(node.op==='*')return product(a,b);
  const n=pval(b);
  if(node.op==='/')return n&&n.n?scale(a,divide(one,n)):null;
  if(node.op==='^'&&n&&n.d===O&&n.n>=Z&&n.n<=6n){if(n.n===Z&&!pval(a)?.n)return null;let out=pconst(one);for(let i=Z;i<n.n;i++)out=product(out,a);return out;}
  return null;
 }
 function parseSide(raw,displayOnly=false){
  if(!raw||raw.length>1500)throw Error('length');let rest=raw,tokens=[];
  const names=new Set(['x','y','z','pi','e','sqrt','abs','ln','log','logbase','exp','sin','cos','tan','cot']);
  while(rest){if(/^\s/.test(rest)){rest=rest.slice(1);continue;}
   let m=rest.match(/^(?:\d+(?:\.\d*)?|\.\d+)/);if(m){if(m[0].length>14)throw Error('number');tokens.push({kind:'number',v:m[0]});rest=rest.slice(m[0].length);}
   else if((m=rest.match(/^[A-Za-z]+/))){
    const name=m[0];
    if(names.has(name)||displayOnly&&/^[A-Za-z]$/.test(name))tokens.push({kind:'name',v:name});
    else if(/^[xyz]+$/.test(name))for(const v of name)tokens.push({kind:'name',v});
    else throw Error('variable');
    rest=rest.slice(name.length);
   }
   else if('+-*/^(),'.includes(rest[0])){tokens.push({kind:rest[0]});rest=rest.slice(1);}
   else throw Error('syntax');
   if(tokens.length>450)throw Error('complex');
  }
  let i=0,depth=0,seen=new Set();const look=()=>tokens[i]?.kind;const eat=k=>{if(look()!==k)throw Error('syntax');return tokens[i++];};
  function atom(){if(++depth>50)throw Error('depth');let a;
   if(look()==='number')a=eat('number');
   else if(look()==='('){eat('(');a={...sum(),grouped:true};eat(')');}
   else if(look()==='name'){const v=eat('name').v;if(['x','y','z','pi','e'].includes(v)||displayOnly&&/^[A-Za-z]$/.test(v)){if(vars.includes(v))seen.add(v);a={kind:'variable',v};}
    else{eat('(');const args=[sum()];if(look()===','){eat(',');args.push(sum());}eat(')');if(args.length!==(v==='logbase'?2:1))throw Error('arity');a={kind:'function',v,args};}}
   else throw Error('syntax');depth--;return a;
  }
  function power(){let a=atom();if(look()==='^'){eat('^');a={kind:'binary',op:'^',a,b:unary()};}return a;}
  function unary(){if(look()==='+'||look()==='-'){if(++depth>50)throw Error('depth');const op=tokens[i++].kind,a=unary();depth--;return {kind:'unary',op,a};}return power();}
  function term(){let a=unary();while(look()==='*'||look()==='/'||look()==='number'||look()==='name'||look()==='('){const op=look()==='*'||look()==='/'?tokens[i++].kind:'*';a={kind:'binary',op,a,b:unary()};}return a;}
  function sum(){let a=term();while(look()==='+'||look()==='-'){const op=tokens[i++].kind;a={kind:'binary',op,a,b:term()};}return a;}
  const node=sum();if(i!==tokens.length)throw Error('syntax');let p=null;if(!displayOnly)try{p=polynomial(node);}catch{}return {node,p,seen};
 }
 const sorted=p=>[...p].sort(([a],[b])=>{const ea=exps(a),eb=exps(b);return eb.reduce((x,y)=>x+y,0)-ea.reduce((x,y)=>x+y,0)||eb[0]-ea[0]||eb[1]-ea[1]||eb[2]-ea[2];});
 const monomial=e=>vars.map((v,i)=>e[i]===0?'':v+(e[i]===1?'':'^'+e[i])).filter(Boolean).join('*');
 const fraction=(a,b)=>'(('+a+')/('+b+'))';
 const abs=n=>n<Z?-n:n;
 function scalar(c){return c.d===O?String(c.n):fraction(String(c.n),String(c.d));}
 function render(p){let out='';for(const [k,c] of sorted(p)){if(!c.n)continue;const m=monomial(exps(k)),v=q(abs(c.n),c.d);
  // Retain explicit multiplication internally, including -1*x^n when needed.
  const unit=v.n===O&&v.d===O;
  const body=m?(unit?(c.n<Z&&m.includes('^')&&!out?'1*':''):scalar(v)+'*')+m:scalar(v);
  out+=(c.n<Z?'-':out?'+':'')+body;
 }return out||'0';}
 function pterm(n,variable){return variable?new Map([[key(vars.map(v=>v===variable?1:0)),q(BigInt(n))]]):pconst(q(BigInt(n)));}
 function factor(p){
  if(p.size<2)return null;const ts=[...p];if(ts.some(([,v])=>v.d!==O))return null;
  let g=0n;for(const [,v] of ts)g=g===Z?abs(v.n):gcd(g,v.n);
  const e=vars.map((_,i)=>Math.min(...ts.map(([k])=>exps(k)[i])));
  if(g>O||e.some(Boolean)){
   const reduced=new Map(ts.map(([k,v])=>[key(exps(k).map((u,i)=>u-e[i])),q(v.n/g)]));
   const m=monomial(e);const prefix=(g>O?String(g)+(m?'*':''):'')+m;
   return prefix+'*('+render(reduced)+')';
  }
  // Factor univariate integer quadratic using exact integer roots only.
  const active=vars.map((_,i)=>i).filter(i=>ts.some(([k])=>exps(k)[i]));if(active.length!==1)return null;
  const j=active[0],coeff=d=>p.get(key(vars.map((_,i)=>i===j?d:0)))?.n||Z;
  if(ts.some(([k])=>exps(k)[j]>2)||coeff(2)===Z)return null;
  const a=coeff(2),b=coeff(1),c=coeff(0),d=b*b-4n*a*c;if(d<Z||d>MAX*MAX)return null;
  let s=BigInt(Math.floor(Math.sqrt(Number(d))));while(s*s<d)s++;while(s*s>d)s--;if(s*s!==d)return null;
  const den=2n*a,n1=-b-s,n2=-b+s;if(n1%den!==Z||n2%den!==Z)return null;
  const v=vars[j],term=r=>'('+v+(r>0n?'-'+r:r<0n?'+'+(-r):'')+')';
  return (a===O?'':String(a)+'*')+term(n1/den)+'*'+term(n2/den);
 }
 function chainParts(row){
  if(/[\n;]/.test(String(row)))return null;
  const parts=String(row).replace(/≤/g,'<=').replace(/≥/g,'>=').split(/(<=|>=|<|>)/);
  if(parts.length<3||parts.length>7||parts.some((v,i)=>i%2===0&&(!v.trim()||v.includes('='))))return null;
  return {exprs:parts.filter((_,i)=>!(i%2)),ops:parts.filter((_,i)=>i%2)};
 }
 function comparisonLines(raw){
  return String(raw??'').split(/[\n;]/).filter(v=>v.trim()).flatMap(line=>{
   const c=chainParts(line);return c?c.ops.map((op,i)=>c.exprs[i]+op+c.exprs[i+1]):[line];
  });
 }
 function chainTransform(raw,choice,limits){
  try{
   const lines=String(raw).split(/[\n;]/),row=Number(choice.row??0),c=chainParts(lines[row]);
   if(!c||c.ops.length<2)return null;
   let exprs=c.exprs,ops=c.ops,label='',k=one;const action=choice.action;
   if(action==='swapSides'){exprs=exprs.slice().reverse();ops=ops.slice().reverse().map(inverseRelation);label='Obrátit celý řetězec.';}
   else if(['add','subtract','multiply','divide'].includes(action)){
    const a=manualOperand(choice.operand);
    if(!a.p||[...a.seen].some(v=>v!=='x'))return manualError('Použij pouze číslo nebo mnohočlen v x.');
    if(action==='add'||action==='subtract'){
     if(!a.p.size)return manualError('Nulový výraz nic nezmění.');
     exprs=exprs.map(e=>manualAppend(parseSide(e),a.node,action==='add'?1:-1));
    }else{
     const n=pval(a.p);if(!n?.n)return manualError('Násobit nebo dělit lze pouze nenulovým číslem.');
     k=action==='multiply'?n:divide(one,n);if(k.n===k.d)return manualError('Úprava nic nezmění.');
     exprs=exprs.map(e=>manualScaled(parseSide(e),k));if(k.n<Z)ops=ops.map(inverseRelation);
    }
    label='Úprava všech členů řetězce.'+(k.n<Z?' Obrátí se všechna znaménka.':'');
   }else if(action==='fractionDiversify'){
    const segment=Number(choice.segment),term=Number(choice.term),source=parseSide(exprs[segment]),members=manualMembers(source.node);
    if(!source.p||!members[term])return manualError('Vyber zlomek v řetězci.');
    const next=diversifiedMember(members,term,choice.operand);
    if(!next||!samePoly(source.p,parseSide(next).p))return manualError('Nelze bezpečně změnit jmenovatele.');
    exprs=exprs.slice();exprs[segment]=next;label='Rozložit zlomek na různé jmenovatele.';
   }else return manualError('Řetězovou nerovnici upravuj jako celek.');
   lines[row]=exprs.map((e,i)=>(i?ops[i-1]:'')+e).join('');
   const calc=lines.join('\n');
   if(calc===raw||!respectsLimits(calc,limits)||!hasNaturalDenominators(calc))return manualError('Úprava překračuje nastavené meze nebo nic nezmění.');
   return {calc,label,row,kind:action};
  }catch{return manualError('Tuto úpravu řetězce nelze provést.');}
 }
 // Change the constants between adjacent affine expressions so that the
 // specified boundaries are retained in a shared chain, not split rows.
 function generateChain(raw,targets,limits,rng=Math.random){
  try{
   const c=chainParts(raw);if(!c||c.ops.length<2)return null;
   const source=c.exprs.map(e=>parseSide(e));if(source.some(r=>!r.p||[...r.seen].some(v=>v!=='x')))return null;
   const keyX='1,0,0';
   if(source.some(r=>[...r.p.keys()].some(k=>k!==keyX&&k!==constantKey)))return null;
   const old=linearInequalityInfo(raw);if(!old)return null;
   for(let j=0;j<40;j++){
    const denoms=source.filter(r=>isOp(r.node,'/')&&r.p?.has(keyX)).map(r=>nodeConstant(r.node.b)).filter(d=>d?.n>O&&d.d===O);
    const scales=[1,2,3,4,5].filter(n=>denoms.every(d=>BigInt(n)%d.n!==Z)).map(n=>q(BigInt(n)));
    if(denoms.length)for(const d of denoms)for(const n of [1n,2n,3n,5n])scales.push(q(n,d.n));
    const scaleK=scales[Math.floor(rng()*scales.length)],shift=q(BigInt(Math.floor(rng()*11)-5));
    const slopes=source.map(r=>times(r.p.get(keyX)||zero,scaleK));
    const constants=[denoms.length&&!slopes[0].n?shift:plus(times(source[0].p.get(constantKey)||zero,scaleK),shift)];
    for(let i=0,t=0;i<c.ops.length;i++){
     if(!old.rows[i].boundary){constants.push(plus(constants[i],times(plus(source[i+1].p.get(constantKey)||zero,neg(source[i].p.get(constantKey)||zero)),scaleK)));continue;}
     const a=targets[t++]??old.rows[i].boundary,r=q(BigInt(a.p),BigInt(a.q));
     constants.push(plus(constants[i],times(plus(slopes[i],neg(slopes[i+1])),r)));
    }
    let unsuitableFraction=false;const exprs=slopes.map((a,i)=>{
     const p=new Map([[keyX,a],[constantKey,constants[i]]]),node=source[i].node;
     if(isOp(node,'/')&&a.n){const d=nodeConstant(node.b);if(d?.n>O&&d.d===O){const numerator=scale(p,d);if([...numerator.values()].some(v=>v.d!==O)||[...numerator.values()].every(v=>v.n%d.n===Z))unsuitableFraction=true;return fraction(render(numerator),String(d.n));}}
     return render(p);
    });
    const calc=exprs.map((e,i)=>(i?c.ops[i-1]:'')+e).join('');
    if(unsuitableFraction)continue;
    if(calc!==raw&&respectsLimits(calc,limits)&&hasNaturalDenominators(calc))return calc;
   }return null;
  }catch{return null;}
 }
 function splitRow(row){
  row=row.trim().replace(/[−–]/g,'-').replace(/[·⋅×]/g,'*').replace(/÷/g,'/').replace(/≤/g,'<=').replace(/≥/g,'>=').replace(/[\[{]/g,'(').replace(/[\]}]/g,')').replace(/\s+/g,'');
  let depth=0,at=-1,op='';for(let i=0;i<row.length;i++){const ch=row[i];if(ch==='(')depth++;else if(ch===')')depth--;else if(depth===0&&'=<>'.includes(ch)){
    if(at>=0)throw Error('multiple relations');at=i;op=(ch!=='='&&row[i+1]==='=')?ch+'=':ch;i+=op.length-1;
   }if(depth<0)throw Error('brackets');}
  if(at<0||depth!==0)throw Error('relation');const l=row.slice(0,at),r=row.slice(at+op.length);
  return {l,r,op,L:parseSide(l),R:parseSide(r),raw:row};
 }
 const isZero=s=>/^[+-]?0(?:\.0+)?$/.test(s);
 function wrap(s){return '('+s+')';}
 function chooseIndex(rng,n){const v=Number(rng());return Math.min(n-1,Math.max(0,Math.floor((Number.isFinite(v)?v:0)*n)));}
 function difficulty(node){
  if(node.kind==='number')return 1+Math.max(0,node.v.length-2)*.08;
  if(node.kind==='variable')return 1;
  if(node.kind==='unary')return .3+difficulty(node.a);
  if(node.kind==='function')return 3+node.args.reduce((sum,n)=>sum+difficulty(n),0);
  const cost=node.op==='/'?5:node.op==='^'?1.5:node.op==='*'&&node.a.kind==='number'&&node.b.kind==='variable'?.35:node.op==='*'?2:1.2;
  return cost+difficulty(node.a)+difficulty(node.b);
 }
 function score(row){return difficulty(row.L.node)+difficulty(row.R.node);}
 // Treat a fraction or nontrivial parenthesized expression as meaningful
 // schoolwork structure, not merely a different spelling of a polynomial.
 function structured(s){return s.includes('/')||/\([^()]*[+-][^()]*\)/.test(s);}
 const literal=/^[+-]?\d+(?:\.\d+)?$/;
 function trailingConstant(s){let depth=0,at=-1;for(let i=0;i<s.length;i++){if(s[i]==='(')depth++;else if(s[i]===')')depth--;else if(depth===0&&i>0&&!'+-*/^('.includes(s[i-1])&&'+-'.includes(s[i])&&/^[+-]?\d+(?:\.\d+)?$/.test(s.slice(i)))at=i;}
  if(at<0)return null;return {at,n:numeric(s.slice(at).replace(/^\+/,''))};
 }
 function signedScalar(c){return c.n<Z?'-'+scalar(neg(c)):'+'+scalar(c);}
 function shiftConstant(s,n){
  if(literal.test(s)){const c=plus(numeric(s.replace(/^\+/,'')),n);return scalar(c);}
  const t=trailingConstant(s);if(t){const c=plus(t.n,n);return s.slice(0,t.at)+(c.n?signedScalar(c):'');}
  return s+(n.n?signedScalar(n):'');
 }
 // Directly scale a single leading numerical coefficient or literal, without
 // touching the enclosed expression. Used only when the result stays integer.
 function scaleLeading(s,node,k){
  if(literal.test(s)){const c=times(numeric(s.replace(/^\+/,'')),k);return c.d===O?scalar(c):null;}
  const lead=s.match(/^([+-]?\d+(?:\.\d+)?)(?:\*)?(\(.+\))$/);
  if(!lead||node.kind!=='binary'||node.op!=='*'||node.a.kind!=='number')return null;
  const c=times(numeric(lead[1].replace(/^\+/,'')),k);if(c.d!==O||!c.n)return null;
  return c.n===O?lead[2]:c.n===-O?'-'+lead[2]:scalar(c)+'*'+lead[2];
 }
 // Scale top-level members, cancelling only numeric denominators and
 // multiplying a leading coefficient without expanding its bracket.
 function numberNode(c){const n={kind:'number',v:String(abs(c.n))};let a=c.d===O?n:{kind:'binary',op:'/',a:n,b:{kind:'number',v:String(c.d)}};if(c.n<0n)a={kind:'unary',op:'-',a};return a;}
 const bin=(op,a,b)=>({kind:'binary',op,a,b});
 function nodeConstant(node){try{const p=polynomial(node);return p?pval(p):null;}catch{return null;}}
 function scaleMembers(node,k){
  if(k.n===k.d)return node;
  const c=nodeConstant(node);if(c)return numberNode(times(c,k));
  if(node.kind==='unary')return scaleMembers(node.a,node.op==='-'?neg(k):k);
  if(node.kind==='binary'){
   if(node.op==='+'||node.op==='-')return bin(node.op,scaleMembers(node.a,k),scaleMembers(node.b,k));
   if(node.op==='*'){const a=nodeConstant(node.a),b=nodeConstant(node.b);if(a)return scaleFactor(node.b,times(k,a));if(b)return scaleFactor(node.a,times(k,b));}
   if(node.op==='/'){const b=nodeConstant(node.b);if(b?.n)return scaleMembers(node.a,divide(k,b));}
  }
  return scaleFactor(node,k);
 }
 function scaleFactor(node,k){return k.n===k.d?node:bin('*',numberNode(k),node);}
 function writeNode(node,min=0){
  if(node.kind==='number'||node.kind==='variable')return node.v;
  if(node.kind==='function')return node.v+'('+node.args.map(a=>writeNode(a)).join(',')+')';
  if(node.kind==='unary'){const a=node.a.kind==='binary'&&node.a.op==='^'?'('+writeNode(node.a)+')':writeNode(node.a,4);const s=node.op+a;return min>3?'('+s+')':s;}
  const p=node.op==='+'||node.op==='-'?1:node.op==='*'?2:node.op==='^'?4:5;
  let out;if(node.op==='/')out=fraction(writeNode(node.a),writeNode(node.b));
  else if(node.op==='^')out=writeNode(node.a,p+1)+'^('+writeNode(node.b)+')';
  else{const left=writeNode(node.a,p),right=writeNode(node.b,node.op==='-'?p+1:p);out=left+node.op+(right.startsWith('-')?'('+right+')':right);}
  return min>p?'('+out+')':out;
 }
 // Presentation uses the parsed expression tree, not regex replacements.
 // In particular a leading sign before a parenthesized fraction must still
 // render as -\frac{xy}{9}, with multiplication retained in the source.
 function latexExpression(raw){
  try{
   const expression=String(raw??'').replace(/[−–]/g,'-').replace(/[·⋅×]/g,'*').replace(/÷/g,'/').replace(/[\[{]/g,'(').replace(/[\]}]/g,')');
   return latexNode(parseSide(expression,true).node);
  }catch{return null;}
 }
 function latexNode(node){
  const par=s=>'\\left('+s+'\\right)';
  const prec=n=>n.kind==='binary'?(n.op==='+'||n.op==='-'?1:n.op==='*'||n.op==='/'?2:4):n.kind==='unary'?3:5;
  const isNum=n=>n.kind==='number'||n.kind==='unary'&&isNum(n.a)||n.kind==='binary'&&n.op==='^'&&isNum(n.a);
  const grouping=n=>n.kind==='binary'&&(n.op==='+'||n.op==='-');
  const factorList=n=>n.kind==='binary'&&n.op==='*'?[...factorList(n.a),...factorList(n.b)]:[n];
  function render(n,min=0){
   if(n.kind==='number')return n.v;
   if(n.kind==='variable')return n.v==='pi'?'\\pi ':n.v;
   if(n.kind==='function'){
    const a=n.args.map(x=>render(x));
    if(n.v==='sqrt')return '\\sqrt{'+a[0]+'}';
    if(n.v==='abs')return '\\left|'+a[0]+'\\right|';
    if(n.v==='logbase')return '\\log_{'+a[0]+'}'+par(a[1]);
    if(n.v==='exp')return 'e^{'+a[0]+'}';
    return '\\'+n.v+par(a[0]);
   }
   if(n.kind==='unary'){
    const part=render(n.a,3);const s=(n.op==='-'?'-':'+')+part;
    return min>3?par(s):s;
   }
   if(n.op==='/'){
    const a=n.a.kind==='unary'&&n.a.op==='-'?n.a.a:n.a;
    return (a!==n.a?'-':'')+'\\frac{'+render(a)+'}{'+render(n.b)+'}';
   }
   if(n.op==='^'){
    const base=render(n.a);
    // Outer braces preserve TeX grouping; parentheses show a compound base.
    const shown=n.a.kind==='number'||n.a.kind==='variable'?base:par(base);
    return shown+'^{'+render(n.b)+'}';
   }
   if(n.op==='*'){
    const factors=factorList(n);
    let s='';
    factors.forEach((f,i)=>{
     let part=render(f,2);
     if(i&&part.startsWith('-'))part=par(part);
     // Multiplication between numbers is explicit. Between letters and
     // algebraic groups, or a numerical coefficient followed by them,
     // it is implicit. Keep a dot before a number after a variable.
     const nonNumeric=!isNum(f);
     const needsDot=i&&(!nonNumeric||f.kind==='binary'&&f.op==='/');
     if(needsDot)s+='\\cdot ';
     s+=part;
    });
    return min>2?par(s):s;
   }
   const a=render(n.a,1),b=render(n.b,n.op==='-'?2:1);
   const s=n.op==='+'&&b.startsWith('-')?a+b:a+n.op+(n.op==='-'&&b.startsWith('-')?par(b):b);
   return min>prec(n)?par(s):s;
  }
  return render(node);
 }
 function variants(row,rng){
  const {l,r,L,R,op,raw}=row,out=[],originalScore=score(row);
  const add=(left,right,label,kind,scaleValue=1,force=null)=>{const calc=left+op+right;if(calc!==raw&&calc.length<=1800&&!out.some(v=>v.calc===calc&&v.force===force)){try{const delta=score(splitRow(calc))-originalScore;out.push({calc,label,kind,scale:scaleValue,delta,force});}catch{}}};
  const n=2+chooseIndex(rng,5),available=[...new Set([...L.seen,...R.seen])],v=chooseIndex(rng,2)===0&&available.length?available[chooseIndex(rng,available.length)]:null;
  const both=!!L.p&&!!R.p,hasStructure=structured(l)||structured(r);
  // Comparable difficulty: change a number, never flatten existing fractions
  // or bracketed expressions. A constant is merged only at the top level.
  for(const sign of [1,-1]){
   const term=pterm(n,v),label=(sign>0?'Přičteme ':'Odečteme ')+(v?n+v:n)+(sign>0?' k oběma stranám.':' od obou stran.');
   if(both&&!hasStructure){try{add(render(combine(L.p,term,sign)),render(combine(R.p,term,sign)),label,sign>0?'add':'subtract');}catch{}}
   else{try{const c=q(BigInt(sign*n));add(shiftConstant(l,c),shiftConstant(r,c),(sign>0?'Přičteme ':'Odečteme ')+n+(sign>0?' k oběma stranám.':' od obou stran.'),sign>0?'add':'subtract');}catch{}}
  }
  const k=2+chooseIndex(rng,4);
  if(both&&!hasStructure){try{add(render(scale(L.p,q(BigInt(k)))),render(scale(R.p,q(BigInt(k)))),`Vynásobíme obě strany číslem ${k}.`,'multiply',k);}catch{}}
  else if(both&&!raw.includes('/')){try{const a=scaleLeading(l,L.node,q(BigInt(k))),b=scaleLeading(r,R.node,q(BigInt(k)));if(a!==null&&b!==null)add(a,b,`Vynásobíme obě strany číslem ${k}.`,'multiply',k);}catch{}}
  let common=Z;
  if(both&&[...L.p,...R.p].every(([,c])=>c.d===O)){for(const [,c] of [...L.p,...R.p])common=common===Z?abs(c.n):gcd(common,c.n);}
  if(both&&!hasStructure){
   // Undo a single visible additive member, removing it from one side.
   for(const p of [L.p,R.p])for(const [termKey,coeff] of p){if(p.size<2)continue;
    const term=new Map([[termKey,coeff]]),text=coeff.d===O?render(new Map([[termKey,q(abs(coeff.n),coeff.d)]])).replaceAll('*',''):'vybraný člen';
    try{add(render(combine(L.p,term,-1)),render(combine(R.p,term,-1)),(coeff.n>0n?'Odečteme ':'Přičteme ')+text+(coeff.n>0n?' od obou stran.':' k oběma stranám.'),coeff.n>0n?'subtract':'add',1,'simpler');}catch{}
   }
  }else{
   // Remove a literal top-level constant without opening other brackets.
   for(const side of [l,r]){try{const t=trailingConstant(side);if(!t||!t.n.n)continue;const c=neg(t.n);add(shiftConstant(l,c),shiftConstant(r,c),(c.n>0n?'Přičteme ':'Odečteme ')+scalar(q(abs(c.n),c.d))+(c.n>0n?' k oběma stranám.':' od obou stran.'),c.n>0n?'add':'subtract',1,'simpler');}catch{}}
  }
  if(common>O){const divisors=[];for(let i=2;i<=Math.min(12,Number(common));i++)if(common%BigInt(i)===Z)divisors.push(i);
   const d=divisors.length?divisors[chooseIndex(rng,divisors.length)]:Number(common);try{
    const c=q(O,BigInt(d)),a=hasStructure?scaleLeading(l,L.node,c):render(scale(L.p,c)),b=hasStructure?scaleLeading(r,R.node,c):render(scale(R.p,c));
    if(a!==null&&b!==null)add(a,b,`Vydělíme obě strany číslem ${d}.`,'divide',1/d,'simpler');
   }catch{}}
  // Clear a nonzero constant common denominator while retaining any
  // existing product of a number and a bracket (no unrelated expansion).
  if(both&&raw.includes('/')){try{
    let den=O;for(const [,c] of [...L.p,...R.p]){den=den*c.d/gcd(den,c.d);if(den>1000n)throw Error('large');}
    if(den>O){const k=q(den),a=writeNode(scaleMembers(L.node,k)),b=writeNode(scaleMembers(R.node,k));add(a,b,`Vynásobíme obě strany společným jmenovatelem ${den}.`,'multiply',Number(den),'simpler');}
   }catch{}}
  // Factor only a proven polynomial side of a flat expression; the factorized
  // zero equation is especially useful, even if it has slightly more symbols.
  if(L.p&&!hasStructure){const f=factor(L.p);if(f)add(f,r,'Rozložíme levou stranu na součin.','factor',1,isZero(r)?'factorZero':'simpler');}
  if(R.p&&!hasStructure){const f=factor(R.p);if(f)add(l,f,'Rozložíme pravou stranu na součin.','factor',1,isZero(l)?'factorZero':'simpler');}
  if(both){try{
    const left=render(L.p),right=render(R.p);
    if(left!==l||right!==r)add(left,right,'Roznásobíme závorky a sečteme podobné členy.','simplify',1,'simpler');
   }catch{}}
  return out;
 }
 // Numeric range means all visible nonzero numbers (also numerator/denominator)
 // and implicit unit variable coefficients. Exponents are structural and zero
 // is allowed for missing terms and a zero right-hand side.
 function getLimits(limits={}){let min=Number(limits.minCoeff??limits.min??0),max=Number(limits.maxCoeff??limits.max??999);
  min=Number.isFinite(min)?Math.max(0,Math.floor(Math.abs(min))):0;
  max=Number.isFinite(max)?Math.max(1,Math.floor(Math.abs(max))):999;
  if(min>max)[min,max]=[max,min];return {min,max};}
 // The scalar belongs to an entire multiplicative monomial (e.g. 2xy),
 // not just the immediately adjacent letter. Do not treat an exponent or
 // a denominator alone as an explicit numerator coefficient.
 function containsScalarFactor(n){
  if(nodeConstant(n))return true;
  if(n.kind==='unary')return containsScalarFactor(n.a);
  if(n.kind==='binary'&&n.op==='*')return containsScalarFactor(n.a)||containsScalarFactor(n.b);
  if(n.kind==='binary'&&n.op==='/')return containsScalarFactor(n.a);
  return false;
 }
 function withinNode(n,limits,explicit=false){
  if(n.kind==='number'){const v=Math.abs(Number(n.v));return Number.isFinite(v)&&(v===0||v>=limits.min&&v<=limits.max);}
  if(n.kind==='variable')return explicit||!vars.includes(n.v)||limits.min<=1&&limits.max>=1;
  if(n.kind==='function')return n.args.every(a=>withinNode(a,limits));
  if(n.kind==='unary')return withinNode(n.a,limits,explicit);
  if(n.op==='^')return withinNode(n.a,limits,explicit); // exponent is not a coefficient
  if(n.op==='+'||n.op==='-')return withinNode(n.a,limits)&&withinNode(n.b,limits);
  if(n.op==='*'){
   const coefficient=explicit||containsScalarFactor(n.a)||containsScalarFactor(n.b);
   // A coefficient can itself be a fraction or apply to several variables.
   return withinNode(n.a,limits,coefficient)&&withinNode(n.b,limits,coefficient);
  }
  return withinNode(n.a,limits,explicit)&&withinNode(n.b,limits);
 }
 function withinRow(row,limits){return withinNode(row.L.node,limits)&&withinNode(row.R.node,limits);}
 function respectsLimits(raw,limits){try{const rows=comparisonLines(raw);return rows.length>0&&rows.map(splitRow).every(row=>withinRow(row,getLimits(limits)));}catch{return false;}}
 const isOp=(n,op)=>n?.kind==='binary'&&n.op===op;
 const isSum=n=>isOp(n,'+')||isOp(n,'-');
 function stats(n,depth=0){
  if(n.kind==='number'||n.kind==='variable')return {groups:0,fractions:0,depth};
  if(n.kind==='unary')return stats(n.a,depth);
  if(n.kind==='function'){const all=n.args.map(a=>stats(a,depth));return {groups:all.reduce((s,v)=>s+v.groups,0),fractions:all.reduce((s,v)=>s+v.fractions,0),depth:Math.max(depth,...all.map(v=>v.depth))};}
  const groupA=(n.op==='*'&&isSum(n.a)||n.op==='^'&&n.a.kind==='binary')?1:0;
  const groupB=n.op==='*'&&isSum(n.b)?1:0;
  const frac=n.op==='/'?1:0,a=stats(n.a,depth+groupA+frac),b=stats(n.b,depth+groupB+frac);
  return {groups:a.groups+b.groups+groupA+groupB,fractions:a.fractions+b.fractions+frac,depth:Math.max(a.depth,b.depth)};
 }
 function rowStats(row){const a=stats(row.L.node),b=stats(row.R.node);return {groups:a.groups+b.groups,fractions:a.fractions+b.fractions,depth:Math.max(a.depth,b.depth)};}
 // Schoolwork effort counts the actual operations rather than the number
 // of digits or unary signs. Moving a variable to each side adds an actual
 // step; merely changing + to - does not make an exercise harder.
 function workNode(n){
  if(n.kind==='number'||n.kind==='variable')return 0;
  if(n.kind==='unary')return workNode(n.a);
  if(n.kind==='function')return 2+n.args.reduce((sum,a)=>sum+workNode(a),0);
  const a=workNode(n.a),b=workNode(n.b);
  const op=n.op==='/'?2:n.op==='+'||n.op==='-'?1:n.op==='*'&& (isSum(n.a)||isSum(n.b))?1.5:n.op==='^'&&n.a.kind==='binary'?1:0;
  return op+a+b;
 }
 function schoolWork(r){return workNode(r.L.node)+workNode(r.R.node)+(r.L.seen.size&&r.R.seen.size?1.5:0);}
 function sameQ(a,b){return !!a&&!!b&&a.n===b.n&&a.d===b.d;}
 function mirroredWrapper(row){
  const a=row.L.node,b=row.R.node;
  const wholeFraction=n=>n.kind==='unary'?wholeFraction(n.a):isOp(n,'/');
  if(wholeFraction(a)&&wholeFraction(b))return true;
  if(isOp(a,'*')&&isOp(b,'*')&&isSum(a.b)&&isSum(b.b)&&sameQ(nodeConstant(a.a),nodeConstant(b.a)))return true;
  return false;
 }
 // A generated school fraction needs a genuine, positive numerical
 // denominator. Reject /1, /(-1), and negative constant denominators;
 // variable denominators, including x-1, retain their original domain.
 function naturalDenominatorNode(n){
  if(n.kind==='number'||n.kind==='variable')return true;
  if(n.kind==='unary')return naturalDenominatorNode(n.a);
  if(n.kind==='function')return n.args.every(naturalDenominatorNode);
  if(n.op==='/'){
   const d=nodeConstant(n.b);
   if(d&&(d.n<=Z||d.n===d.d))return false;
  }
  return naturalDenominatorNode(n.a)&&naturalDenominatorNode(n.b);
 }
 // For existing user-entered trivial fractions, the simpler button can
 // remove them without touching any variable denominator or other domain.
 function cleanDenominators(n){
  if(n.kind==='number'||n.kind==='variable')return n;
  if(n.kind==='unary')return {...n,a:cleanDenominators(n.a)};
  if(n.kind==='function')return {...n,args:n.args.map(cleanDenominators)};
  const a=cleanDenominators(n.a),b=cleanDenominators(n.b);
  if(n.op==='/'){
   const d=nodeConstant(b);
   if(d?.n===d?.d&&d)return a;
   if(d&&d.n===-d.d)return {kind:'unary',op:'-',a};
   if(d&&d.n<Z)return {kind:'unary',op:'-',a:bin('/',a,numberNode(neg(d)))};
  }
  return bin(n.op,a,b);
 }
 function naturalDenominatorRow(r){return naturalDenominatorNode(r.L.node)&&naturalDenominatorNode(r.R.node);}
 function hasNaturalDenominators(raw){
  raw=String(raw??'');
  if(!raw.includes('/')&&!raw.includes('÷'))return true;
  try{const rows=comparisonLines(raw);return rows.length>0&&rows.map(splitRow).every(naturalDenominatorRow);}catch{return false;}
 }
 function naturalLooking(row){const m=rowStats(row);return row.raw.length<=250&&m.groups<=2&&m.fractions<=3&&m.depth<=2&&!mirroredWrapper(row)&&naturalDenominatorRow(row);}
 function samePoly(a,b){return a.size===b.size&&[...a].every(([k,v])=>sameQ(v,b.get(k)));}
 const equalResidual=(before,after,k)=>!!before.L.p&&!!before.R.p&&!!after.L.p&&!!after.R.p&&samePoly(scale(combine(before.L.p,before.R.p,-1),k),combine(after.L.p,after.R.p,-1));
 const lcm=(a,b)=>a*b/gcd(a,b);
 function integerPrimitive(p){
  let den=O;for(const c of p.values()){den=lcm(den,c.d);if(den>MAX)throw Error('large denominator');}
  const integer=scale(p,q(den));let g=Z;for(const c of integer.values())g=g===Z?abs(c.n):gcd(g,c.n);
  if(!g)return {p:integer,scale:one};return {p:scale(integer,q(O,g)),scale:q(den,g)};
 }
 function randomInt(rng,a,b){return a+chooseIndex(rng,b-a+1);}
 function sampleSigned(rng,limits,allowZero=false){
  const max=Math.min(999,limits.max),min=Math.max(1,limits.min);
  if(min>max)return allowZero?0:null;
  if(allowZero&&rng()<.1)return 0;
  const upper=Math.min(max,Math.max(min+6,10));return randomInt(rng,min,upper)*(rng()<.5?-1:1);
 }
 function addTerm(p,k,c){return combine(p,new Map(c.n?[[k,c]]:[]));}
 function appendTerm(a,b){return isZero(a)?b:isZero(b)?a:a+(b.startsWith('-')?b:'+'+b);}
 function joinForm(a,b){return appendTerm(a,b);}
 function commonDen(p){let d=O;for(const c of p.values()){d=lcm(d,c.d);if(d>MAX)throw Error('denominator');}return d;}
 function groupedFraction(p){const d=commonDen(p);return d===O?render(p):fraction(render(scale(p,q(d))),String(d));}
 // Split a polynomial into a genuine factored part and a remainder. The
 // bracket is not copied to the other side: one side is rearranged, the other
 // is represented by its own terms. Keep all arithmetic exact.
 function bracketPart(p,varKey,rng,limits){
  if(!varKey||p.size===0)return null;
  const g=Math.max(2,Math.max(1,limits.min));if(g>limits.max)return null;
  const factorValue=randomInt(rng,g,Math.min(limits.max,g+4));
  const a=sampleSigned(rng,limits),b=sampleSigned(rng,limits);
  if(a===null||b===null||!a||!b)return null;
  const inside=new Map([[varKey,q(BigInt(a))],[constantKey,q(BigInt(b))]]);
  const remainder=combine(p,scale(inside,q(BigInt(factorValue))),-1);
  // A single bracket is fine, but a trivial whole-side wrapper is not the
  // only change. Put any remaining terms on the same side.
  const insideText=render(inside),part=factorValue+'*('+insideText+')';
  return rng()<.5?joinForm(part,groupedFraction(remainder)):joinForm(groupedFraction(remainder),part);
 }
 // Local changes preserve the rest of the exercise: open a product on one
 // side, or factor a subset of adjacent terms instead of expanding everything.
 function signedMembers(node,sign=1,out=[]){
  if(isOp(node,'+')){signedMembers(node.a,sign,out);signedMembers(node.b,sign,out);}
  else if(isOp(node,'-')){signedMembers(node.a,sign,out);signedMembers(node.b,-sign,out);}
  else if(node.kind==='unary')signedMembers(node.a,node.op==='-'?-sign:sign,out);
  else out.push({node,sign});
  return out;
 }
 function signedText(node,sign){const text=writeNode(node);return sign<0?'-'+(isSum(node)?wrap(text):text):text;}
 function joinMembers(members){return members.reduce((s,t)=>appendTerm(s,t),'0');}
 function localShapes(side){
  const m=signedMembers(side.node),original=m.map(t=>signedText(t.node,t.sign)),out=[];
  // Substitute at the member level and recombine exactly using the existing
  // signs; the enclosing equation is checked independently before admission.
  for(let i=0;i<m.length;i++){
   const {node,sign}=m[i];if(!isOp(node,'*')&&!isOp(node,'^'))continue;
   if(!structured(writeNode(node)))continue;
   try{const p=polynomial(node);if(!p)continue;
    const expanded=render(scale(p,q(BigInt(sign))));
    if(expanded!==original[i])out.push({text:joinMembers(original.map((t,j)=>i===j?expanded:t)),kind:'expand'});
   }catch{}
  }
  for(let i=0;i<m.length;i++)for(let n=2;n<=Math.min(3,m.length-i);n++){
   try{let p=new Map();for(const t of m.slice(i,i+n)){const a=polynomial(t.node);if(!a)throw Error('non-polynomial');p=combine(p,a,t.sign);}
    const f=factor(p);if(!f)continue;
    const text=joinMembers([...original.slice(0,i),f,...original.slice(i+n)]);
    out.push({text,kind:'factor'});
   }catch{}
  }
  return out.filter((a,i)=>out.findIndex(b=>b.text===a.text)===i);
 }
 function mixedShapes(row,limits,mode){
  if(!row.L.p||!row.R.p)return [];
  const left=localShapes(row.L),right=localShapes(row.R),out=[];
  const add=(l,r,kind,label)=>{
   const calc=l+row.op+r;if(calc===row.raw||out.some(v=>v.calc===calc))return;
   try{const p=splitRow(calc);if(!naturalLooking(p)||!withinRow(p,limits)||!equalResidual(row,p,one))return;
    out.push({calc,label,kind,scale:1,delta:score(p)-score(row),force:mode==='simpler'?'simpler':mode==='harder'?'harder':null});
   }catch{}
  };
  for(const a of left)add(a.text,row.r,a.kind,a.kind==='expand'?'Roznásobíme jednu závorku na levé straně.':'Vytkneme společný činitel z části levé strany.');
  for(const b of right)add(row.l,b.text,b.kind,b.kind==='expand'?'Roznásobíme jednu závorku na pravé straně.':'Vytkneme společný činitel z části pravé strany.');
  for(const a of left)for(const b of right)if(a.kind!==b.kind)add(a.text,b.text,'mixed','Na jedné straně roznásobíme závorku, na druhé vytkneme společný činitel.');
  // Two local transformations on the same side, without introducing nesting.
  for(const [side,other,isLeft] of [[left,row.r,true],[right,row.l,false]])for(const a of side){
   try{for(const b of localShapes(parseSide(a.text)))if(a.kind!==b.kind)add(isLeft?b.text:other,isLeft?other:b.text,'mixed','Roznásobíme závorku a z jiné části výrazu vytkneme společný činitel.');}catch{}
  }
  return out;
 }
 // Harder shapes can deliberately contain quadratic members on both sides.
 // Build a product of two binomials and subtract the original residual on
 // the other side. The degree and complete solution set of that residual
 // are unchanged; no variable factors are ever cancelled or divided out.
 function productShapes(row,rng,limits,mode){
  if(!row.L.p||!row.R.p||mode==='simpler')return [];
  const residual=combine(row.L.p,row.R.p,-1);if(!residual.size)return [];
  const degree=Math.max(...[...residual.keys()].map(k=>exps(k).reduce((a,b)=>a+b,0)));
  if(degree<1||degree>2)return [];
  const available=[...new Set([...row.L.seen,...row.R.seen])];if(!available.length)return [];
  const primitive=integerPrimitive(residual),out=[],seen=new Set();
  const lo=Math.max(1,limits.min),hi=Math.min(limits.max,lo+4);if(lo>hi)return [];
  const number=()=>randomInt(rng,lo,hi)*(rng()<.35?-1:1);
  function add(left,right,k){
   const calc=left+row.op+right;if(calc===row.raw||seen.has(calc))return;
   try{const p=splitRow(calc);if(!naturalLooking(p)||!withinRow(p,limits)||!equalResidual(row,p,k))return;
    seen.add(calc);out.push({calc,label:degree===1?'Použijeme součin dvou závorek; kvadratické členy se po roznásobení vyruší.':'Převedeme členy a část výrazu zapíšeme jako součin dvou závorek.',kind:'rewriteProducts',scale:Number(k.n)/Number(k.d),delta:score(p)-score(row),force:mode==='harder'?'harder':null});
   }catch{}
  }
  for(let i=0;i<100;i++){
   try{
    const v=available[chooseIndex(rng,available.length)],w=degree===1?v:available[chooseIndex(rng,available.length)];
    const ka=key(vars.map(x=>x===v?1:0)),kb=key(vars.map(x=>x===w?1:0));
    // A unit is useful in ordinary school exercises; if min > 1, use explicit
    // coefficients on both factors instead.
    const a=lo===1&&i%3!==0?1:number(),c=lo===1&&i%4!==0?1:number(),b=number(),d=i%4===0?-b:number();
    const A=new Map([[ka,q(BigInt(a))],[constantKey,q(BigInt(b))]]),B=new Map([[kb,q(BigInt(c))],[constantKey,q(BigInt(d))]]);
    const productPoly=product(A,B),productText=wrap(render(A))+'*'+wrap(render(B));
    const k=i%3===0?one:primitive.scale,goal=i%3===0?residual:primitive.p;
    // Sometimes leave a term outside the bracket; on the other side combine
    // all like terms, avoiding identical products or duplicate monomials.
    let remainder=new Map();
    if(i%3===2&&goal.has(constantKey))remainder.set(constantKey,goal.get(constantKey));
    const factoredSide=appendTerm(productText,render(remainder)),lhs=combine(productPoly,remainder);
    if(i%2===0){const rhs=combine(lhs,goal,-1);add(factoredSide,groupedFraction(rhs),k);}
    else{const rhs=combine(lhs,goal);add(groupedFraction(rhs),factoredSide,k);}
    // Prefer a natural expression with one genuine product and no mirrored
    // wrapper; exact residual verification is the final authority.
   }catch{}
  }
  return out;
 }
 // Render integer members directly, and group only terms with a shared
 // non-unit reduced denominator. This is the schoolbook result of dividing
 // an equation by a constant: 6x+7=3x+5 -> 2x+7/3=x+5/3.
 // No entire-side mirrored denominator and no manufactured /1.
 function distributedFractions(p){
  let integer=new Map(),parts=new Map();
  for(const [k,c] of sorted(p)){
   if(c.d===O){integer.set(k,c);continue;}
   if(!parts.has(c.d))parts.set(c.d,new Map());
   parts.get(c.d).set(k,q(c.n));
  }
  const chunks=[],degree=terms=>Math.max(0,...[...terms.keys()].map(k=>exps(k).reduce((a,b)=>a+b,0)));
  if(integer.size)chunks.push({degree:degree(integer),text:render(integer)});
  for(const [d,terms] of parts){
   const lead=sorted(terms)[0][1].n;
   const body=lead<Z?'-'+fraction(render(scale(terms,q(-O))),String(d)):fraction(render(terms),String(d));
   chunks.push({degree:degree(terms),text:body});
  }
  chunks.sort((a,b)=>b.degree-a.degree);
  return chunks.reduce((s,c)=>appendTerm(s,c.text),'0');
 }
 // A genuinely different denominator must survive reducing the numerator;
 // expanding (x+1)/7 into (2x+2)/14 is not a new school exercise.
 function fractionProfile(row){
  const ds=[];let reducible=false;
  function walk(n){
   if(n.kind==='unary'){walk(n.a);return;}
   if(n.kind==='function'){n.args.forEach(walk);return;}
   if(n.kind!=='binary')return;
   if(n.op==='/'){
    const d=nodeConstant(n.b);
    if(d&&d.d===O&&d.n>O){
     ds.push(String(d.n));
     let p=null;try{p=polynomial(n.a);}catch{}
     if(p&&[...p.values()].every(c=>c.d===O)){
      let g=d.n;for(const c of p.values())g=gcd(g,c.n);
      if(g>O||!p.size)reducible=true;
     }
    }
   }
   walk(n.a);walk(n.b);
  }
  walk(row.L.node);walk(row.R.node);
  return {count:ds.length,distinct:new Set(ds).size,reducible,duplicate:ds.length>new Set(ds).size};
 }
 // Keep whole-number members outside the fraction; collect only the
 // remaining rational coefficients under their least common denominator.
 function partialGroupedFraction(p){
  const integer=new Map(),rest=new Map();
  for(const [k,c] of p)(c.d===O?integer:rest).set(k,c);
  if(!rest.size)return render(integer);
  const d=commonDen(rest),num=scale(rest,q(d)),lead=sorted(num)[0][1].n;
  const frac=lead<Z?'-'+fraction(render(scale(num,q(-O))),String(d)):fraction(render(num),String(d));
  return appendTerm(render(integer),frac);
 }
 function diversifyDenominators(row,limits,mode){
  if(mode==='simpler'||!row.L.p||!row.R.p)return [];
  const original=fractionProfile(row);
  if(!original.duplicate)return [];
  const out=[],seen=new Set(),max=Math.min(24,limits.max),min=Math.max(2,limits.min);
  const den=lcm(commonDen(row.L.p),commonDen(row.R.p));
  if(den>MAX)return out;
  const L0=scale(row.L.p,q(den)),R0=scale(row.R.p,q(den));
  function add(L,R,k,d){
   if(!integerTerms(L)&&!integerTerms(R))return;
   const shapes=[distributedFractions,partialGroupedFraction];
   for(const a of shapes)for(const b of shapes)try{
    const calc=a(L)+row.op+b(R);
    if(calc===row.raw||seen.has(calc))continue;
    const r=splitRow(calc),profile=fractionProfile(r);
    if(profile.count<2||profile.duplicate||profile.reducible||!naturalLooking(r)||!withinRow(r,limits)||!equalResidual(row,r,k))continue;
    if(samePoly(row.L.p,r.L.p)&&samePoly(row.R.p,r.R.p)&&sameQ(k,one))continue;
    seen.add(calc);out.push({calc,label:'Odstraníme původní jmenovatele, obě strany vydělíme číslem '+d+' a upravíme a zkrátíme jednotlivé členy.',kind:'diversifyFractions',scale:Number(k.n)/Number(k.d),delta:score(r)-score(row),force:mode==='harder'?'harder':null});
   }catch{}
  }
  for(let d=min;d<=max;d++)try{
   const div=q(O,BigInt(d)),k=q(den,BigInt(d));
   const L=scale(L0,div),R=scale(R0,div);
   add(L,R,k,d);
   // Moving an integer portion of a member to the other side can make the
   // partial fractions more natural without adding any new variable.
   for(const [m,c] of [...L,...R]){
    if(c.d===O||m===constantKey)continue;
    const n=c.n/c.d;if(!n)continue;
    const shift=q(-n);
    add(addTerm(L,m,shift),addTerm(R,m,shift),k,d);
   }
  }catch{}
  return out;
 }
 function fractionalTerms(p){return [...p.values()].filter(c=>c.d!==O).length;}
 function integerTerms(p){return [...p.values()].filter(c=>c.d===O).length;}
 function fractionShapes(row,rng,limits,mode){
  if(!row.L.p||!row.R.p||mode==='simpler')return [];
  const residual=combine(row.L.p,row.R.p,-1);if(!residual.size)return [];
  const primitive=integerPrimitive(residual),out=[],seen=new Set();
  const max=Math.min(12,limits.max),min=Math.max(2,limits.min);
  if(min>max)return out;
  const available=[...new Set([...row.L.seen,...row.R.seen])];
  const linearKey=available.length?key(vars.map(v=>v===available[0]?1:0)):null;
  const sourceFractionCount=rowStats(row).fractions;
  function add(L,R,k,d,label,direct=false){
   if(!fractionalTerms(L)&&!fractionalTerms(R))return; // true new fractions
   if(!integerTerms(L)&&!integerTerms(R))return; // partial division, not just wrapping both sides
   const left=distributedFractions(L),right=distributedFractions(R),calc=left+row.op+right;
   if(calc===row.raw||seen.has(calc))return;
   try{const parsed=splitRow(calc),m=rowStats(parsed);
    if(!naturalLooking(parsed)||!withinRow(parsed,limits)||!equalResidual(row,parsed,k))return;
    if(mode==='harder'&&m.fractions<=sourceFractionCount)return;
    const denoms=new Set([...L.values(),...R.values()].filter(c=>c.d!==O).map(c=>String(c.d)));
    seen.add(calc);out.push({calc,label,kind:'rewriteFractions',scale:Number(k.n)/Number(k.d),delta:score(parsed)-score(row),force:mode==='harder'?'harder':null,
     dividedBy:d,direct,twoSided:!!fractionalTerms(L)&&!!fractionalTerms(R),differentDenominators:denoms.size>1});
   }catch{}
  }
  // Prefer dividing the existing sides first, with each term reduced
  // separately. Try every small permitted divisor, not a random wrapper.
  for(let d=min;d<=max;d++)try{
   const k=q(O,BigInt(d));
   add(scale(row.L.p,k),scale(row.R.p,k),k,d,'Vydělíme obě strany číslem '+d+' a jednotlivé členy zkrátíme.',true);
  }catch{}
  // If the original is too simple to create interesting fractions, first
  // redistribute genuine members and add a common small polynomial, then
  // divide and reduce. Integer parts can coexist with fractions on either
  // side. A common residual check guarantees equivalence.
  for(let i=0;i<100;i++)try{
   const d=randomInt(rng,min,max),g=i%4===0?1:randomInt(rng,Math.max(1,limits.min),Math.min(limits.max,Math.max(5,limits.min+3)));
   const p=scale(primitive.p,q(BigInt(g))),fac=times(primitive.scale,q(BigInt(g),BigInt(d)));
   let L=new Map(),R=new Map();
   for(const [k,c] of p){const right=k===constantKey?rng()<.75:rng()<.3;(right?R:L).set(k,right?neg(c):c);}
   if(linearKey){
    const c=BigInt(d*randomInt(rng,Math.max(1,limits.min),Math.min(limits.max,Math.max(3,limits.min+1)))*(rng()<.35?-1:1));
    L=addTerm(L,linearKey,q(c));R=addTerm(R,linearKey,q(c));
   }
   const shift=sampleSigned(rng,limits);if(shift!==null){
    const c=q(BigInt(shift));L=addTerm(L,constantKey,c);R=addTerm(R,constantKey,c);
   }
   // Sometimes put a noninteger linear member on both sides while keeping
   // another integer term, rather than only adding a fractional constant.
   if(i%3===0&&linearKey){const n=sampleSigned(rng,limits);if(n!==null){const c=q(BigInt(n));L=addTerm(L,linearKey,c);R=addTerm(R,linearKey,c);}}
   const k=q(O,BigInt(d));
   add(scale(L,k),scale(R,k),fac,d,'Převedeme členy, upravíme obě strany a vydělíme číslem '+d+'; zlomky zkrátíme po jednotlivých členech.');
  }catch{}
  return out;
 }
 function generateNatural(row,rng,limits,mode){
  const out=[],srcScore=score(row),orig=row.raw;
  function add(left,right,k,label,kind){
   if(left===undefined||right===undefined||left===null||right===null)return;
   const calc=left+row.op+right;if(calc===orig||out.some(v=>v.calc===calc))return;
   try{const parsed=splitRow(calc);if(!naturalLooking(parsed)||!withinRow(parsed,limits)||!equalResidual(row,parsed,k))return;
    const delta=score(parsed)-srcScore;
    if(mode!=='simpler'&&kind==='rewrite'&&samePoly(scale(row.L.p,k),parsed.L.p)&&samePoly(scale(row.R.p,k),parsed.R.p))return;
    out.push({calc,label,kind,scale:Number(k.n)/Number(k.d),delta,force:mode==='harder'?'harder':null});
   }catch{}
  }
  if(!row.L.p||!row.R.p)return out;
  const residual=combine(row.L.p,row.R.p,-1);if(!residual.size)return out;
  const primitive=integerPrimitive(residual);
  const keys=[...primitive.p.keys()].filter(k=>k!==constantKey);
  if(!keys.length)return out;
  const varKeys=keys.filter(k=>exps(k).reduce((a,b)=>a+b,0)===1);
  // Introduce only variables that were already present. Do not turn a linear
  // exercise into a quadratic one merely to change its visual difficulty.
  const available=[...new Set([...row.L.seen,...row.R.seen])];
  const pickVar=available[chooseIndex(rng,available.length)];const linearKey=pickVar?key(vars.map(v=>v===pickVar?1:0)):keys[0];
  const vkey=varKeys.length?varKeys[chooseIndex(rng,varKeys.length)]:keys[0];
  const min=Math.max(1,limits.min),max=Math.min(limits.max,999);
  if(min>max)return out;
  const upper=Math.min(max,Math.max(min+5,8));
  for(let i=0;i<130;i++){
   try{
    const r=primitive.p;
    let scaleK=q(BigInt(i%4===0?1:randomInt(rng,min,upper)));
    // A genuine fractional term on one side, with a non-fractional other
    // side, is better practice than dividing both whole sides by one number.
    if(mode!=='simpler'&&i%5===3&&limits.max>=2){
     const d=randomInt(rng,Math.max(2,Math.min(limits.min,limits.max)),Math.min(limits.max,Math.max(2,limits.min+4,6)));
     scaleK=q(scaleK.n,BigInt(d));
    }
    const originalScale=i%6===1?one:null;
    const p=originalScale?residual:scale(r,scaleK),totalScale=originalScale||times(primitive.scale,scaleK);
    // Distribute the residual's members between sides in multiple natural
    // ways; next add the *same* small polynomial to both sides.
    let L=new Map(),R=new Map();
    for(const [k,c] of p){
     const putRight=k===constantKey?(rng()<.85):rng()<.2;
     (putRight?R:L).set(k,putRight?neg(c):c);
    }
    if(i%5!==0){const c=sampleSigned(rng,limits,true);if(c===null)continue;const k= i%3===0?vkey:constantKey;
     L=addTerm(L,k,q(BigInt(c)));R=addTerm(R,k,q(BigInt(c)));
    }
    if(i%4===0&&mode==='harder'){
     const c=sampleSigned(rng,limits);if(c===null)continue;
     L=addTerm(L,linearKey,q(BigInt(c)));R=addTerm(R,linearKey,q(BigInt(c)));
    }
    // A fractional residual is placed mainly on one side. Make the other
    // side whole by transferring its fractional terms to the first.
    if(commonDen(p)!==O){
     const keepRight=rng()<.5;const side=keepRight?R:L;let whole=new Map();
     for(const [k,c] of side)if(c.d===O)whole.set(k,c);
     if(keepRight){L=combine(L,combine(R,whole,-1),-1);R=whole;}
     else{R=combine(R,combine(L,whole,-1),-1);L=whole;}
    }
    if(!L.size&&!R.size)continue;
    const left=groupedFraction(L),right=groupedFraction(R);
    add(left,right,totalScale,'Převedeme členy, upravíme koeficienty a sečteme podobné členy.','rewrite');
    const chosen=commonDen(L)!==O&&commonDen(R)===O?R:commonDen(R)!==O&&commonDen(L)===O?L:rng()<.5?L:R;
    // Factoring just part of a side or introducing a meaningful distribution
    // bracket gives several operations in one result, while remaining tidy.
    const shaped=bracketPart(chosen,vkey,rng,limits);
    if(shaped)add(chosen===L?shaped:left,chosen===R?shaped:right,totalScale,'Převedeme členy a část výrazu zapíšeme pomocí závorky.','rewriteBracket');
    if(commonDen(chosen)===O){
     const f=factor(chosen);
     if(f)add(chosen===L?f:left,chosen===R?f:right,totalScale,'Převedeme členy a vytkneme společný činitel.','factor');
    }
   }catch{}
  }
  // A second kind of reverse construction: add a bracketed polynomial
  // to one side and combine its expanded members with the other side.
  // This retains a useful original fraction or bracket while creating real
  // work, instead of copy-pasting an identical expression on both sides.
  if(mode==='harder'){
   for(let i=0;i<42;i++){
    try{
     const lo=Math.max(2,min),hi=Math.min(max,lo+3);if(lo>hi)break;
     const g=randomInt(rng,lo,hi),a=sampleSigned(rng,limits),b=sampleSigned(rng,limits);
     if(a===null||b===null||!a||!b)continue;
     const inner=new Map([[vkey,q(BigInt(a))],[constantKey,q(BigInt(b))]]),extra=scale(inner,q(BigInt(g)));
     const bracket=g+'*('+render(inner)+')';
     const L=combine(row.L.p,extra),R=combine(row.R.p,extra);
     add(appendTerm(row.l,bracket),groupedFraction(R),one,'Přičteme výraz a na druhé straně jej roznásobíme a sloučíme členy.','rewriteBracket');
     add(groupedFraction(L),appendTerm(row.r,bracket),one,'Přičteme výraz a na první straně jej roznásobíme a sloučíme členy.','rewriteBracket');
    }catch{}
   }
  }
  return out;
 }
 function hardNonPolynomial(row,rng,limits){
  const out=[],v=[...new Set([...row.L.seen,...row.R.seen])][0];if(!v)return out;
  // Preserve the original domain-sensitive expression verbatim. Add the
  // same polynomial in two different forms, not mirrored wrappers.
  for(let i=0;i<24;i++){
   const k=randomInt(rng,Math.max(2,Math.min(limits.min,limits.max)),Math.min(limits.max,Math.max(2,limits.min+4,6)));
   const a=sampleSigned(rng,limits),b=sampleSigned(rng,limits);if(a===null||b===null||!a||!b)continue;
   const keyV=key(vars.map(name=>name===v?1:0)),p=new Map([[keyV,q(BigInt(a*k))],[constantKey,q(BigInt(b*k))]]);
   const bracket=k+'*('+render(new Map([[keyV,q(BigInt(a))],[constantKey,q(BigInt(b))]]))+')',flat=render(p);
   for(const flip of [false,true]){
    const calc=appendTerm(row.l,flip?flat:bracket)+row.op+appendTerm(row.r,flip?bracket:flat);
    try{const r=splitRow(calc);if(naturalLooking(r)&&withinRow(r,limits)){out.push({calc,label:'Přičteme stejný výraz v rozvinutém a závorkovém tvaru.',kind:'rewriteBracket',scale:1,delta:score(r)-score(row),force:'harder'});}}catch{}
   }
  }return out;
 }
 // The random form of a system is the conjunction of independently equivalent
 // rows. Never combine equations with each other, which could change the set
 // of solutions, and never make an entire system depend on one winning row.
 function exactSystemScale(before,after){
  if(!before.L.p||!before.R.p||!after.L.p||!after.R.p)return null;
  const a=combine(before.L.p,before.R.p,-1),b=combine(after.L.p,after.R.p,-1);
  if(!a.size)return b.size?null:one;
  const [key,c]=a.entries().next().value;if(!b.get(key)?.n)return null;
  const k=divide(b.get(key),c);
  if(!k.n||!equalResidual(before,after,k))return null;
  if(after.op!==(k.n<Z?inverseRelation(before.op):before.op))return null;
  return k;
 }
 function chainSameOptions(raw,limits){
  const c=chainParts(raw),info=linearInequalityInfo(raw);
  // Only actual systems with at least two variable-dependent comparisons.
  // Preserve the chain and all its relations, including strict endpoints.
  if(!c||c.ops.length<2||!info||info.rows.filter(r=>r.boundary).length<2)return [];
  const out=[],old=comparisonLines(raw).map(splitRow);
  for(const n of [1,-1,2,-2,3,-3,4,-4,5,-5,6,-6]){
   try{
    const exprs=c.exprs.map(e=>shiftConstant(e,q(BigInt(n))));
    const calc=exprs.map((e,i)=>(i?c.ops[i-1]:'')+e).join('');
    const after=comparisonLines(calc).map(splitRow);
    if(calc===raw||!respectsLimits(calc,limits)||!hasNaturalDenominators(calc)||after.some((r,i)=>!naturalLooking(r)||!equalResidual(old[i],r,one)||r.op!==old[i].op||Math.abs(score(r)-score(old[i]))>3.5))continue;
    out.push({calc,label:`${n>0?'Přičteme':'Odečteme'} ${Math.abs(n)} ${n>0?'ke všem výrazům':'od všech výrazů'} řetězce.`,kind:'chainShift',scale:1,delta:0,priority:0});
   }catch{}
  }
  return out;
 }
 function transformSystemSame(rows,rng,limits,recent){
  const pools=rows.map(raw=>{
   const chain=chainParts(raw);let candidates=[];
   if(chain?.ops.length>1)candidates=chainSameOptions(raw,limits);
   else{
    // Reject malformed rows, not just the transformation of that row.
    const row=splitRow(raw);
    if(row.L.seen.size||row.R.seen.size){
     for(let attempt=0;attempt<3&&!candidates.length;attempt++)candidates=transform(raw,'same',rng,limits,[],true)||[];
    }
   }
   if(!candidates.length){
    if(!respectsLimits(raw,limits)||!hasNaturalDenominators(raw))return null;
    return [{calc:raw,scale:1,delta:0,kind:'unchanged',priority:0}];
   }
   // Keep the original ranking within each row, and rotate the best options
   // randomly instead of repeatedly selecting the same final equation.
   const unique=[...new Map(candidates.map(v=>[v.calc,v])).values()].sort((a,b)=>b.priority-a.priority);
   const top=unique.filter(v=>v.priority>=unique[0].priority-1.6).slice(0,28),offset=chooseIndex(rng,top.length);
   return top.slice(offset).concat(top.slice(0,offset),unique.filter(v=>!top.includes(v)));
  });
  if(pools.some(p=>!p))return null;
  // Enumerate distinct full-system combinations. We cannot get stuck in a
  // repeat merely because one individual row has very few valid forms.
  const cursor=pools.map(()=>0),seen=new Set(recent.map(s=>String(s).trim().replace(/;/g,'\n'))),max=Math.min(pools.reduce((n,p)=>n*p.length,1),seen.size+2);
  for(let attempt=0;attempt<max;attempt++){
   const pick=pools.map((p,i)=>p[cursor[i]]),calc=pick.map(v=>v.calc).join('\n'),changed=pick.map((p,i)=>p.kind==='unchanged'?-1:i).filter(i=>i>=0);
   if(changed.length&&calc.length<=3000&&!seen.has(calc)&&calc!==rows.join('\n')&&respectsLimits(calc,limits)&&hasNaturalDenominators(calc)){
    const label=changed.length===rows.length?(rows.length===1?'Upravíme všechny výrazy řetězce.':'Upravíme všechny řádky soustavy.'):`Upravíme ${changed.length} z ${rows.length} řádků; ostatní nemají vhodnou úpravu v nastavených mezích.`;
    return {calc,label,kind:'systemSame',rows:changed,rowScales:pick.map(v=>v.scale),rowChanges:pick.map(v=>v.kind),scale:1,delta:Math.max(...pick.map(v=>Math.abs(v.delta)))};
   }
   for(let j=cursor.length-1;j>=0;j--){if(++cursor[j]<pools[j].length)break;cursor[j]=0;}
  }
  return null;
 }
 function transform(raw,mode='same',rng=Math.random,limits={},recent=[],systemRow=false){
  if(typeof mode==='function'){rng=mode;mode='same';}
  try{
   raw=String(raw??'').trim();if(!raw||raw.length>3000||typeof rng!=='function'||!['simpler','same','harder'].includes(mode))return null;
   limits=getLimits(limits);
   const rows=raw.split(/[\n;]/).filter(s=>s.trim());if(!rows.length||rows.length>3)return null;
   if(mode==='same'&&!systemRow&&(rows.length>1||chainParts(rows[0])?.ops.length>1)){
    if(rows.length===1&&(!linearInequalityInfo(raw)||linearInequalityInfo(raw).rows.filter(r=>r.boundary).length<2))return null;
    return transformSystemSame(rows,rng,limits,recent);
   }
   const parsed=rows.map(splitRow);const options=[];
   for(let i=0;i<parsed.length;i++){
    const row=parsed[i];if(parsed.some((r,j)=>j!==i&&(!withinRow(r,limits)||!naturalDenominatorRow(r))))continue;
    const originalStats=rowStats(row),originalScore=score(row),oldFractions=fractionProfile(row);
    const baseline=variants(row,rng);
    if(systemRow){
     // A narrow interval can make a randomly sampled shift impossible even
     // when an obvious one exists. Try small deterministic additive shifts.
     for(const n of [...new Set([1,2,3,4,5,6,limits.min,limits.max])].filter(n=>n>0))for(const sign of [1,-1]){
      try{const c=q(BigInt(sign*n)),calc=shiftConstant(row.l,c)+row.op+shiftConstant(row.r,c);
       if(calc!==row.raw&&!baseline.some(v=>v.calc===calc))baseline.push({calc,label:`${sign>0?'Přičteme':'Odečteme'} ${n} ${sign>0?'k oběma stranám':'od obou stran'}.`,kind:sign>0?'add':'subtract',scale:1,force:null});
      }catch{}
     }
    }
    if(!naturalDenominatorRow(row)){
     const calc=writeNode(cleanDenominators(row.L.node))+row.op+writeNode(cleanDenominators(row.R.node));
     if(calc!==row.raw)baseline.push({calc,label:'Odstraníme dělení jedničkou a upravíme znaménko zlomku.',kind:'cleanDenominator',scale:1,force:'cleanDenominator'});
    }
    let all=baseline.concat(mixedShapes(row,limits,mode));
    if(mode!=='simpler')all=all.concat(generateNatural(row,rng,limits,mode),productShapes(row,rng,limits,mode),fractionShapes(row,rng,limits,mode),diversifyDenominators(row,limits,mode));
    if(mode==='harder'&&(!row.L.p||!row.R.p))all=all.concat(hardNonPolynomial(row,rng,limits));
    const valid=[];
    for(const v of all){
     if(!v.calc||v.calc===row.raw)continue;
     if(systemRow&&['multiply','divide','swap'].includes(v.kind))continue;
     const r=splitRow(v.calc);if(!withinRow(r,limits)||!naturalLooking(r))continue;
     if(systemRow&&row.L.p&&row.R.p){
      try{const k=exactSystemScale(row,r);if(!k)continue;
       // A disguised pure rescaling is not a new school exercise either.
       if(k.n!==k.d&&samePoly(scale(row.L.p,k),r.L.p)&&samePoly(scale(row.R.p,k),r.R.p))continue;
       v.scale=Number(k.n)/Number(k.d);
      }catch{continue;}
     }
     const m=rowStats(r),newFractions=m.fractions>=2?fractionProfile(r):null;
     const diverse=oldFractions.duplicate&&!!newFractions&&newFractions.count>=2&&!newFractions.duplicate&&!newFractions.reducible;
     const difficultyBonus=diverse?1.8:0,delta=score(r)-originalScore+(mode==='harder'?difficultyBonus:0);
     if(mode==='simpler'){
      // Only a genuinely simpler step, or a zero-product factorization.
      if(!((v.force==='simpler'&&delta<-.35)||(v.force==='factorZero')||(v.force==='cleanDenominator')))continue;
     }else if(mode==='harder'){
      // Do not increase complexity merely by multiplying both sides. A
      // genuinely harder example adds useful algebraic structure or terms.
      if(v.force!=='harder'||delta<1.5||delta>(['rewriteProducts','rewriteFractions','diversifyFractions'].includes(v.kind)?30:14)||score(r)>48||schoolWork(r)+difficultyBonus<schoolWork(row)+.9)continue;
      if(isZero(r.l)||isZero(r.r))continue;
      if(m.groups===0&&m.fractions===0&&v.kind==='rewrite'&&schoolWork(r)<schoolWork(row)+2)continue;
      const loneFrac=n=>isOp(n,'/')&&!isSum(n.a)&&!isOp(n.a,'^');
      if(m.groups===0&&m.fractions===1&&(loneFrac(r.L.node)||loneFrac(r.R.node))&&!(v.kind==='rewriteFractions'&&(isSum(r.L.node)||isSum(r.R.node))))continue;
     }else{
      if(v.force||Math.abs(delta)>(mirroredWrapper(row)?5.5:3.5))continue;
      if(Math.abs(m.groups-originalStats.groups)>1||Math.abs(m.fractions-originalStats.fractions)>1)continue;
     }
     const updated=parsed.map((p,j)=>j===i?v.calc:p.raw).join('\n');
     if(updated.length>3000||recent.includes(updated))continue;
     const label=rows.length===1?v.label:`${i+1}. rovnice: ${v.label}`;
     // Prefer real rearrangements over repeated pure scaling.
     let priority=mode==='simpler'?-(Math.abs(delta+2.6)):(mode==='harder'?(m.groups+m.fractions>0?5:1)-Math.abs(delta-6)/5:-Math.abs(delta));
     if(mode==='simpler'&&v.kind==='multiply'&&originalStats.fractions===0)priority-=8;
     if(mode==='simpler'&&originalStats.fractions>0&&m.fractions===0)priority+=10;
     if(mode==='same'&&(v.kind==='multiply'||v.kind==='divide'))priority-=3;
     if(mode==='same'&&v.kind.startsWith('rewrite'))priority+=1.2;
     if(v.kind==='mixed')priority+=2.2;
     if(mode==='harder'&&v.kind==='rewriteProducts')priority+=2.2;
     if(mode==='harder'&&v.kind==='rewriteFractions')priority+=2+(v.twoSided?1:0)+(v.differentDenominators?.6:0);
     if(mode==='same')priority-=1.5*Math.abs(m.groups-originalStats.groups)+2*Math.abs(m.fractions-originalStats.fractions);
     if(mode==='harder')priority+=m.groups>0?1:0;
     if(mode==='harder'&&v.kind==='factor')priority+=1;
     if(diverse)priority+=4+(v.kind==='diversifyFractions'&&mode==='same'?1.5:0);
     const regressesVariety=oldFractions.distinct>=2&&!oldFractions.duplicate&&!!newFractions&&(newFractions.duplicate||newFractions.reducible);
     valid.push({...v,delta,calc:updated,row:i,label,priority,diverse,regressesVariety});
    }
    // If a strict range rules out all familiar simple steps, try a bounded
    // primitive equation arrangement. Never claim a harder form is simpler.
    if(mode==='simpler'&&!valid.length&&row.L.p&&row.R.p){
     const alternatives=generateNatural(row,rng,limits,mode);
     for(const v of alternatives){
      const r=splitRow(v.calc),delta=score(r)-originalScore;
      if(delta>=-.35||!naturalLooking(r)||!withinRow(r,limits))continue;
      const updated=parsed.map((p,j)=>j===i?v.calc:p.raw).join('\n');
      if(recent.includes(updated))continue;
      valid.push({...v,delta,calc:updated,row:i,label:rows.length===1?v.label:`${i+1}. rovnice: ${v.label}`,priority:-Math.abs(delta+3)-3});
     }
    }
    if(mode==='same'&&!systemRow&&!valid.length&&row.l!==row.r){
     const inverse={'<':'>','>':'<','<=':'>=','>=':'<='}[row.op]||'=',calc=row.r+inverse+row.l;
     const r=splitRow(calc),updated=parsed.map((p,j)=>j===i?calc:p.raw).join('\n');
     if(naturalLooking(r)&&respectsLimits(updated,limits)&&!recent.includes(updated))valid.push({calc:updated,label:rows.length===1?'Prohodíme obě strany.':`${i+1}. rovnice: Prohodíme obě strany.`,kind:'swap',scale:-1,delta:0,row:i,priority:-10});
    }
    options.push(...valid);
   }
   if(!options.length)return null;
   // Competing families take turns: a harder click sometimes produces a
   // product of binomials, sometimes ordinary rearrangement, not the same
   // recipe on every click. If one family is impossible, use the other.
   const safe=mode==='simpler'?options:options.filter(v=>!v.regressesVariety);
   if(safe.length)options.splice(0,options.length,...safe);
   let pool=options;
   const diversified=mode==='simpler'?[]:options.filter(v=>v.diverse);
   if(diversified.length)pool=diversified;
   else if(mode==='harder'){
    const families=[
     {weight:.38,items:options.filter(v=>v.kind==='rewriteFractions')},
     {weight:.30,items:options.filter(v=>v.kind==='rewriteProducts')},
     {weight:.32,items:options.filter(v=>v.kind!=='rewriteProducts'&&v.kind!=='rewriteFractions')}
    ].filter(f=>f.items.length);
    let pick=rng()*families.reduce((sum,f)=>sum+f.weight,0);
    for(const f of families){pool=f.items;pick-=f.weight;if(pick<0)break;}
    if(pool.every(v=>v.kind==='rewriteFractions')){const direct=pool.filter(v=>v.direct),rearranged=pool.filter(v=>!v.direct);if(direct.length&&rearranged.length)pool=rng()<.45?direct:rearranged;}
   }
   if(mode==='same'&&!diversified.length){const mixed=options.filter(v=>v.kind==='mixed');if(mixed.length&&rng()<.35)pool=mixed;}
   pool.sort((a,b)=>b.priority-a.priority);
   const top=pool.filter(v=>v.priority>=pool[0].priority-1.6).slice(0,28);
   if(systemRow){
    // Return every valid candidate, favoring the same high-quality families
    // as a stand-alone row, without discarding alternatives needed by history.
    const preferred=new Set(pool);return options.map(v=>({...v,priority:v.priority+(preferred.has(v)?6:0)}));
   }
   const {priority,...result}=top[chooseIndex(rng,top.length)];return result;
  }catch{return null;}
 }
 // Interactive transformations are one deliberately chosen operation at a
 // time. Unlike the random forms, they preserve the selected term order and
 // never guess which row, member, or factor the teacher meant.
 const inverseRelation=op=>({'<':'>','>':'<','<=':'>=','>=':'<='})[op]||'=';
 const manualError=message=>({error:message});
 function manualRows(raw){
  const value=String(raw??'').trim();
  if(!value||value.length>3000)throw Error('length');
  const rows=value.split(/[\n;]/).filter(s=>s.trim());
  if(!rows.length||rows.length>3)throw Error('rows');
  return rows.map(splitRow);
 }
 function manualMembers(node,sign=1,out=[]){
  if(!node.grouped&&isOp(node,'+')){manualMembers(node.a,sign,out);manualMembers(node.b,sign,out);}
  else if(!node.grouped&&isOp(node,'-')){manualMembers(node.a,sign,out);manualMembers(node.b,-sign,out);}
  else if(node.kind==='unary')manualMembers(node.a,node.op==='-'?-sign:sign,out);
  else out.push({node,sign});
  return out;
 }
 function manualTermText(t){
  if(t.node.grouped&&isSum(t.node))return (t.sign<0?'-':'')+wrap(writeNode(t.node));
  return signedText(t.node,t.sign);
 }
 function manualInspect(raw){
  try{return manualRows(raw).map(row=>{
   const info=side=>manualMembers(side.node).map(t=>({calc:manualTermText(t),fraction:!!fractionParts(t),grouped:!!(t.node.grouped&&isSum(t.node))}));
   const leftInfo=info(row.L),rightInfo=info(row.R);
   return {calc:row.raw,op:row.op,left:leftInfo.map(t=>t.calc),right:rightInfo.map(t=>t.calc),leftInfo,rightInfo};
  });}catch{return null;}
 }
 function manualOperand(raw){const sup='⁰¹²³⁴⁵⁶⁷⁸⁹';return parseSide(String(raw??'').trim().replace(/,/g,'.').replace(/[−–]/g,'-').replace(/[·⋅×]/g,'*').replace(/[÷⁄]/g,'/').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g,d=>'^('+[...d].map(c=>sup.indexOf(c)).join('')+')'));}
 function manualAppend(side,node,sign){
  const operand=polynomial(node),text=writeNode(node);
  // Merge only the like members touched by this operation. Keep other
  // brackets and terms in place. Domain-sensitive terms are never cancelled.
  const list=manualMembers(side.node);
  if(operand&&!operand.size)return writeNode(side.node);
  if(operand?.size===1&&!structured(text)){
   const [[termKey,coeff]]=[...operand];let sum=sign<0?neg(coeff):coeff,at=-1;const out=[];
   for(const t of list){
    const value=polynomial(t.node);
    if(value?.size===1&&value.has(termKey)&&!structured(writeNode(t.node))){
     sum=plus(sum,t.sign<0?neg(value.get(termKey)):value.get(termKey));
     if(at<0){at=out.length;out.push('');}
    }else out.push(manualTermText(t));
   }
   const result=render(new Map([[termKey,sum]]));
   if(at>=0)out[at]=result;else out.push(result);
   return joinMembers(out);
  }
  return joinMembers([...list,...manualMembers(node,sign)].map(t=>manualTermText(t)));
 }
 function manualScaled(side,k){
  if(side.p&&!structured(writeNode(side.node)))return render(scale(side.p,k));
  return joinMembers(manualMembers(side.node).map(t=>{
   const p=polynomial(t.node),factor=times(k,q(BigInt(t.sign)));
   if(p&&!structured(writeNode(t.node)))return render(scale(p,factor));
   return writeNode(scaleMembers(t.node,factor));
  }));
 }
 function manualCollect(members){
  const out=[],terms=new Map();
  for(const t of members){
   const p=polynomial(t.node);
   if(p&&p.size<=1&&!structured(writeNode(t.node))){
    if(!p.size)continue;
    const [[k,c]]=[...p],v=t.sign<0?neg(c):c;
    if(terms.has(k)){const x=terms.get(k);x.coeff=plus(x.coeff,v);}
    else{const x={key:k,coeff:v};terms.set(k,x);out.push(x);}
   }else out.push(manualTermText(t));
  }
  return joinMembers(out.map(t=>typeof t==='string'?t:render(new Map([[t.key,t.coeff]]))));
 }
 function expandable(node){
  if(node.kind==='unary')return expandable(node.a);
  if(node.kind!=='binary')return false;
  return (node.op==='*'&&(isSum(node.a)||isSum(node.b))||node.op==='^'&&isSum(node.a)||expandable(node.a)||expandable(node.b));
 }
 function manualFactor(members,selected,factorInput){
  let p=new Map();
  for(const i of selected){const part=polynomial(members[i].node);if(!part)return null;p=combine(p,part,members[i].sign);}
  if(p.size<2)return null;
  let f;
  if(String(factorInput??'').trim()){
   const parsed=manualOperand(factorInput),fp=parsed.p;
   if(!fp||fp.size!==1)return null;
   const [[fkey,fc]]=[...fp],fe=exps(fkey),reduced=new Map();
   if(!fc.n||fc.n===fc.d&&!fe.some(Boolean))return null;
   for(const [k,c] of p){
    const re=exps(k).map((e,i)=>e-fe[i]);if(re.some(e=>e<0))return null;
    const coeff=divide(c,fc);
    // A genuine extraction, not arbitrary division introducing new fractions.
    if(c.d===O&&coeff.d!==O)return null;
    reduced.set(key(re),coeff);
   }
   f=render(fp)+'*('+render(reduced)+')';
  }else f=factor(p);
  if(!f)return null;
  const set=new Set(selected),at=Math.min(...selected),out=[];
  for(let i=0;i<members.length;i++){
   if(i===at)out.push(f);
   if(!set.has(i))out.push(manualTermText(members[i]));
  }
  return joinMembers(out);
 }
 function memberPolynomial(t){const p=polynomial(t.node);return p?scale(p,q(BigInt(t.sign))):null;}
 function fractionParts(t){
  // The visible whole term may be a bare fraction or a numerical/monomial
  // factor times a fraction. Pull that multiplier into the numerator only.
  const n=t.node;if(isOp(n,'/'))return {num:n.a,den:n.b,sign:t.sign};
  if(isOp(n,'*')){
   for(const [part,other] of [[n.a,n.b],[n.b,n.a]]){
    const f=fractionParts({node:part,sign:t.sign});
    if(f&&polynomial(other)&&!fractionParts({node:other,sign:1}))return {num:bin('*',other,f.num),den:f.den,sign:t.sign};
   }
  }
  return null;
 }
 function signedFraction(num,den,sign){return (sign<0?'-':'')+fraction(num,den);}
 function replaceMembers(members,selected,replacement){
  const indices=new Set(selected),at=Math.min(...selected),out=[];
  for(let i=0;i<members.length;i++){
   if(i===at)out.push(replacement);
   if(!indices.has(i))out.push(manualTermText(members[i]));
  }
  return joinMembers(out);
 }
 function commonFactorFor(parts){
  if(parts.some(p=>!p?.size))return null;
  let divisor=Z;let powers=[Infinity,Infinity,Infinity];
  for(const p of parts)for(const [k,c] of p){
   if(c.d!==O)return null;divisor=divisor===Z?abs(c.n):gcd(divisor,c.n);
   powers=powers.map((v,i)=>Math.min(v,exps(k)[i]));
  }
  if(divisor<=O&&!powers.some(Boolean))return null;
  return render(new Map([[key(powers),q(divisor)]]));
 }
 function combineSelected(members,selected){
  let sum=new Map(),termKey=null;
  for(const j of selected){
   const p=memberPolynomial(members[j]);
   if(!p||p.size!==1)return null;
   const k=[...p.keys()][0];if(termKey!==null&&termKey!==k)return null;termKey=k;sum=combine(sum,p);
  }
  return replaceMembers(members,selected,render(sum));
 }
 function combineFractions(members,selected,keepProducts=false){
  const fractions=selected.map(j=>fractionParts(members[j]));if(!fractions.some(Boolean))return null;
  const mixed=fractions.some(x=>!x);
  const parts=selected.map((j,i)=>fractions[i]||{num:members[j].node,den:numberNode(one),sign:members[j].sign});
  if(keepProducts&&!mixed)return null;
  const den=parts.map(f=>nodeConstant(f.den));
  if(den.every(d=>d?.n&&d.d===O)){
   let common=O;for(const d of den){common=lcm(common,abs(d.n));if(common>MAX)return null;}
   if(keepProducts){
    const terms=parts.map((f,i)=>{
     const n=polynomial(f.num);if(!n)return null;
     const multiplier=common/den[i].n,sign=BigInt(f.sign)*multiplier;
     const expr=n.size<=1?render(n):writeNode(f.num);
     return (sign<Z?'-':'')+(abs(sign)!==O?String(abs(sign))+'*'+(isSum(f.num)?wrap(expr):expr):expr);
    });
    if(terms.some(t=>t===null))return null;
    return replaceMembers(members,selected,fraction(joinMembers(terms),String(common)));
   }
   let numerator=new Map();
   for(let i=0;i<parts.length;i++){
    const p=polynomial(parts[i].num);if(!p)return null;
    numerator=combine(numerator,scale(p,q(BigInt(parts[i].sign)*common,den[i].n)));
   }
   if(!numerator.size)return replaceMembers(members,selected,'0');
   let g=common;for(const [,c] of numerator){if(c.d!==O){g=O;break;}g=gcd(g,c.n);}
   if(g>O){common/=g;numerator=scale(numerator,q(O,g));}
   const text=mixed?joinMembers([...numerator].map(([k,c])=>render(new Map([[k,c]])))):render(numerator);
   return replaceMembers(members,selected,common===O?text:fraction(text,String(common)));
  }
  // With an identical variable denominator retain that denominator, even
  // for a zero numerator: cancelling it would change the definition domain.
  if(keepProducts)return null;
  if(parts.every(f=>writeNode(f.den)===writeNode(parts[0].den))){
   let numerator=new Map();
   for(const f of parts){const p=polynomial(f.num);if(!p)return null;numerator=combine(numerator,p,f.sign);}
   return replaceMembers(members,selected,fraction(render(numerator),writeNode(parts[0].den)));
  }
  // Distinct polynomial denominators: use their product as the common
  // denominator, without cancelling any variable factor or zero numerator.
  const numerators=parts.map(f=>polynomial(f.num)),denominators=parts.map(f=>polynomial(f.den));
  if(numerators.some(p=>!p)||denominators.some(p=>!p?.size))return null;
  let common=pconst(one),sum=new Map();
  for(const d of denominators)common=product(common,d);
  for(let i=0;i<parts.length;i++){
   let extra=pconst(one);for(let j=0;j<parts.length;j++)if(i!==j)extra=product(extra,denominators[j]);
   sum=combine(sum,product(numerators[i],extra),parts[i].sign);
  }
  return replaceMembers(members,selected,fraction(render(sum),render(common)));
 }
 function fractionChange(members,j,action,operand){
  const f=fractionParts(members[j]);if(!f)return null;
  const np=polynomial(f.num),dp=polynomial(f.den);if(!np||!dp||!dp.size)return null;
  let num=writeNode(f.num),den=writeNode(f.den),sign=f.sign;
  if(action==='fractionExpand'){
   const v=manualOperand(operand).p,n=v?pval(v):null;
   if(!n||n.d!==O||n.n<=O)return null;
   num=render(scale(np,n));den=render(scale(dp,n));
  }else if(action==='fractionReduce'){
   if([...np.values(),...dp.values()].some(c=>c.d!==O))return null;
   let g=Z;for(const c of [...np.values(),...dp.values()])if(c.n)g=g===Z?abs(c.n):gcd(g,c.n);
   if(g<=O)return null;
   const n=scale(np,q(O,g)),d=scale(dp,q(O,g)),constant=pval(d);
   if(constant?.n===O&&constant.d===O)return replaceMembers(members,[j],render(scale(n,q(BigInt(sign)))));
   if(constant?.n===-O&&constant.d===O)return replaceMembers(members,[j],render(scale(n,q(BigInt(-sign)))));
   num=render(n);den=render(d);
  }else if(action==='fractionSimplify'){
   // Evaluate arithmetic and combine numerator terms, but do not change
   // denominator or cancel any variable factor defining the domain.
   num=joinMembers([...np].map(([key,c])=>render(new Map([[key,c]]))));
   if(num===writeNode(f.num))return null;
  }else if(action==='fractionMinus'){
   if(!np.size||sorted(np)[0][1].n>=Z)return null;
   num=render(scale(np,q(-O)));sign=-sign;
  }else if(action==='fractionFactor'){
   const factorText=String(operand||'').trim()||commonFactorFor([np]);
   if(!factorText)return null;
   const numeratorMembers=manualMembers(f.num),parts=numeratorMembers.map((_,i)=>i);
   const reshaped=manualFactor(numeratorMembers,parts,factorText);
   if(!reshaped)return null;
   num=reshaped;
  }else return null;
  return replaceMembers(members,[j],signedFraction(num,den,sign));
 }
 function fractionScalar(member){
  const f=fractionParts(member),den=f?nodeConstant(f.den):null,np=f?polynomial(f.num):null;
  if(!den||den.d!==O||den.n<=O||!np?.size||[...np.values()].some(c=>c.d!==O))return null;
  let g=Z;for(const c of np.values())g=g===Z?abs(c.n):gcd(g,c.n);
  if(!g)return null;
  const leading=sorted(np)[0][1].n<Z?-O:O;
  return {scalar:q(BigInt(f.sign)*leading*g,den.n),den:den.n,primitive:scale(np,q(leading,g))};
 }
 function denominatorSet(node,out=new Set()){
  if(node.kind==='binary'){
   if(node.op==='/'){const d=nodeConstant(node.b);if(d?.d===O&&d.n>O)out.add(String(d.n));}
   denominatorSet(node.a,out);denominatorSet(node.b,out);
  }else if(node.kind==='unary')denominatorSet(node.a,out);
  else if(node.kind==='function')node.args.forEach(a=>denominatorSet(a,out));
  return out;
 }
 function rowDenominators(l,r){return denominatorSet(r.node,denominatorSet(l.node));}
 function scalarFraction(p,c){
  const numerator=render(scale(p,q(abs(c.n))));
  return (c.n<Z?'-':'')+fraction(numerator,String(c.d));
 }
 function diversifiedMember(members,j,operand){
  const info=fractionScalar(members[j]);if(!info)return null;
  const a=manualOperand(operand).p,f=a?pval(a):null;if(!f?.n||f.d<=O||f.d===info.den)return null;
  const rest=plus(info.scalar,neg(f));
  if(!rest.n||rest.d<=O||rest.d===f.d||rest.d===info.den)return null;
  const replacement=joinMembers([scalarFraction(info.primitive,f),scalarFraction(info.primitive,rest)]);
  return replaceMembers(members,[j],replacement);
 }
 function shiftedFraction(row,side,j,operand){
  const source=side==='left'?row.L:row.R,other=side==='left'?row.R:row.L;
  const members=manualMembers(source.node),info=members[j]?fractionScalar(members[j]):null;
  if(!info||info.primitive.size!==1||info.scalar.d<=O||!source.p||!other.p)return null;
  const delta=manualOperand(operand).p,c=delta?pval(delta):null;
  if(!c?.n||c.d<=O||c.d===info.den)return null;
  const changed=plus(info.scalar,c);
  if(!changed.n||changed.d<=O||changed.d===info.den||changed.d===c.d)return null;
  const newSource=replaceMembers(members,[j],scalarFraction(info.primitive,changed));
  const add=scalarFraction(info.primitive,c),newOther=manualAppend(other,parseSide(add).node,1);
  const l=side==='left'?newSource:newOther,r=side==='left'?newOther:newSource;
  const old= rowDenominators(row.L,row.R),next=rowDenominators(parseSide(l),parseSide(r));
  if(next.size<=old.size)return null;
  return {l,r};
 }
 function fractionOperands(info,limits){
  if(!info||info.scalar.d<=O)return [];
  const range=getLimits(limits),denoms=[2,3,4,5,6,7,8,9,10,12,15,20].filter(d=>d>=range.min&&d<=range.max&&BigInt(d)!==info.den),out=[];
  for(const d of denoms)for(let n=1;n<=Math.min(5,range.max);n++){
   if(n<range.min)continue;
   for(const sign of [info.scalar.n<Z?-1:1,info.scalar.n<Z?1:-1]){
    const a=q(BigInt(sign*n),BigInt(d));if(a.d<=O||a.d===info.den)continue;
    out.push(a);
   }
  }
  return [...new Map(out.map(a=>[scalar(a),a])).values()];
 }
 function denominatorOptions(raw,limits={},selection=null){
  try{
   const lines=String(raw).split(/[\n;]/).filter(v=>v.trim()),options=[],seen=new Set();
   function offer(choice,title,score){
    const r=manualTransform(raw,choice,limits);if(r.error||seen.has(r.calc))return false;
    seen.add(r.calc);options.push({...r,choice,title,score});return true;
   }
   function place(row,side,expr,segment){
    const members=manualMembers(expr.node);
    for(const [term,member] of members.entries()){
     if(selection&&(selection.row!==row||selection.side!==side||!selection.indices.includes(term)))continue;
     const info=fractionScalar(member);if(!info)continue;
     const operands=fractionOperands(info,limits);
     const ranked=operands.map(a=>{
      const b=plus(info.scalar,neg(a));
      const same=a.n*info.scalar.n>0n&&b.n*info.scalar.n>0n;
      return {a,score:(same?0:15)+Number(abs(a.n)+abs(b.n)+a.d+b.d)};
     }).sort((a,b)=>a.score-b.score);
     let splitCount=0,shiftCount=0;const unordered=new Set();
     for(const {a,score} of ranked){
      const b=plus(info.scalar,neg(a)),id=[scalar(a),scalar(b)].sort().join('|');if(unordered.has(id))continue;unordered.add(id);
      if(offer({row,side,segment,term,action:'fractionDiversify',operand:scalar(a)},'Rozložit zlomek na různé jmenovatele',10+score)&&++splitCount>=2)break;
     }
     if(segment===undefined){
      const shifts=operands.map(a=>{const b=plus(info.scalar,a);return {a,score:Number(abs(a.n)+abs(b.n)+a.d+b.d)+(abs(b.n)*info.scalar.d>abs(info.scalar.n)*b.d?10:0)};}).sort((a,b)=>a.score-b.score);
      for(const {a,score} of shifts)if(offer({row,side,term,action:'fractionShift',operand:scalar(a)},'Přičíst zlomek k oběma stranám a sloučit',score)&&++shiftCount>=2)break;
     }
    }
   }
   for(const [row,line] of lines.entries()){
    if(selection&&selection.row!==row)continue;
    const c=chainParts(line);
    if(c?.ops.length>1){c.exprs.forEach((e,i)=>place(row,'chain',parseSide(e),i));continue;}
    const r=splitRow(line);place(row,'left',r.L);place(row,'right',r.R);
   }
   // Show a varied handful, prioritizing algebraic changes to the whole
   // row over duplicate like terms. Every option was checked before display.
   return options.sort((a,b)=>a.score-b.score).slice(0,8).map(({score,...r})=>r);
  }catch{return [];}
 }
 function splitMember(members,j,operand,target=null){
  const p=memberPolynomial(members[j]),part=manualOperand(operand).p;
  if(!p||!part||p.size!==1||part.size!==1||[...p.keys()][0]!==[...part.keys()][0])return null;
  const rest=combine(p,part,-1);if(!rest.size||!part.size)return null;
  if(target===null)return replaceMembers(members,[j],joinMembers([render(part),render(rest)]));
  const other=memberPolynomial(members[target]);if(!other)return null;
  const common=commonFactorFor([part,other]);if(!common)return null;
  // Factor the split part and the targeted term; retain the split remainder
  // at its original position, without expanding an unselected expression.
  const local=[{node:parseSide(render(part)).node,sign:1},members[target]];
  const factored=manualFactor(local,[0,1],common);if(!factored)return null;
  const out=[];
  for(let i=0;i<members.length;i++){
   if(i===j)out.push(render(rest),factored);
   else if(i!==target)out.push(manualTermText(members[i]));
  }
  return joinMembers(out);
 }
 function manualInteractiveOperation(raw,row,typed,limits={}){
  const m=String(typed??'').trim().match(/^([+\-−:/*×·÷])\s*(.+)$/);
  if(!m)return manualError('Zadej např. +5, −3x, :2 nebo ×3.');
  const action={'+':'add','-':'subtract','−':'subtract',':':'divide','/':'divide','÷':'divide','*':'multiply','×':'multiply','·':'multiply'}[m[1]];
  return manualTransform(raw,{row,action,operand:m[2]},limits);
 }
 function interactiveOptions(raw,selection,limits={}){
  try{
   const rows=manualRows(raw),rowIndex=Number(selection.row),side=selection.side==='right'?'right':'left',row=rows[rowIndex];
   const members=manualMembers((side==='left'?row.L:row.R).node);
   const selected=[...new Set(selection.indices.map(Number))].sort((a,b)=>a-b);
   if(!selected.length||selected.some(i=>!members[i]))return {actions:[],targets:[]};
   const actions=[],targets=[],seen=new Set();
   function offer(dest,choice,title){
    const c={row:rowIndex,side,...choice},r=manualTransform(raw,c,limits);if(r.error||seen.has(dest===actions?'action:'+r.calc:'target:'+choice.target+':'+choice.indices+':'+r.calc))return false;
    seen.add(dest===actions?'action:'+r.calc:'target:'+choice.target+':'+choice.indices+':'+r.calc);dest.push({...r,choice:c,title});return true;
   }
   offer(actions,{action:'moveSelected',indices:selected},'Převést na druhou stranu');
   if(selected.length===1){
    const j=selected[0],member=members[j],f=fractionParts(member),p=memberPolynomial(member);
    offer(actions,{action:'expand',term:j},'Roznásobit závorku');
    if(f){
     offer(actions,{action:'fractionReduce',term:j},'Zkrátit zlomek');
     offer(actions,{action:'fractionSimplify',term:j},'Upravit čitatel');
     const own=nodeConstant(f.den),preferred=[];
     if(own?.n>O&&own.d===O)for(const other of members){
      const frac=fractionParts(other),d=frac?nodeConstant(frac.den):null;
      if(d?.n>O&&d.d===O){const multiple=lcm(own.n,d.n)/own.n;if(multiple>O&&multiple<=999n)preferred.push(Number(multiple));}
     }
     for(const n of [...new Set([...preferred,2,3,4,5])])offer(actions,{action:'fractionExpand',term:j,operand:String(n)},'Rozšířit × '+n);
     offer(actions,{action:'fractionFactor',term:j},'Vytknout z čitatele');
     offer(actions,{action:'fractionMinus',term:j},'Vytknout minus před zlomek');
    }
    if(p?.size===1){
     const [[k,c]]=[...p];
     const sign=c.n<Z?-O:O;
     if(c.d===O&&abs(c.n)>O)for(const a of [O,2n,abs(c.n)/2n]){
      if(a<=Z||a>=abs(c.n))continue;
      const operand=render(new Map([[k,q(sign*a)]]));
      offer(actions,{action:'split',term:j,operand},'Rozdělit člen');
     }
    }
   }else{
    offer(actions,{action:'combineSelected',indices:selected},'Sečíst / odečíst vybrané členy');
    if(!offer(actions,{action:'combineFractions',indices:selected},'Sečíst / odečíst na společný jmenovatel'))offer(actions,{action:'combineFractionsFactored',indices:selected},'Společný jmenovatel (součin ponechán)');
    const f=commonFactorFor(selected.map(i=>memberPolynomial(members[i])));
    if(f)offer(actions,{action:'factor',indices:selected,operand:f},'Vytknout '+f);
   }
   offer(actions,{action:'collect'},'Sloučit podobné členy na straně');
   for(let j=0;j<members.length;j++){
    if(selected.includes(j))continue;const options=[],indices=[...selected,j].sort((a,b)=>a-b);
    if(!offer(options,{action:'combineFractions',indices,target:j},'Sečíst / odečíst na společný jmenovatel'))offer(options,{action:'combineFractionsFactored',indices,target:j},'Společný jmenovatel (součin ponechán)');
    offer(options,{action:'combineSelected',indices,target:j},'Sečíst / odečíst členy');
    const factor=commonFactorFor(indices.map(i=>memberPolynomial(members[i])));
    if(factor)offer(options,{action:'factor',indices,target:j,operand:factor},'Vytknout '+factor);
    if(!options.length&&selected.length===1){
     for(const [i,t] of [[selected[0],j],[j,selected[0]]]){
      if(options.length)break;
      const p=memberPolynomial(members[i]),other=memberPolynomial(members[t]);
      if(p?.size===1&&other?.size){
       const [[k,c]]=[...p];if(c.d===O&&abs(c.n)>O){
        const divisors=[2n,3n,4n,5n,6n,7n,8n,9n],sign=c.n<Z?-O:O;
        for(const d of divisors)if(d<abs(c.n)){
         const operand=render(new Map([[k,q(sign*d)]]));
         if(offer(options,{action:'splitFactor',term:i,target:t,indices,operand},'Rozdělit člen a vytknout'))break;
        }
       }
      }
     }
    }
    const kind=options.some(o=>o.kind==='combineSelected'||o.kind==='combineFractions'||o.kind==='combineFractionsFactored')?'combine':options.length?'factor':null;
    if(selected.length===1)offer(options,{action:'swapTerms',term:selected[0],target:j},'Prohodit členy');
    if(options.length)targets.push({index:j,kind,options});
   }
   return {actions,targets};
  }catch{return {actions:[],targets:[]};}
 }
 function manualTransform(raw,choice={},limits={}){
  const chain=chainTransform(raw,choice,limits);if(chain)return chain;
  try{
   const rows=manualRows(raw),i=Number(choice.row??0),row=rows[i];
   if(!Number.isInteger(i)||!row)return manualError('Vyber řádek soustavy.');
   const {L,R}=row;let l=row.l,r=row.r,op=row.op,k=one,label='';
   const action=choice.action,side=choice.side==='right'?'right':'left',source=side==='left'?L:R,other=side==='left'?R:L;
   const members=manualMembers(source.node),original=members.map(t=>manualTermText(t)),sideName=side==='left'?'levé':'pravé';
   const selected=Array.isArray(choice.indices)?[...new Set(choice.indices.map(Number))].sort((a,b)=>a-b):members.map((_,j)=>j);
   const termIndex=Number(choice.term??0),term=members[termIndex];
   const setSide=text=>{if(side==='left')l=text;else r=text;};
   if(action==='add'||action==='subtract'){
    const a=manualOperand(choice.operand),seen=new Set(rows.flatMap(r=>[...r.L.seen,...r.R.seen]));
    if(!a.p||[...a.seen].some(v=>!seen.has(v)))return manualError('Zadej číslo nebo mnohočlen se stávajícími neznámými, bez proměnné ve jmenovateli.');
    if(!a.p.size)return manualError('Nulový výraz nic nezmění.');
    const sign=action==='add'?1:-1;
    l=manualAppend(L,a.node,sign);r=manualAppend(R,a.node,sign);
    label=(sign===1?'Přičíst ':'Odečíst ')+writeNode(a.node)+(sign===1?' k oběma stranám.':' od obou stran.');
   }else if(action==='multiply'||action==='divide'){
    const a=manualOperand(choice.operand),c=a.p?pval(a.p):null;
    if(!c||!c.n)return manualError('Násobit nebo dělit lze pouze nenulovým číslem.');
    k=action==='multiply'?c:divide(one,c);
    if(k.n===k.d)return manualError('Násobení nebo dělení jedničkou nic nezmění.');
    l=manualScaled(L,k);r=manualScaled(R,k);
    if(k.n<Z)op=inverseRelation(op);
    label=(action==='multiply'?'Vynásobit':'Vydělit')+' obě strany číslem '+scalar(c)+'.'+(k.n<Z&&row.op!=='='?' Otočí se znaménko nerovnosti.':'');
   }else if(action==='swapSides'){
    [l,r]=[r,l];op=inverseRelation(op);k=q(-O);label='Prohodit levou a pravou stranu.'+(row.op!=='='?' Otočí se znaménko nerovnosti.':'');
   }else if(action==='moveSelected'){
    if(!selected.length||selected.some(j=>!Number.isInteger(j)||!members[j]))return manualError('Vyber členy k převedení.');
    let changedOther=other,transferred=side==='left'?row.r:row.l;
    for(const j of selected){transferred=manualAppend(changedOther,members[j].node,-members[j].sign);changedOther=parseSide(transferred);}
    const rest=joinMembers(original.filter((_,j)=>!selected.includes(j)));
    if(side==='left'){l=rest;r=transferred;}else{r=rest;l=transferred;}label='Převést vybrané členy na druhou stranu.';
   }else if(['combineSelected','combineFractions','combineFractionsFactored'].includes(action)){
    if(selected.length<2||selected.some(j=>!members[j]))return manualError('Vyber alespoň dva členy.');
    const expr=action==='combineSelected'?combineSelected(members,selected):combineFractions(members,selected,action==='combineFractionsFactored');
    if(expr===null)return manualError('Vybrané členy nelze bezpečně sloučit.');
    setSide(expr);label=action==='combineSelected'?'Sečíst nebo odečíst vybrané členy.':action==='combineFractionsFactored'?'Společný jmenovatel; součin v čitateli ponechán v nastavených mezích.':'Sečíst nebo odečíst na společný jmenovatel.';
   }else if(action==='fractionDiversify'){
    if(!term)return manualError('Vyber zlomek.');
    const expr=diversifiedMember(members,termIndex,choice.operand);if(!expr)return manualError('Nelze bezpečně změnit jmenovatele.');
    setSide(expr);label='Rozložit zlomek na různé jmenovatele.';
   }else if(action==='fractionShift'){
    const v=shiftedFraction(row,side,termIndex,choice.operand);if(!v)return manualError('Nelze bezpečně změnit jmenovatele.');
    l=v.l;r=v.r;label='Přičíst stejný zlomek k oběma stranám a sloučit.';
   }else if(['fractionExpand','fractionReduce','fractionFactor','fractionMinus','fractionSimplify'].includes(action)){
    if(!term)return manualError('Vyber zlomek.');
    const expr=fractionChange(members,termIndex,action,choice.operand);if(expr===null)return manualError('Tuto úpravu zlomku nelze bezpečně provést.');
    setSide(expr);label=({fractionExpand:'Rozšířit zlomek.',fractionReduce:'Zkrátit zlomek.',fractionFactor:'Vytknout společný činitel z čitatele.',fractionMinus:'Vytknout minus před zlomek.',fractionSimplify:'Upravit čitatel.'})[action];
   }else if(action==='split'||action==='splitFactor'){
    if(!term||action==='splitFactor'&&(!members[Number(choice.target)]||Number(choice.target)===termIndex))return manualError('Vyber člen k rozdělení.');
    const expr=splitMember(members,termIndex,choice.operand,action==='splitFactor'?Number(choice.target):null);
    if(expr===null)return manualError('Tímto způsobem nelze člen rozdělit.');
    setSide(expr);label=action==='split'?'Rozdělit člen na dva.':'Rozdělit člen a vytknout s druhým členem.';
   }else if(action==='move'){
    if(!Number.isInteger(termIndex)||!term)return manualError('Vyber člen k převedení.');
    const t=original[termIndex];
    if(isZero(t))return manualError('Nulový člen není co převádět.');
    const rest=joinMembers(original.filter((_,j)=>j!==termIndex));
    const transferred=manualAppend(other,term.node,-term.sign);
    if(side==='left'){l=rest;r=transferred;}else{r=rest;l=transferred;}
    label='Převést člen '+t+' z '+sideName+' strany na druhou.';
   }else if(action==='swapTerms'){
    const target=Number(choice.target);
    if(!term||!Number.isInteger(termIndex)||!Number.isInteger(target)||!members[target]||target===termIndex)return manualError('Vyber dva různé členy stejné strany.');
    [original[termIndex],original[target]]=[original[target],original[termIndex]];
    setSide(joinMembers(original));label='Prohodit členy '+(termIndex+1)+' a '+(target+1)+' na '+sideName+' straně.';
   }else if(action==='factor'){
    if(!selected.length||selected.some(j=>!Number.isInteger(j)||!members[j]))return manualError('Vyber členy pro vytknutí.');
    const f=manualFactor(members,selected,choice.operand);
    if(!f)return manualError('Vybrané členy nemají takového společného činitele, případně je nelze bezpečně rozložit.');
    setSide(f);label='Vytknout či rozložit vybrané členy na '+sideName+' straně.';
   }else if(action==='expand'){
    if(!term||!Number.isInteger(termIndex))return manualError('Vyber člen se závorkou.');
    const p=polynomial(term.node);if(!p||!expandable(term.node)&&!(term.node.grouped&&isSum(term.node)))return manualError('Vyber bezpečně roznásobitelnou závorku nebo mocninu.');
    const expression=render(scale(p,q(BigInt(term.sign))));
    setSide(joinMembers(original.map((t,j)=>j===termIndex?expression:t)));label='Roznásobit vybraný člen na '+sideName+' straně.';
   }else if(action==='collect'){
    setSide(manualCollect(members));label='Sečíst podobné členy na '+sideName+' straně.';
   }else return manualError('Vyber úpravu.');
   // Denominators of 1 or -1 are never emitted. Preserve each unselected
   // row, and compare the chosen polynomial residual exactly when possible.
   const clean=s=>writeNode(cleanDenominators(parseSide(s).node));
   if(!naturalDenominatorRow(splitRow(l+op+r))){
    l=clean(l);r=clean(r);
   }
   const changed=l+op+r;
   if(changed===row.raw)return manualError('Tato úprava nic nezmění.');
   if(changed.length>1500)return manualError('Výsledný zápis je příliš dlouhý.');
   const after=splitRow(changed);
   const visual=s=>manualMembers(s.node).map(manualTermText).join('|');
   if(after.op===row.op&&visual(after.L)===visual(row.L)&&visual(after.R)===visual(row.R))return manualError('Tato úprava nic nezmění.');
   if(row.L.p&&row.R.p&&!equalResidual(row,after,k))return manualError('Úprava neprošla kontrolou ekvivalence.');
   if(after.op!==(k.n<Z?inverseRelation(row.op):row.op))return manualError('Nesouhlasí znaménko nerovnosti.');
   if(!naturalDenominatorRow(after))return manualError('Výsledný zlomek má nepřípustný jmenovatel.');
   if(mirroredWrapper(after)&&!mirroredWrapper(row))return manualError('Úprava by vytvořila zbytečně stejné závorky nebo zlomky na obou stranách.');
   const calc=rows.map((p,j)=>j===i?changed:p.raw).join('\n');
   if(calc.length>3000)return manualError('Výsledný zápis je příliš dlouhý.');
   if(!respectsLimits(calc,limits))return manualError('Výsledek překračuje nastavený rozsah koeficientů.');
   if(!hasNaturalDenominators(calc))return manualError('Některý řádek obsahuje nepřípustný jmenovatel.');
   return {calc,label,kind:action,scale:Number(k.n)/Number(k.d),row:i};
  }catch{return manualError('Zápis nelze bezpečně upravit. Zkontroluj výraz a závorky.');}
 }
 function manualSuggestions(raw,rowIndex=0,limits={}){
  const all=manualInspect(raw),row=all?.[rowIndex];if(!row)return [];
  const out=[],seen=new Set();
  const offer=choice=>{
   const c={row:rowIndex,...choice},next=manualTransform(raw,c,limits);
   const id=choice.action+':'+next.calc;
   if(next.error||seen.has(id))return false;
   seen.add(id);out.push({...next,choice:c});return true;
  };
  // Find suggestions just within the selected row. Each candidate is passed
  // through the same safety and coefficient checks as a custom operation.
  for(const side of ['left','right']){
   const terms=row[side];if(terms.length>24)continue;
   for(let j=0;j<terms.length;j++)offer({action:'move',side,term:j});
   for(let j=0;j<terms.length;j++)offer({action:'expand',side,term:j});
   offer({action:'factor',side,indices:terms.map((_,j)=>j)});
   for(let j=0;j+1<terms.length;j++)offer({action:'factor',side,indices:[j,j+1]});
   offer({action:'collect',side});
   if(terms.length>1)offer({action:'swapTerms',side,term:0,target:1});
  }
  const range=getLimits(limits),numbers=[...new Set([2,3,4,5,-1,-2,Math.max(1,range.min),Math.max(2,range.min)])].filter(n=>Math.abs(n)>=range.min&&Math.abs(n)<=range.max);
  for(const action of ['add','subtract'])for(const operand of [...row.left,...row.right].slice(0,12))offer({action,operand});
  for(const action of ['multiply','divide','add','subtract'])for(const n of numbers)offer({action,operand:String(n)});
  try{const parsed=manualRows(raw)[rowIndex];
   if(parsed.L.p&&parsed.R.p){
    let denominator=one.n,common=Z;
    for(const c of [...parsed.L.p.values(),...parsed.R.p.values()]){
     denominator=lcm(denominator,c.d);if(c.d===O)common=common===Z?abs(c.n):gcd(common,c.n);else common=O;
    }
    if(denominator>O)offer({action:'multiply',operand:String(denominator)});
    if(common>O)offer({action:'divide',operand:String(common)});
   }
  }catch{}
  offer({action:'swapSides'});
  // Spread the first row of suggestions across operation families; show
  // more when the teacher selects a specific operation in the editor.
  return out;
 }
 // Exact linear inequalities, including those whose quadratic terms cancel.
 // A null endpoint denotes infinity; a null interval denotes the empty set.
 function quadraticInequalityInfo(raw){
  try{
   const row=splitRow(raw);if(row.op==='='||!row.L.p||!row.R.p||[...row.L.seen,...row.R.seen].some(v=>v!=='x'))return null;
   const p=combine(row.L.p,row.R.p,-1),A=p.get('2,0,0'),B=p.get('1,0,0')||zero,C=p.get(constantKey)||zero;
   if(!A?.n||[...p.keys()].some(k=>!['2,0,0','1,0,0',constantKey].includes(k)))return null;
   const D=plus(times(B,B),neg(times(q(4n),times(A,C))));
   const sign=A.n<Z?-1:1,op=sign<0?inverseRelation(row.op):row.op,pos=op.startsWith('>'),closed=op.length===2;
   const rational=v=>({p:Number(v.n),q:Number(v.d)}),full={a:null,b:null,lc:false,rc:false};
   let roots=[],intervals=[];
   if(D.n<Z){if(pos)intervals=[full];}
   else {
    const n=BigInt(Math.floor(Math.sqrt(Number(D.n)))),d=BigInt(Math.floor(Math.sqrt(Number(D.d))));if(n*n!==D.n||d*d!==D.d)return null;
    const sqrt=q(n,d),den=times(q(2n),A),rr=[divide(plus(neg(B),neg(sqrt)),den),divide(plus(neg(B),sqrt),den)].sort((a,b)=>Number(a.n*b.d-b.n*a.d));
    roots=rr.filter((v,i)=>!i||!sameQ(rr[0],v)).map(rational);
    const [a,b]=roots;
    if(!b){if(pos)intervals=closed?[full]:[{a:null,b:a,lc:false,rc:false},{a,b:null,lc:false,rc:false}];else if(closed)intervals=[{a,b:a,lc:true,rc:true}];}
    else if(pos)intervals=[{a:null,b:a,lc:false,rc:closed},{a:b,b:null,lc:closed,rc:false}];
    else intervals=[{a,b,lc:closed,rc:closed}];
   }
   return {roots,intervals,sign,op:row.op};
  }catch{return null;}
 }
 function generateQuadraticInequality(raw,targets,limits,rng=Math.random){
  try{
   const source=quadraticInequalityInfo(raw),row=splitRow(raw);if(!source)return null;
   const rr=source.roots.map((r,i)=>{
    const text=String(targets[i]??'').trim();
    if(!text)return q(BigInt(r.p),BigInt(r.q));
    const a=manualOperand(text);if(!a.p||!pval(a.p))throw Error('target');return pval(a.p);
   }).sort((a,b)=>Number(a.n*b.d-b.n*a.d));
   if(rr.length===2&&sameQ(rr[0],rr[1]))return null;
   const factorText=r=>wrap(render(new Map([['1,0,0',q(r.d)],[constantKey,q(-r.n)]])));
   for(let j=0;j<90;j++){
    const k=q(BigInt(source.sign*(1+Math.floor(rng()*6)))),a=rr[0],b=rr[1]??a;
    let p,left,right='0';
    if(a){
     p=new Map([['2,0,0',times(k,q(a.d*b.d))],['1,0,0',times(k,q(-(a.n*b.d+b.n*a.d)))],[constantKey,times(k,q(a.n*b.n))]]);
     if(/\)\s*\*?\s*\(/.test(row.l)&&!row.l.includes('/'))left=(k.n===O?'':String(k.n)+'*')+factorText(a)+'*'+factorText(b);
     else if(/\)\^2/.test(row.l)&&rr.length===1)left=(k.n===O?'':String(k.n)+'*')+factorText(a)+'^2';
    }else{
     const v=BigInt(1+Math.floor(rng()*8)),c=BigInt(Math.floor(rng()*9)-4);
     p=new Map([['2,0,0',k],['1,0,0',times(k,q(2n*c))],[constantKey,times(k,q(c*c+v))]]);
    }
    if(!left){
     if(raw.includes('/')){
      const den=BigInt(2+Math.floor(rng()*4)),x=new Map([...p].filter(([key])=>key===constantKey)),y=new Map([...p].filter(([key])=>key!==constantKey));
      left=fraction(render(y),String(den));right=render(scale(x,q(-O,den)));
     }else if(row.r!=='0'){
      const extra=new Map([['2,0,0',q(BigInt(1+Math.floor(rng()*4)))],[constantKey,q(BigInt(Math.floor(rng()*9)-4))]]);
      left=render(combine(p,extra));right=render(extra);
     }else left=render(p);
    }
    const calc=left+row.op+right;
    if(calc===raw||!respectsLimits(calc,limits)||!hasNaturalDenominators(calc))continue;
    const info=quadraticInequalityInfo(calc);
    if(info&&info.sign===source.sign&&info.roots.length===rr.length&&info.roots.every((r,i)=>sameQ(q(BigInt(r.p),BigInt(r.q)),rr[i])))return calc;
   }return null;
  }catch{return null;}
 }
 function eliminateQuadraticRows(eqs){
  try{
   const rows=eqs.map(splitRow),ps=rows.map(r=>r.L.p&&r.R.p?combine(r.L.p,r.R.p,-1):null);
   if(ps.some(p=>!p))return null;
   const degree=k=>exps(k).reduce((a,b)=>a+b,0),key=[...ps[0].keys()].find(k=>degree(k)===2&&ps[1].has(k));
   if(!key)return null;
   const p=combine(scale(ps[0],ps[1].get(key)),scale(ps[1],ps[0].get(key)),-1);
   if(!p.size||[...p.keys()].some(k=>degree(k)>1)||![...p.keys()].some(k=>degree(k)===1))return null;
   return render(p)+'=0';
  }catch{return null;}
 }
 function linearInequalityInfo(raw){
  try{
   const lines=comparisonLines(raw);if(!lines.length)return null;
   let interval={a:null,b:null,lc:false,rc:false};
   const rows=[];
   const rational=c=>({p:Number(c.n),q:Number(c.d)});
   const cmp=(a,b)=>{const n=BigInt(a.p)*BigInt(b.q)-BigInt(b.p)*BigInt(a.q);return n<Z?-1:n>Z?1:0;};
   for(const line of lines){
    const row=splitRow(line);
    if(row.op==='='||!row.L.p||!row.R.p||[...row.L.seen,...row.R.seen].some(v=>v!=='x'))return null;
    const r=combine(row.L.p,row.R.p,-1),mult=r.get('1,0,0')||zero,c=r.get(constantKey)||zero;
    if([...r.keys()].some(k=>k!==constantKey&&k!=='1,0,0'))return null;
    if(!mult.n){
     const truth=row.op==='<'?c.n<Z:row.op==='>'?c.n>Z:row.op==='<='?c.n<=Z:c.n>=Z;
     rows.push({boundary:null,slope:0,truth});
     if(!truth)interval=null;
     continue;
    }
    const boundary=rational(divide(neg(c),mult)),dir=mult.n>0n?row.op:({'<':'>','>':'<','<=':'>=','>=':'<='})[row.op],closed=dir.length===2;
    rows.push({boundary,slope:mult.n>0n?1:-1,dir,closed});
    if(!interval)continue;
    if(dir.startsWith('>')){
     const order=interval.a?cmp(boundary,interval.a):1;
     if(order>0){interval.a=boundary;interval.lc=closed;}else if(order===0)interval.lc=interval.lc&&closed;
    }else{
     const order=interval.b?cmp(boundary,interval.b):-1;
     if(order<0){interval.b=boundary;interval.rc=closed;}else if(order===0)interval.rc=interval.rc&&closed;
    }
    if(interval.a&&interval.b){const order=cmp(interval.a,interval.b);if(order>0||order===0&&!(interval.lc&&interval.rc))interval=null;}
   }
   return {rows,interval};
  }catch{return null;}
 }
 return {denominatorOptions,quadraticInequalityInfo,generateQuadraticInequality,eliminateQuadraticRows,chainParts,comparisonLines,generateChain,transform,respectsLimits,hasNaturalDenominators,latexExpression,linearInequalityInfo,manualInspect,manualTransform,manualSuggestions,interactiveOptions,manualInteractiveOperation};
});
