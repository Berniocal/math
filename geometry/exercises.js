/* Construction problem library. Data is served locally, separately from the canvas. */
(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const dialog=$('exercisesDialog'),content=$('exercisesContent');
 if(!dialog||!content)return;
 const families={tri:'Trojúhelníky',quad:'Čtyřúhelníky'};
 const cache=new Map(), replayCache=new Map();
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
  const loaded=fetch('exercises/'+kind+'.json?v=3').then(r=>{
   if(!r.ok)throw Error('Chybí soubor s úlohami.');
   return r.json();
  }).then(data=>{
   if(data.version!==2||!Array.isArray(data.exercises)||!data.exercises.length||!data.exercises.every(p=>p.id.startsWith(kind+'-')&&p.steps.length&&Array.isArray(p.sketch?.points)))throw Error('Neplatný seznam úloh.');
   return data.exercises;
  }).catch(err=>{cache.delete(kind);throw err;});
  cache.set(kind,loaded);return loaded;
 }
 let category='tri',selected=null,fromPrompt=false,request=0,opener=null,query='';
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
  selected=null;fromPrompt=false;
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
     const choice=button('',()=>{selected=p;detail(true);},'exercise-choice');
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
  const NS='http://www.w3.org/2000/svg',red='#bd293b',ink='#233652';
  const create=(tag,attrs,parent)=>{const x=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))x.setAttribute(k,String(v));if(parent)parent.append(x);return x;};
  const img=create('svg',{viewBox:'0 0 360 295',role:'img','aria-label':'Náčrtek k úloze '+p.title});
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
   const A=pts.get(a),B=pts.get(b);const width=known?3:1.8;const D=window.GeometryDashes,recipe=helper?D?.pattern('dashed',52,width):null;
   const stroke={stroke:known?red:ink,'stroke-width':width,'stroke-linecap':'round'};
   create('line',{x1:A.x,y1:A.y,x2:B.x,y2:B.y,...stroke,...(recipe?{'stroke-dasharray':recipe.rhythm.join(' ')}:{})},img);
   if(recipe){
    const hits=[];
    const dx=B.x-A.x,dy=B.y-A.y,n=Math.hypot(dx,dy);
    if(n){const cross=(x,y,X,Y)=>x*Y-y*X;
     for(const [c,d] of p.sketch.edges){
      const C=pts.get(c),E=pts.get(d),ex=E.x-C.x,ey=E.y-C.y,w=cross(dx,dy,ex,ey);
      if(Math.abs(w)<.002)continue;
      const t=cross(C.x-A.x,C.y-A.y,ex,ey)/w,u=cross(C.x-A.x,C.y-A.y,dx,dy)/w;
      if(t>=-1e-6&&t<=1+1e-6&&u>=-1e-6&&u<=1+1e-6)hits.push({x:A.x+dx*t,y:A.y+dy*t});
     }
     for(const [P,Q] of D.straightSpans(A,B,hits,recipe,width))create('line',{x1:P.x,y1:P.y,x2:Q.x,y2:Q.y,...stroke},img);
    }
   }
   if((name||length!==null)&&dist(A,B)>.1){
    const M={x:(A.x+B.x)/2,y:(A.y+B.y)/2},n={x:(A.y-B.y)/dist(A,B),y:(B.x-A.x)/dist(A,B)};
    const sign=(M.x-180)*n.x+(M.y-146)*n.y<0?-1:1;
    const label=name+(length===null?'':(name?' = ':'')+fmt(length)+' cm');
    labels.push([M.x+sign*n.x*17,M.y+sign*n.y*17,label,known?red:ink,!!name]);
   }
  }
  for(const [a,b,c,deg] of p.sketch.angles){
   const A=pts.get(a),B=pts.get(b),C=pts.get(c);
   if(Math.min(dist(A,B),dist(C,B))<.1)continue;
   const u=Math.atan2(A.y-B.y,A.x-B.x),v=Math.atan2(C.y-B.y,C.x-B.x);
   const s=(v-u+3*Math.PI)%(2*Math.PI)-Math.PI,r=Math.min(24,dist(A,B)*.37,dist(C,B)*.37);
   const polar=(angle,l)=>[B.x+Math.cos(angle)*l,B.y+Math.sin(angle)*l];
   const q=polar(u,r),z=polar(u+s,r);
   create('path',{d:`M${q.join(' ')} A${r} ${r} 0 0 ${Number(s>0)} ${z.join(' ')}`,fill:'none',stroke:red,'stroke-width':2.6},img);
   if(Math.abs(Math.abs(s)-Math.PI/2)<.01){const [x,y]=polar(u+s/2,r*.60);create('circle',{cx:x,cy:y,r:2,fill:red},img);}
   if(Number.isFinite(deg)){const [x,y]=polar(u+s/2,r+14);labels.push([x,y,fmt(deg)+'°',red,false]);}
  }
  for(const {x,y,label} of pts.values())if(label){
   create('circle',{cx:x,cy:y,r:2.7,fill:ink},img);
   labels.push([x+(label.includes('_0')?0:x<180?-13:13),y+(label.includes('_0')?18:y<146?-13:14),label,ink,false]);
  }
  const occupied=[];
  for(const [x,y,name,color,italic] of labels){
   const w=Math.min(106,Math.max(14,name.length*7+8));
   const candidates=[[0,0],[0,-15],[0,15],[-17,-8],[17,8],[0,-29],[0,29],[-25,12],[25,-12]];
   let chosen;
   for(const [dx,dy] of candidates){
    const X=Math.max(w/2+3,Math.min(357-w/2,x+dx)),Y=Math.max(9,Math.min(284,y+dy));
    if(!chosen)chosen=[X,Y];
    if(!occupied.some(z=>Math.abs(X-z.x)<(w+z.w)/2&&Math.abs(Y-z.y)<16)){chosen=[X,Y];break;}
   }
   occupied.push({x:chosen[0],y:chosen[1],w});labelAt(...chosen,name,color,italic);
  }
  const lg=node('div','','exercise-legend');lg.append(node('i'),node('span','Červeně: údaje ze zadání · náčrtek není v měřítku'));
  fig.append(cap,img,lg);return fig;
 }
 function guideFor(p){
  const kind=p.id.split('-')[0];
  if(!replayCache.has(kind)){
   replayCache.set(kind,fetch('replays/'+kind+'.json?v=1').then(r=>{if(!r.ok)throw Error('Chybí kroky konstrukce.');return r.json();}).then(r=>r.replays).catch(e=>{replayCache.delete(kind);throw e;}));
  }
  return replayCache.get(kind).then(group=>{
   const data=group?.[p.id];
   if(!data)throw Error('Postup se nepodařilo načíst.');
   return Array.isArray(data)?{frames:data,exercise:p}:{frames:data.frames,exercise:{...p,steps:data.steps,notation:data.notation}};
  });
 }
 let active=null,guide=null,activeTicket=0;
 const board=()=>window.GeometryExerciseBoard;
 function bannerError(e){
  const target=$('exerciseActionError');
  if(target)target.textContent=e.message||'Úlohu se nepodařilo otevřít.';
  else $('status').textContent=e.message||'Úlohu se nepodařilo otevřít.';
 }
 async function start(p,mode){
  const stamp=++request;
  try{
   const ready=mode==='guide'?await guideFor(p):{exercise:p,frames:null};
   if(stamp!==request)return;
   if(dialog.open)close();
   board().open(ready.exercise,ready.frames,()=>{$('plot').focus({preventScroll:true});});
  }catch(e){bannerError(e);}
 }
 function detail(focusHeading=false){
  if(!selected)return;
  const p=selected;
  $('exercisesTitle').textContent=fromPrompt?'Zadání a náčrtek':'Seznam úloh';
  content.replaceChildren();if(!fromPrompt)content.append(button('← Zpět na seznam',list,'btn exercise-back'));
  const detailGrid=node('div','','exercise-detail'),prompt=node('section','','exercise-statement');
  const title=node('h3',p.title);title.tabIndex=-1;
  prompt.append(node('p',families[p.id.split('-')[0]]+' · '+p.cat,'exercise-kicker'),title,fill(node('p','','exercise-question'),p.prompt));
  const actions=node('div','','exercise-actions');
  if(!fromPrompt){
   actions.append(button('Zkusit vyřešit sám',()=>start(p,'practice'),'btn primary'));
   actions.append(button('Postup krok po kroku',()=>start(p,'guide')));
  }else{
   actions.append(button('Zpět k rýsování',close,'btn primary'));
   if(!board().current()?.total){
    actions.append(button('Vložit náčrtek na plochu',()=>{if(board().insert(p.sketch))close();}));
    actions.append(button('Podívat se na řešení',()=>start(p,'guide')));
   }
  }
  const error=node('p','','exercise-error');error.id='exerciseActionError';error.setAttribute('role','status');
  prompt.append(actions,error);detailGrid.append(prompt,figure(p));content.append(detailGrid);
  if(focusHeading){content.scrollTop=0;title.focus({preventScroll:true});}
 }
 $('exerciseList').addEventListener('click',()=>{open($('exerciseList'));list();});
 $('exerciseShowPrompt').addEventListener('click',()=>{
  if(!active)return;
  ++request;open($('exerciseShowPrompt'));selected=active;fromPrompt=true;detail(true);
 });
 $('exerciseShowSolution').addEventListener('click',()=>{if(active)start(active,'guide');});
 const move=d=>{const x=board().current();if(x?.total)board().step(Math.max(0,Math.min(x.total,x.index+d)));};
 $('exerciseGuidePrev').addEventListener('click',()=>move(-1));
 $('exerciseGuideNext').addEventListener('click',()=>move(1));
 async function sync(){
  const cur=board().current(),panel=$('exercisePractice');panel.hidden=!cur;
  if(!cur){active=null;guide=null;++activeTicket;return;}
  if(active?.id!==cur.id||!!guide!==!!cur.total){
   const ticket=++activeTicket;
   try{
    const rows=await read(cur.id.split('-')[0]);if(ticket!==activeTicket)return;
    const p=rows.find(p=>p.id===cur.id);if(!p)throw Error('Zadání nebylo nalezeno.');
    const ready=cur.total?await guideFor(p):null;if(ticket!==activeTicket)return;
    active=p;guide=ready?.exercise||null;
    const label=$('exercisePracticeText');label.replaceChildren(node('strong',p.title),fill(node('span'),p.prompt));
    $('exerciseGuideList').replaceChildren();
    if(guide){
     guide.steps.forEach((s,i)=>{
      const li=node('li'),b=button('',()=>board().step(i+1),'btn');
      b.dataset.exerciseStep=String(i+1);
      fill(b,s[0]+': '+s[1]);li.append(b);$('exerciseGuideList').append(li);
     });
     $('exerciseGuideDiscussion').replaceChildren();fill($('exerciseGuideDiscussion'),guide.discussion);
    }
   }catch(e){bannerError(e);return;}
  }
  const now=board().current();if(!now||now.id!==active?.id)return;
  $('exerciseShowSolution').hidden=!!now.total;
  $('exerciseGuideControls').hidden=!now.total;
  if(now.total){
   $('exerciseGuidePrev').disabled=now.index<=0;$('exerciseGuideNext').disabled=now.index>=now.total;
   $('exerciseGuidePosition').value=now.index+' / '+now.total;
   const txt=$('exerciseGuideStep');txt.replaceChildren();
   fill(txt,now.index&&guide?.steps[now.index-1]?guide.steps[now.index-1].join(': '):'Začni šipkou doprava.');
   for(const b of $('exerciseGuideList').querySelectorAll('button')){
    if(+b.dataset.exerciseStep===now.index)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');
   }
  }
 }
 window.addEventListener('geometry:exercise',sync);
 sync();
 // Old external links can still be opened; new exercise actions no longer create tabs.
 if(practiceId&&!board().current()){
  category=practiceId.split('-')[0];
  read(category).then(rows=>{const p=rows.find(x=>x.id===practiceId);if(!p)return;
   open($('exerciseList'));selected=p;detail(true);
  }).catch(bannerError);
 }
})();
