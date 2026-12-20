/* Construction problem library. Data is served locally, separately from the canvas. */
(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const dialog=$('exercisesDialog'),content=$('exercisesContent');
 if(!dialog||!content)return;
 const families={tri:'Trojúhelníky',quad:'Čtyřúhelníky'};
 const cache=new Map(), buckets={tri:[],quad:[]};
 const rawPractice=new URLSearchParams(location.search).get('cviceni')||'';
 const practiceId=/^(?:tri|quad)-[a-z0-9][a-z0-9-]{0,62}$/.test(rawPractice)?rawPractice:null;
 const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
 function node(tag,text='',cls=''){
  const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;
 }
 function fill(e,text){
  for(const piece of String(text).split(/(<(?:sub|sup|i)>[^<>]+<\/(?:sub|sup|i)>)/gi)){
   const m=piece.match(/^<(sub|sup|i)>([^<>]+)<\/\1>$/i);
   if(m)e.append(node(m[1].toLowerCase(),m[2]));else e.append(document.createTextNode(piece));
  }
  return e;
 }
 function button(text,fn,cls='btn'){
  const b=node('button',text,cls);b.type='button';b.addEventListener('click',fn);return b;
 }
 function setText(e,lead,text){e.replaceChildren(node('strong',lead+' '));fill(e,text);}
 function read(kind){
  if(cache.has(kind))return cache.get(kind);
  const loaded=fetch('exercises/'+kind+'.json?v=2').then(r=>{
   if(!r.ok)throw Error('Chybí soubor s úlohami.');
   return r.json();
  }).then(data=>{
   if(data.version!==2||!Array.isArray(data.exercises)||!data.exercises.length||!data.exercises.every(p=>p.id.startsWith(kind+'-')&&p.steps.length&&Array.isArray(p.sketch?.points)))throw Error('Neplatný seznam úloh.');
   buckets[kind]=data.exercises;return data.exercises;
  }).catch(err=>{cache.delete(kind);throw err;});
  cache.set(kind,loaded);return loaded;
 }
 let category='tri',selected=null,step=-1,fromPrompt=false,request=0,opener=null,query='';
 function close(){
  ++request;dialog.close();opener?.focus({preventScroll:true});
 }
 $('exercisesClose').addEventListener('click',close);
 dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
 function open(trigger){
  opener=trigger;
  if(!dialog.open)dialog.showModal();
 }
 async function list(){
  const stamp=++request;
  selected=null;step=-1;fromPrompt=false;
  $('exercisesTitle').textContent='Seznam úloh';
  content.replaceChildren();content.scrollTop=0;
  const tabs=node('div','','exercise-categories');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Typ konstrukce');
  for(const kind of Object.keys(families)){
   const tab=button(families[kind],()=>{category=kind;query='';list();},'btn exercise-tab');
   tab.setAttribute('aria-pressed',String(kind===category));tabs.append(tab);
  }
  const input=node('input','','exercise-search');input.type='search';input.placeholder='Hledat úlohu, např. těžnice';input.setAttribute('aria-label','Hledat v seznamu úloh');input.value=query;
  const results=node('div','Načítám úlohy…','exercise-results');results.setAttribute('aria-busy','true');
  content.append(tabs,input,results);
  let rows;
  try{rows=await read(category);}catch{
   if(stamp===request){results.removeAttribute('aria-busy');results.replaceChildren(node('p','Seznam se nepodařilo načíst.'),button('Zkusit znovu',list));}return;
  }
  if(stamp!==request)return;
  results.removeAttribute('aria-busy');
  const showResults=()=>{
   query=input.value;results.replaceChildren();
   const needle=clean(query);
   const filtered=rows.filter(p=>clean((p.title+' '+p.cat+' '+p.prompt).replace(/<\/?i>/gi,'')).includes(needle));
   if(!filtered.length){results.append(node('p','Žádná odpovídající úloha.'));return;}
   const groups=new Map();
   for(const p of filtered){
    if(!groups.has(p.cat))groups.set(p.cat,[]);
    groups.get(p.cat).push(p);
   }
   for(const [name,items] of groups){
    const group=node('section','','exercise-group'); group.append(node('h3',name));
    for(const p of items){
     const choice=button('',()=>{selected=p;step=-1;detail(true);},'exercise-choice');
     choice.append(node('strong',p.title),fill(node('span'),p.prompt));group.append(choice);
    }
    results.append(group);
   }
  };
  input.addEventListener('input',showResults);showResults();
 }
 function figure(p){
  const fig=node('figure','','exercise-sketch');
  const cap=node('figcaption','Náčrtek');
  const NS='http://www.w3.org/2000/svg',green='#137a43',ink='#233652';
  const create=(tag,attrs,parent)=>{const x=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))x.setAttribute(k,String(v));if(parent)parent.append(x);return x;};
  const img=create('svg',{viewBox:'0 0 360 295',role:'img','aria-label':'Náčrtek k úloze '+p.title});
  const pts=new Map(p.sketch.points.map(([k,x,y,label])=>[k,{x:180+x*246,y:146+y*246,label}]));
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  for(const [a,b] of p.sketch.circles){const A=pts.get(a),B=pts.get(b);create('circle',{cx:A.x,cy:A.y,r:dist(A,B),fill:'none',stroke:green,'stroke-width':2.6},img);}
  for(const [a,b,known,helper] of p.sketch.edges){
   const A=pts.get(a),B=pts.get(b);create('line',{x1:A.x,y1:A.y,x2:B.x,y2:B.y,stroke:known?green:ink,'stroke-width':known?3:1.8,'stroke-linecap':'round',...(helper?{'stroke-dasharray':'5 5'}:{})},img);
  }
  for(const [a,b,c] of p.sketch.angles){
   const A=pts.get(a),B=pts.get(b),C=pts.get(c);
   if(Math.min(dist(A,B),dist(C,B))<.1)continue;
   const u=Math.atan2(A.y-B.y,A.x-B.x),v=Math.atan2(C.y-B.y,C.x-B.x);
   const s=(v-u+3*Math.PI)%(2*Math.PI)-Math.PI,r=Math.min(24,dist(A,B)*.37,dist(C,B)*.37);
   const polar=(angle,l)=>[B.x+Math.cos(angle)*l,B.y+Math.sin(angle)*l];
   const q=polar(u,r),z=polar(u+s,r);
   create('path',{d:`M${q.join(' ')} A${r} ${r} 0 0 ${Number(s>0)} ${z.join(' ')}`,fill:'none',stroke:green,'stroke-width':2.6},img);
   if(Math.abs(Math.abs(s)-Math.PI/2)<.01){const [x,y]=polar(u+s/2,r*.60);create('circle',{cx:x,cy:y,r:2,fill:green},img);}
  }
  for(const {x,y,label} of pts.values())if(label){
   create('circle',{cx:x,cy:y,r:2.7,fill:ink},img);
   const tx=x+(x<180?-9:9),ty=y+(y<146?-9:15);
   const t=create('text',{x:tx,y:ty,fill:ink,'font-size':15,'font-weight':690,'text-anchor':x<180?'end':'start'},img);t.textContent=label;
  }
  const lg=node('div','','exercise-legend');lg.append(node('i'),node('span','Zeleně: údaje ze zadání · náčrtek není v měřítku'));
  fig.append(cap,img,lg);return fig;
 }
 function practiceHref(p){
  const url=new URL(location.href);
  url.hash='';url.searchParams.set('cviceni',p.id);return url.href;
 }
 function detail(focusHeading=false){
  if(!selected)return;
  const p=selected;
  $('exercisesTitle').textContent=fromPrompt?'Zadání a náčrtek':'Seznam úloh';
  content.replaceChildren();
  if(!fromPrompt)content.append(button('← Zpět na seznam',list,'btn exercise-back'));
  const detailGrid=node('div','','exercise-detail'),prompt=node('section','','exercise-statement');
  const title=node('h3',p.title);title.tabIndex=-1;
  prompt.append(node('p',families[p.id.split('-')[0]]+' · '+p.cat,'exercise-kicker'),title);
  const task=fill(node('p','','exercise-question'),p.prompt);
  prompt.append(task);
  const actions=node('div','','exercise-actions');
  if(!fromPrompt){
   const solo=node('a','Zkusit vyřešit sám','btn primary');
   solo.href=practiceHref(p);solo.target='_blank';solo.rel='noopener';solo.title='Otevře samostatnou rýsovací plochu v nové kartě';
   if(practiceId===p.id)actions.append(button('Zpět k vlastnímu rýsování',close,'btn primary'));else actions.append(solo);
  }else{
   actions.append(button('Zpět k rýsování',close,'btn primary'));
   actions.append(button('Vložit další náčrtek na plochu',()=>{if(window.GeometryExerciseBoard?.insert(p.sketch))close();}));
  }
  if(step<0)actions.append(button('Postup krok po kroku',()=>{step=0;detail();$('exerciseStepTitle')?.focus();}));
  else actions.append(button('Skrýt postup',()=>{step=-1;detail(true);}));
  prompt.append(actions);
  detailGrid.append(prompt,figure(p));
  content.append(detailGrid);
  if(step>=0){
   const panel=node('section','','exercise-steps');
   const label=node('p','Krok '+(step+1)+' z '+p.steps.length,'exercise-kicker');
   const st=fill(node('h3'),p.steps[step][0]);st.id='exerciseStepTitle';st.tabIndex=-1;
   const body=fill(node('p'),p.steps[step][1]);
   const nav=node('div','','exercise-actions');nav.setAttribute('aria-label','Ovládání postupu');
   const move=d=>{const target=step+d;if(target<0||target>=p.steps.length)return;step=target;detail();$('exerciseStepTitle')?.focus();};
   const prev=button('← Předchozí',()=>move(-1));prev.disabled=step===0;
   const next=button('Další krok →',()=>move(1),'btn primary');next.disabled=step===p.steps.length-1;
   nav.append(prev,next);panel.append(label,st,body,nav);
   if(step===p.steps.length-1){
    const details=node('details','','exercise-notation'); details.append(node('summary','Zápis konstrukce a počet řešení'));
    const ol=node('ol');
    for(const line of p.notation)ol.append(fill(node('li'),line));
    details.append(ol,fill(node('p'),p.discussion));panel.append(details);
   }
   content.append(panel);
   panel.addEventListener('keydown',ev=>{
    if(ev.key!=='ArrowLeft'&&ev.key!=='ArrowRight')return;
    if(ev.altKey||ev.ctrlKey||ev.metaKey)return;
    ev.preventDefault();move(ev.key==='ArrowRight'?1:-1);
   });
  }
  if(focusHeading){content.scrollTop=0;title.focus({preventScroll:true});}
 }
 $('exerciseList').addEventListener('click',()=>{open($('exerciseList'));list();});
 if(practiceId){
  category=practiceId.split('-')[0];
  read(category).then(rows=>{
   const p=rows.find(p=>p.id===practiceId);if(!p)return;
   document.title=p.title+' | Rýsování';
   const label=$('exercisePracticeText');
   label.append(node('strong',p.title),fill(node('span'),p.prompt));
   $('exercisePractice').hidden=false;
   requestAnimationFrame(()=>window.GeometryExerciseBoard?.insert(p.sketch,true));
   $('exerciseShowPrompt').addEventListener('click',()=>{
    ++request;open($('exerciseShowPrompt'));selected=p;step=-1;fromPrompt=true;detail(true);
   });
  }).catch(()=>{
   const label=$('exercisePracticeText');label.textContent='Zadání se nepodařilo načíst. Samostatnou rýsovací plochu můžeš používat dál.';
   $('exercisePractice').hidden=false;$('exerciseShowPrompt').hidden=true;
  });
 }
})();
