/* Parametrická knihovna školních rovnic. Příklady jsou vytvořené od přesných
   požadovaných kořenů, nikoli odhadnuté z náhodné rovnice. */
((host,factory)=>{const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else host.EquationExerciseLibrary=api;})(globalThis,()=>{
 'use strict';
 const chapters=[['linear','Lineární rovnice'],['quadratic','Kvadratické rovnice'],['linearSystems','Soustavy lineárních rovnic'],['mixedSystems','Soustavy lineární a kvadratické rovnice']];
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
 add('lin-fractions','linear','4 · Zlomky a složitější úpravy','Zlomky s různými jmenovateli',['x'],['3/2'],([r],rng)=>{
  const d=choose(rng,2,4),f=d+1,a=r.q*small(rng),c=r.q*choose(rng,1,3),b=signed(rng),e=signed(rng),A=f*a+d*c,N=A*r.p/r.q+f*b+d*e;
  return lres(eq(frac(lin(a,b),d)+'+'+frac(lin(c,e),f),frac(N,d*f)),[s('Vynásobíme celou rovnici společným jmenovatelem '+d*f+'.',eq(f+'*('+lin(a,b)+')+'+d+'*('+lin(c,e)+')',N)),s('Roznásobíme a sečteme podobné členy.',eq(lin(A,f*b+d*e),N)),...combineLinear(A,N-f*b-d*e,r)],r);
 });
 add('lin-fraction-minus','linear','4 · Zlomky a složitější úpravy','Odčítání lomených výrazů',['x'],['-3/2'],([r],rng)=>{
  const d=choose(rng,2,4),f=d+1,a=r.q*choose(rng,3,5),c=r.q,b=signed(rng),e=signed(rng),A=f*a-d*c,N=A*r.p/r.q+f*b-d*e;
  return lres(eq(frac(lin(a,b),d)+'-'+frac(lin(c,e),f),frac(N,d*f)),[s('Vynásobíme společným jmenovatelem '+d*f+'.',eq(f+'*('+lin(a,b)+')-'+d+'*('+lin(c,e)+')',N)),s('Roznásobíme, včetně záporného znaménka.',eq(lin(A,f*b-d*e),N)),...combineLinear(A,N-f*b+d*e,r)],r);
 });
 add('lin-squares','linear','4 · Zlomky a složitější úpravy','Dvě druhé mocniny, kvadratické členy se odečtou',['x'],['-2'],([r],rng)=>{
  const c=signed(rng),b=c+r.q*choose(rng,1,3),A=2*(b-c),C=b*b-c*c,N=A*r.p/r.q+C;
  return lres(eq('('+lin(1,b)+')^2-('+lin(1,c)+')^2',N),[s('Umocníme obě závorky.',eq('('+quad(1,2*b,b*b)+')-('+quad(1,2*c,c*c)+')',N)),s('Kvadratické členy se navzájem odečtou.',eq(lin(A,C),N)),...combineLinear(A,N-C,r)],r);
 });
 add('quad-product','quadratic','1 · Součinový tvar','Dvě závorky – součin rovný nule',['x₁','x₂'],['-2','3'],([r,u],rng)=>{
  const k=choose(rng,1,4),p=product(r,u);return qres(eq((k===1?'':k+'*')+p,0),[s('Nenulový číselný koeficient můžeme vydělit.',eq(p,0)),t('Součin je nulový, když je alespoň jeden činitel nula.',lin(r.q,-r.p).replaceAll('*','')+'=0\\quad\\text{nebo}\\quad '+lin(u.q,-u.p).replaceAll('*','')+'=0'),t('Vyřešíme obě lineární rovnice.','x_1='+texRat(r)+',\\quad x_2='+texRat(u))],[r,u]);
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
 add('quad-double','quadratic','3 · Úplné kvadratické rovnice','Dvojnásobný kořen',['x'],['-3'],([r],rng)=>{
  const k=small(rng),[A,B,C]=coefs(r,r,k);return qres(eq(quad(A,B,C),0),[t('Diskriminant je nulový.','D=('+B+')^2-4\\cdot'+A+'\\cdot'+C+'=0'),t('Vychází jeden dvojnásobný kořen.','x=\\frac{'+(-B)+'}{'+(2*A)+'}='+texRat(r))],[r]);
 });
 add('quad-brackets','quadratic','4 · Závorky a zlomky','Kvadratická rovnice se závorkou na druhou',['x₁','x₂'],['-3','2'],([r,u],rng)=>{
  const [A,B,C]=coefs(r,u,choose(rng,1,2)),d=signed(rng),e=B-2*A*d,f=A*d*d-C;
  const calc=eq((A===1?'':A+'*')+'('+lin(1,d)+')^2'+(e===0?'':(e<0?'-':'+')+terms([[Math.abs(e),'x']])),f);
  return qres(calc,[s('Použijeme vzorec pro druhou mocninu dvojčlenu.',eq(quad(A,2*A*d+e,A*d*d),f)),...quadraticSteps(A,B,C,r,u)],[r,u]);
 });
 add('quad-fractions','quadratic','4 · Závorky a zlomky','Kvadratická rovnice se zlomkovými členy',['x₁','x₂'],['-1/2','3/2'],([r,u],rng)=>{
  fullRoots(r,u);const [a,b,c]=coefs(r,u,choose(rng,1,2));const A=6*a,B=6*b,C=6*c;const calc=eq(frac(quad(A/3,0,0),2)+'+'+frac(lin(B/2,0),3),frac(-C,6));
  return qres(calc,[s('Vynásobíme celou rovnici šesti a převedeme členy na levou stranu.',eq(quad(A,B,C),0)),s('Vydělíme rovnici šesti.',eq(quad(a,b,c),0)),...quadraticSteps(a,b,c,r,u).slice(1)],[r,u]);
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
 add('sl-three','linearSystems','3 · Tři neznámé','Soustava tří lineárních rovnic',['x','y','z'],['1','-2','3'],(rr,rng)=>{
  const [x,y,z]=ints(rr),a=small(rng),b=small(rng),m=x+y+z,n=x-y+z,p=a*y+b*z;
  const calc=system(eq(xyz(1,1,1),m),eq(xyz(1,-1,1),n),eq(xyz(0,a,b),p));
  return sysres(calc,[s('Od první rovnice odečteme druhou.',eq('2*y',m-n)),s('Určíme y.','y='+y),s('Dosadíme do třetí rovnice.',eq(lin(b,0,'z'),p-a*y)),s('Určíme z.','z='+z),s('Dosadíme y a z do první rovnice.',eq('x',m-y-z)),t('Zapíšeme výslednou trojici.','x='+x+',\\quad y='+y+',\\quad z='+z)],[[rat(x),rat(y),rat(z)]]);
 });
 function parabolaSystem(rr,rng,swap){
  const [x1,y1,x2,y2]=ints(rr),u1=swap?y1:x1,u2=swap?y2:x2,v1=swap?x1:y1,v2=swap?x2:y2;requireDifferent(u1,u2);
  const u=swap?'y':'x',v=swap?'x':'y';let A=-(v2-v1),B=u2-u1,C=A*u1+B*v1;const g=gcd(gcd(A,B),C);A/=g;B/=g;C/=g;if(B<0){A=-A;B=-B;C=-C}
  const k=choose(rng,1,3),S=u1+u2,P=u1*u2,bl=terms([[A,u],[B,v]]),left=terms([[B,v]]),right=quad(k,-k*S-A,C+k*P,u);
  const calc=system(eq(bl,C),eq(left,right)),step1=eq(left,lin(-A,C,u)),step2=eq(lin(-A,C,u),right),step3=eq(quad(k,-k*S,k*P,u),0);
  return sysres(calc,[s('Z lineární rovnice vyjádříme člen s druhou neznámou.',step1),s('Dosadíme jej do kvadratické rovnice.',step2),s('Převedeme všechny členy na jednu stranu.',step3),s('Rozložíme na součin.',eq(product(rat(u1),rat(u2),u),0)),t('Získáme kořeny.',u+'_1='+u1+',\\quad '+u+'_2='+u2),t('Dosadíme do lineární rovnice.',v+'_1=\\frac{'+C+'-('+A+')\\cdot('+u1+')}{'+B+'}='+v1+',\\quad '+v+'_2=\\frac{'+C+'-('+A+')\\cdot('+u2+')}{'+B+'}='+v2),t('Obě uspořádané dvojice splňují obě rovnice.','(x_1;y_1)=('+x1+';'+y1+'),\\quad (x_2;y_2)=('+x2+';'+y2+')')],[valpair(x1,y1),valpair(x2,y2)]);
 }
 add('sm-parabola','mixedSystems','1 · Dosazovací metoda','Přímka a parabola – kvadratický člen x²',['x₁','y₁','x₂','y₂'],['-2','1','3','6'],(r,rng)=>parabolaSystem(r,rng,false));
 add('sm-parabola-y','mixedSystems','1 · Dosazovací metoda','Přímka a parabola – kvadratický člen y²',['x₁','y₁','x₂','y₂'],['2','-1','-2','3'],(r,rng)=>parabolaSystem(r,rng,true));
 add('sm-product','mixedSystems','2 · Součin a druhé mocniny','Součet a součin dvou neznámých',['x₁','x₂'],['2','5'],(rr,rng)=>{
  const [r,u]=ints(rr),S=r+u,P=r*u,k=choose(rng,1,3);const calc=system(eq(xy(1,1),S),eq(k===1?'x*y':k+'*x*y',k*P));
  return sysres(calc,[s('Z první rovnice vyjádříme y.',eq('y',lin(-1,S))),s('Dosadíme do druhé rovnice.',eq((k===1?'':k+'*')+'x*('+lin(-1,S)+')',k*P)),s('Roznásobíme, vydělíme nenulovým koeficientem a upravíme.',eq(quad(1,-S,P),0)),s('Rozložíme kvadratický výraz na součin.',eq(product(rat(r),rat(u)),0)),t('Určíme kořeny.','x_1='+r+',\\quad x_2='+u),t('Dosadíme jednotlivé kořeny do lineární rovnice.','y_1='+S+'-('+r+')='+u+',\\quad y_2='+S+'-('+u+')='+r)],[valpair(r,u),valpair(u,r)].filter((v,i,a)=>i===0||r!==u));
 });
 add('sm-circle','mixedSystems','2 · Součin a druhé mocniny','Přímka a kružnice',['x₁','x₂'],['2','-3'],(rr,rng)=>{
  const [r,u]=ints(rr),S=r+u,Q=r*r+u*u;if(Q===0)throw Error('Zvol alespoň jeden nenulový kořen.');const k=choose(rng,1,3);
  const calc=system(eq(xy(1,-1),S),eq(terms([[k,'x^2'],[k,'y^2']]),k*Q));
  return sysres(calc,[s('Z lineární rovnice vyjádříme y.',eq('y',lin(1,-S))),s('Dosadíme do druhé rovnice a vydělíme nenulovým koeficientem.',eq('x^2+('+lin(1,-S)+')^2',Q)),s('Roznásobíme závorku.',eq(quad(2,-2*S,S*S),Q)),s('Upravíme na základní tvar a vydělíme dvěma.',eq(quad(1,-S,r*u),0)),s('Rozložíme na součin.',eq(product(rat(r),rat(u)),0)),t('Určíme kořeny.','x_1='+r+',\\quad x_2='+u),t('Dosadíme do lineární rovnice.','y_1='+r+'-('+S+')='+(-u)+',\\quad y_2='+u+'-('+S+')='+(-r))],[valpair(r,-u),valpair(u,-r)].filter((v,i)=>i===0||r!==u));
 });
 const publicList=families.map(({build,...rest})=>rest);
 function create(id,values,rng=Math.random){
  const p=families.find(x=>x.id===id);if(!p)throw Error('Neznámý typ rovnice.');
  const raw=values??p.defaults;if(raw.length!==p.labels.length)throw Error('Chybí požadovaný výsledek.');
  const output=p.build(raw.map(parse),rng);
  return {...output,id,chapter:p.chapter,title:p.title,group:p.group,values:[...raw]};
 }
 function answerTex(task){
  const xs=task.solutions;if(!xs.length)return 'K=\\varnothing';
  if(xs[0].length===1)return 'K=\\left\\{'+xs.map(x=>texRat(x[0])).join(';\\,')+'\\right\\}';
  return 'K=\\left\\{'+xs.map(x=>'('+x.map(texRat).join(';\\,')+')').join(';\\,')+'\\right\\}';
 }
 return {chapters,catalogue:publicList,create,answerTex,rootText:num,rootValue:value,parse};
});
