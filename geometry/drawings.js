/* Named local drawings. The autosave slot is deliberately left alone. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.GeometryDrawings=api;
})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const KEY='bernio.geometry.drawings.v1';
 function shelf(storage){
  function list(){
   const value=storage.getItem(KEY);
   if(value===null)return [];
   const data=JSON.parse(value);
   if(!Array.isArray(data)||data.some(x=>!x||typeof x.name!=='string'||!x.drawing))
    throw Error('Seznam uložených úloh nelze přečíst.');
   return data;
  }
  function save(raw,drawing){
   const name=raw.trim();
   if(!name||name.length>80)throw Error('Zadej název o délce 1 až 80 znaků.');
   const entries=list();
   if(entries.some(x=>x.name.toLocaleLowerCase('cs')===name.toLocaleLowerCase('cs')))throw Error('Úloha s tímto názvem už existuje. Zadej jiný název.');
   storage.setItem(KEY,JSON.stringify([{name,drawing},...entries]));
   return name;
  }
  function remove(name){storage.setItem(KEY,JSON.stringify(list().filter(x=>x.name!==name)));}
  return {list,save,remove};
 }
 function setup({button,capture,restore}){
  const dialog=document.createElement('dialog');
  dialog.id='browserDrawingsDialog';
  dialog.setAttribute('aria-labelledby','browserDrawingsTitle');
  dialog.innerHTML=`
    <h3 id="browserDrawingsTitle">Moje úlohy v prohlížeči</h3>
    <p class="hint">Úlohy zůstávají jen v tomto prohlížeči. Pro zálohu použij stažení souboru JSON.</p>
    <form id="browserDrawingSave">
      <label class="field">Název úlohy <input id="browserDrawingName" placeholder="Např. Geometrie 1" maxlength="80" required></label>
      <button type="submit" class="btn primary">Uložit aktuální nákres</button>
    </form>
    <p><label class="field">Uložené úlohy <select id="browserDrawingList"></select></label></p>
    <p id="browserDrawingStatus" class="hint" role="status" aria-live="polite"></p>
    <div class="actions">
      <button type="button" class="btn" id="browserDrawingOpen">Otevřít úlohu</button>
      <button type="button" class="btn danger" id="browserDrawingDelete">Smazat úlohu</button>
      <button type="button" class="btn" id="browserDrawingClose">Zavřít</button>
    </div>`;
  document.body.appendChild(dialog);
  const el=id=>dialog.querySelector('#browserDrawing'+id);
  const select=el('List'),name=el('Name'),open=el('Open'),del=el('Delete'),status=el('Status');
  // Delay accessing storage until an action; some browser privacy settings deny it.
  const store=()=>shelf(window.localStorage);
  function refresh(preferred=''){
   select.replaceChildren();
   const empty=document.createElement('option');
   empty.value='';empty.textContent='Vyber uloženou úlohu';
   select.appendChild(empty);
   for(const entry of store().list()){
    const item=document.createElement('option');
    item.value=entry.name;
    item.textContent=entry.name;
    select.appendChild(item);
   }
   select.value=preferred;
   update();
  }
  function update(){open.disabled=del.disabled=!select.value;}
  function action(fn){try{fn();}catch(e){status.textContent=e.name==='QuotaExceededError'?'Úložiště prohlížeče je plné. Stáhni nákres jako JSON nebo uvolni místo.':e.message||'Operace se nezdařila.';update();}}
  button.addEventListener('click',()=>{status.textContent='';name.value='';dialog.showModal();action(()=>refresh());name.focus();});
  dialog.addEventListener('close',()=>button.focus());
  select.addEventListener('change',()=>{status.textContent='';update();});
  el('Save').addEventListener('submit',e=>{e.preventDefault();action(()=>{
   const saved=store().save(name.value,capture());
   refresh(saved);name.value='';status.textContent='Úloha „'+saved+'“ je uložená.';
  });});
  open.addEventListener('click',()=>action(()=>{
   const item=store().list().find(x=>x.name===select.value);
   if(!item)throw Error('Vyber uloženou úlohu.');
   if(!window.confirm('Otevřít úlohu „'+item.name+'“ místo aktuálního nákresu?'))return;
   restore(item.drawing);dialog.close();
  }));
  del.addEventListener('click',()=>action(()=>{
   const selected=select.value;
   if(!selected||!window.confirm('Smazat uloženou úlohu „'+selected+'“?'))return;
   store().remove(selected);refresh();status.textContent='Úloha byla smazaná.';
  }));
  el('Close').addEventListener('click',()=>dialog.close());
  update();
 }
 return {shelf,setup};
});
