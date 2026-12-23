/* Knihovna využívá stávající editor a jeho generátor; nezasahuje do solveru. */
(()=>{
 'use strict';
 const lib=window.EquationExerciseLibrary,$=id=>document.getElementById(id);
 const dialog=$('equationExercises'),content=$('equationExercisesContent'),launch=$('equationExercisesLaunch');
 if(!lib||!dialog||!content||!launch)return;
 const key='bernio.math.equationExerciseChapter';
 const saved=()=>{try{return localStorage.getItem(key);}catch{return null;}};
 const saveChapter=k=>{try{localStorage.setItem(key,k);}catch{}};
 const p=new URLSearchParams(location.search);
 const requested=p.get('ulohy');const chapterIds=lib.chapters.map(x=>x[0]);
 let chapter=chapterIds.includes(requested)?requested:chapterIds.includes(saved())?saved():'linear',current=null,showSteps=false,showTargets=false,notice='',draftValues=null;
 const node=(tag,text='',cls='')=>{const el=document.createElement(tag);if(text)el.textContent=text;if(cls)el.className=cls;return el;};
 function button(label,fn,cls='eq-ex-button'){const el=node('button',label,cls);el.type='button';el.addEventListener('click',fn);return el;}
 function seed(str){let n=2166136261;for(const c of str)n=Math.imul(n^c.charCodeAt(0),16777619)>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
 const example=id=>lib.create(id,undefined,seed(id));
 function tex(calc){return wordEquationLatex(calc);}
 function formula(calc,cls='eq-ex-formula',display=true,alreadyTex=false){
  const el=node('div','',cls);const raw=alreadyTex?calc:tex(calc);
  el.textContent=(display?'\\[':'\\(')+raw+(display?'\\]':'\\)');
  // The actual math notation is visible even if the existing external MathJax is unavailable.
  el.dataset.plain=alreadyTex?calc:prettifyUnitCoefficientsCalc(calc).replace(/(\d)\*(?=[xyz]|\((?![+-]?\d+\)))/g,'$1').replaceAll('*','·').replaceAll('\n','; ');
  return el;
 }
 function fallback(container){for(const e of container.querySelectorAll('[data-plain]'))if(!e.querySelector('mjx-container')){e.textContent=e.dataset.plain;}}
 // The shared chapter can open before the deferred MathJax script runs.
 function typeset(container){
  if(!container.isConnected)return;
  if(window.MathJax?.startup?.promise){
   MathJax.startup.promise.then(()=>{if(container.isConnected){if(MathJax.typesetPromise)return MathJax.typesetPromise([container]);fallback(container);}}).catch(()=>fallback(container));
  }else if(window.MathJax?.typesetPromise){MathJax.typesetPromise([container]).catch(()=>fallback(container));}
  else if(document.readyState==='loading')window.addEventListener('DOMContentLoaded',()=>typeset(container),{once:true});
  else if(document.readyState!=='complete')window.addEventListener('load',()=>typeset(container),{once:true});
  else fallback(container);
 }
 function chapterUrl(kind){const u=new URL('./',location.href);u.searchParams.set('ulohy',kind);return u.href;}
 function close(){dialog.close();launch.focus({preventScroll:true});}
 function open(){if(!dialog.open){hideKb();dialog.showModal();}list();}
 launch.addEventListener('click',open);$('equationExercisesClose').addEventListener('click',close);
 function shareRow(){const row=node('div','','eq-ex-share'),input=node('input');input.type='url';input.readOnly=true;input.value=chapterUrl(chapter);input.setAttribute('aria-label','Odkaz na kapitolu rovnic');input.addEventListener('focus',()=>input.select());const status=node('span','','eq-ex-status');status.setAttribute('role','status');
  row.append(input,button('Kopírovat odkaz',async()=>{if(await copyTextSmart(input.value))status.textContent='Zkopírováno.';else{input.focus();input.select();status.textContent='Označeno ke zkopírování.';}}),status);return row;}
 function list(){
  current=null;showSteps=false;showTargets=false;notice='';draftValues=null;content.replaceChildren();
  const tabs=node('div','','eq-ex-tabs');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Typ rovnice');
  lib.chapters.forEach(([k,name],i)=>{const tab=button((i+1)+'. '+name,()=>{chapter=k;saveChapter(k);list();},'eq-ex-tab');tab.setAttribute('aria-pressed',String(k===chapter));tabs.append(tab);});
  content.append(tabs,shareRow());
  const rows=lib.catalogue.filter(p=>p.chapter===chapter);
  const input=node('input');input.type='search';input.placeholder='Hledat příklad';input.className='eq-ex-search';input.setAttribute('aria-label','Hledat příklad');
  const results=node('div','','eq-ex-results');content.append(input,results);
  function paint(){
   if(window.MathJax?.typesetClear)try{MathJax.typesetClear([results]);}catch{}
   results.replaceChildren();let group=null,section=null;
   const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
   for(const [i,p] of rows.entries()){
    if(!clean(p.title+' '+p.group).includes(clean(input.value)))continue;
    if(group!==p.group){group=p.group;section=node('section','','eq-ex-group');section.append(node('h3',group));results.append(section);}
    const task=example(p.id),b=button('',()=>{current=task;showSteps=false;showTargets=false;notice='';draftValues=null;detail(true);},'eq-ex-choice');
    b.dataset.exerciseId=p.id;b.append(node('strong',(i+1)+'. '+p.title),formula(task.calc,'eq-ex-preview',false));section.append(b);
   }
   if(!results.firstChild)results.append(node('p','Žádná odpovídající úloha.'));
   typeset(results);
  }
  input.addEventListener('input',paint);paint();content.scrollTop=0;
 }
 function generate(values,random=false){
  const meta=lib.catalogue.find(p=>p.id===current.id);let out=null,last;
  if(window.MathJax?.typesetClear)try{MathJax.typesetClear([content]);}catch{}
  for(let i=0;i<60;i++){
   try{
    const v=random?meta.labels.map(()=>String(Math.floor(Math.random()*17)-8)):values;
    out=lib.create(current.id,v,Math.random);if(out.calc!==current.calc)break;
   }catch(e){last=e;if(!random)break;}
  }
  if(!out){draftValues=random?null:values;notice=last?.message||'Variantu se nepodařilo vytvořit. Zkus jiné hodnoty.';detail(false);return;}
  if(out.calc===current.calc){notice='Další odlišná varianta se nepodařila vytvořit. Zkus jiné výsledky.';detail(false);return;}
  current=out;draftValues=null;notice=Object.hasOwn(current,'interval')?'Nová nerovnice je připravena.':'Nová rovnice je připravena.';detail(false);
 }
 function insert(){
  if(!current)return;
  // Preserve undo history and the requested roots; the user explicitly chose to replace the editor.
  save();root=calcTextToNodes(current.calc);path=[];cursor=root.length;
  render();updateDebug();refreshGeneratorTargets(true);
  lastGeneratedCalc='';lastGeneratedLatex='';
  const vals=(current.boundaries??current.solutions.flat()).map(r=>r.q===1?String(r.p):r.p+'/'+r.q);
  // A mixed system has two pairs. The pre-existing generic generator has only two fields.
  document.querySelectorAll('#targetBox input').forEach((el,i)=>{el.value=vals[i]??'';});
  $('result').replaceChildren();$('generated').textContent='Požadované výsledky můžeš měnit v generátoru.';
  const u=new URL(location.href);u.searchParams.delete('ulohy');window.history.replaceState(null,'',u.href);
  close();hideKb();window.scrollTo({top:0,behavior:'smooth'});
 }
 // A shared number line shows all component half-lines and their
 // intersection, including open/closed points and empty intersections.
 function numberLine(task){
  const panel=node('div','','eq-ex-numberline');
  panel.append(node('h4','Znázornění na číselné ose'));
  const NS='http://www.w3.org/2000/svg',svg=document.createElementNS(NS,'svg');
  const components=task.individualIntervals??[],rows=task.intervals?[task.intervals]:components.length>1?[...components,task.interval]:[task.interval];
  const endPoints=rows.flatMap(i=>(Array.isArray(i)?i:i?[i]:[]).flatMap(v=>[v.a,v.b].filter(Boolean)));
  const unique=[...new Map(endPoints.map(r=>[r.p+'/'+r.q,r])).values()].sort((a,b)=>a.p/a.q-b.p/b.q);
  // Only draw actual boundary ticks. Keep nearby labels apart with a
  // staggered second row; avoid inventing any arithmetic scale markings.
  const numbers=unique.map(r=>r.p/r.q),lo=Math.min(...numbers,0),hi=Math.max(...numbers,0),pad=Math.max(1,(hi-lo)*.2),min=lo-pad,max=hi+pad;
  const L=63,R=350,W=376,H=67+rows.length*29;
  const X=x=>L+(x-min)/(max-min)*(R-L);
  const el=(name,attrs,text)=>{const a=document.createElementNS(NS,name);Object.entries(attrs).forEach(([k,v])=>a.setAttribute(k,String(v)));if(text!==undefined)a.textContent=text;svg.append(a);return a;};
  svg.setAttribute('viewBox','0 0 '+W+' '+H);svg.setAttribute('role','img');
  svg.setAttribute('aria-label','Číselná osa a průnik intervalů: '+lib.answerTex(task));
  const axisY=37;el('line',{x1:L-6,y1:axisY,x2:R+7,y2:axisY,stroke:'#64748b','stroke-width':1});
  el('path',{d:'M '+(R+7)+' '+axisY+' l -6 -3 v 6 z',fill:'#64748b'});
  let prev=-Infinity,stagger=0;
  for(const a of unique){const x=X(a.p/a.q);stagger=x-prev<30?(stagger+1)%3:0;prev=x;
   el('line',{x1:x,x2:x,y1:axisY-4,y2:H-5,stroke:'#cbd5e1','stroke-width':.8,'stroke-dasharray':'2 4'});
   el('text',{x,y:11+stagger*11,'text-anchor':'middle',fill:'#334155','font-size':11},a.q===1?String(a.p):a.p+'/'+a.q);
  }
  rows.forEach((row,j)=>{
   const y=63+j*29,final=j===rows.length-1,ink=final?'#167447':j%2?'#9a4e21':'#345fc2';
   el('text',{x:8,y:y+4,fill:ink,'font-size':12,'font-weight':final?700:500},final?'K':'K'+(j+1));
   if(!row||Array.isArray(row)&&!row.length){el('text',{x:L,y:y+4,fill:ink,'font-size':15},'∅');return;}
   for(const v of Array.isArray(row)?row:[row]){
   const a=v.a?X(v.a.p/v.a.q):L,b=v.b?X(v.b.p/v.b.q):R;
   el('line',{x1:a,x2:b,y1:y,y2:y,stroke:ink,'stroke-width':final?4:2.5,'stroke-linecap':'round'});
   if(v.a)el('circle',{cx:a,cy:y,r:4.5,stroke:ink,'stroke-width':2,fill:v.lc?ink:'white'});
   else el('path',{d:'M '+(a-5)+' '+y+' l 8 -4 v 8 z',fill:ink});
   if(v.b)el('circle',{cx:b,cy:y,r:4.5,stroke:ink,'stroke-width':2,fill:v.rc?ink:'white'});
   else el('path',{d:'M '+(b+5)+' '+y+' l -8 -4 v 8 z',fill:ink});
   }
  });
  panel.append(svg);return panel;
 }
 function detail(focusHeading){
  if(window.MathJax?.typesetClear)try{MathJax.typesetClear([content]);}catch{}
  content.replaceChildren();const meta=lib.catalogue.find(p=>p.id===current.id);
  content.append(button('← Zpět na seznam',list),node('p',meta.group,'eq-ex-kicker'));
  const heading=node('h3',meta.title,'eq-ex-heading');heading.tabIndex=-1;content.append(heading,formula(current.calc));
  const actions=node('div','','eq-ex-actions');
  actions.append(button('Vložit do editoru',insert,'eq-ex-button eq-ex-primary'),button(showSteps?'Skrýt postup':'Zobrazit postup',()=>{showSteps=!showSteps;detail(false);}));
  if(meta.labels.length)actions.append(button(showTargets?'Skrýt výsledky':'Změnit výsledky',()=>{showTargets=!showTargets;notice='';detail(false);}));
  actions.append(button('Náhodná varianta',()=>generate(null,true)));
  content.append(actions);
  if(showTargets){
   const form=node('form','','eq-ex-targets');form.setAttribute('aria-label','Požadované výsledky');const fields=[];
   meta.labels.forEach((label,i)=>{const l=node('label',label),inp=node('input');inp.type='text';inp.inputMode='text';inp.value=(draftValues??current.values)[i];inp.setAttribute('aria-label',label);fields.push(inp);l.append(inp);form.append(l);});
   const submit=node('button','Vytvořit variantu','eq-ex-button eq-ex-primary');submit.type='submit';form.append(submit);
   form.addEventListener('submit',e=>{e.preventDefault();generate(fields.map(i=>i.value));});content.append(form);
   if(current.chapter==='mixedSystems')content.append(node('p','U soustav se všemi dvojicemi pracuje tento výběr úloh; běžný generátor editoru používá jednu dvojici.','eq-ex-kicker'));
  }else if(!meta.labels.length)content.append(button('Jiná čísla',()=>generate([],false)));
  const status=node('p',notice,'eq-ex-status');status.setAttribute('role','status');content.append(status);
  if(showSteps){
   const section=node('section','','eq-ex-steps');section.append(node('h4','Postup řešení'));
   for(const step of current.steps){const row=node('div','','eq-ex-step');row.append(node('div',step.text,'eq-ex-kicker'),formula(step.calc??step.tex,'eq-ex-step-formula',true,!!step.tex));section.append(row);}
   if(Object.hasOwn(current,'interval')||Object.hasOwn(current,'intervals'))section.append(numberLine(current));
   section.append(formula(lib.answerTex(current),'eq-ex-answer',true,true));content.append(section);
  }
  typeset(content);if(focusHeading){content.scrollTop=0;heading.focus({preventScroll:true});}
 }
 if(chapterIds.includes(requested)&&!location.hash.startsWith('#eq=')){saveChapter(chapter);open();}
})();
