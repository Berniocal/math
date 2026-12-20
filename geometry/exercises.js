/* Construction problem library. Data is served locally, separately from the canvas. */
(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const dialog=$('exercisesDialog'),content=$('exercisesContent');
 if(!dialog||!content)return;
 const families={tri:'Trojúhelníky',quad:'Čtyřúhelníky',reg:'Pravidelné mnohoúhelníky'};
 const cache=new Map(), replayCache=new Map();
 const params=new URLSearchParams(location.search);
 const rawPractice=params.get('cviceni')||'',reviewId=params.get('reseni')||'',requestedList=params.get('ulohy');
 const practiceId=/^(?:tri|quad|reg)-[a-z0-9][a-z0-9-]{0,62}$/.test(rawPractice)?rawPractice:null;
 const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
 function node(tag,text='',cls=''){
  const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;
 }
 const titleText=text=>String(text).replace(/<\/?(?:sub|sup|i)>/gi,'');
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
  if(kind==='reg')return Promise.resolve(window.GeometryRegularExercises.catalogue);
  if(cache.has(kind))return cache.get(kind);
  const loaded=fetch('exercises/'+kind+'.json?v=3').then(r=>{
   if(!r.ok)throw Error('Chybí soubor s úlohami.');
   return r.json();
  }).then(data=>{
   if(data.version!==2||!Array.isArray(data.exercises)||!data.exercises.length||!data.exercises.every(p=>p.id.startsWith(kind+'-')&&p.steps.length&&Array.isArray(p.sketch?.points)))throw Error('Neplatný seznam úloh.');
   return data.exercises;
  }).catch(err=>{cache.delete(kind);throw err;});
  cache.set(kind,loaded);return loaded;
 }
 let category='tri',selected=null,request=0,opener=null,query='';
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
  selected=null;
  $('exercisesTitle').textContent='Seznam úloh';
  content.replaceChildren();content.scrollTop=0;
  const tabs=node('div','','exercise-categories');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Typ konstrukce');
  for(const kind of Object.keys(families)){
   const tab=button(families[kind],()=>{category=kind;query='';list();},'btn exercise-tab');
   tab.setAttribute('aria-pressed',String(kind===category));tabs.append(tab);
  }
  const input=node('input','','exercise-search');input.type='search';input.placeholder=category==='reg'?'Hledat úlohu, např. pětiúhelník':'Hledat úlohu, např. těžnice';input.setAttribute('aria-label','Hledat v seznamu úloh');input.value=query;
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
   const filtered=rows.filter(p=>clean(titleText(p.title+' '+p.cat+' '+p.prompt+' '+(p.n??''))).includes(needle));
   if(!filtered.length){results.append(node('p','Žádná odpovídající úloha.'));return;}
   const groups=new Map();
   for(const p of filtered){
    if(!groups.has(p.cat))groups.set(p.cat,[]);
    groups.get(p.cat).push(p);
   }
   for(const [name,items] of groups){
    const group=node('section','','exercise-group'); group.append(node('h3',name));
    for(const p of items){
     const choice=button('',()=>{selected=p;detail(true);},'exercise-choice');
     choice.append(fill(node('strong'),p.title),fill(node('span'),p.method||p.prompt));group.append(choice);
    }
    results.append(group);
   }
  };
  input.addEventListener('input',showResults);showResults();
 }
 function figure(p){
  const fig=node('figure','','exercise-sketch');
  const cap=node('figcaption','Náčrtek');
  const NS='http://www.w3.org/2000/svg',red='#bd293b',ink='#233652';
  const create=(tag,attrs,parent)=>{const x=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))x.setAttribute(k,String(v));if(parent)parent.append(x);return x;};
  const img=create('svg',{viewBox:'0 0 360 295',role:'img','aria-label':'Náčrtek k úloze '+titleText(p.title)});
  const pts=new Map(p.sketch.points.map(([k,x,y,label])=>[k,{x:180+x*246,y:146+y*246,label}]));
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  for(const [a,b] of p.sketch.circles){const A=pts.get(a),B=pts.get(b);create('circle',{cx:A.x,cy:A.y,r:dist(A,B),fill:'none',stroke:red,'stroke-width':2.6},img);}
  const fmt=n=>n.toLocaleString('cs-CZ',{maximumFractionDigits:2});
  const labelAt=(x,y,label,color=ink,italic=false)=>{
   const t=create('text',{x,y,fill:color,'font-size':14,'font-weight':640,'text-anchor':'middle','dominant-baseline':'central','paint-order':'stroke',stroke:'white','stroke-width':3,'font-style':italic?'italic':'normal'},img);
   t.textContent=label.replace(/_0/g,'₀').replace(/_([a-z])/,(_,l)=>({a:'ₐ',e:'ₑ',h:'ₕ',i:'ᵢ',k:'ₖ',l:'ₗ',m:'ₘ',n:'ₙ',o:'ₒ',p:'ₚ',s:'ₛ',t:'ₜ',u:'ᵤ',v:'ᵥ',x:'ₓ'}[l]||l));return t;
  };
  const labels=[];
  for(const [a,b,known,helper,name='',length=null] of p.sketch.edges){
   const A=pts.get(a),B=pts.get(b),width=known?3:helper?1.15:1.8;
   create('line',{x1:A.x,y1:A.y,x2:B.x,y2:B.y,stroke:known?red:ink,'stroke-width':width,'stroke-linecap':'round'},img);
   if((name||length!==null)&&dist(A,B)>.1){
    const M={x:(A.x+B.x)/2,y:(A.y+B.y)/2},n={x:(A.y-B.y)/dist(A,B),y:(B.x-A.x)/dist(A,B)};
    const sign=(M.x-180)*n.x+(M.y-146)*n.y<0?-1:1;
    const label=name+(length===null?'':(name?' = ':'')+fmt(length)+' cm');
    labels.push([M.x+sign*n.x*17,M.y+sign*n.y*17,label,known?red:ink,!!name]);
   }
  }
  const angleSegments=[];
  for(const [a,b,c,deg] of p.sketch.angles){
   const A=pts.get(a),B=pts.get(b),C=pts.get(c);
   if(Math.min(dist(A,B),dist(C,B))<.1)continue;
   const u=Math.atan2(A.y-B.y,A.x-B.x),v=Math.atan2(C.y-B.y,C.x-B.x);
   const s=(v-u+3*Math.PI)%(2*Math.PI)-Math.PI,r=Math.min(24,dist(A,B)*.37,dist(C,B)*.37);
   const polar=(angle,l)=>[B.x+Math.cos(angle)*l,B.y+Math.sin(angle)*l];
   const q=polar(u,r),z=polar(u+s,r);
   angleSegments.push(...window.GeometryExerciseReplay.curveSegments(B,r,u,s));
   create('path',{d:`M${q.join(' ')} A${r} ${r} 0 0 ${Number(s>0)} ${z.join(' ')}`,fill:'none',stroke:red,'stroke-width':2.6},img);
   if(Math.abs(Math.abs(s)-Math.PI/2)<.01){const [x,y]=polar(u+s/2,r*.60);create('circle',{cx:x,cy:y,r:2,fill:red},img);}
   if(Number.isFinite(deg)){const [x,y]=polar(u+s/2,r+14);labels.push([x,y,fmt(deg)+'°',red,false]);}
  }
  for(const {x,y,label} of pts.values())if(label){
   create('circle',{cx:x,cy:y,r:2.7,fill:ink},img);
   labels.push([x+(label.includes('_0')?0:x<180?-13:13),y+(label.includes('_0')?18:y<146?-13:14),label,ink,false]);
  }
  const segments=[...p.sketch.edges.map(([a,b])=>[pts.get(a),pts.get(b)]),...angleSegments];
  for(const [a,b] of p.sketch.circles){
   const A=pts.get(a),B=pts.get(b),r=dist(A,B);
   segments.push(...window.GeometryExerciseReplay.curveSegments(A,r,0,Math.PI*2));
  }
  const specs=labels.map(([x,y,name])=>({x,y,w:Math.max(14,name.length*8+5),h:19}));
  const placements=window.GeometryExerciseReplay.placeLabels(specs,segments,{x:4,y:6,right:356,bottom:289});
  labels.forEach(([x,y,name,color,italic],i)=>{const a=placements[i];labelAt(a.x,a.y,name,color,italic);});
  const lg=node('div','','exercise-legend');lg.append(node('i'),node('span','Červeně: údaje ze zadání · náčrtek není v měřítku'));
  fig.append(cap,img,lg);return fig;
 }
 function guideFor(p){
  const kind=p.id.split('-')[0];
  if(kind==='reg')return Promise.resolve({frames:window.GeometryRegularExercises.framing(),exercise:p});
  if(!replayCache.has(kind)){
   replayCache.set(kind,fetch('replays/'+kind+'.json?v=1').then(r=>{if(!r.ok)throw Error('Chybí kroky konstrukce.');return r.json();}).then(r=>r.replays).catch(e=>{replayCache.delete(kind);throw e;}));
  }
  return replayCache.get(kind).then(group=>{
   const data=group?.[p.id];
   if(!data)throw Error('Postup se nepodařilo načíst.');
   return Array.isArray(data)?{frames:data,exercise:p}:{frames:data.frames,exercise:{...p,steps:data.steps,notation:data.notation}};
  });
 }
 let active=null,activeTicket=0;
 const board=()=>window.GeometryExerciseBoard;
 function bannerError(e){
  $('status').textContent=e.message||'Úlohu se nepodařilo otevřít.';
 }
 const focusPlot=()=>$('plot').focus({preventScroll:true});
 function exerciseUrl(id,mode){
  const u=new URL(location.href);u.searchParams.delete('cviceni');u.searchParams.delete('reseni');u.searchParams.delete('ulohy');
  u.searchParams.set(mode,id);
  u.hash=new URLSearchParams({nastaveni:JSON.stringify(board().preferences())});return u.href;
 }
 function exerciseLink(label,id,mode,cls='btn'){
  const link=node('a',label,cls);
  link.href=exerciseUrl(id,mode);link.target='_blank';link.rel='noopener';return link;
 }
 function detail(focusHeading=false){
  if(!selected)return;
  const p=selected;
  $('exercisesTitle').textContent='Seznam úloh';
  content.replaceChildren(button('← Zpět na seznam',list,'btn exercise-back'));
  const detailGrid=node('div','','exercise-detail'),prompt=node('section','','exercise-statement');
  const title=fill(node('h3'),p.title);title.tabIndex=-1;
  prompt.append(node('p',families[p.id.split('-')[0]]+' · '+p.cat,'exercise-kicker'),title,fill(node('p','','exercise-question'),p.prompt));
  if(p.note)prompt.append(node('p',p.note,'hint'));
  const actions=node('div','','exercise-actions');
  actions.append(exerciseLink('Zkusit vyřešit sám',p.id,'cviceni','btn primary'),
   exerciseLink('Postup krok po kroku',p.id,'reseni'));
  prompt.append(actions);detailGrid.append(prompt,figure(p));content.append(detailGrid);
  if(focusHeading){content.scrollTop=0;title.focus({preventScroll:true});}
 }
 $('exerciseList').addEventListener('click',()=>{open($('exerciseList'));list();});
 const solution=$('exerciseShowSolution');
 solution.addEventListener('click',()=>{
  if(!active)return;
  window.open(exerciseUrl(active.id,'reseni'),'_blank','noopener');
 });
 async function sync(){
  const cur=board().current(),ticket=++activeTicket;
  solution.hidden=cur?.mode!=='practice';
  if(solution.hidden){active=null;return;}
  if(active?.id===cur.id)return;
  solution.disabled=true;
  try{
   const rows=await read(cur.id.split('-')[0]);if(ticket!==activeTicket)return;
   active=rows.find(p=>p.id===cur.id)||null;
   if(!active)throw Error('Zadání nebylo nalezeno.');
  }catch(e){if(ticket===activeTicket)bannerError(e);}
  finally{if(ticket===activeTicket)solution.disabled=!active;}
 }
 window.addEventListener('geometry:exercise',sync);
 sync();
 // Practice URLs open the assignment directly. A reload keeps the tab-local attempt.
 if(/^(?:tri|quad|reg)-[a-z0-9][a-z0-9-]{0,62}$/.test(reviewId)){
  const kind=reviewId.split('-')[0];
  read(kind).then(rows=>{
   const p=rows.find(x=>x.id===reviewId);if(!p)throw Error('Zadání nebylo nalezeno.');
   return guideFor(p);
  }).then(({exercise,frames})=>board().open(exercise,frames,focusPlot,{isolated:true})).catch(bannerError);
 }else if(practiceId&&!board().current()){
  category=practiceId.split('-')[0];
  read(category).then(rows=>{
   const p=rows.find(x=>x.id===practiceId);
   if(!p)throw Error('Zadání nebylo nalezeno.');
   board().open(p,null,focusPlot,{isolated:true});
  }).catch(bannerError);
 }else if(!practiceId&&!location.hash.startsWith('#g2=')&&Object.hasOwn(families,requestedList)){
  category=requestedList;open($('exerciseList'));list();
 }
})();
