/* Explicit, reversible, row-aware transformations of the generated equation. */
(()=>{
 'use strict';
 const $=id=>document.getElementById('manualTransform'+id),panel=$('Panel'),toggle=$('Toggle');
 if(!panel||!toggle)return;
 const E=()=>window.EquationEquivalentForms;
 const action=$('Action'),side=$('Side'),row=$('Row'),operand=$('Operand'),term=$('Term'),target=$('Target');
 let input='',sourceRaw='',rangeKey='',parsed=[],suggestions=[],candidate=null,undoStack=[],updatePending=false;
 function source(){
  const raw=calcA(root),limits=coeffLimits();
  return {raw,calc:lastGeneratedCalc&&generatedFromRaw===raw?lastGeneratedCalc:raw,limits,range:JSON.stringify(limits)};
 }
 const field=(name,visible)=>{$(name+'Field').hidden=!visible;};
 const text=(node,value)=>{node.textContent=value;};
 const pretty=calc=>{
  const sup='⁰¹²³⁴⁵⁶⁷⁸⁹';
  return prettifyUnitCoefficientsCalc(String(calc||''))
   .replace(/\(\(([^()]*)\)\/\(([^()]*)\)\)/g,(_,a,b)=>(/^[+-]?[\w.]+$/.test(a)?a:'('+a+')')+'⁄'+(/^[\w.]+$/.test(b)?b:'('+b+')'))
   .replace(/\^\(?(\d+)\)?/g,(_,n)=>[...n].map(c=>sup[Number(c)]).join(''))
   .replace(/\*([xyz(])/g,'$1').replace(/\*/g,'·').replace(/\//g,'⁄')
   .replace(/<=/g,'≤').replace(/>=/g,'≥').replace(/-/g,'−');
 };
 const mathRevisions=new WeakMap();
 function typeset(node,value,display=true){
  // Clear removed MathJax nodes; the source itself is never HTML. A version
  // check prevents a deferred typeset from rendering an obsolete preview.
  const revision=(mathRevisions.get(node)||0)+1;mathRevisions.set(node,revision);
  try{window.MathJax?.typesetClear?.([node]);}catch{}
  node.textContent=value?pretty(value):'';
  if(!value)return;
  const renderMath=()=>{
   if(mathRevisions.get(node)!==revision||!window.MathJax?.typesetPromise)return;
   node.textContent=(display?'\\[':'\\(')+wordEquationLatex(value)+(display?'\\]':'\\)');
   MathJax.typesetPromise([node]).catch(()=>{if(mathRevisions.get(node)===revision)node.textContent=pretty(value);});
  };
  if(window.MathJax?.startup?.promise)MathJax.startup.promise.then(renderMath).catch(()=>{});
  else if(window.MathJax?.typesetPromise)renderMath();
  else if(document.readyState!=='complete')window.addEventListener('load',renderMath,{once:true});
 }
 function makeOptions(select,values){
  select.replaceChildren(...values.map(([value,label])=>new Option(label,String(value))));
 }
 function activeMembers(){return parsed[Number(row.value)||0]?.[side.value]||[];}
 function setMembers(){
  const list=activeMembers();
  makeOptions(term,list.map((t,i)=>[i,pretty(t)]));
  makeOptions(target,list.map((t,i)=>[i,pretty(t)]));if(list.length>1)target.value='1';
  $('Members').replaceChildren(...list.map((t,i)=>{
   const l=document.createElement('label'),c=document.createElement('input'),s=document.createElement('span');
   l.className='manual-transform-member';c.type='checkbox';c.value=String(i);c.checked=true;text(s,pretty(t));l.append(c,s);return l;
  }));
 }
 function readChoice(){
  const c={action:action.value,row:Number(row.value),side:side.value,operand:operand.value,term:Number(term.value),target:Number(target.value)};
  if(action.value==='factor')c.indices=[...$('Members').querySelectorAll('input:checked')].map(e=>Number(e.value));
  return c;
 }
 function setFields(){
  const a=action.value,useSide=['move','swapTerms','factor','expand','collect'].includes(a);
  field('Side',useSide);
  field('Term',['move','swapTerms','expand'].includes(a));
  field('Target',a==='swapTerms');field('Members',a==='factor');
  field('Operand',['add','subtract','multiply','divide','factor'].includes(a));
  text($('OperandLabel'),a==='factor'?'Činitel (prázdné = automaticky)':a==='multiply'||a==='divide'?'Nenulové číslo':'Výraz');
  operand.placeholder=a==='factor'?'např. 2 nebo x':a==='multiply'||a==='divide'?'např. −2 nebo 3/2':'např. 3x nebo 5';
 }
 function renderSuggestions(){
  const a=action.value,list=suggestions.filter(x=>x.kind===a);
  // Current operation gets its alternatives first; other operation families
  // are always visible in the selector, not hidden behind random choices.
  const picks=(list.length?list:suggestions.filter((v,i,all)=>all.findIndex(w=>w.kind===v.kind)===i)).slice(0,6);
  try{window.MathJax?.typesetClear?.([$('Suggestions')]);}catch{}
  $('Suggestions').replaceChildren(...picks.map(s=>{
   const b=document.createElement('button');b.type='button';b.className='manual-transform-suggestion';
   const label=document.createElement('span'),math=document.createElement('span'),p=s.calc.split('\n')[s.row];
   label.className='manual-transform-suggest-label';math.className='manual-transform-suggest-math';
   text(label,pretty(s.label));b.title=pretty(p);b.append(label,math);
   typeset(math,p,false);
   b.onclick=()=>fillChoice(s.choice);return b;
  }));
  if(!picks.length){const no=document.createElement('span');no.className='muted';text(no,'V tomto rozsahu není vhodný návrh. Můžeš zkusit vlastní úpravu.');$('Suggestions').append(no);}
 }
 function getSuggestions(){
  suggestions=E()?.manualSuggestions(input,Number(row.value)||0,coeffLimits())||[];
  renderSuggestions();
 }
 function updatePreview(showEmpty=false){
  if(!parsed.length){candidate=null;$('Apply').disabled=true;typeset($('Preview'),'');return;}
  const c=readChoice(),missing=['add','subtract','multiply','divide'].includes(c.action)&&!c.operand.trim();
  if(missing&&!showEmpty){candidate=null;text($('Message'),'Zadej výraz nebo vyber návrh.');typeset($('Preview'),'');$('Apply').disabled=true;return;}
  const result=E().manualTransform(input,c,coeffLimits());
  candidate=result.error?null:result;
  text($('Message'),result.error||'');typeset($('Preview'),candidate?.calc||'');
  $('Apply').disabled=!candidate;
  $('Undo').disabled=!undoStack.length;
 }
 function fillChoice(c){
  action.value=c.action;if(c.side)side.value=c.side;
  setMembers();setFields();
  operand.value=c.operand??'';
  if(c.term!=null)term.value=String(c.term);
  if(c.target!=null)target.value=String(c.target);
  if(c.indices)$('Members').querySelectorAll('input').forEach(e=>e.checked=c.indices.includes(Number(e.value)));
  renderSuggestions();updatePreview(true);
  for(const b of $('Suggestions').children)if(candidate&&b.title===pretty(candidate.calc.split('\n')[candidate.row]))b.classList.add('active');
 }
 function refresh(force=false,fromOwn=false){
  if(panel.hidden)return;
  const s=source(),changed=s.calc!==input||s.raw!==sourceRaw||s.range!==rangeKey;
  if(!force&&!changed)return;
  if(changed&&!fromOwn)undoStack=[];
  sourceRaw=s.raw;rangeKey=s.range;input=s.calc;
  parsed=E()?.manualInspect(input)||[];
  const previous=Number(row.value)||0;
  makeOptions(row,parsed.map((_,i)=>[i,(i+1)+'. řádek']));
  row.value=String(Math.min(previous,Math.max(0,parsed.length-1)));
  $('RowField').hidden=parsed.length<=1;
  $('Controls').hidden=!parsed.length;$('SuggestField').hidden=!parsed.length;
  typeset($('Current'),parsed.length?input:'');
  if(!parsed.length){candidate=null;text($('Message'),'Nejdřív zadej platnou rovnici, nerovnici nebo soustavu.');typeset($('Preview'),'');$('Apply').disabled=true;$('Undo').disabled=true;return;}
  setMembers();setFields();getSuggestions();updatePreview();
 }
 async function publish(result,description){
  const s=source();
  lastGeneratedCalc=result.calc;generatedFromRaw=s.raw;
  lastGeneratedLatex=wordEquationLatex(result.calc);
  const sessionKey=JSON.stringify([s.raw,s.limits.minCoeff,s.limits.maxCoeff]);
  if(equivalentSessionKey!==sessionKey)equivalentHistory=[];
  equivalentHistory=[...new Set(equivalentHistory.concat(input,result.calc))].slice(-24);
  equivalentSessionKey=sessionKey;
  const box=document.getElementById('generated');
  try{window.MathJax?.typesetClear?.([box]);}catch{}
  box.replaceChildren();
  const math=document.createElement('div');math.textContent='\\['+lastGeneratedLatex+'\\]';
  const info=document.createElement('div');info.className='muted';text(info,pretty(description)+' · Stejné řešení.');
  const insert=document.createElement('button');insert.type='button';text(insert,'Vložit do editoru');insert.onclick=useGenerated;
  box.append(math,info,insert);
  input=result.calc;sourceRaw=s.raw;rangeKey=s.range;
  refresh(true,true);
  if(window.MathJax?.typesetPromise)await MathJax.typesetPromise([box]).catch(()=>{});
 }
 toggle.onclick=()=>{
  panel.hidden=!panel.hidden;toggle.setAttribute('aria-expanded',String(!panel.hidden));
  if(!panel.hidden){refresh(true);action.focus();}
 };
 $('Close').onclick=()=>{panel.hidden=true;toggle.setAttribute('aria-expanded','false');toggle.focus();};
 action.onchange=()=>{operand.value='';setFields();setMembers();renderSuggestions();updatePreview();};
 row.onchange=()=>{setMembers();getSuggestions();updatePreview();};
 side.onchange=()=>{setMembers();updatePreview();};
 for(const n of [operand,term,target,$('Members')])n.addEventListener(n===operand?'input':'change',()=>{updatePreview();});
 $('Apply').onclick=()=>{
  const s=source();
  if(s.calc!==input||s.raw!==sourceRaw||s.range!==rangeKey){refresh(true);return;}
  const result=E().manualTransform(input,readChoice(),s.limits);
  if(result.error){text($('Message'),result.error);return;}
  undoStack.push(input);if(undoStack.length>40)undoStack.shift();
  publish(result,result.label);
 };
 $('Undo').onclick=()=>{
  const s=source();
  if(s.calc!==input||s.raw!==sourceRaw||s.range!==rangeKey){refresh(true);return;}
  const previous=undoStack.pop();if(!previous)return;
  publish({calc:previous},'Vrácena poslední rozšířená úprava.');
 };
 for(const id of ['minCoeff','maxCoeff'])document.getElementById(id)?.addEventListener('change',()=>refresh(true));
 // Normal editor edits, random generation, automatic equivalent transforms
 // and insertion all refresh the source before applying a manual change.
 const observer=new MutationObserver(()=>{
  if(panel.hidden||updatePending)return;
  updatePending=true;queueMicrotask(()=>{updatePending=false;refresh();});
 });
 observer.observe(document.getElementById('debugCalc'),{subtree:true,childList:true,characterData:true});
 observer.observe(document.getElementById('generated'),{subtree:true,childList:true,characterData:true});
})();
