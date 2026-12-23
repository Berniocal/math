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
 function parseSide(raw){
  if(!raw||raw.length>1500)throw Error('length');let rest=raw,tokens=[];
  const names=new Set(['x','y','z','pi','e','sqrt','abs','ln','log','logbase','exp','sin','cos','tan','cot']);
  while(rest){if(/^\s/.test(rest)){rest=rest.slice(1);continue;}
   let m=rest.match(/^(?:\d+(?:\.\d*)?|\.\d+)/);if(m){if(m[0].length>14)throw Error('number');tokens.push({kind:'number',v:m[0]});rest=rest.slice(m[0].length);}
   else if((m=rest.match(/^[A-Za-z]+/))){if(!names.has(m[0]))throw Error('variable');tokens.push({kind:'name',v:m[0]});rest=rest.slice(m[0].length);}
   else if('+-*/^(),'.includes(rest[0])){tokens.push({kind:rest[0]});rest=rest.slice(1);}
   else throw Error('syntax');
   if(tokens.length>450)throw Error('complex');
  }
  let i=0,depth=0,seen=new Set();const look=()=>tokens[i]?.kind;const eat=k=>{if(look()!==k)throw Error('syntax');return tokens[i++];};
  function atom(){if(++depth>50)throw Error('depth');let a;
   if(look()==='number')a=eat('number');
   else if(look()==='('){eat('(');a=sum();eat(')');}
   else if(look()==='name'){const v=eat('name').v;if(['x','y','z','pi','e'].includes(v)){if(vars.includes(v))seen.add(v);a={kind:'variable',v};}
    else{eat('(');const args=[sum()];if(look()===','){eat(',');args.push(sum());}eat(')');if(args.length!==(v==='logbase'?2:1))throw Error('arity');a={kind:'function',v,args};}}
   else throw Error('syntax');depth--;return a;
  }
  function power(){let a=atom();if(look()==='^'){eat('^');a={kind:'binary',op:'^',a,b:unary()};}return a;}
  function unary(){if(look()==='+'||look()==='-'){if(++depth>50)throw Error('depth');const op=tokens[i++].kind,a=unary();depth--;return {kind:'unary',op,a};}return power();}
  function term(){let a=unary();while(look()==='*'||look()==='/'||look()==='number'||look()==='name'||look()==='('){const op=look()==='*'||look()==='/'?tokens[i++].kind:'*';a={kind:'binary',op,a,b:unary()};}return a;}
  function sum(){let a=term();while(look()==='+'||look()==='-'){const op=tokens[i++].kind;a={kind:'binary',op,a,b:term()};}return a;}
  const node=sum();if(i!==tokens.length)throw Error('syntax');let p=null;try{p=polynomial(node);}catch{}return {node,p,seen};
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
  // Harder always introduces real structure, retaining every original term.
  const harderV=available.length?available[chooseIndex(rng,available.length)]:null;
  const extra=harderV?`${n}*(${harderV}+${k})`:`${n}*(${k}+1)`;
  const suffix=(s,tail)=>isZero(s)?tail:s+'+'+tail;
  add(suffix(l,extra),suffix(r,extra),'Přičteme stejný výraz se závorkou k oběma stranám.','add',1,'harder');
  add(isZero(l)?l:k+'*'+wrap(l),isZero(r)?r:k+'*'+wrap(r),`Vynásobíme obě strany číslem ${k}, závorky neroznásobujeme.`,'multiply',k,'harder');
  add(isZero(l)?l:fraction(l,k),isZero(r)?r:fraction(r,k),`Vydělíme obě strany číslem ${k}.`,'divide',1/k,'harder');
  return out;
 }
 function transform(raw,mode='same',rng=Math.random){
  if(typeof mode==='function'){rng=mode;mode='same';}
  try{raw=String(raw??'').trim();if(!raw||raw.length>3000||typeof rng!=='function'||!['simpler','same','harder'].includes(mode))return null;
   const rows=raw.split(/[\n;]/).filter(s=>s.trim());if(!rows.length||rows.length>3)return null;
   const parsed=rows.map(splitRow);const options=parsed.map((row,i)=>{
    const all=variants(row,rng),select=mode==='simpler'?all.filter(v=>v.force==='simpler'&&v.delta<-.35||v.force==='factorZero'):
      mode==='harder'?all.filter(v=>v.delta>1.5&&v.force==='harder'):
      all.filter(v=>!v.force&&Math.abs(v.delta)<=2.5);
    // 'Same' should not fall back to a stricter or more difficult operation.
    if(mode==='same'&&!select.length&&row.l!==row.r){const inverse={'<':'>','>':'<','<=':'>=','>=':'<='}[row.op]||'=';select.push({calc:row.r+inverse+row.l,label:'Prohodíme obě strany.',kind:'swap',scale:-1,delta:0,force:null});}
    return {i,variants:select};
   }).filter(a=>a.variants.length);
   if(!options.length)return null;const o=options[chooseIndex(rng,options.length)],sel=o.variants[chooseIndex(rng,o.variants.length)];const updated=parsed.map((p,i)=>i===o.i?sel.calc:p.raw).join('\n');
   if(updated.length>3000)return null;return {...sel,calc:updated,row:o.i,label:rows.length===1?sel.label:`${o.i+1}. rovnice: ${sel.label}`};
  }catch{return null;}
 }
 return {transform};
});
