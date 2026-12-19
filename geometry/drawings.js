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
 function setup({button,saveButton,capture,restore,notify=()=>{}}){
  const dialog=document.createElement('dialog'),saveDialog=document.createElement('dialog');
  dialog.id='browserDrawingsDialog';dialog.setAttribute('aria-labelledby','browserDrawingsTitle');
  dialog.innerHTML=`
    <div class="drawing-dialog-title"><h3 id="browserDrawingsTitle">Moje úlohy</h3><button type="button" class="btn" id="browserDrawingClose" aria-label="Zavřít">×</button></div>
    <ul class="drawing-list" id="browserDrawingList"></ul>
    <div id="browserDrawingConfirm" hidden>
      <p id="browserDrawingConfirmText"></p><div class="actions">
      <button type="button" class="btn danger" id="browserDrawingYes">Ano, smazat</button>
      <button type="button" class="btn" id="browserDrawingNo">Ne</button></div>
    </div>
    <p id="browserDrawingStatus" class="hint" role="status" aria-live="polite"></p>`;
  saveDialog.id='browserDrawingSaveDialog';saveDialog.setAttribute('aria-labelledby','browserDrawingSaveTitle');
  saveDialog.innerHTML=`
    <h3 id="browserDrawingSaveTitle">Uložit do prohlížeče</h3>
    <form id="browserDrawingSave">
      <label class="field">Název úlohy <input id="browserDrawingName" placeholder="Např. Geometrie 1" maxlength="80" required></label>
      <p class="hint" id="browserDrawingSaveStatus" role="status"></p>
      <div class="actions"><button type="submit" class="btn primary">Uložit</button><button type="button" class="btn" id="browserDrawingSaveCancel">Zrušit</button></div>
    </form>`;
  document.body.append(dialog,saveDialog);
  const el=id=>document.getElementById('browserDrawing'+id);
  const list=el('List'),confirm=el('Confirm'),status=el('Status'),input=el('Name'),saveStatus=el('SaveStatus');
  let pending=null,removeButton=null;
  const store=()=>shelf(window.localStorage);
  function action(output,fn){try{fn();}catch(e){output.textContent=e.name==='QuotaExceededError'?'Úložiště prohlížeče je plné. Ulož nákres do PC nebo uvolni místo.':e.message||'Operace se nezdařila.';}}
  function refresh(){
   const entries=store().list();list.replaceChildren();list.hidden=false;confirm.hidden=true;pending=null;removeButton=null;
   status.textContent=entries.length?'':'Zatím nemáš žádné uložené úlohy.';
   for(const entry of entries){
    const row=document.createElement('li'),open=document.createElement('button'),remove=document.createElement('button');
    open.type=remove.type='button';open.className='btn drawing-open';remove.className='btn drawing-remove';open.textContent=entry.name;remove.textContent='×';remove.setAttribute('aria-label','Smazat: '+entry.name);
    open.addEventListener('click',()=>action(status,()=>{restore(entry.drawing);dialog.close();}));
    remove.addEventListener('click',()=>{
     pending=entry.name;removeButton=remove;list.hidden=true;confirm.hidden=false;status.textContent='';
     el('ConfirmText').textContent='Opravdu smazat úlohu „'+entry.name+'“?';el('No').focus();
    });
    row.append(open,remove);list.appendChild(row);
   }
  }
  button.addEventListener('click',()=>{status.textContent='';dialog.showModal();action(status,refresh);(list.querySelector('.drawing-open')||el('Close')).focus();});
  dialog.addEventListener('close',()=>button.focus());el('Close').addEventListener('click',()=>dialog.close());
  el('No').addEventListener('click',()=>{const focus=removeButton;list.hidden=false;confirm.hidden=true;pending=null;removeButton=null;focus?.focus();});
  el('Yes').addEventListener('click',()=>action(status,()=>{
   if(!pending)return;
   store().remove(pending);refresh();(list.querySelector('.drawing-open')||el('Close')).focus();
  }));
  let afterSaved=null,returnFromSave=null;
  function openSave(onSaved=null,onClose=null){
   afterSaved=onSaved;returnFromSave=onClose;
   input.value='';saveStatus.textContent='';saveDialog.showModal();input.focus();
  }
  saveButton.addEventListener('click',()=>openSave());
  saveDialog.addEventListener('close',()=>{
   const callback=returnFromSave;afterSaved=returnFromSave=null;
   if(callback)callback();else saveButton.focus({preventScroll:true});
  });
  el('SaveCancel').addEventListener('click',()=>saveDialog.close());
  el('Save').addEventListener('submit',e=>{e.preventDefault();action(saveStatus,()=>{
   const saved=store().save(input.value,capture()),next=afterSaved;
   saveDialog.close();
   if(next)next(saved);else notify('Úloha „'+saved+'“ je uložená v prohlížeči.');
  });});
  return {openSave};
 }
 return {shelf,setup};
});
