/* Direct, signed-member interaction. Every displayed action is a checked AST
   transformation; nothing on the board is edited by moving DOM text. */
(()=>{
 'use strict';
 const $=id=>document.getElementById('manualTransform'+id),panel=$('Panel'),toggle=$('Toggle');
 if(!panel||!toggle)return;
 const E=()=>window.EquationEquivalentForms;
 const board=$('Current'),menu=$('Context'),message=$('Message'),insertButton=document.getElementById('generatedInsert');
 let input='',sourceRaw='',rangeKey='',parsed=[],selected=null,options={actions:[],targets:[]},undoStack=[],multi=false,refreshQueued=false,drag=null,suppressClick=false;
 function source(){
  const raw=calcA(root),limits=coeffLimits();
  return {raw,calc:lastGeneratedCalc&&generatedFromRaw===raw?lastGeneratedCalc:raw,limits,range:JSON.stringify(limits)};
 }
 const pretty=calc=>{
  const sup='⁰¹²³⁴⁵⁶⁷⁸⁹';
  return prettifyUnitCoefficientsCalc(String(calc||''))
   .replace(/\^\((\d+)\)|\^(\d+)/g,(_,a,b)=>[...(a||b)].map(c=>sup[Number(c)]).join(''))
   .replace(/\(\(([^()]*)\)\/\(([^()]*)\)\)/g,(_,a,b)=>(/^[+-]?[\w.*⁰¹²³⁴⁵⁶⁷⁸⁹]+$/.test(a)?a:'('+a+')')+'⁄'+(/^[\w.]+$/.test(b)?b:'('+b+')'))
   .replace(/\*([xyz(])/g,'$1').replace(/\*/g,'·').replace(/\//g,'⁄')
   .replace(/<=/g,'≤').replace(/>=/g,'≥').replace(/-/g,'−');
 };
 const revisions=new WeakMap();
 function typeset(node,value,tex=null,display=false){
  const revision=(revisions.get(node)||0)+1;revisions.set(node,revision);
  try{window.MathJax?.typesetClear?.([node]);}catch{}
  node.textContent=value?pretty(value):'';if(!value)return;
  const renderMath=()=>{
   if(!node.isConnected||revisions.get(node)!==revision||!window.MathJax?.typesetPromise)return;
   node.textContent=(display?'\\[':'\\(')+(tex??wordEquationLatex(value))+(display?'\\]':'\\)');
   MathJax.typesetPromise([node]).catch(()=>{if(revisions.get(node)===revision)node.textContent=pretty(value);});
  };
  if(window.MathJax?.startup?.promise)MathJax.startup.promise.then(renderMath).catch(()=>{});
  else if(window.MathJax?.typesetPromise)renderMath();
  else if(document.readyState!=='complete')window.addEventListener('load',renderMath,{once:true});
 }
 function text(node,value){node.textContent=value;}
 function say(value,ok=false){text(message,value||'');message.classList.toggle('ok',ok);}
 function button(label,fn,cls=''){
  const b=document.createElement('button');b.type='button';b.textContent=label;if(cls)b.className=cls;b.onclick=fn;return b;
 }
 function syncInsert(){if(insertButton)insertButton.disabled=!(lastGeneratedCalc&&generatedFromRaw===calcA(root));}
 function closeMenu(){menu.hidden=true;}
 function members(row,side){return parsed[row]?.[side+'Info']||[];}
 function sameSide(row,side){return selected&&selected.row===row&&selected.side===side;}
 function termData(el){return {row:Number(el.dataset.row),side:el.dataset.side,index:Number(el.dataset.term)};}
 function select(row,side,indices){
  selected={row,side,indices:[...new Set(indices)].sort((a,b)=>a-b)};
  if(!selected.indices.length)selected=null;
  options=selected?E().interactiveOptions(input,selected,coeffLimits()):{actions:[],targets:[]};
  paintSelection();
 }
 function clearSelection(){selected=null;options={actions:[],targets:[]};paintSelection();closeMenu();}
 function paintSelection(){
  for(const el of board.querySelectorAll('.manual-equation-term')){
   const {row,side,index}=termData(el),same=sameSide(row,side),isSelected=same&&selected.indices.includes(index);
   const target=same?options.targets.find(t=>t.index===index):null;
   el.classList.toggle('manual-equation-term-selected',!!isSelected);
   el.classList.toggle('manual-equation-term-combine',!isSelected&&target?.kind==='combine');
   el.classList.toggle('manual-equation-term-factor',!isSelected&&target?.kind==='factor');
   el.setAttribute('aria-pressed',String(!!isSelected));
   const hint=target?.kind?pretty(target.options.find(o=>o.kind!=='swapTerms')?.title||'Použít úpravu'):'';
   el.title=hint;el.setAttribute('aria-description',hint||'Kliknutím vyber člen.');
  }
  for(const s of board.querySelectorAll('.manual-equation-side'))s.classList.toggle('is-opposite',!!selected&&selected.row===Number(s.dataset.row)&&selected.side!==s.dataset.side&&!multi);
  $('Options').hidden=!selected;$('Clear').hidden=!selected;
  if(selected)$('Options').textContent=selected.indices.length>1?'Možnosti vybraných členů ⋯':'Možnosti vybraného členu ⋯';
  $('Multi').setAttribute('aria-pressed',String(multi));
 }
 function apply(choice){
  const s=source();
  if(s.calc!==input||s.raw!==sourceRaw||s.range!==rangeKey){refresh(true);return;}
  return applyResult(E().manualTransform(input,choice,s.limits));
 }
 function applyResult(result){
  if(!result||result.error){say(result?.error||'Tuto úpravu nelze provést.');return false;}
  undoStack.push(input);if(undoStack.length>40)undoStack.shift();
  publish(result,result.label);return true;
 }
 function moveSelected(){
  if(!selected)return false;
  return apply({row:selected.row,side:selected.side,indices:selected.indices,action:'moveSelected'});
 }
 function chooseTerm(row,side,index,event={}){
  if(suppressClick){suppressClick=false;return;}
  const same=sameSide(row,side),isMulti=multi||event.ctrlKey||event.metaKey||event.shiftKey;
  if(isMulti){
   closeMenu();
   if(same){
    const old=selected.indices;
    if(event.shiftKey&&old.length){const lo=Math.min(index,old[0]),hi=Math.max(index,old[0]);select(row,side,Array.from({length:hi-lo+1},(_,k)=>lo+k));}
    else select(row,side,old.includes(index)?old.filter(j=>j!==index):old.concat(index));
   }else select(row,side,[index]);
   return;
  }
  if(selected&&selected.row===row&&selected.side!==side){moveSelected();return;}
  if(same){
   if(selected.indices.includes(index)){showSelectedMenu();return;}
   const target=options.targets.find(t=>t.index===index&&t.kind);
   if(target){
    const best=target.options.find(o=>o.kind!=='swapTerms');
    if(best){apply(best.choice);return;}
   }
  }
  closeMenu();select(row,side,[index]);say('');
 }
 function rightClick(row,side,index,event){
  event.preventDefault();
  if(sameSide(row,side)&&!selected.indices.includes(index)){
   const t=options.targets.find(o=>o.index===index);
   if(t){showMenu('Úprava s tímto členem',t.options,[]);return;}
  }
  if(!sameSide(row,side)||!selected.indices.includes(index))select(row,side,[index]);
  showSelectedMenu();
 }
 function operationForm(row){
  const form=document.createElement('form');form.className='manual-equation-operation';
  const field=document.createElement('input');field.type='text';field.placeholder='+5, :2';field.autocomplete='off';field.spellcheck=false;field.maxLength=160;
  field.setAttribute('aria-label','Úprava obou stran '+(row+1)+'. řádku');
  const submit=button('→',()=>{},'manual-operation-submit');submit.type='submit';submit.onclick=null;submit.title='Provést úpravu';submit.setAttribute('aria-label','Provést úpravu '+(row+1)+'. řádku');
  const more=button('⋯',()=>showRowMenu(row));more.title='Možnosti celého řádku';more.setAttribute('aria-label','Možnosti '+(row+1)+'. řádku');
  form.append(field,submit,more);form.onsubmit=e=>{
   e.preventDefault();const s=source();if(s.calc!==input||s.raw!==sourceRaw||s.range!==rangeKey){refresh(true);return;}
   applyResult(E().manualInteractiveOperation(input,row,field.value,s.limits));
  };return form;
 }
 function sideElement(row,side){
  const el=document.createElement('div');el.className='manual-equation-side';el.dataset.row=row;el.dataset.side=side;
  for(const [index,member] of members(row,side).entries()){
   const signed=index>0&&!member.calc.startsWith('-')?'+'+member.calc:member.calc;
   const b=button('',e=>chooseTerm(row,side,index,e),'manual-equation-term');b.dataset.row=row;b.dataset.side=side;b.dataset.term=index;b.dataset.fraction=String(member.fraction);
   b.setAttribute('aria-label','Člen '+pretty(signed)+' na '+(side==='left'?'levé':'pravé')+' straně');b.setAttribute('aria-pressed','false');
   const latex=member.grouped&&!signed.startsWith('-')?(signed.startsWith('+')?'+':'')+'\\left('+E().latexExpression(member.calc.slice(1,-1))+'\\right)':E().latexExpression(signed);
   typeset(b,signed,latex);
   b.oncontextmenu=e=>rightClick(row,side,index,e);
   b.onkeydown=e=>{if(e.key==='ContextMenu'||e.shiftKey&&e.key==='F10'){e.preventDefault();rightClick(row,side,index,e);}};
   b.onpointerdown=e=>{
    if(e.button!==0)return;suppressClick=false;
    drag={from:{row,side,index},x:e.clientX,y:e.clientY,moved:false,range:e.shiftKey||multi,pointer:e.pointerId};
   };
   el.append(b);
  }
  el.onclick=e=>{if(!suppressClick&&e.target===el&&selected&&selected.row===row&&selected.side!==side&&!multi)moveSelected();};
  return el;
 }
 function renderBoard(){
  try{window.MathJax?.typesetClear?.([board]);}catch{}
  board.replaceChildren();
  if(!parsed.length&&E().chainParts(input)?.ops.length>1){
   const line=document.createElement('div');line.className='manual-equation-row';
   const expr=document.createElement('div');expr.className='manual-equation-expression';typeset(expr,input);
   const instructions=document.createElement('p');instructions.className='muted';instructions.textContent='Řetězová nerovnice: zadaná úprava platí pro všechny výrazy. Jednotlivé členy nelze převádět samostatně.';
   line.append(expr,operationForm(0));board.append(line,instructions);return;
  }
  if(!parsed.length){const p=document.createElement('p');p.className='muted';p.textContent='Nejdřív zadej platnou rovnici, nerovnici nebo soustavu.';board.append(p);return;}
  parsed.forEach((v,row)=>{
   const line=document.createElement('div');line.className='manual-equation-row';line.dataset.row=row;
   if(parsed.length>1){const n=document.createElement('span');n.className='manual-equation-number';text(n,(row+1)+'.');line.append(n);}
   const expr=document.createElement('div');expr.className='manual-equation-expression';
   const rel=button(v.op,()=>apply({row,action:'swapSides'}),'manual-equation-relation');
   text(rel,({'<=':'≤','>=':'≥'})[v.op]||v.op);rel.title='Prohodit strany';rel.setAttribute('aria-label','Prohodit strany '+(row+1)+'. řádku');
   expr.append(sideElement(row,'left'),rel,sideElement(row,'right'));line.append(expr,operationForm(row));board.append(line);
  });
 }
 function showMenu(title,items,custom){
  text($('ContextTitle'),title);menu.hidden=false;
  try{window.MathJax?.typesetClear?.([$('Suggestions')]);}catch{}
  $('Suggestions').replaceChildren(...items.map(s=>{
   const b=button('',()=>apply(s.choice),'manual-transform-suggestion');b.dataset.action=s.kind;
   const l=document.createElement('span'),m=document.createElement('span'),calc=s.calc.split('\n')[s.row];
   l.className='manual-transform-suggest-label';m.className='manual-transform-suggest-math';
   text(l,pretty(s.title||s.label));b.append(l,m);typeset(m,calc);return b;
  }));
  $('Custom').replaceChildren(...custom);
  if(!items.length&&!custom.length){const p=document.createElement('span');p.className='muted';text(p,'V nastaveném rozsahu není vhodná ekvivalentní úprava.');$('Suggestions').append(p);}
 }
 function customForm(label,placeholder,choice){
  const f=document.createElement('form'),v=document.createElement('input'),submit=button(label,()=>{});
  v.placeholder=placeholder;v.type='text';v.maxLength=160;v.autocomplete='off';v.spellcheck=false;v.setAttribute('aria-label',label);
  submit.type='submit';submit.onclick=null;f.append(v,submit);f.onsubmit=e=>{e.preventDefault();apply({...choice,operand:v.value});};return f;
 }
 function showSelectedMenu(){
  if(!selected)return;
  const {row,side,indices}=selected,custom=[];
  if(indices.length===1){
   const term=indices[0],member=members(row,side)[term];
   if(member?.fraction){
    custom.push(customForm('Rozšířit zlomek','např. 3',{row,side,term,action:'fractionExpand'}));
    custom.push(customForm('Vytknout z čitatele','např. 2x',{row,side,term,action:'fractionFactor'}));
   }else custom.push(customForm('Rozdělit člen','první část, např. 2x',{row,side,term,action:'split'}));
  }else custom.push(customForm('Vytknout činitel','např. 2x',{row,side,indices,action:'factor'}));
  const swaps=indices.length===1?options.targets.flatMap(t=>t.options.filter(o=>o.kind==='swapTerms').map(o=>({...o,title:'Prohodit s '+members(row,side)[t.index].calc}))):[];
  const fractionOptions=E().denominatorOptions(input,coeffLimits(),selected).slice(0,3);
  showMenu(indices.length>1?'Vybrané členy':'Vybraný člen',options.actions.concat(fractionOptions,swaps),custom);
 }
 function showRowMenu(row){
  if(E().chainParts(input)?.ops.length>1){showMenu('Úprava celého řetězce',[{kind:'swapSides',title:'Obrátit celý řetězec',row,calc:E().manualTransform(input,{row,action:'swapSides'},coeffLimits()).calc||input,choice:{row,action:'swapSides'}}],[]);return;}
  const all=E().manualSuggestions(input,row,coeffLimits()),kinds=['divide','multiply','add','subtract','swapSides','collect'],out=[];
  for(const k of kinds){
   const list=all.filter(a=>a.kind===k);
   if(k==='divide')list.sort((a,b)=>Number(b.calc.includes('/'))-Number(a.calc.includes('/')));
   out.push(...list.slice(0,k==='divide'?3:1));
  }
  showMenu('Úpravy '+(row+1)+'. řádku',out,[]);
 }
 function refresh(force=false,fromOwn=false){
  syncInsert();if(panel.hidden)return;
  const s=source(),changed=s.calc!==input||s.raw!==sourceRaw||s.range!==rangeKey;
  if(!force&&!changed)return;
  if(changed&&!fromOwn)undoStack=[];
  sourceRaw=s.raw;rangeKey=s.range;input=s.calc;parsed=E()?.manualInspect(input)||[];
  clearSelection();renderBoard();
  $('Toolbar').hidden=!parsed.length&&!(E().chainParts(input)?.ops.length>1);$('Undo').disabled=!undoStack.length;
 }
 async function publish(result,description){
  suppressClick=false;const s=source();lastGeneratedCalc=result.calc;generatedFromRaw=s.raw;lastGeneratedLatex=wordEquationLatex(result.calc);
  const sessionKey=JSON.stringify([s.raw,s.limits.minCoeff,s.limits.maxCoeff]);
  if(equivalentSessionKey!==sessionKey)equivalentHistory=[];
  equivalentHistory=[...new Set(equivalentHistory.concat(input,result.calc))].slice(-24);equivalentSessionKey=sessionKey;
  const box=document.getElementById('generated');try{window.MathJax?.typesetClear?.([box]);}catch{}
  box.replaceChildren();const math=document.createElement('div'),info=document.createElement('div');info.className='muted';text(info,pretty(description)+' · Stejné řešení.');box.append(math,info);typeset(math,result.calc,lastGeneratedLatex,true);
  input=result.calc;sourceRaw=s.raw;rangeKey=s.range;refresh(true,true);say(pretty(description)+' · Stejné řešení.',true);
 }
 toggle.onclick=()=>{panel.hidden=!panel.hidden;toggle.setAttribute('aria-expanded',String(!panel.hidden));if(!panel.hidden){hideKb();refresh(true);}};
 $('Close').onclick=()=>{panel.hidden=true;toggle.setAttribute('aria-expanded','false');toggle.focus();};
 $('ContextClose').onclick=closeMenu;$('Options').onclick=showSelectedMenu;
 $('Denominators').onclick=()=>{
  const results=E().denominatorOptions(input,coeffLimits());
  showMenu('Změnit jmenovatele zlomků',results,[]);
  if(!results.length)say(!input.includes('/')?'Nejdřív vlož zlomek.':'Pro zlomky s číselnými jmenovateli se v nastavených mezích nepodařilo najít úpravu bez zbytečného rozšiřování. Zkus vyšší maximální koeficient.');
  else say('Vyber jednu z ekvivalentních úprav. Změní se jmenovatele, nikoli množina řešení.');
 };

 $('Multi').onclick=()=>{multi=!multi;paintSelection();};
 $('Clear').onclick=()=>{clearSelection();say('');};
 $('Undo').onclick=()=>{
  const s=source();if(s.calc!==input||s.raw!==sourceRaw||s.range!==rangeKey){refresh(true);return;}
  const previous=undoStack.pop();if(previous)publish({calc:previous},'Vrácena poslední rozšířená úprava.');
 };
 panel.addEventListener('focusin',()=>hideKb());
 panel.addEventListener('pointerdown',()=>hideKb());
 panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();clearSelection();}});
 // Mouse and horizontal touch drags choose whole signed terms. Drag onto an
 // opposite side to move; onto another same-side member to select a set or,
 // when there is a compatible highlighted target, execute that operation.
 const marquee=document.createElement('div');marquee.className='manual-equation-marquee';marquee.hidden=true;document.body.append(marquee);
 board.addEventListener('pointerdown',e=>{
  suppressClick=false;if(e.button!==0||e.target.closest('.manual-equation-term,.manual-equation-relation'))return;
  const side=e.target.closest('.manual-equation-side'),expr=e.target.closest('.manual-equation-expression');
  if(!expr)return;
  drag={kind:'marquee',row:Number(expr.closest('.manual-equation-row').dataset.row),side:side?.dataset.side,x:e.clientX,y:e.clientY,moved:false,pointer:e.pointerId};
 });
 document.addEventListener('pointermove',e=>{
  if(!drag||drag.pointer!==e.pointerId)return;
  const dx=Math.abs(e.clientX-drag.x),dy=Math.abs(e.clientY-drag.y);
  if(e.pointerType==='mouse'?Math.max(dx,dy)>8:dx>10&&dx>=dy)drag.moved=true;
  if(drag.kind==='marquee'&&drag.moved){
   marquee.hidden=false;Object.assign(marquee.style,{left:Math.min(drag.x,e.clientX)+'px',top:Math.min(drag.y,e.clientY)+'px',width:dx+'px',height:dy+'px'});
  }
 });
 document.addEventListener('pointercancel',()=>{drag=null;marquee.hidden=true;});
 document.addEventListener('pointerup',e=>{
  if(!drag||drag.pointer!==e.pointerId)return;
  const d=drag;drag=null;marquee.hidden=true;if(!d.moved)return;
  suppressClick=true;setTimeout(()=>suppressClick=false,250);
  if(d.kind==='marquee'){
   const rect={left:Math.min(d.x,e.clientX),right:Math.max(d.x,e.clientX),top:Math.min(d.y,e.clientY),bottom:Math.max(d.y,e.clientY)};
   const hits=[...board.querySelectorAll('.manual-equation-term')].filter(el=>{
    if(Number(el.dataset.row)!==d.row||d.side&&el.dataset.side!==d.side)return false;
    const r=el.getBoundingClientRect();return r.left<=rect.right&&r.right>=rect.left&&r.top<=rect.bottom&&r.bottom>=rect.top;
   });
   if(hits.length){const side=d.side||hits[0].dataset.side;select(d.row,side,hits.filter(e=>e.dataset.side===side).map(e=>Number(e.dataset.term)));showSelectedMenu();}
   return;
  }
  const over=document.elementFromPoint(e.clientX,e.clientY),term=over?.closest('.manual-equation-term'),side=over?.closest('.manual-equation-side');
  if(!side||Number(side.dataset.row)!==d.from.row)return;
  if(side.dataset.side!==d.from.side){select(d.from.row,d.from.side,[d.from.index]);moveSelected();return;}
  if(!term)return;
  const target=Number(term.dataset.term);
  if(target===d.from.index){select(d.from.row,d.from.side,[target]);return;}
  select(d.from.row,d.from.side,[d.from.index]);
  const compatible=options.targets.find(t=>t.index===target&&t.kind);
  if(!d.range&&compatible){apply(compatible.options.find(o=>o.kind!=='swapTerms').choice);return;}
  const lo=Math.min(target,d.from.index),hi=Math.max(target,d.from.index);select(d.from.row,d.from.side,Array.from({length:hi-lo+1},(_,i)=>lo+i));showSelectedMenu();
 });
 for(const id of ['minCoeff','maxCoeff'])document.getElementById(id)?.addEventListener('change',()=>{
  if(panel.hidden)return;
  const s=source();if(s.raw!==sourceRaw||s.calc!==input){refresh(true);return;}
  if(s.range===rangeKey)return;
  // A blur may occur between pointerdown and click on a member. Recompute
  // highlights without destroying its DOM button and swallowing that click.
  rangeKey=s.range;undoStack=[];$('Undo').disabled=true;closeMenu();
  options=selected?E().interactiveOptions(input,selected,s.limits):{actions:[],targets:[]};paintSelection();
 });
 const observer=new MutationObserver(()=>{
  if(refreshQueued)return;refreshQueued=true;queueMicrotask(()=>{refreshQueued=false;refresh();});
 });
 observer.observe(document.getElementById('debugCalc'),{subtree:true,childList:true,characterData:true});
 observer.observe(document.getElementById('generated'),{subtree:true,childList:true,characterData:true});
 syncInsert();
})();
