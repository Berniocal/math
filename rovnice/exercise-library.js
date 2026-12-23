/* Parametrická knihovna školních rovnic. Příklady jsou vytvořené od přesných
   požadovaných kořenů, nikoli odhadnuté z náhodné rovnice. */
((host,factory)=>{const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else host.EquationExerciseLibrary=api;})(globalThis,()=>{
 'use strict';
 const chapters=[['linear','Lineární rovnice'],['linearSystems','Soustavy lineárních rovnic'],['inequalities','Lineární nerovnice'],['inequalitySystems','Soustavy lineárních nerovnic'],['quadratic','Kvadratické rovnice'],['quadraticInequalities','Kvadratické nerovnice'],['mixedSystems','Soustavy s kvadratickými rovnicemi']];
 const gcd=(a,b)=>{a=Math.abs(a);b=Math.abs(b);while(b){[a,b]=[b,a%b]}return a||1;};
 const rat=(p,q=1)=>{if(!Number.isSafeInteger(p)||!Number.isSafeInteger(q)||q===0)throw Error('Zadej platný zlomek.');if(q<0){p=-p;q=-q;}const g=gcd(p,q);return {p:p/g,q:q/g};};
 const parse=(input)=>{
  const t=String(input??'').trim().replace(/[−–]/g,'-').replace(',','.');let r;
  const f=t.match(/^([+-]?\d+)\s*\/\s*([+-]?\d+)$/);
  if(f)r=rat(Number(f[1]),Number(f[2]));
  else if(/^[+-]?(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/.test(t)){const n=t.includes('.')?10**t.split('.')[1].length:1;r=rat(Math.round(Number(t)*n),n);}
  else throw Error('Zadej celé číslo nebo zlomek, například −3 nebo 3/2.');
  if(r.q>12||Math.abs(r.p)>72||Math.abs(r.p/r.q)>12)throw Error('Pro školní příklady použij hodnoty od −12 do 12 a jmenovatel nejvýše 12.');
  return r;
 };
 const num=r=>r.q===1?String(r.p):frac(r.p,r.q);
 const texRat=r=>r.q===1?String(r.p):(r.p<0?'-':'')+'\\frac{'+Math.abs(r.p)+'}{'+r.q+'}';
 const value=r=>r.p/r.q;
 const frac=(a,b)=>'(('+a+')/('+b+'))';
 const rawRat=(a,b)=>num(rat(a,b));
 const texInt=(a,b)=>texRat(rat(a,b));
 const terms=(arr)=>{let s='';for(const [a,v] of arr){if(!a)continue;const abs=Math.abs(a);const item=v?(abs===1?'':String(abs)+'*')+v:String(abs);s+=(s?(a<0?'-':'+'):(a<0?'-':''))+item;}return s||'0';};
 const lin=(a,b,v='x')=>terms([[a,v],[b,'']]);
 const quad=(a,b,c,v='x')=>terms([[a,v+'^2'],[b,v],[c,'']]);
 const xy=(a,b,c=0)=>terms([[a,'x'],[b,'y'],[c,'']]);
 const xyz=(a,b,c,d=0)=>terms([[a,'x'],[b,'y'],[c,'z'],[d,'']]);
 const plus=n=>n<0?String(n):'+'+n;
 const plusLin=n=>n===0?'':(n>0?'+':'')+lin(n,0);
 const mul=(a,b)=>a===1?b:a+'*'+b;
 const product=(a,b,v='x')=>'('+lin(a.q,-a.p,v)+')*('+lin(b.q,-b.p,v)+')';
 const eq=(l,r)=>l+'='+r;
 const s=(text,calc)=>({text,calc});const t=(text,tex)=>({text,tex});
 const system=(...lines)=>lines.join('\n');
 const choose=(rng,a,b)=>a+Math.floor(rng()*(b-a+1));
 const small=rng=>choose(rng,2,6);
 const signed=rng=>choose(rng,1,2)===1?-choose(rng,1,5):choose(rng,1,5);
 const fullRoots=(a,b)=>{if(!a.p||!b.p||a.p*b.q+b.p*a.q===0)throw Error('U úplné kvadratické rovnice zvol oba nenulové kořeny, jejichž součet není nula. Pro tyto případy jsou samostatné neúplné rovnice.');};
 const zero=rat(0);
 function rootsSorted(a){return [...new Map(a.map(r=>[r.p+'/'+r.q,r])).values()].sort((x,y)=>value(x)-value(y));}
 function result(calc,steps,solutions){return {calc,steps,solutions};}
 function lres(calc,steps,r){return result(calc,steps,[[r]]);}
 function qres(calc,steps,roots){return result(calc,steps,rootsSorted(roots).map(r=>[r]));}
 function sysres(calc,steps,rows){return result(calc,steps,rows);}
 function combineLinear(A,C,r,v='x'){
  return [s('Členy s neznámou převedeme na jednu stranu a čísla na druhou.',eq(terms([[A,v]]),C)),
   s('Vydělíme koeficientem u neznámé.',eq(v,rawRat(C,A)))];
 }
 const coefs=(r,u,k=1)=>[k*r.q*u.q,-k*(r.p*u.q+u.p*r.q),k*r.p*u.p];
 function quadraticSteps(A,B,C,r,u,v='x',factorK=1){
  const D=B*B-4*A*C;const sq=Math.round(Math.sqrt(D));if(D<0||sq*sq!==D)throw Error('Neplatná konstrukce diskriminantu.');
  return [s('Upravíme rovnici na základní tvar.',eq(quad(A,B,C,v),0)),
   t('Spočítáme diskriminant.','D=b^2-4ac=('+B+')^2-4\\cdot('+A+')\\cdot('+C+')='+D),
   t('Dosadíme do vzorce pro kořeny.',v+'_{1,2}=\\frac{-b\\pm\\sqrt{D}}{2a}=\\frac{'+(-B)+'\\pm'+sq+'}{'+(2*A)+'}'),
   t('Určíme oba kořeny.',v+'_1='+texRat(r)+',\\quad '+v+'_2='+texRat(u))];
 }
 const families=[];function add(id,chapter,group,title,labels,defaults,build,opts={}){families.push({id,chapter,group,title,labels,defaults,build,...opts});}
 add('lin-add','linear','1 · Základy','Jednokroková rovnice – sčítání a odčítání',['x'],['4'],([r],rng)=>{
  const b=signed(rng),c=rat(r.p+b*r.q,r.q);const calc=eq(lin(1,b),num(c));
  return lres(calc,[s('Odečteme konstantu od obou stran.',eq('x',num(r)))],r);
 });
 add('lin-mul','linear','1 · Základy','Jednokroková rovnice – násobení a dělení',['x'],['3'],([r],rng)=>{
  const a=r.q*small(rng),c=a*r.p/r.q;return lres(eq(lin(a,0),c),[s('Vydělíme obě strany stejným nenulovým číslem.',eq('x',rawRat(c,a)))],r);
 });
 add('lin-basic','linear','1 · Základy','Dvoukroková rovnice',['x'],['-2'],([r],rng)=>{
  const a=r.q*small(rng),b=signed(rng),c=a*r.p/r.q+b;return lres(eq(lin(a,b),c),[s('Převedeme konstantu na druhou stranu.',eq(lin(a,0),c-b)),s('Vydělíme koeficientem.',eq('x',num(r)))],r);
 });
 add('lin-signs','linear','2 · Znaménka a členy na obou stranách','Záporný koeficient a více členů',['x'],['-3'],([r],rng)=>{
  const a=-r.q*small(rng),b=signed(rng),c=signed(rng),d=a*r.p/r.q+b+c;return lres(eq(terms([[b,''],[a,'x'],[c,'']]),d),[s('Sečteme číselné členy.',eq(lin(a,b+c),d)),...combineLinear(a,d-b-c,r)],r);
 });
 add('lin-both','linear','2 · Znaménka a členy na obou stranách','Neznámá na obou stranách',['x'],['5'],([r],rng)=>{
  const A=r.q*small(rng),c=small(rng),a=A+c,b=signed(rng),d=A*r.p/r.q+b;return lres(eq(lin(a,b),lin(c,d)),combineLinear(A,d-b,r),r);
 });
 add('lin-many-terms','linear','2 · Znaménka a členy na obou stranách','Více členů s neznámou i čísly na obou stranách',['x'],['-4'],([r],rng)=>{
  const a=small(rng),b=signed(rng),c=small(rng),d=small(rng),e=signed(rng),f=signed(rng),g=signed(rng),A=r.q*small(rng),h=a+c+d+A,K=A*r.p/r.q+b+e-f-g;
  const left=terms([[h,'x'],[b,''],[-c,'x'],[e,'']]),right=terms([[a,'x'],[f,''],[d,'x'],[g+K,'']]);
  return lres(eq(left,right),[s('Sečteme podobné členy na obou stranách.',eq(lin(h-c,b+e),lin(a+d,f+g+K))),...combineLinear(A,K+f+g-b-e,r)],r);
 });
 add('lin-bracket','linear','3 · Závorky','Roznásobení závorky',['x'],['-2'],([r],rng)=>{
  const a=r.q*small(rng),b=signed(rng),c=signed(rng),d=a*r.p/r.q+a*b+c;
  return lres(eq(a+'*('+lin(1,b)+')'+terms([[c,'']]).replace(/^([0-9])/,'+$1'),d),[s('Roznásobíme závorku a sečteme čísla.',eq(lin(a,a*b+c),d)),...combineLinear(a,d-a*b-c,r)],r);
 });
 add('lin-brackets-both','linear','3 · Závorky','Závorky na obou stranách',['x'],['3'],([r],rng)=>{
  const A=r.q*small(rng),c=small(rng),a=A+c,b=signed(rng),d=signed(rng),e=A*r.p/r.q+a*b-c*d;
  return lres(eq(a+'*('+lin(1,b)+')',c+'*('+lin(1,d)+')'+(e<0?e:'+'+e)),[s('Roznásobíme závorky.',eq(lin(a,a*b),lin(c,c*d+e))),...combineLinear(A,c*d+e-a*b,r)],r);
 });
 add('lin-minus-bracket','linear','3 · Závorky','Minus před závorkou',['x'],['2'],([r],rng)=>{
  const A=r.q*(small(rng)+3),a=2,b=signed(rng),c=A-a,p=signed(rng),d=-A*r.p/r.q+p-b;
  return lres(eq(p+'-('+lin(a,b)+')',lin(c,d)),[s('Změníme znaménka všech členů v odčítané závorce.',eq(lin(-a,p-b),lin(c,d))),...combineLinear(-A,d-p+b,r)],r);
 });
 add('lin-nested-brackets','linear','3 · Závorky','Vnořené závorky se záporným znaménkem',['x'],['3/2'],([r],rng)=>{
  const a=small(rng),c=small(rng),k=choose(rng,2,4),b=c+r.q*k,e=signed(rng),f=signed(rng),h=choose(rng,1,3),d=r.q*h,A=r.q*(a*k-h),g=A*r.p/r.q-a*e+f;
  const calc=eq(a+'*('+lin(b,0)+'-('+lin(c,e)+'))'+plus(f),lin(d,g));
  return lres(calc,[s('Zrušíme vnitřní závorku a upravíme znaménka.',eq(a+'*('+lin(b-c,-e)+')'+plus(f),lin(d,g))),s('Roznásobíme vnější závorku.',eq(lin(a*(b-c),-a*e+f),lin(d,g))),...combineLinear(A,g+a*e-f,r)],r);
 });
 add('lin-fraction-bracket','linear','4 · Zlomky a složitější úpravy','Jeden zlomek a jedna závorka na opačných stranách',['x'],['3/2'],([r],rng)=>{
  const d=choose(rng,2,5),c=small(rng),k=choose(rng,1,4),e=signed(rng),j=signed(rng),a=d*c+r.q*k,b=d*j-k*r.p,f=j-c*e;
  const calc=eq(frac(lin(a,b),d),c+'*('+lin(1,e)+')'+plus(f));
  return lres(calc,[s('Vynásobíme celou rovnici číslem '+d+'.',eq(lin(a,b),(d*c)+'*('+lin(1,e)+')'+plus(d*f))),s('Roznásobíme závorku.',eq(lin(a,b),lin(d*c,d*c*e+d*f))),...combineLinear(r.q*k,d*c*e+d*f-b,r)],r);
 });
 add('lin-frac-plus-bracket','linear','4 · Zlomky a složitější úpravy','Jeden zlomek a jedna závorka na stejné straně',['x'],['-2'],([r],rng)=>{
  const d=choose(rng,2,5),m=choose(rng,1,4),k=choose(rng,1,4),a=r.q*m,c=r.q*k,b=signed(rng),j=signed(rng),e=d*j-k*r.p,N=m*r.p+a*b+j,A=d*a+c;
  const calc=eq(mul(a,'('+lin(1,b)+')')+'+'+frac(lin(c,e),d),N);
  return lres(calc,[s('Vynásobíme rovnici jmenovatelem '+d+'.',eq((d*a)+'*('+lin(1,b)+')+('+lin(c,e)+')',d*N)),s('Roznásobíme závorku a sečteme stejné členy.',eq(lin(A,d*a*b+e),d*N)),...combineLinear(A,d*N-d*a*b-e,r)],r);
 });
 add('lin-fractions','linear','4 · Zlomky a složitější úpravy','Zlomky s různými jmenovateli',['x'],['3/2'],([r],rng)=>{
  const d=choose(rng,2,4),f=d+1,a=r.q*small(rng),c=r.q*choose(rng,1,3),b=signed(rng),e=signed(rng),A=f*a+d*c,N=A*r.p/r.q+f*b+d*e;
  return lres(eq(frac(lin(a,b),d)+'+'+frac(lin(c,e),f),frac(N,d*f)),[s('Vynásobíme celou rovnici společným jmenovatelem '+d*f+'.',eq(f+'*('+lin(a,b)+')+'+d+'*('+lin(c,e)+')',N)),s('Roznásobíme a sečteme podobné členy.',eq(lin(A,f*b+d*e),N)),...combineLinear(A,N-f*b-d*e,r)],r);
 });
 add('lin-fraction-minus','linear','4 · Zlomky a složitější úpravy','Odčítání lomených výrazů',['x'],['-3/2'],([r],rng)=>{
  const d=choose(rng,2,4),f=d+1,a=r.q*choose(rng,3,5),c=r.q,b=signed(rng),e=signed(rng),A=f*a-d*c,N=A*r.p/r.q+f*b-d*e;
  return lres(eq(frac(lin(a,b),d)+'-'+frac(lin(c,e),f),frac(N,d*f)),[s('Vynásobíme společným jmenovatelem '+d*f+'.',eq(f+'*('+lin(a,b)+')-'+d+'*('+lin(c,e)+')',N)),s('Roznásobíme, včetně záporného znaménka.',eq(lin(A,f*b-d*e),N)),...combineLinear(A,N-f*b+d*e,r)],r);
 });
 add('lin-frac-brackets-both','linear','4 · Zlomky a složitější úpravy','Závorka a odčítaný zlomek proti jinému zlomku',['x'],['-3'],([r],rng)=>{
  const d=choose(rng,2,4),h=d+1,m=choose(rng,3,5),k=choose(rng,1,3),n=choose(rng,1,3),a=r.q*m,c=r.q*k,f=r.q*n,b=signed(rng),j=signed(rng),e=d*j-k*r.p,g=h*(m*r.p+a*b-j)-n*r.p;
  const A=d*h*a-h*c-d*f,N=d*g-d*h*a*b+h*e;
  const calc=eq(a+'*('+lin(1,b)+')-'+frac(lin(c,e),d),frac(lin(f,g),h));
  return lres(calc,[s('Vynásobíme rovnici společným jmenovatelem '+d*h+'.',eq((d*h*a)+'*('+lin(1,b)+')-'+h+'*('+lin(c,e)+')',d+'*('+lin(f,g)+')')),s('Roznásobíme všechny závorky a zachováme minus před odčítaným výrazem.',eq(lin(d*h*a-h*c,d*h*a*b-h*e),lin(d*f,d*g))),...combineLinear(A,N,r)],r);
 });
 add('lin-squares','linear','4 · Zlomky a složitější úpravy','Dvě druhé mocniny, kvadratické členy se odečtou',['x'],['-2'],([r],rng)=>{
  const c=signed(rng),b=c+r.q*choose(rng,1,3),A=2*(b-c),C=b*b-c*c,N=A*r.p/r.q+C;
  return lres(eq('('+lin(1,b)+')^2-('+lin(1,c)+')^2',N),[s('Umocníme obě závorky.',eq('('+quad(1,2*b,b*b)+')-('+quad(1,2*c,c*c)+')',N)),s('Kvadratické členy se navzájem odečtou.',eq(lin(A,C),N)),...combineLinear(A,N-C,r)],r);
 });
 add('lin-cancel-products','linear','4 · Zlomky a složitější úpravy','Rozdíl dvou součinů – kvadratické členy se odečtou',['x'],['-2'],([r],rng)=>{
  const b=signed(rng),c=signed(rng),d=signed(rng),A=r.q*choose(rng,1,4),a=c+d-b+A,C=a*b-c*d,N=A*r.p/r.q+C;
  const calc=eq('('+lin(1,a)+')*('+lin(1,b)+')-('+lin(1,c)+')*('+lin(1,d)+')',N);
  return lres(calc,[s('Roznásobíme oba součiny a druhý celý odečteme.',eq('('+quad(1,a+b,a*b)+')-('+quad(1,c+d,c*d)+')',N)),s('Členy x² se odečtou a zůstane lineární rovnice.',eq(lin(A,C),N)),...combineLinear(A,N-C,r)],r);
 });
 add('quad-product','quadratic','1 · Součinový tvar','Dvě závorky – součin rovný nule',['x₁','x₂'],['-2','3'],([r,u],rng)=>{
  const k=choose(rng,1,4),p=product(r,u);return qres(eq((k===1?'':k+'*')+p,0),[s('Nenulový číselný koeficient můžeme vydělit.',eq(p,0)),t('Součin je nulový, když je alespoň jeden činitel nula.',lin(r.q,-r.p).replaceAll('*','')+'=0\\quad\\text{nebo}\\quad '+lin(u.q,-u.p).replaceAll('*','')+'=0'),t('Vyřešíme obě lineární rovnice.','x_1='+texRat(r)+',\\quad x_2='+texRat(u))],[r,u]);
 });
 add('quad-common-factor','quadratic','1 · Součinový tvar','Společný činitel na obou stranách',['x₁','x₂'],['-2','3'],([r,u],rng)=>{
  const c=small(rng),F='('+lin(r.q,-r.p)+')',G='('+lin(u.q,c-u.p)+')',calc=eq(F+'*'+G,c+'*'+F);
  return qres(calc,[s('Převedeme pravou stranu doleva; nevydělujeme výraz obsahující neznámou.',eq(F+'*'+G+'-'+c+'*'+F,0)),s('Vytkneme společný činitel.',eq(product(r,u),0)),t('Součin je nulový, je-li alespoň jeden činitel nula.','x_1='+texRat(r)+',\\quad x_2='+texRat(u))],[r,u]);
 });
 add('quad-pure','quadratic','2 · Neúplné kvadratické rovnice','Ryze kvadratická rovnice',['|x|'],['3'],([r],rng)=>{
  if(r.p===0)throw Error('Zvol nenulovou velikost kořene; nulový kořen je v samostatné úloze.');
  r=rat(Math.abs(r.p),r.q);const k=small(rng),A=k*r.q*r.q,C=-k*r.p*r.p;
  return qres(eq(quad(A,0,C),0),[s('Absolutní člen přesuneme na pravou stranu.',eq(quad(A,0,0),-C)),s('Vydělíme koeficientem kvadratického členu.',eq('x^2',rawRat(-C,A))),t('Nezapomeneme na oba kořeny.','x=\\pm '+texRat(r))],[rat(-r.p,r.q),r]);
 });
 add('quad-incomplete','quadratic','2 · Neúplné kvadratické rovnice','Bez absolutního členu',['Nenulový kořen'],['-4'],([r],rng)=>{
  if(r.p===0)throw Error('Pro tento typ zvol nenulový druhý kořen.');
  const k=small(rng),A=k*r.q,B=-k*r.p;return qres(eq(quad(A,B,0),0),[s('Vytkneme neznámou x.',eq('x*('+lin(A,B)+')',0)),t('Použijeme pravidlo o nulovém součinu.','x=0\\quad\\text{nebo}\\quad '+lin(A,B).replaceAll('*','')+'=0'),t('Dopočítáme druhý kořen.','x_1=0,\\quad x_2='+texRat(r))],[zero,r]);
 });
 add('quad-zero','quadratic','2 · Neúplné kvadratické rovnice','Pouze kvadratický člen',[],[],([],rng)=>{
  const a=small(rng);return qres(eq(quad(a,0,0),0),[s('Vydělíme nenulovým koeficientem.','x^2=0'),s('Jedno reálné řešení.','x=0')],[zero]);
 });
 add('quad-noreal','quadratic','2 · Neúplné kvadratické rovnice','Ryze kvadratická rovnice bez reálného kořene',[],[],([],rng)=>{
  const a=small(rng),b=choose(rng,1,9);return qres(eq(quad(a,0,b),0),[s('Převedeme konstantu a vydělíme koeficientem.',eq('x^2',rawRat(-b,a))),t('Druhá mocnina reálného čísla není záporná.','K=\\varnothing')],[]);
 });
 add('quad-full','quadratic','3 · Úplné kvadratické rovnice','Úplná kvadratická rovnice – diskriminant',['x₁','x₂'],['-3','1'],([r,u],rng)=>{
  fullRoots(r,u);const [A,B,C]=coefs(r,u,choose(rng,1,3));return qres(eq(quad(A,B,C),0),quadraticSteps(A,B,C,r,u),[r,u]);
 });
 add('quad-factor','quadratic','3 · Úplné kvadratické rovnice','Rozklad úplné rovnice na součin',['x₁','x₂'],['2','5'],([r,u],rng)=>{
  fullRoots(r,u);const k=choose(rng,1,4),[A,B,C]=coefs(r,u,k);return qres(eq(quad(A,B,C),0),[s('Vydělíme společným koeficientem, pokud je větší než jedna.',eq(quad(A/k,B/k,C/k),0)),s('Rozložíme levý výraz na součin lineárních činitelů.',eq(product(r,u),0)),t('Nulový součin určí oba kořeny.','x_1='+texRat(r)+',\\quad x_2='+texRat(u))],[r,u]);
 });
 add('quad-full-noreal','quadratic','3 · Úplné kvadratické rovnice','Úplná rovnice se záporným diskriminantem',[],[],([],rng)=>{
  const a=choose(rng,1,4),b=signed(rng),c=small(rng),A=a*a,B=2*a*b,C=b*b+c,D=B*B-4*A*C;
  return qres(eq(quad(A,B,C),0),[t('Spočítáme diskriminant.','D=('+B+')^2-4\\cdot'+A+'\\cdot'+C+'='+D),t('Záporný diskriminant znamená, že rovnice nemá reálné řešení.','K=\\varnothing')],[]);
 });
 add('quad-both-sides','quadratic','3 · Úplné kvadratické rovnice','Kvadratické i lineární členy na obou stranách',['x₁','x₂'],['-3','2'],([r,u],rng)=>{
  const [A,B,C]=coefs(r,u,choose(rng,1,3)),d=small(rng),e=signed(rng),f=signed(rng);
  return qres(eq(quad(A+d,B+e,C+f),quad(d,e,f)),quadraticSteps(A,B,C,r,u),[r,u]);
 });
 add('quad-double','quadratic','3 · Úplné kvadratické rovnice','Dvojnásobný kořen',['x'],['-3'],([r],rng)=>{
  const k=small(rng),[A,B,C]=coefs(r,r,k);return qres(eq(quad(A,B,C),0),[t('Diskriminant je nulový.','D=('+B+')^2-4\\cdot'+A+'\\cdot'+C+'=0'),t('Vychází jeden dvojnásobný kořen.','x=\\frac{'+(-B)+'}{'+(2*A)+'}='+texRat(r))],[r]);
 });
 add('quad-brackets','quadratic','4 · Závorky a zlomky','Kvadratická rovnice se závorkou na druhou',['x₁','x₂'],['-3','2'],([r,u],rng)=>{
  const [A,B,C]=coefs(r,u,choose(rng,1,2)),d=signed(rng),e=B-2*A*d,f=A*d*d-C;
  const calc=eq((A===1?'':A+'*')+'('+lin(1,d)+')^2'+(e===0?'':(e<0?'-':'+')+terms([[Math.abs(e),'x']])),f);
  return qres(calc,[s('Použijeme vzorec pro druhou mocninu dvojčlenu.',eq(quad(A,2*A*d+e,A*d*d),f)),...quadraticSteps(A,B,C,r,u)],[r,u]);
 });
 add('quad-product-nonzero','quadratic','4 · Závorky a zlomky','Součin dvou závorek rovný nenulovému číslu',['x₁','x₂'],['-2','4'],([r,u],rng)=>{
  const [A,B,C]=coefs(r,u);let j=choose(rng,1,4),b=-r.p+r.q*j,d=-u.p-u.q*j,N=b*d-C;
  if(N===0){j++;b=-r.p+r.q*j;d=-u.p-u.q*j;N=b*d-C;}
  const calc=eq('('+lin(r.q,b)+')*('+lin(u.q,d)+')',N);
  return qres(calc,[s('Roznásobíme závorky.',eq(quad(A,B,b*d),N)),...quadraticSteps(A,B,C,r,u)],[r,u]);
 });
 add('quad-fractions','quadratic','4 · Závorky a zlomky','Kvadratická rovnice se zlomkovými členy',['x₁','x₂'],['-1/2','3/2'],([r,u],rng)=>{
  fullRoots(r,u);const [a,b,c]=coefs(r,u,choose(rng,1,2));const A=6*a,B=6*b,C=6*c;const calc=eq(frac(quad(A/3,0,0),2)+'+'+frac(lin(B/2,0),3),frac(-C,6));
  return qres(calc,[s('Vynásobíme celou rovnici šesti a převedeme členy na levou stranu.',eq(quad(A,B,C),0)),s('Vydělíme rovnici šesti.',eq(quad(a,b,c),0)),...quadraticSteps(a,b,c,r,u).slice(1)],[r,u]);
 });
 add('quad-fraction-bracket','quadratic','4 · Závorky a zlomky','Druhá mocnina ve zlomku proti lomenému výrazu',['x₁','x₂'],['-1/2','3/2'],([r,u],rng)=>{
  const [A,B,C]=coefs(r,u),m=choose(rng,2,5),d=signed(rng),e=signed(rng),N=2*A*d+m*e-B,K=A*d*d-C;
  const squared=mul(A,'('+lin(1,d)+')^2'),calc=eq(frac(squared,m)+plusLin(e),frac(lin(N,K),m));
  return qres(calc,[s('Celou rovnici vynásobíme jmenovatelem '+m+'.',eq(squared+plusLin(m*e),lin(N,K))),s('Roznásobíme druhou mocninu dvojčlenu.',eq(quad(A,2*A*d+m*e,A*d*d),lin(N,K))),...quadraticSteps(A,B,C,r,u)],[r,u]);
 });
 const ints=rr=>rr.map(r=>{if(r.q!==1)throw Error('U této soustavy zvol celé hodnoty neznámých.');return r.p;});
 const valpair=(x,y)=>[rat(x),rat(y)];
 const sol2=(x,y)=>t('Dosadíme zpět a zapíšeme řešení.','x='+x+',\\quad y='+y);
 const requireDifferent=(a,b)=>{if(a===b)throw Error('Zvol dvě různé hodnoty, aby vznikla dvě různá řešení.');};
 add('sl-sub','linearSystems','1 · Dvě neznámé','Dosazovací metoda – jedna neznámá vyjádřená',['x','y'],['2','3'],(rr,rng)=>{
  const [x,y]=ints(rr),a=small(rng),m=choose(rng,1,4),b=y-m*x,c=a*x+y;
  const calc=system(eq('y',lin(m,b)),eq(xy(a,1),c));
  return sysres(calc,[s('Z první rovnice dosadíme y do druhé.',eq(lin(a,0)+'+('+lin(m,b)+')',c)),s('Sečteme členy s x.',eq(lin(a+m,0),c-b)),s('Vypočteme x.','x='+x),s('Dosadíme do první rovnice.',eq('y',m+'*('+x+')'+(b<0?b:'+'+b))),sol2(x,y)],[valpair(x,y)]);
 });
 add('sl-add','linearSystems','1 · Dvě neznámé','Sčítací metoda – koeficienty s opačnými znaménky',['x','y'],['3','-2'],(rr,rng)=>{
  const [x,y]=ints(rr),a=small(rng),b=small(rng),d=small(rng),c=a*x+b*y,e=d*x-b*y;
  const calc=system(eq(xy(a,b),c),eq(xy(d,-b),e));
  return sysres(calc,[s('Sečteme obě rovnice; členy s y zmizí.',eq(lin(a+d,0),c+e)),s('Vydělíme a určíme x.','x='+x),s('Dosadíme do první rovnice a vyjádříme y.',eq(lin(b,0,'y'),c-a*x)),sol2(x,y)],[valpair(x,y)]);
 });
 add('sl-subtract','linearSystems','1 · Dvě neznámé','Odčítací metoda – stejné koeficienty u jedné neznámé',['x','y'],['-3','4'],(rr,rng)=>{
  const [x,y]=ints(rr),a=small(rng),b=choose(rng,1,4),d=b+small(rng),c=a*x+b*y,e=a*x+d*y;
  return sysres(system(eq(xy(a,b),c),eq(xy(a,d),e)),[s('Od druhé rovnice odečteme první.',eq(lin(d-b,0,'y'),e-c)),s('Vypočteme y.','y='+y),s('Dosadíme do první rovnice a vyjádříme člen s x.',eq(lin(a,0),c-b*y)),sol2(x,y)],[valpair(x,y)]);
 });
 add('sl-multiply','linearSystems','2 · Úpravy soustav','Sčítací metoda – násobení obou rovnic',['x','y'],['-2','4'],(rr,rng)=>{
  const [x,y]=ints(rr),a=choose(rng,2,5),b=2,d=choose(rng,2,5),f=-3,c=a*x+b*y,e=d*x+f*y;
  const calc=system(eq(xy(a,b),c),eq(xy(d,f),e));
  return sysres(calc,[s('První rovnici vynásobíme třemi, druhou dvěma.',system(eq(xy(3*a,3*b),3*c),eq(xy(2*d,2*f),2*e))),s('Rovnice sečteme.',eq(lin(3*a+2*d,0),3*c+2*e)),s('Určíme x.','x='+x),s('Dosadíme do první původní rovnice.',eq(lin(b,0,'y'),c-a*x)),sol2(x,y)],[valpair(x,y)]);
 });
 add('sl-brackets','linearSystems','2 · Úpravy soustav','Soustava s roznásobením závorek',['x','y'],['2','-1'],(rr,rng)=>{
  const [x,y]=ints(rr),a=small(rng),b=small(rng),c=signed(rng),m=a*(x+y)+c,n=b*(x-y);
  const calc=system(eq(a+'*(x+y)'+(c<0?c:'+'+c),m),eq(b+'*(x-y)',n));
  return sysres(calc,[s('V první rovnici odečteme konstantu a poté obě rovnice vydělíme koeficienty.',system(eq('x+y',x+y),eq('x-y',x-y))),s('Sečteme rovnice.',eq('2*x',2*x)),s('Určíme x a dosadíme do první rovnice.','x='+x),sol2(x,y)],[valpair(x,y)]);
 });
 add('sl-fractions','linearSystems','2 · Úpravy soustav','Soustava se zlomkovými členy',['x','y'],['-3','2'],(rr,rng)=>{
  const [x,y]=ints(rr),d=choose(rng,2,4),f=d+1,c=x+y,e=x-y;
  const calc=system(eq(frac('x+y',d),frac(c,d)),eq(frac('x-y',f),frac(e,f)));
  return sysres(calc,[s('První rovnici vynásobíme '+d+', druhou '+f+'.',system(eq('x+y',c),eq('x-y',e))),s('Sečteme upravené rovnice.',eq('2*x',2*x)),s('Určíme x.','x='+x),s('Dosadíme do první upravené rovnice.',eq('y',y)),sol2(x,y)],[valpair(x,y)]);
 });
 add('sl-both-sides','linearSystems','2 · Úpravy soustav','Obě neznámé na obou stranách rovnítka',['x','y'],['2','-3'],(rr,rng)=>{
  const [x,y]=ints(rr),a=small(rng),b=small(rng),d=small(rng),e=small(rng),f=small(rng),g=small(rng),h=signed(rng),j=signed(rng),C=a*x+b*y,E=d*x-b*y;
  const calc=system(eq(xy(a+e,b+f),xy(e,f,C)),eq(xy(d+g,-b+h,j),xy(g,h,E+j)));
  return sysres(calc,[s('V každé rovnici převedeme členy s neznámými na levou stranu a čísla doprava.',system(eq(xy(a,b),C),eq(xy(d,-b),E))),s('Sečteme rovnice.',eq(lin(a+d,0),C+E)),s('Určíme x.','x='+x),s('Dosadíme a určíme člen s y.',eq(lin(b,0,'y'),C-a*x)),sol2(x,y)],[valpair(x,y)]);
 });
 add('sl-fraction-bracket','linearSystems','2 · Úpravy soustav','Soustava s jednou závorkou a odčítaným zlomkem',['x','y'],['-2','3'],(rr,rng)=>{
  const [x,y]=ints(rr),a=small(rng),d=choose(rng,2,5),b=small(rng),c=small(rng),F=d*a*(x+y)-(x-y),G=b*x-c*y,A=d*a-1,B=d*a+1;
  const calc=system(eq(a+'*(x+y)-'+frac('x-y',d),frac(F,d)),eq(xy(b,-c),G));
  return sysres(calc,[s('První rovnici vynásobíme jmenovatelem '+d+' a roznásobíme závorky.',system(eq(xy(A,B),F),eq(xy(b,-c),G))),s('První rovnici vynásobíme '+c+', druhou '+B+'.',system(eq(xy(c*A,c*B),c*F),eq(xy(B*b,-B*c),B*G))),s('Sečteme rovnice.',eq(lin(c*A+B*b,0),c*F+B*G)),s('Určíme x.','x='+x),s('Dosadíme do druhé rovnice.',eq(lin(-c,0,'y'),G-b*x)),sol2(x,y)],[valpair(x,y)]);
 });
 add('sl-three','linearSystems','3 · Tři neznámé','Soustava tří lineárních rovnic',['x','y','z'],['1','-2','3'],(rr,rng)=>{
  const [x,y,z]=ints(rr),a=small(rng),b=small(rng),m=x+y+z,n=x-y+z,p=a*y+b*z;
  const calc=system(eq(xyz(1,1,1),m),eq(xyz(1,-1,1),n),eq(xyz(0,a,b),p));
  return sysres(calc,[s('Od první rovnice odečteme druhou.',eq('2*y',m-n)),s('Určíme y.','y='+y),s('Dosadíme do třetí rovnice.',eq(lin(b,0,'z'),p-a*y)),s('Určíme z.','z='+z),s('Dosadíme y a z do první rovnice.',eq('x',m-y-z)),t('Zapíšeme výslednou trojici.','[x;y;z]=['+x+';'+y+';'+z+']')],[[rat(x),rat(y),rat(z)]]);
 });
 add('sl-three-full','linearSystems','3 · Tři neznámé','Tři rovnice se všemi třemi neznámými',['x','y','z'],['-2','3','1'],(rr,rng)=>{
  const [x,y,z]=ints(rr),a=small(rng),b=small(rng),m=x+y+z,n=a*x+y+z,p=x+b*y+z;
  return sysres(system(eq(xyz(1,1,1),m),eq(xyz(a,1,1),n),eq(xyz(1,b,1),p)),[s('Od druhé rovnice odečteme první.',eq(lin(a-1,0),n-m)),s('Od třetí rovnice odečteme první.',eq(lin(b-1,0,'y'),p-m)),s('Vyjádříme x.','x='+x),s('Vyjádříme y.','y='+y),s('Dosadíme do první rovnice.',eq('z',m-x-y)),t('Zapíšeme výslednou trojici.','[x;y;z]=['+x+';'+y+';'+z+']')],[[rat(x),rat(y),rat(z)]]);
 });
 function parabolaSystem(rr,rng,swap){
  const [x1,y1,x2,y2]=ints(rr),u1=swap?y1:x1,u2=swap?y2:x2,v1=swap?x1:y1,v2=swap?x2:y2;requireDifferent(u1,u2);
  const u=swap?'y':'x',v=swap?'x':'y';let A=-(v2-v1),B=u2-u1,C=A*u1+B*v1;const g=gcd(gcd(A,B),C);A/=g;B/=g;C/=g;if(B<0){A=-A;B=-B;C=-C}
  const k=choose(rng,1,3),S=u1+u2,P=u1*u2,bl=terms([[A,u],[B,v]]),left=terms([[B,v]]),right=quad(k,-k*S-A,C+k*P,u);
  const calc=system(eq(bl,C),eq(left,right)),step1=eq(left,lin(-A,C,u)),step2=eq(lin(-A,C,u),right),step3=eq(quad(k,-k*S,k*P,u),0);
  return sysres(calc,[s('Z lineární rovnice vyjádříme člen s druhou neznámou.',step1),s('Dosadíme jej do kvadratické rovnice.',step2),s('Převedeme všechny členy na jednu stranu.',step3),s('Rozložíme na součin.',eq(product(rat(u1),rat(u2),u),0)),t('Získáme kořeny.',u+'_1='+u1+',\\quad '+u+'_2='+u2),t('Dosadíme do lineární rovnice.',v+'_1=\\frac{'+C+'-('+A+')\\cdot('+u1+')}{'+B+'}='+v1+',\\quad '+v+'_2=\\frac{'+C+'-('+A+')\\cdot('+u2+')}{'+B+'}='+v2),t('Obě uspořádané dvojice splňují obě rovnice.','[x_1;y_1]=['+x1+';'+y1+'],\\quad [x_2;y_2]=['+x2+';'+y2+']')],[valpair(x1,y1),valpair(x2,y2)]);
 }
 add('sm-parabola','mixedSystems','1 · Dosazovací metoda','Přímka a parabola – kvadratický člen x²',['x₁','y₁','x₂','y₂'],['-2','1','3','6'],(r,rng)=>parabolaSystem(r,rng,false));
 add('sm-parabola-y','mixedSystems','1 · Dosazovací metoda','Přímka a parabola – kvadratický člen y²',['x₁','y₁','x₂','y₂'],['2','-1','-2','3'],(r,rng)=>parabolaSystem(r,rng,true));
 add('sm-parabola-fraction-bracket','mixedSystems','1 · Dosazovací metoda','Přímka a parabola – zlomky a druhá mocnina závorky',['x₁','y₁','x₂','y₂'],['-2','1','3','6'],(rr,rng)=>{
  const [r,y1,u,y2]=ints(rr);requireDifferent(r,u);
  let A=-(y2-y1),B=u-r,C=A*r+B*y1,g=gcd(gcd(A,B),C);A/=g;B/=g;C/=g;if(B<0){A=-A;B=-B;C=-C}
  const k=choose(rng,1,3),S=r+u,P=r*u,d=signed(rng),m=choose(rng,2,5),E=-k*S-A-2*k*d,F=C+k*P-k*d*d;
  const squared=mul(k,'('+lin(1,d)+')^2'),calc=system(eq(xy(A,B),C),eq(frac(squared,m),frac(xy(-E,B,-F),m)));
  return sysres(calc,[s('Druhou rovnici vynásobíme jmenovatelem '+m+'.',eq(squared,xy(-E,B,-F))),s('Z první rovnice vyjádříme člen s y.',eq(lin(B,0,'y'),lin(-A,C))),s('Dosadíme do druhé rovnice.',eq(squared,lin(-E-A,C-F))),s('Roznásobíme závorku a převedeme všechny členy na jednu stranu.',eq(quad(k,-k*S,k*P),0)),s('Vydělíme nenulovým koeficientem a rozložíme na součin.',eq(product(rat(r),rat(u)),0)),t('Určíme kořeny.','x_1='+r+',\\quad x_2='+u),t('Dosadíme do lineární rovnice.','y_1=\\frac{'+C+'-('+A+')\\cdot('+r+')}{'+B+'}='+y1+',\\quad y_2=\\frac{'+C+'-('+A+')\\cdot('+u+')}{'+B+'}='+y2)],[valpair(r,y1),valpair(u,y2)]);
 });
 add('sm-product','mixedSystems','2 · Součin a druhé mocniny','Součet a součin dvou neznámých',['x₁','x₂'],['2','5'],(rr,rng)=>{
  const [r,u]=ints(rr),S=r+u,P=r*u,k=choose(rng,1,3);const calc=system(eq(xy(1,1),S),eq(k===1?'x*y':k+'*x*y',k*P));
  return sysres(calc,[s('Z první rovnice vyjádříme y.',eq('y',lin(-1,S))),s('Dosadíme do druhé rovnice.',eq((k===1?'':k+'*')+'x*('+lin(-1,S)+')',k*P)),s('Roznásobíme, vydělíme nenulovým koeficientem a upravíme.',eq(quad(1,-S,P),0)),s('Rozložíme kvadratický výraz na součin.',eq(product(rat(r),rat(u)),0)),t('Určíme kořeny.','x_1='+r+',\\quad x_2='+u),t('Dosadíme jednotlivé kořeny do lineární rovnice.','y_1='+S+'-('+r+')='+u+',\\quad y_2='+S+'-('+u+')='+r)],[valpair(r,u),valpair(u,r)].filter((v,i,a)=>i===0||r!==u));
 });
 add('sm-circle','mixedSystems','2 · Součin a druhé mocniny','Přímka a kružnice',['x₁','x₂'],['2','-3'],(rr,rng)=>{
  const [r,u]=ints(rr),S=r+u,Q=r*r+u*u;if(Q===0)throw Error('Zvol alespoň jeden nenulový kořen.');const k=choose(rng,1,3);
  const calc=system(eq(xy(1,-1),S),eq(terms([[k,'x^2'],[k,'y^2']]),k*Q));
  return sysres(calc,[s('Z lineární rovnice vyjádříme y.',eq('y',lin(1,-S))),s('Dosadíme do druhé rovnice a vydělíme nenulovým koeficientem.',eq('x^2+('+lin(1,-S)+')^2',Q)),s('Roznásobíme závorku.',eq(quad(2,-2*S,S*S),Q)),s('Upravíme na základní tvar a vydělíme dvěma.',eq(quad(1,-S,r*u),0)),s('Rozložíme na součin.',eq(product(rat(r),rat(u)),0)),t('Určíme kořeny.','x_1='+r+',\\quad x_2='+u),t('Dosadíme do lineární rovnice.','y_1='+r+'-('+S+')='+(-u)+',\\quad y_2='+u+'-('+S+')='+(-r))],[valpair(r,-u),valpair(u,-r)].filter((v,i)=>i===0||r!==u));
 });
 add('sm-product-difference','mixedSystems','2 · Součin a druhé mocniny','Rozdíl a součin dvou neznámých',['x₁','x₂'],['-2','5'],(rr,rng)=>{
  const [r,u]=ints(rr),D=r+u,P=-r*u,k=small(rng),calc=system(eq(xy(1,-1),D),eq(k+'*x*y',k*P));
  return sysres(calc,[s('Z první rovnice vyjádříme y.',eq('y',lin(1,-D))),s('Dosadíme do druhé rovnice a vydělíme koeficientem '+k+'.',eq('x*('+lin(1,-D)+')',P)),s('Roznásobíme a upravíme na základní tvar.',eq(quad(1,-D,-P),0)),s('Rozložíme na součin.',eq(product(rat(r),rat(u)),0)),t('Určíme kořeny a dosadíme je do lineární rovnice.','x_1='+r+',\\quad y_1='+(-u)+',\\quad x_2='+u+',\\quad y_2='+(-r))],[valpair(r,-u),valpair(u,-r)].filter((v,i)=>i===0||r!==u));
 });
 add('sm-circle-shift','mixedSystems','2 · Součin a druhé mocniny','Přímka a posunutá kružnice – závorky na druhou',['x₁','x₂'],['-2','4'],(rr,rng)=>{
  const [r,u]=ints(rr);let a=signed(rng);if(a===r&&a===u)a+=a>0?1:-1;const b=signed(rng),S=r+u-a+b,v1=S-r,v2=S-u,Q=(r-a)*(r-a)+(v1-b)*(v1-b),C=S-b;
  const calc=system(eq(xy(1,1),S),eq('('+lin(1,-a)+')^2+('+lin(1,-b,'y')+')^2',Q));
  return sysres(calc,[s('Z první rovnice vyjádříme y.',eq('y',lin(-1,S))),s('Dosadíme do druhé rovnice.',eq('('+lin(1,-a)+')^2+('+lin(-1,C)+')^2',Q)),s('Roznásobíme obě závorky.',eq(quad(2,-2*(a+C),a*a+C*C),Q)),s('Upravíme a vydělíme dvěma.',eq(quad(1,-r-u,r*u),0)),s('Rozložíme na součin.',eq(product(rat(r),rat(u)),0)),t('Určíme kořeny a dosadíme do první rovnice.','x_1='+r+',\\quad y_1='+v1+',\\quad x_2='+u+',\\quad y_2='+v2)],[valpair(r,v1),valpair(u,v2)].filter((v,i)=>i===0||r!==u));
 });
 add('sm-cross-products','mixedSystems','3 · Složitější úpravy','Soustava se smíšeným členem xy a druhou mocninou x',['x₁','x₂'],['-3','2'],(rr,rng)=>{
  const [r,u]=ints(rr),m=choose(rng,1,3),b=signed(rng),k=small(rng),a=k*m+small(rng),L=a-k*m,E=-a*(r+u)-k*b,F=a*r*u;
  const calc=system(eq('y',lin(m,b)),eq(terms([[k,'x*y'],[L,'x^2'],[E,'x'],[F,'']]),0));
  return sysres(calc,[s('Dosadíme vyjádření y z první rovnice do druhé.',eq(k+'*x*('+lin(m,b)+')'+plus(L)+'*x^2'+plus(E)+'*x'+plus(F),0)),s('Roznásobíme a sečteme stejné členy.',eq(quad(a,-a*(r+u),a*r*u),0)),s('Vydělíme nenulovým koeficientem a rozložíme na součin.',eq(product(rat(r),rat(u)),0)),t('Určíme kořeny.','x_1='+r+',\\quad x_2='+u),t('Dosadíme kořeny do lineární rovnice.','y_1='+m+'\\cdot('+r+')'+plus(b)+'='+(m*r+b)+',\\quad y_2='+m+'\\cdot('+u+')'+plus(b)+'='+(m*u+b))],[valpair(r,m*r+b),valpair(u,m*u+b)].filter((v,i)=>i===0||r!==u));
 });
 // Exact rational interval arithmetic, with null standing for an infinite endpoint.
 const cmpRat=(a,b)=>Math.sign(a.p*b.q-b.p*a.q);
 const flipOp=op=>({'<':'>','>':'<','<=':'>=','>=':'<='})[op];
 const rel=(left,op,right)=>left+op+right;
 const ops=['<','<=','>','>='];
 const chooseOp=rng=>ops[choose(rng,0,3)];
 const closedOp=op=>op.length===2;
 function halfline(r,op){return op.startsWith('<')?{a:null,b:r,lc:false,rc:closedOp(op)}:{a:r,b:null,lc:closedOp(op),rc:false};}
 const fullInterval=()=>({a:null,b:null,lc:false,rc:false});
 function intersect(a,b){
  if(!a||!b)return null;
  let l=a.a,lc=a.lc,r=a.b,rc=a.rc;
  if(b.a){const c=l?cmpRat(b.a,l):1;if(c>0){l=b.a;lc=b.lc;}else if(c===0)lc=lc&&b.lc;}
  if(b.b){const c=r?cmpRat(b.b,r):-1;if(c<0){r=b.b;rc=b.rc;}else if(c===0)rc=rc&&b.rc;}
  if(l&&r){const c=cmpRat(l,r);if(c>0||c===0&&!(lc&&rc))return null;}
  return {a:l,b:r,lc,rc};
 }
 function intervalTex(i){
  if(!i)return '\\varnothing';
  if(!i.a&&!i.b)return '\\mathbb{R}';
  if(i.a&&i.b&&cmpRat(i.a,i.b)===0)return '\\left\\{'+texRat(i.a)+'\\right\\}';
  return (i.a&&i.lc?'\\langle ':'(')+(i.a?texRat(i.a):'-\\infty')+';\\,'+(i.b?texRat(i.b):'\\infty')+(i.b&&i.rc?'\\rangle':')');
 }
 // The signs of all steps are derived from the exact nonzero multiplier.
 function ineqFinished(r,op,A,pre,calc,skipTransfer=false){
  if(!A||A*r.p%r.q!==0)throw Error('Neplatná konstrukce nerovnice.');
  const rawOp=A<0?flipOp(op):op,N=A*r.p/r.q;
  const steps=[...pre];
  if(!skipTransfer)steps.push(s('Členy s neznámou převedeme nalevo, čísla napravo.',rel(lin(A,0),rawOp,N)));
  if(A!==1)steps.push(s(A<0?'Vydělíme záporným číslem '+A+' a obrátíme znaménko nerovnosti.':'Vydělíme kladným číslem '+A+'.',rel('x',op,num(r))));
  else if(!steps.length||steps.at(-1).calc!==rel('x',op,num(r)))steps.push(s('Vyjádříme neznámou.',rel('x',op,num(r))));
  return {calc,steps,interval:halfline(r,op),boundary:r};
 }
 const addRat=(left,r)=>!r.p?left:left+(r.p<0?'-':'+')+num(rat(Math.abs(r.p),r.q));
 function singleIneq(kind,r,op,rng){
  const n=()=>choose(rng,1,4),c=()=>signed(rng);
  let A,N,o,calc,pre=[],left,right;
  const init=a=>{A=a;N=A*r.p/r.q;o=A<0?flipOp(op):op;};
  const I=(l,r)=>rel(l,o,r);
  if(kind==='add'){
   const b=c();calc=rel(lin(1,b),op,num(rat(r.p+b*r.q,r.q)));
   return {calc,steps:[s('Odečteme konstantu od obou stran.',rel('x',op,num(r)))],interval:halfline(r,op),boundary:r};
  }
  if(kind==='positive'||kind==='negative'){
   init((kind==='negative'?-1:1)*r.q*(n()+1));calc=I(lin(A,0),N);
   return ineqFinished(r,op,A,pre,calc,true);
  }
  if(kind==='basic'||kind==='basicNeg'){
   init((kind==='basicNeg'?-1:1)*r.q*(n()+1));const b=c();calc=I(lin(A,b),N+b);
  }else if(kind==='both'||kind==='bothNeg'){
   init((kind==='bothNeg'?-1:1)*r.q*(n()+1));const a=n()+1,b=c();calc=I(lin(A+a,b),lin(a,b+N));
  }else if(kind==='many'){
   init((rng()<.5?-1:1)*r.q*(n()+1));const a=n(),b=n(),d=n(),e=c(),f=c(),g=c();
   left=terms([[A+a+b+d,'x'],[e,''],[-b,'x'],[f,'']]);right=terms([[a,'x'],[g,''],[d,'x'],[e+f+N-g,'']]);calc=I(left,right);
   pre.push(s('Sečteme podobné členy na obou stranách.',I(lin(A+a+d,e+f),lin(a+d,e+f+N))));
  }else if(kind==='bracket'){
   const a=(rng()<.4?-1:1)*r.q*(n()+1),b=c(),d=c();init(a);calc=I(mul(a,'('+lin(1,b)+')')+plus(d),N+a*b+d);
   pre.push(s('Roznásobíme závorku a sečteme číselné členy.',I(lin(a,a*b+d),N+a*b+d)));
  }else if(kind==='minusBracket'){
   init(-r.q*(n()+1));const a=r.q,b=c(),p=c(),d=-A-a;
   calc=I(p+'-('+lin(a,b)+')',lin(d,N+p-b));
   pre.push(s('Odstraníme minus před závorkou; změníme znaménka uvnitř.',I(lin(-a,p-b),lin(d,N+p-b))));
  }else if(kind==='bracketsBoth'){
   init((rng()<.5?-1:1)*r.q*(n()+1));let a=n()+1;if(A+a===0)a++;const b=c(),d=c(),e=N+(A+a)*b-a*d;
   calc=I(mul(A+a,'('+lin(1,b)+')'),mul(a,'('+lin(1,d)+')')+(e===0?'':plus(e)));
   pre.push(s('Roznásobíme obě závorky.',I(lin(A+a,(A+a)*b),lin(a,a*d+e))));
  }else if(kind==='fraction'){
   init((rng()<.5?-1:1)*r.q*(n()+1));const d=n()+1,b=c(),a=n(),C=N+b;
   calc=I(frac(lin(A+d*a,b),d),addRat(lin(a,0),rat(C,d)));
   pre.push(s('Vynásobíme obě strany kladným jmenovatelem '+d+'.',I(lin(A+d*a,b),lin(d*a,C))));
  }else if(kind==='differentFractions'||kind==='subtractFractions'){
   const d=choose(rng,2,4),f=d+1,b=c(),e=c(),sg=kind==='subtractFractions'?-1:1;
   const a=r.q*(n()+1),v=r.q,AA=f*a+sg*d*v;init(AA);const C=f*b+sg*d*e+N;
   calc=I(frac(lin(a,b),d)+(sg<0?'-':'+')+frac(lin(v,e),f),num(rat(C,d*f)));
   pre.push(s('Vynásobíme obě strany kladným společným jmenovatelem '+d*f+'.',I(f+'*('+lin(a,b)+')'+(sg<0?'-':'+')+d+'*('+lin(v,e)+')',C)),
    s('Roznásobíme závorky a sečteme členy.',I(lin(A,f*b+sg*d*e),C)));
  }else if(kind==='fractionBracket'){
   const d=choose(rng,2,5),a=n()+1,b=c(),e=c();init((rng()<.5?-1:1)*r.q*(n()+1));let v=A+d*a,E=N+b-d*a*e;
   calc=I(frac(lin(v,b),d),addRat(mul(a,'('+lin(1,e)+')'),rat(E,d)));
   pre.push(s('Vynásobíme obě strany kladným jmenovatelem '+d+'.',I(lin(v,b),d*a+'*('+lin(1,e)+')'+(E===0?'':plus(E)))),
    s('Roznásobíme závorku.',I(lin(v,b),lin(d*a,d*a*e+E))));
  }else if(kind==='mixed'){
   const d=choose(rng,2,4),f=d+1,a=r.q*(n()+1),b=c(),v=r.q*n(),e=c(),w=r.q,c0=c();
   const AA=d*f*a-f*v-d*w;
   if(!AA)throw Error('Nevhodný koeficient.');
   init(AA);const constant=d*f*a*b-f*e,d0=constant+N;
   calc=I(mul(a,'('+lin(1,b)+')')+'-'+frac(lin(v,e),d),addRat(frac(lin(w,c0),f),rat(d0-d*c0,d*f)));
   pre.push(s('Odstraníme zlomky násobením kladným společným jmenovatelem '+d*f+'.',I(d*f*a+'*('+lin(1,b)+')-'+f+'*('+lin(v,e)+')',d+'*('+lin(w,c0)+')'+(d0===d*c0?'':plus(d0-d*c0)))),
    s('Roznásobíme závorky a sečteme podobné členy.',I(lin(d*f*a-f*v,constant),lin(d*w,d0))));
  }else if(kind==='cancelSquares'){
   const b=c(),e=b+r.q*n(),A0=2*(b-e),B=b*b-e*e;init(A0);calc=I('('+lin(1,b)+')^2-('+lin(1,e)+')^2',N+B);
   pre.push(s('Umocníme obě závorky a druhý výraz odečteme.',I('('+quad(1,2*b,b*b)+')-('+quad(1,2*e,e*e)+')',N+B)),
    s('Členy s x² se vyruší a zůstane lineární nerovnice.',I(lin(A,B),N+B)));
  }else throw Error('Neznámý typ nerovnice.');
  return ineqFinished(r,op,A,pre,calc);
 }
 function ineqResult(one){return {calc:one.calc,steps:one.steps,solutions:[],interval:one.interval,individualIntervals:[one.interval],boundaries:one.boundary?[one.boundary]:[]};}
 function constantIneq(truth,rng){
  const a=small(rng),b=signed(rng),d=choose(rng,1,7),op=chooseOp(rng);
  let v=op.startsWith('<')?d:-d;
  if(!truth)v=-v;
  return {calc:rel(lin(a,b),op,lin(a,b+v)),steps:[s('Odečteme člen s neznámou od obou stran.',rel(b,op,b+v)),t(truth?'Nerovnost platí pro každé reálné číslo.':'Nerovnost neplatí pro žádné reálné číslo.',truth?'K=\\mathbb{R}':'K=\\varnothing')],interval:truth?fullInterval():null,boundary:null};
 }
 const ic='inequalities',isc='inequalitySystems';
 const label=['Hraniční bod'];
 const inequalityTypes=[
  ['ineq-add','1 · Základní úpravy','Sčítání a odčítání','add','4'],
  ['ineq-positive','1 · Základní úpravy','Dělení kladným číslem','positive','3'],
  ['ineq-negative','1 · Základní úpravy','Dělení záporným číslem','negative','-2'],
  ['ineq-basic','1 · Základní úpravy','Dvoukroková nerovnice','basic','2'],
  ['ineq-basic-negative','1 · Základní úpravy','Záporný koeficient','basicNeg','-3'],
  ['ineq-both','2 · Neznámá na obou stranách','Členy s neznámou na obou stranách','both','5'],
  ['ineq-both-negative','2 · Neznámá na obou stranách','Záporný výsledný koeficient','bothNeg','-2'],
  ['ineq-many','2 · Neznámá na obou stranách','Více členů na obou stranách','many','4'],
  ['ineq-bracket','3 · Závorky','Roznásobení závorky','bracket','-3'],
  ['ineq-minus-bracket','3 · Závorky','Minus před závorkou','minusBracket','2'],
  ['ineq-brackets-both','3 · Závorky','Závorky na obou stranách','bracketsBoth','3'],
  ['ineq-fraction','4 · Zlomky','Zlomek a člen s neznámou','fraction','3/2'],
  ['ineq-fractions','4 · Zlomky','Různé jmenovatele','differentFractions','2/3'],
  ['ineq-subtract-fractions','4 · Zlomky','Odčítání zlomků','subtractFractions','-3/2'],
  ['ineq-fraction-bracket','4 · Zlomky','Zlomek proti závorce','fractionBracket','5/2'],
  ['ineq-mixed','4 · Zlomky','Kombinace zlomků a závorek','mixed','-2'],
  ['ineq-squares','5 · Složitější úpravy a zvláštní případy','Druhé mocniny, kvadratické členy se vyruší','cancelSquares','-2']
 ];
 for(const [id,group,title,kind,def] of inequalityTypes)add(id,ic,group,title,label,[def],([r],rng)=>ineqResult(singleIneq(kind,r,chooseOp(rng),rng)));
 add('ineq-all',ic,'5 · Složitější úpravy a zvláštní případy','Platí pro všechna reálná čísla',[],[],([],rng)=>ineqResult(constantIneq(true,rng)));
 add('ineq-none',ic,'5 · Složitější úpravy a zvláštní případy','Nerovnice bez řešení',[],[],([],rng)=>ineqResult(constantIneq(false,rng)));

 function systemIneq(parts){
  const steps=[],individualIntervals=parts.map(p=>p.interval);
  for(const [j,p] of parts.entries()){
   steps.push(s((j+1)+'. nerovnice',p.calc),...p.steps,t('Množina řešení '+(j+1)+'. nerovnice.','K_{'+(j+1)+'}='+intervalTex(p.interval)));
  }
  const interval=individualIntervals.reduce(intersect,fullInterval());
  steps.push(t('Hledáme průnik všech množin řešení.','K='+parts.map((_,j)=>'K_{'+(j+1)+'}').join('\\cap ')+'='+intervalTex(interval)));
  return {calc:parts.map(p=>p.calc).join('\n'),steps,solutions:[],interval,individualIntervals,boundaries:parts.filter(p=>p.boundary).map(p=>p.boundary)};
 }
 function ordered(a,b){if(cmpRat(a,b)>=0)throw Error('Dolní mez musí být menší než horní mez.');}
 const endLabels=['Dolní mez','Horní mez'],twoLabels=['Hraniční bod 1','Hraniční bod 2'];
 add('is-bounded-open',isc,'1 · Dvě nerovnice','Otevřený interval',endLabels,['-2','5'],([a,b],rng)=>{ordered(a,b);return systemIneq([singleIneq('basic',a,'>',rng),singleIneq('basic',b,'<',rng)]);});
 add('is-bounded-closed',isc,'1 · Dvě nerovnice','Uzavřený interval',endLabels,['-3','4'],([a,b],rng)=>{ordered(a,b);return systemIneq([singleIneq('basicNeg',a,'>=',rng),singleIneq('both',b,'<=',rng)]);});
 add('is-half-open',isc,'1 · Dvě nerovnice','Polootevřený interval',endLabels,['-1','6'],([a,b],rng)=>{ordered(a,b);const left=rng()<.5;return systemIneq([singleIneq('both',a,left?'>=':'>',rng),singleIneq('bothNeg',b,left?'<':'<=',rng)]);});
 add('is-same-direction',isc,'1 · Dvě nerovnice','Obě nerovnice mají stejný směr',twoLabels,['-2','3'],([a,b],rng)=>{const dir=rng()<.5?'<':'>';return systemIneq([singleIneq('basic',a,dir,rng),singleIneq('basicNeg',b,dir+'=',rng)]);});
 add('is-disjoint',isc,'2 · Zvláštní případy průniku','Disjunktní intervaly – bez řešení',endLabels,['-2','2'],([a,b],rng)=>{ordered(a,b);return systemIneq([singleIneq('basic',a,'<',rng),singleIneq('bothNeg',b,'>=',rng)]);});
 add('is-singleton',isc,'2 · Zvláštní případy průniku','Průnik v jediném bodě',label,['2'],([r],rng)=>systemIneq([singleIneq('both',r,'>=',rng),singleIneq('basicNeg',r,'<=',rng)]));
 add('is-touch-empty',isc,'2 · Zvláštní případy průniku','Stejná hranice, ostrá nerovnost – bez řešení',label,['-3'],([r],rng)=>systemIneq([singleIneq('basic',r,'>',rng),singleIneq('basicNeg',r,'<=',rng)]));
 add('is-all-row',isc,'2 · Zvláštní případy průniku','Jedna nerovnice platí vždy',label,['-1'],([r],rng)=>systemIneq([constantIneq(true,rng),singleIneq('basicNeg',r,chooseOp(rng),rng)]));
 add('is-none-row',isc,'2 · Zvláštní případy průniku','Jedna nerovnice neplatí nikdy',label,['2'],([r],rng)=>systemIneq([singleIneq('basic',r,chooseOp(rng),rng),constantIneq(false,rng)]));
 add('is-brackets',isc,'3 · Závorky a zlomky','Závorky v obou nerovnicích',endLabels,['-3','4'],([a,b],rng)=>{ordered(a,b);return systemIneq([singleIneq('minusBracket',a,'>=',rng),singleIneq('bracketsBoth',b,'<',rng)]);});
 add('is-fractions',isc,'3 · Závorky a zlomky','Zlomky a různé jmenovatele',endLabels,['-3/2','5/2'],([a,b],rng)=>{ordered(a,b);return systemIneq([singleIneq('differentFractions',a,'>',rng),singleIneq('subtractFractions',b,'<=',rng)]);});
 add('is-mixed',isc,'3 · Závorky a zlomky','Kombinace zlomků, závorek a znamének',twoLabels,['-2','3/2'],([a,b],rng)=>systemIneq([singleIneq('fractionBracket',a,chooseOp(rng),rng),singleIneq('mixed',b,chooseOp(rng),rng)]));
 add('is-three',isc,'4 · Tři nerovnice','Průnik tří nerovnic',['Hraniční bod 1','Hraniční bod 2','Hraniční bod 3'],['-4','6','1'],([a,b,c],rng)=>systemIneq([singleIneq('basicNeg',a,'>',rng),singleIneq('bracket',b,'<=',rng),singleIneq('both',c,'>=',rng)]));
 add('is-three-mixed',isc,'4 · Tři nerovnice','Tři náročnější nerovnice',['Hraniční bod 1','Hraniční bod 2','Hraniční bod 3'],['-3','5','0'],([a,b,c],rng)=>systemIneq([singleIneq('differentFractions',a,'>=',rng),singleIneq('fractionBracket',b,'<',rng),singleIneq('cancelSquares',c,'>',rng)]));


 // A chain represents conjunction of adjacent comparisons. The middle
 // expression is shared, so the generated terms are constructed together.
 function chainTask(exprs,signs,parts){
  const task=systemIneq(parts);
  task.calc=exprs.map((e,i)=>(i?signs[i-1]:'')+e).join('');
  return task;
 }
 function twoChain(a,b,rng,kind){
  ordered(a,b);
  const A=(kind===1?-1:1)*a.q*b.q*choose(rng,1,3),d=[2,3,5,7,11,13].find(n=>A%n!==0)||17,B=kind===2?d*signed(rng)-A*a.p/a.q:signed(rng);
  const f=r=>kind===2?num(rat(A*r.p/r.q+B,d)):String(A*r.p/r.q+B);
  const signs=[kind===0?'<':'<=',kind===0?'<=':'<'];
  if(A<0)signs.forEach((op,j)=>signs[j]=flipOp(op));
  const expr=kind===2?frac(lin(A,B),d):lin(A,B);
  const exprs=[f(a),expr,f(b)];
  const parts=[ineqFinished(a,'>',-A,[],rel(exprs[0],signs[0],exprs[1])),ineqFinished(b,kind===0?'<=':'<',A,[],rel(exprs[1],signs[1],exprs[2]))];
  // First sign can also be inclusive.
  parts[0]=ineqFinished(a,kind===0?'>':'>=',-A,[],parts[0].calc);
  return chainTask(exprs,signs,parts);
 }
 add('is-chain',isc,'5 · Řetězové nerovnice','Dvě nerovnosti v jednom řádku',endLabels,['-1','2'],([a,b],rng)=>twoChain(a,b,rng,0));
 add('is-chain-desc',isc,'5 · Řetězové nerovnice','Klesající řetězec se záporným koeficientem',endLabels,['-2','3'],([a,b],rng)=>twoChain(a,b,rng,1));
 add('is-chain-frac',isc,'5 · Řetězové nerovnice','Řetězec se zlomkem',endLabels,['-3/2','5/2'],([a,b],rng)=>twoChain(a,b,rng,2));
 add('is-chain-three',isc,'5 · Řetězové nerovnice','Tři vztahy mezi čtyřmi výrazy',['Hranice 1','Hranice 2','Hranice 3'],['-4','5','1'],([a,b,c],rng)=>{
  const A=a.q*b.q*c.q,B=signed(rng),exprs=[String(A*a.p/a.q+B),lin(A,B),lin(0,A*b.p/b.q+B),lin(A,B+A*b.p/b.q-A*c.p/c.q)];
  const signs=['<','<=','<='],boundaries=[a,b,c],slopes=[-A,A,-A],dirs=['>','<=','>='];
  return chainTask(exprs,signs,signs.map((op,i)=>ineqFinished(boundaries[i],dirs[i],slopes[i],[],rel(exprs[i],op,exprs[i+1]))));
 });
 // For a quadratic with positive leading coefficient, sign is positive
 // outside distinct roots and negative inside. Reverse when leading < 0.
 const qi='quadraticInequalities';
 function quadraticIneq(calc,A,B,C,op,roots,pre=[]){
  roots=rootsSorted(roots);const dir=A<0?flipOp(op):op,closed=closedOp(dir),positive=dir.startsWith('>');
  let intervals=[];
  if(roots.length===0){if(positive)intervals=[fullInterval()];}
  else if(roots.length===1){const r=roots[0];if(positive)intervals=closed?[fullInterval()]:[halfline(r,'<'),halfline(r,'>')];else if(closed)intervals=[{a:r,b:r,lc:true,rc:true}];}
  else{const [a,b]=roots;intervals=positive?[halfline(a,closed?'<=':'<'),halfline(b,closed?'>=':'>')]:[{a,b,lc:closed,rc:closed}];}
  const D=B*B-4*A*C;
  const steps=[...pre,s('Převedeme všechny členy na levou stranu.',rel(quad(A,B,C),op,0)),t('Určíme diskriminant příslušné kvadratické rovnice.','D=b^2-4ac=('+B+')^2-4\\cdot('+A+')\\cdot('+C+')='+D)];
  if(roots.length)steps.push(t('Nulové body rozdělí číselnou osu na intervaly.',roots.map((r,j)=>'x_'+(j+1)+'='+texRat(r)).join(',\\quad ')));
  else steps.push(t('Diskriminant je záporný; výraz má všude znaménko hlavního koeficientu.','D<0'));
  const outer=A>0?'+':'-',inner=A>0?'-':'+';
  if(roots.length===2){
   const [r,u]=roots.map(texRat);
   steps.push(t('Znaménka kvadratického výrazu v jednotlivých intervalech.',
    '\\begin{array}{c|ccccc}x&(-\\infty;'+r+')&'+r+'&('+r+';'+u+')&'+u+'&('+u+';\\infty)\\\\\\hline ax^2+bx+c&'+outer+'&0&'+inner+'&0&'+outer+'\\end{array}'));
  }else if(roots.length===1){
   const r=texRat(roots[0]);
   steps.push(t('Dvojnásobný kořen znaménko nemění.',
    '\\begin{array}{c|ccc}x&(-\\infty;'+r+')&'+r+'&('+r+';\\infty)\\\\\\hline ax^2+bx+c&'+outer+'&0&'+outer+'\\end{array}'));
  }else steps.push(t('Výraz má na celé číselné ose stejné znaménko.','ax^2+bx+c'+(A>0?'>':'<')+'0\\quad\\text{pro všechna }x\\in\\mathbb{R}'));
  steps.push(t('Podle znaménka hlavního koeficientu určíme znaménka výrazu; krajní body zahrneme pouze při neostré nerovnosti.','K='+unionTex(intervals)));
  return {calc,steps,solutions:[],intervals,boundaries:roots};
 }
 function unionTex(intervals){return intervals.length?intervals.map(intervalTex).join('\\cup '):'\\varnothing';}
 const qlabels=['Nulový bod 1','Nulový bod 2'];
 function qfamily(id,group,title,kind,defaults=['-2','3']){
  add(id,qi,group,title,qlabels,defaults,([r,u],rng)=>{
   const k=(rng()<.5?-1:1)*choose(rng,1,3),[A,B,C]=coefs(r,u,k),op=chooseOp(rng);
   let calc=rel(quad(A,B,C),op,0);
   if(kind==='factored')calc=rel(mul(k,product(r,u)),op,0);
   if(kind==='both'){const a=choose(rng,1,4),b=signed(rng),c=signed(rng);calc=rel(quad(A+a,B+b,C+c),op,quad(a,b,c));}
   if(kind==='fraction')calc=rel(frac(quad(A,B,0),2)+'+'+frac(1,3),op,frac(-3*C+2,6));
   // Positive common denominator does not affect inequality orientation.
   return quadraticIneq(calc,A,B,C,op,[r,u],kind==='fraction'?[s('Vynásobíme obě strany kladným společným jmenovatelem 6.',rel(quad(3*A,3*B,2),op,-3*C+2)),s('Odečteme 2 a vydělíme kladným číslem 3.',rel(quad(A,B,0),op,-C))]:[]);
  });
 }
 qfamily('qi-product','1 · Součinový tvar','Součin dvou lineárních činitelů','factored');
 add('qi-pure',qi,'2 · Neúplné kvadratické nerovnice','Ryze kvadratická',['Velikost nulového bodu'],['3'],([r],rng)=>{r=rat(Math.abs(r.p),r.q);const u=rat(-r.p,r.q),[A,B,C]=coefs(r,u),op=chooseOp(rng);return quadraticIneq(rel(quad(A,B,C),op,0),A,B,C,op,[r,u]);});
 add('qi-zero-factor',qi,'2 · Neúplné kvadratické nerovnice','Vytknutí x',['Druhý nulový bod'],['-3'],([r],rng)=>{const [A,B,C]=coefs(zero,r),op=chooseOp(rng);return quadraticIneq(rel(quad(A,B,C),op,0),A,B,C,op,[zero,r]);});
 qfamily('qi-full','3 · Úplné kvadratické nerovnice','Úplná kvadratická nerovnice','full');
 qfamily('qi-both','3 · Úplné kvadratické nerovnice','Kvadratické členy na obou stranách','both');
 qfamily('qi-fraction','4 · Zlomky','Kvadratická nerovnice se zlomky','fraction',['-1/2','3/2']);
 add('qi-double',qi,'5 · Zvláštní případy','Dvojnásobný nulový bod',['Nulový bod'],['2'],([r],rng)=>{const [A,B,C]=coefs(r,r,rng()<.5?1:-1),op=chooseOp(rng);return quadraticIneq(rel(quad(A,B,C),op,0),A,B,C,op,[r]);});
 add('qi-zero',qi,'5 · Zvláštní případy','Pouze kvadratický člen',[],[],([],rng)=>{const A=signed(rng),op=chooseOp(rng);return quadraticIneq(rel(quad(A,0,0),op,0),A,0,0,op,[zero]);});
 add('qi-no-real',qi,'5 · Zvláštní případy','Záporný diskriminant',[],[],([],rng)=>{const b=signed(rng),k=rng()<.5?1:-1,A=k,B=2*b*k,C=k*(b*b+small(rng)),op=chooseOp(rng);return quadraticIneq(rel(quad(A,B,C),op,0),A,B,C,op,[]);});
 // Each equation is genuinely quadratic. Their difference is linear;
 // substituting that line into one original equation proves completeness.
 function doubleQuadratic(r,u,m,b,kind,rng){
  const X=r+u,Y=m*X+2*b,Q=r*u,k=small(rng);
  const base=kind===0?terms([[1,'x^2'],[1,'y^2'],[-X,'x'],[-Y,'y']]):terms([[1,'x^2'],[-X,'x'],[1,'y']]);
  const N=kind===0?r*r+(m*r+b)**2-X*r-Y*(m*r+b):r*r-X*r+m*r+b-m*r;
  const first=kind===0?eq(base,N):eq(terms([[1,'x^2'],[-X-m,'x'],[1,'y']]),N);
  const second=kind===0?eq(terms([[1,'x^2'],[1,'y^2'],[-X-k*m,'x'],[-Y+k,'y']]),N+k*b):eq(terms([[1,'x^2'],[-X-m-k*m,'x'],[1+k,'y']]),N+k*b);
  return sysres(system(first,second),[s('Odečteme rovnice; kvadratické členy se odečtou.',eq(xy(-k*m,k),k*b)),s('Vyjádříme y.',eq('y',lin(m,b))),s('Dosadíme do první rovnice a upravíme.',eq(product(rat(r),rat(u)),0)),t('Určíme kořeny a dosadíme zpět.','x_1='+r+',\\quad y_1='+ (m*r+b)+',\\quad x_2='+u+',\\quad y_2='+(m*u+b))],[valpair(r,m*r+b),valpair(u,m*u+b)].filter((v,i)=>!i||r!==u));
 }
 add('sm-two-circles','mixedSystems','4 · Dvě kvadratické rovnice','Dvě kružnice – odečtení rovnic',['x₁','x₂'],['-2','3'],(rr,rng)=>{const [r,u]=ints(rr);return doubleQuadratic(r,u,choose(rng,1,3),signed(rng),0,rng);});
 add('sm-two-parabolas','mixedSystems','4 · Dvě kvadratické rovnice','Dvě paraboly – eliminace kvadratických členů',['x₁','x₂'],['-2','3'],(rr,rng)=>{const [r,u]=ints(rr);return doubleQuadratic(r,u,choose(rng,1,3),signed(rng),1,rng);});
 // Stejné pořadí při výběru kapitol i při přístupu k katalogu.
 const chapterOrder=new Map(chapters.map(([id],i)=>[id,i]));
 families.sort((a,b)=>chapterOrder.get(a.chapter)-chapterOrder.get(b.chapter));
 const publicList=families.map(({build,...rest})=>rest);
 function create(id,values,rng=Math.random){
  const p=families.find(x=>x.id===id);if(!p)throw Error('Neznámý typ rovnice.');
  const raw=values??p.defaults;if(raw.length!==p.labels.length)throw Error('Chybí požadovaný výsledek.');
  const output=p.build(raw.map(parse),rng);
  return {...output,id,chapter:p.chapter,title:p.title,group:p.group,values:[...raw]};
 }
 function answerTex(task){
  if(Object.hasOwn(task,'intervals'))return 'K='+unionTex(task.intervals);
  if(Object.hasOwn(task,'interval'))return 'K='+intervalTex(task.interval);
  const xs=task.solutions;if(!xs.length)return 'K=\\varnothing';
  if(xs[0].length===1)return 'K=\\left\\{'+xs.map(x=>texRat(x[0])).join(';\\,')+'\\right\\}';
  return 'K=\\left\\{'+xs.map(x=>'['+x.map(texRat).join(';\\,')+']').join(';\\,')+'\\right\\}';
 }
 return {chapters,catalogue:publicList,create,answerTex,rootText:num,rootValue:value,parse,intervalTex};
});
