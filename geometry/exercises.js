/* Construction problem library. Data is served locally, separately from the canvas. */
(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const dialog=$('exercisesDialog'),content=$('exercisesContent');
 if(!dialog||!content)return;
 const families={bas:'Základní geometrické konstrukce',loci:'Množiny bodů dané vlastnosti',tri:'Trojúhelníky',quad:'Čtyřúhelníky',reg:'Pravidelné mnohoúhelníky',circ:'Kružnice a tečny',axis:'Osová souměrnost',cen:'Středová souměrnost',pos:'Posunutí',rot:'Rotace',hom:'Stejnolehlost'};
 const chapterKey='bernio.geometry.exerciseChapter',variantsKey='bernio.geometry.exerciseRatios';
 const cache=new Map(), replayCache=new Map();
 const params=new URLSearchParams(location.search),V=window.GeometryExerciseVariants,seed=V.seedOf(params.get('varianta'));
 const rawPractice=params.get('cviceni')||'',reviewId=params.get('reseni')||'',requestedList=params.get('ulohy');
 const practiceId=/^(?:tri|quad|reg|bas|circ|axis|cen|pos|rot|hom)-[a-z0-9][a-z0-9-]{0,62}$/.test(rawPractice)?rawPractice:null;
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
 function chapterUrl(kind){
  const u=new URL('./',location.href);u.search='';u.hash='';
  u.searchParams.set('ulohy',kind);return u.href;
 }
 function chapterShare(kind){
  const row=node('div','','exercise-chapter-share');
  const label=node('span','Odkaz na tuto kapitolu','exercise-kicker');
  const input=node('input');input.type='url';input.readOnly=true;input.value=chapterUrl(kind);
  input.setAttribute('aria-label','Odkaz na kapitolu '+families[kind]);
  input.addEventListener('focus',()=>input.select());
  const status=node('span','','exercise-copy-status');status.setAttribute('role','status');
  const copy=button('Kopírovat odkaz',async()=>{
   try{await navigator.clipboard.writeText(input.value);status.textContent='Zkopírováno.';}
   catch(e){input.focus();input.select();status.textContent='Označeno ke zkopírování.';}
  });
  copy.setAttribute('aria-label','Zkopírovat odkaz na kapitolu '+families[kind]);
  row.append(label,input,copy,status);return row;
 }
 function locusArchive(){
  const d=node('details','','exercise-archive');
  d.append(node('summary','Doplňující původní cvičení (archiv)'));
  d.append(node('p','Původní zadání, která zahrnují i úlohy bez nativního postupu. Nativní řešené úlohy jsou výše.'));
  for(const [text,href] of [['Procvičování – 18 úloh','archiv/3A8/mnoziny-ulohy.html'],['Cvičení 3 – 17 úloh','archiv/3A8/mnoziny-cviceni-3.html']]){
   const a=node('a',text,'btn');a.href=href;a.target='_blank';a.rel='noopener';d.append(a);
  }
  return d;
 }
 function button(text,fn,cls='btn'){
  const b=node('button',text,cls);b.type='button';b.addEventListener('click',fn);return b;
 }
 function read(kind){
  if(kind==='bas')return Promise.resolve(window.GeometryBasicExercises.catalogue);
  if(kind==='loci'){
   const b=window.GeometryBasicExercises;
   return Promise.resolve([...b.catalogue.filter(p=>p.locusGroup!==undefined&&p.key!=='locus-thales'),...b.circleCatalogue(true)]);
  }
  if(kind==='reg')return Promise.resolve(window.GeometryRegularExercises.catalogue);
  if(kind==='circ')return Promise.resolve(window.GeometryBasicExercises.circleCatalogue());
  if(['axis','cen','pos','rot','hom'].includes(kind))return Promise.resolve(window.GeometryBasicExercises.symmetryCatalogue(kind));
  if(cache.has(kind))return cache.get(kind);
  const loaded=fetch('exercises/'+kind+'.json?v=8').then(r=>{
   if(!r.ok)throw Error('Chybí soubor s úlohami.');
   return r.json();
  }).then(data=>{
   if(data.version!==2||!Array.isArray(data.exercises)||!data.exercises.length||!data.exercises.every(p=>p.id.startsWith(kind+'-')&&p.steps.length&&Array.isArray(p.sketch?.points)))throw Error('Neplatný seznam úloh.');
   return data.exercises;
  }).catch(err=>{cache.delete(kind);throw err;});
  cache.set(kind,loaded);return loaded;
 }
 const saved=(key,fallback)=>{try{return localStorage.getItem(key)??fallback;}catch{return fallback;}};
 const save=(key,value)=>{try{localStorage.setItem(key,value);}catch{}};
 const chosen=saved(chapterKey,'bas');
 let category=Object.hasOwn(families,chosen)?chosen:'bas',selected=null,request=0,opener=null,query='',basics=null;
 function choose(kind){category=kind;save(chapterKey,kind);}
 function roll(){
  basics=null;
  if(category==='bas')basis();
 }
 function basis(){
  if(!basics)basics=window.GeometryBasicExercises.catalogue;
  return basics;
 }
 const plainExerciseTitle=p=>String(p.title).replace(/^\s*\d+\.\s*/,'');
 const taskKey=p=>p.key||p.id;
 function chapterSections(kind,rows){
  const groups=new Map();
  for(const p of rows){
   if(!groups.has(p.cat))groups.set(p.cat,[]);
   groups.get(p.cat).push(p);
  }
  return [...groups].sort((a,b)=>(a[1][0].locusGroup??0)-(b[1][0].locusGroup??0)).map(([name,items])=>{
   const section=(items,label='',distanceHint=false)=>({label,items,distanceHint});
   if(kind!=='loci'||!items.some(p=>p.distanceMode>=0))return {name,parts:[section(items)]};
   if(items[0].locusGroup===0){
    // Use the application display order, not the old source worksheet numbers.
    const types=[
     ['Body',['locus-point','locus-two-points','locus-two-centers','locus-fixed-radius-centers']],
     ['Přímky',['locus-line','locus-parallel-lines','locus-parallel-distances','locus-crossing-lines','locus-two-line-distances']],
     ['Kružnice',['locus-circle-both','locus-circle-limit','locus-circle-outer','locus-tangent-centers','locus-two-circles','locus-two-circles-tangent']]
    ];
    const parts=types.map(([label,keys])=>section(keys.map(key=>items.find(p=>p.key===key)).filter(Boolean),label,true));
    const known=new Set(parts.flatMap(p=>p.items));
    parts.push(section(items.filter(p=>!known.has(p))));
    return {name,parts};
   }
   const modes=window.GeometryLocusCombinations.modes;
   return {name,parts:[...modes.map((label,mode)=>section(items.filter(p=>p.distanceMode===mode),label)),
    section(items.filter(p=>!Object.hasOwn(modes,p.distanceMode)))]};
  });
 }
 function chapterNumbers(sections){
  return new Map(sections.flatMap(group=>group.parts.flatMap(p=>p.items)).map((p,i)=>[taskKey(p),i+1]));
 }
 function withNumber(p,number){
  return p&&number?{...p,title:number+'. '+plainExerciseTitle(p),number}:p;
 }
 function lookupNumber(kind,rows,p){
  return p?withNumber(p,chapterNumbers(chapterSections(kind,rows)).get(taskKey(p))):null;
 }
 function find(kind,id){
  if(kind==='bas'){
   const basics=window.GeometryBasicExercises,p=basics.find(id);
   if(!p)return Promise.resolve(null);
   const locus=p.locusGroup!==undefined;
   // Preserve the old Thales URL while displaying one canonical exercise in the catalogue.
   if(p.key==='locus-thales')return read('loci').then(rows=>withNumber(p,chapterNumbers(chapterSections('loci',rows)).get('chord-right')));
   return locus?read('loci').then(rows=>lookupNumber('loci',rows,p)):
     Promise.resolve(lookupNumber('bas',basics.catalogue.filter(row=>row.locusGroup===undefined),p));
  }
  if(id==='hom-fixed-point')return read('hom').then(rows=>withNumber(window.GeometryBasicExercises.nativeData(window.GeometryBasicExercises.find(id)).exercise,chapterNumbers(chapterSections('hom',rows)).get('point-preimage')));
  if(kind==='circ'&&window.GeometryBasicExercises.find(id)?.locusGroup!==undefined)kind='loci';
  return read(kind).then(rows=>lookupNumber(kind,rows,rows.find(p=>p.id===id)));
 }

 async function chapterPosition(id,p){
  const kind=p.locusGroup!==undefined?'loci':id.split('-')[0];
  const rows=(await read(kind)).filter(q=>kind!=='bas'||q.locusGroup===undefined);
  const ordered=chapterSections(kind,rows).flatMap(group=>group.parts.flatMap(part=>part.items));
  const canonical=id==='bas-locus-thales'?'circ-chord-right':id==='hom-fixed-point'?'hom-point-preimage':p.id;
  const index=ordered.findIndex(q=>q.id===canonical||taskKey(q)===taskKey(p));
  if(index<0||index+1!==p.number)throw Error('Úloha nebyla v kapitole nalezena.');
  return {chapter:kind,number:index+1,total:ordered.length,previous:ordered[index-1]?.id||null,next:ordered[index+1]?.id||null};
 }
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
  $('exercisesTitle').textContent='Řešené úlohy';
  content.replaceChildren();content.scrollTop=0;
  const tabs=node('div','','exercise-categories');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Typ konstrukce');
  for(const [index,kind] of Object.keys(families).entries()){
   const tab=button('',()=>{choose(kind);query='';list();},'btn exercise-tab');
   const number=node('span',(index+1)+'. ','exercise-chapter-number');number.setAttribute('aria-hidden','true');
   tab.append(number,document.createTextNode(families[kind]));
   tab.setAttribute('aria-pressed',String(kind===category));tabs.append(tab);
  }
  const input=node('input','','exercise-search');input.type='search';input.placeholder=category==='reg'?'Hledat úlohu, např. pětiúhelník':category==='loci'?'Hledat úlohu, např. rovnoběžky':category==='circ'?'Hledat úlohu, např. tečna':'Hledat úlohu, např. těžnice';input.setAttribute('aria-label','Hledat v řešených úlohách');input.value=query;
  const results=node('div','Načítám úlohy…','exercise-results');results.setAttribute('aria-busy','true');
  content.append(tabs,chapterShare(category),input,results);
  if(category==='loci')content.append(locusArchive());
  let rows;
  try{rows=category==='bas'?basis().filter(x=>x.locusGroup===undefined):await read(category);}catch{
   if(stamp===request){results.removeAttribute('aria-busy');results.replaceChildren(node('p','Seznam se nepodařilo načíst.'),button('Zkusit znovu',list));}return;
  }
  if(stamp!==request)return;
  results.removeAttribute('aria-busy');
  const sections=chapterSections(category,rows),numbers=chapterNumbers(sections);
  const showResults=()=>{
   query=input.value;results.replaceChildren();
   const needle=clean(query);
   const found=p=>['polohova','nepolohova'].includes(needle)?!!p.positioned===(needle==='polohova'):
    clean(titleText(plainExerciseTitle(p)+' '+p.cat+' '+(window.GeometryLocusCombinations.modes[p.distanceMode]||'')+' '+p.prompt+' '+(p.n??''))).includes(needle);
   const choiceFor=(p,part)=>{
    const number=numbers.get(taskKey(p));
    const choice=button('',()=>{selected=withNumber(p,number);detail(true);},'exercise-choice');
    choice.dataset.exerciseNumber=number;
    const hint=part.distanceHint?(window.GeometryLocusCombinations.modes[p.distanceMode]||p.method||'Konstrukční úloha'):p.method||(p.positioned?'Polohová úloha':'Nepolohová úloha');
    choice.append(fill(node('strong'),number+'. '+plainExerciseTitle(p)),fill(node('span'),hint));return choice;
   };
   for(const {name,parts} of sections){
    const group=node('section','','exercise-group');
    for(const part of parts){
     const visible=part.items.filter(found);
     if(!visible.length)continue;
     if(!group.firstChild)group.append(node('h3',name));
     if(part.label)group.append(node('h4',part.label,'exercise-locus-mode'));
     group.append(...visible.map(p=>choiceFor(p,part)));
    }
    if(group.firstChild)results.append(group);
   }
   if(!results.firstChild)results.append(node('p','Žádná odpovídající úloha.'));
  };
  input.addEventListener('input',showResults);showResults();
 }
 function guideFor(p){
  const kind=p.id.split('-')[0];
  if(['bas','circ','axis','cen','pos','rot','hom'].includes(kind))return Promise.resolve({frames:window.GeometryBasicExercises.framing(p),exercise:p});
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
 let active=null,activeTicket=0,activeKey=null,nav=null;
 const board=()=>window.GeometryExerciseBoard;
 function bannerError(e){
  $('status').textContent=e.message||'Úlohu se nepodařilo otevřít.';
 }
 const focusPlot=()=>$('plot').focus({preventScroll:true});
 function exerciseUrl(id,mode,variant=0){
  const u=new URL(location.href);u.searchParams.delete('cviceni');u.searchParams.delete('reseni');u.searchParams.delete('ulohy');u.searchParams.delete('varianta');u.searchParams.delete('zadane');const given=board().current();if(given?.givensAvailable)u.searchParams.set('zadane',given.showGivens?'1':'0');
  u.searchParams.set(mode,id);if(V.seedOf(variant))u.searchParams.set('varianta',V.seedOf(variant));
  u.hash=new URLSearchParams({nastaveni:JSON.stringify(board().preferences())});return u.href;
 }
 function exerciseLink(label,id,mode,cls='btn'){
  const link=node('a',label,cls);
  link.href=exerciseUrl(id,mode);link.target='_blank';link.rel='noopener';return link;
 }
 function detail(focusHeading=false){
  if(!selected)return;
  const p=V.prepare(selected,0,window.GeometryBasicExercises);
  $('exercisesTitle').textContent='Řešené úlohy';
  content.replaceChildren(button('← Zpět na seznam',list,'btn exercise-back'));
  const prompt=node('section','','exercise-statement');
  const title=fill(node('h3'),p.title);title.tabIndex=-1;
  prompt.append(node('p',families[p.locusGroup===undefined?p.id.split('-')[0]:'loci']+' · '+p.cat+' · '+(p.distanceMode>=0?window.GeometryLocusCombinations.modes[p.distanceMode]:p.positioned?'Polohová úloha':'Nepolohová úloha'),'exercise-kicker'),title,fill(node('p','','exercise-question'),p.prompt));
  const actions=node('div','','exercise-actions');
  actions.append(exerciseLink('Zkusit vyřešit sám',p.id,'cviceni','btn primary'),
   exerciseLink('Postup krok po kroku',p.id,'reseni'));
  prompt.append(actions);content.append(prompt);
  if(focusHeading){content.scrollTop=0;title.focus({preventScroll:true});}
 }
 $('exerciseList').addEventListener('click',()=>{roll();open($('exerciseList'));list();});
 const solution=$('exerciseShowSolution'),practiceNav=$('exercisePracticeNav');
 solution.addEventListener('click',()=>{
  if(!active)return;
  window.open(exerciseUrl(active.id,'reseni',board().current()?.variantSeed),'_blank','noopener');
 });
 function sameTab(id,mode,variant){
  if(!board().prepareNavigation())return;
  location.assign(exerciseUrl(id,mode,variant));
 }
 $('exerciseGenerate').addEventListener('click',()=>{
  const current=board().current();if(current?.mode!=='guide'||current.id==='cen-fixed-point'||!current.catalogue)return;
  const key='bernio.geometry.lastVariant.'+current.id,next=V.nextSeed(current.variantSeed,saved(key,0));save(key,next);
  sameTab(current.id,'reseni',next);
 });
 window.GeometryExerciseNavigation={
  current:()=>nav?{...nav}:null,
  go(direction){
   const current=board().current();
   if(!current?.catalogue||!nav||nav.id!==current.id||nav.mode!==current.mode||nav.variantSeed!==(current.variantSeed||0))return;
   const id=direction<0?nav.previous:nav.next;
   if(id)sameTab(id,current.mode==='practice'?'cviceni':'reseni',current.variantSeed||0);
  }
 };
 async function sync(){
  const cur=board().current(),practice=cur?.mode==='practice';
  solution.hidden=!practice;practiceNav.hidden=!practice;
  if(!cur||!practice&&!cur.catalogue){
   ++activeTicket;active=null;activeKey=null;nav=null;board().setNavigation(null);return;
  }
  const key=cur.id+'|'+cur.mode+'|'+(cur.variantSeed||0)+'|'+!!cur.catalogue;
  if(activeKey===key)return;
  activeKey=key;const ticket=++activeTicket;active=null;nav=null;board().setNavigation(null);
  solution.disabled=true;
  try{
   const p=await find(cur.id.split('-')[0],cur.id);if(ticket!==activeTicket)return;
   if(!p)throw Error('Zadání nebylo nalezeno.');
   active=p;
   if(practice&&cur.givensAvailable===undefined){
    const legacy=cur.variantSeed?V.prepare(p,cur.variantSeed,window.GeometryBasicExercises):p;
    const input=window.GeometryExerciseGivens.available(legacy)?await guideFor(legacy):{exercise:legacy,frames:null};
    if(ticket!==activeTicket)return;
    board().attachPracticeGivens(input.exercise,input.frames);
   }
   if(cur.catalogue){
    const position=await chapterPosition(cur.id,p);if(ticket!==activeTicket)return;
    nav={...position,id:cur.id,mode:cur.mode,variantSeed:cur.variantSeed||0};
    board().setNavigation(nav);
   }
  }catch(e){if(ticket===activeTicket){activeKey=null;bannerError(e);}}
  finally{if(ticket===activeTicket)solution.disabled=!active;}
 }
 window.addEventListener('geometry:exercise',sync);
 sync();
 // Practice URLs open the assignment directly. A reload keeps the tab-local attempt.
 if(/^(?:tri|quad|reg|bas|circ|axis|cen|pos|rot|hom)-[a-z0-9][a-z0-9-]{0,62}$/.test(reviewId)){
  const kind=reviewId.split('-')[0];
  find(kind,reviewId).then(p=>{
   if(!p)throw Error('Zadání nebylo nalezeno.');
   return guideFor(V.prepare(p,seed,window.GeometryBasicExercises));
  }).then(({exercise,frames})=>board().open(exercise,frames,focusPlot,{isolated:true})).catch(bannerError);
 }else if(practiceId&&!(board().current()?.id===practiceId&&board().current()?.mode==='practice'&&(board().current()?.variantSeed||0)===seed)){
  const kind=practiceId.split('-')[0];
  find(kind,practiceId).then(p=>{
   if(!p)throw Error('Zadání nebylo nalezeno.');
   const prepared=V.prepare(p,seed,window.GeometryBasicExercises);
   return window.GeometryExerciseGivens.available(prepared)?guideFor(prepared):{exercise:prepared,frames:null};
  }).then(({exercise,frames})=>board().open(exercise,null,focusPlot,{isolated:true,practiceFrames:frames})).catch(bannerError);
 }else if(!practiceId&&!location.hash.startsWith('#g2=')&&Object.hasOwn(families,requestedList)){
  choose(requestedList);roll();open($('exerciseList'));list();
 }
})();
