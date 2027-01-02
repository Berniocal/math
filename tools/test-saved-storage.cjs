const fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),repro=process.argv.includes('--repro');
const source=name=>{if(process.env.NATIVE_SAVED_PUBLISHED_DIR)return fs.readFileSync(path.join(process.env.NATIVE_SAVED_PUBLISHED_DIR,name+'.html'),'utf8');const before=root+'/rezy/'+name+'-before-storage.html';return repro?(fs.existsSync(before)?fs.readFileSync(before,'utf8'):require('child_process').execFileSync('git',['show','8bf1a8854fe567face277409811aa96dfee58e39:rezy/'+name+'.html'],{cwd:root,encoding:'utf8'})):fs.readFileSync(root+'/rezy/'+name+'.html','utf8')};
const index=source('index'),test=source('test');
const future=index.replace("  const ranks={'Základní':0,'Střední':1,'Pokročilá':2};","  tasks.push({...clone(tasks.find(t=>t.id==='ang-face')),id:'qa-prod-only',title:'QA synthetic future production exercise'});\n  const ranks={'Základní':0,'Střední':1,'Pokročilá':2};");
assert(future!==index);
const key='bernio-vpp-saved-drawings-v1';
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://127.0.0.1');res.setHeader('content-type','text/html; charset=utf-8');res.setHeader('cache-control','no-store');res.end(u.pathname.endsWith('test.html')?test:u.pathname.endsWith('future.html')?future:index);});
const listen=()=>new Promise(r=>server.listen(0,'127.0.0.1',r));
(async()=>{
 await listen();const base='http://127.0.0.1:'+server.address().port+'/math/rezy/';
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||(fs.existsSync('/tmp/chromium')?'/tmp/chromium':chromium.executablePath()),args:['--no-sandbox','--disable-dev-shm-usage']});
 const ctx=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true});await ctx.route('**/*',r=>r.request().url().startsWith(base)||r.request().url().startsWith('blob:')?r.continue():r.abort());
 const p=await ctx.newPage(),other=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));other.on('pageerror',e=>errors.push(String(e)));
 let promptAnswer='Renamed',confirmed=0,onDialog=null;
 p.on('dialog',async d=>{if(onDialog){const f=onDialog;onDialog=null;await f(d)}if(d.type()==='prompt')await d.accept(promptAnswer);else {confirmed++;await d.accept()}});
 const raw=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)||'[]'),key),seed=rows=>p.evaluate(({key,rows})=>localStorage.setItem(key,JSON.stringify(rows)),{key,rows});
 const getBy=(rows,id)=>rows.find(r=>r?.id===id);
 const open=async(file='',id=null)=>{const u=base+file+(id?'?uloha='+id+'&rezim=sam':'');await p.goto(u);await p.waitForSelector('#vpp-svg:visible');if(id)await p.waitForSelector('#exerciseHeader:not([hidden])');};
 const addPoint=async()=>{await p.locator('[data-tool=point]:visible').first().click();const s=await p.locator('#vpp-svg').boundingBox();await p.locator('#vpp-svg').click({position:{x:Math.min(140,s.width*.22),y:Math.min(150,s.height*.22)}});assert(await p.locator('#points [data-point-index]').count()>0);};
 const save=async(name)=>{await p.locator('[data-saved-browser]:visible').first().click();await p.locator('#savedName').fill(name);await p.locator('#savedForm button[type=submit]').click();await p.waitForSelector('#savedDialog',{state:'hidden',timeout:5000});const all=await raw();const row=all.find(x=>x?.drawing?.name===name);assert(row,name+' not saved');return row;};
 const list=async()=>{await p.locator('[data-saved-list]:visible').first().click();return p.locator('#savedList .saved-row').allTextContents()};
 const row=(name)=>p.locator('#savedList .saved-row').filter({has:p.locator('strong',{hasText:new RegExp('^'+name+'$')})}).first();
 const close=()=>p.locator('#savedClose').click();
 const expectRetained=async(before,except=[])=>{const after=await raw();for(const a of before){if(except.includes(a?.id))continue;assert(after.some(x=>JSON.stringify(x)===JSON.stringify(a)), 'Lost/changed row '+JSON.stringify(a));}return after;};
 try{
  // A real UI-produced shared draft, followed by four genuine test-only drafts.
  await open();await addPoint();const shared=await save('QA shared');
  const draftIds=['ang-skew-transfer','ang-planes-diagonal','ang-line-plane-interior','ang-planes-oblique'];const testRows=[];
  for(const [i,id] of draftIds.entries()){await open('test.html',id);await addPoint();const r=await save('QA test '+i);assert.equal(r.drawing.exerciseId,id);testRows.push(r)}
  const initial=await raw();assert.equal(initial.length,5);
  await open();const vis=await list();assert.equal(vis.length,1);assert(vis[0].includes('QA shared'));await close();
  if(repro){
   const loss={};
   await save('QA new production');{const after=await raw();loss.save=testRows.filter(r=>!getBy(after,r.id)).length};await seed(initial);
   await list();promptAnswer='QA renamed';await row('QA shared').getByRole('button',{name:'Přejmenovat'}).click();{const after=await raw();loss.rename=testRows.filter(r=>!getBy(after,r.id)).length};await close();await seed(initial);
   await list();await row('QA shared').getByRole('button',{name:'Smazat'}).click();{const after=await raw();loss.delete=testRows.filter(r=>!getBy(after,r.id)).length};await close();
   assert.deepEqual(loss,{save:4,rename:4,delete:4});console.log({reproduced:loss,synthetic:true,errors});return;
  }
  // Production mutation preserves every hidden test row, even across a
  // second tab adding a storage entry while the user is in the rename prompt.
  await addPoint();const pc=confirmed,prodDuplicate=await save('QA test 3');assert.equal(confirmed,pc);assert.notEqual(prodDuplicate.id,testRows[3].id);assert.equal(prodDuplicate.drawing.exerciseId,null);await expectRetained(initial);
  await list();promptAnswer='QA new production';await row('QA test 3').getByRole('button',{name:'Přejmenovat'}).click();await p.waitForFunction(()=>[...document.querySelectorAll('#savedList strong')].some(e=>e.textContent==='QA new production'));
  const prod=getBy(await raw(),prodDuplicate.id);assert.equal(prod.drawing.name,'QA new production');await close();
  const old=await raw();await list();
  const foreign={...testRows[0],id:'qa-future-schema',drawing:{...testRows[0].drawing,format:'future-unsupported-drawing',name:'QA future schema'},extra:{keep:true}};
  const invalid={strange:'future row',drawing:{version:99}};
  await other.goto(base);onDialog=async()=>{await other.evaluate(({key,foreign,invalid})=>{const a=JSON.parse(localStorage.getItem(key));a.push(foreign,invalid,null);localStorage.setItem(key,JSON.stringify(a));},{key,foreign,invalid});await other.waitForTimeout(100)};
  promptAnswer='QA renamed';await row('QA shared').getByRole('button',{name:'Přejmenovat'}).click();await p.waitForFunction(()=>[...document.querySelectorAll('#savedList strong')].some(e=>e.textContent==='QA renamed'));
  let after=await expectRetained(old,[shared.id]);assert.equal(getBy(after,shared.id).drawing.name,'QA renamed');assert.deepEqual(getBy(after,foreign.id),foreign);assert(after.some(x=>x===null));assert(after.some(x=>JSON.stringify(x)===JSON.stringify(invalid)));
  await row('QA renamed').getByRole('button',{name:'Smazat'}).click();await p.waitForFunction(()=>![...document.querySelectorAll('#savedList strong')].some(e=>e.textContent==='QA renamed'));after=await expectRetained(after,[shared.id]);assert(!getBy(after,shared.id));await close();
  // Unknown IDs from the other direction: a synthetic future production
  // catalog contains QA's extra ID, while the actual test catalog does not.
  await open('future.html','qa-prod-only');await addPoint();const futureRow=await save('QA other-version same name');assert.equal(futureRow.drawing.exerciseId,'qa-prod-only');
  const before=await raw();await open('test.html','ang-planes-oblique');await addPoint();
  const c0=confirmed;const sameName=await save('QA other-version same name');assert.equal(confirmed,c0,'Unknown name collision must not prompt overwrite');assert.equal(sameName.drawing.exerciseId,'ang-planes-oblique');assert.notEqual(sameName.id,futureRow.id);await expectRetained(before);
  // Test mutations also preserve invisible production-only and unknown
  // schema entries. Overwrite by name only selects visible record ID.
  const beforeOverwrite=await raw();const oldId=sameName.id;await addPoint();const c1=confirmed;const overwritten=await save('QA other-version same name');assert(confirmed>c1);assert.equal(overwritten.id,oldId);await expectRetained(beforeOverwrite,[oldId]);
  let curr=await raw();await list();promptAnswer='QA test renamed';await row('QA other-version same name').getByRole('button',{name:'Přejmenovat'}).click();await p.waitForFunction(()=>[...document.querySelectorAll('#savedList strong')].some(e=>e.textContent==='QA test renamed'));curr=await expectRetained(curr,[oldId]);assert.equal(getBy(curr,oldId).drawing.name,'QA test renamed');
  await row('QA test renamed').getByRole('button',{name:'Smazat'}).click();await p.waitForFunction(()=>![...document.querySelectorAll('#savedList strong')].some(e=>e.textContent==='QA test renamed'));curr=await expectRetained(curr,[oldId]);assert.deepEqual(getBy(curr,futureRow.id),futureRow);await close();
  // Known shared non-exercise drawing can be opened and exported from either version.
  await open('test.html');const beforeIO=await raw();await list();const dl=p.waitForEvent('download');await row('QA new production').getByRole('button',{name:'JSON'}).click();const f=await dl;const exported=JSON.parse(fs.readFileSync(await f.path(),'utf8'));assert.deepEqual(exported,prod.drawing);await close();await expectRetained(beforeIO);
  await open();const file=p.locator('#savedFile');await file.setInputFiles({name:'qa-shared.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(exported))});await p.waitForFunction(()=>document.querySelector('#savedName').value==='QA new production');await p.waitForSelector('#points [data-point-index]',{state:'attached'});await expectRetained(beforeIO);
  const roundtripPromise=p.waitForEvent('download');await p.locator('[data-saved-pc]:visible').first().click();const roundtrip=JSON.parse(fs.readFileSync(await (await roundtripPromise).path(),'utf8'));for(const k of ['sh','p','d','s'])assert.deepEqual(roundtrip.steps.at(-1)[k],exported.steps.at(-1)[k],k+' geometry after JSON import');

  // Export a test-only draft and reject opening it in production (unchanged
  // existing compatibility boundary), without any storage mutation.
  await open('test.html');await list();const dl2=p.waitForEvent('download');await row('QA test 0').getByRole('button',{name:'JSON'}).click();const testExport=JSON.parse(fs.readFileSync(await (await dl2).path(),'utf8'));assert.deepEqual(testExport,testRows[0].drawing);await close();
  await open();await p.locator('#savedFile').setInputFiles({name:'qa-test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(testExport))});await p.waitForFunction(()=>document.querySelector('#savedError').textContent.includes('nepodařilo'));await expectRetained(beforeIO);
  // The same JSON is accepted in the right version, and save/share remains functional.
  await open('test.html');await p.locator('#savedFile').setInputFiles({name:'qa-test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(testExport))});await p.waitForFunction(()=>document.querySelector('#savedName').value==='QA test 0');assert(p.url().includes('uloha='+testExport.exerciseId));await expectRetained(beforeIO);
  await open();await list();await row('QA new production').getByRole('button',{name:'Otevřít'}).click();await p.waitForFunction(()=>document.querySelector('#savedName').value==='QA new production');await expectRetained(beforeIO);
  await p.locator('#shareTop').click();await p.waitForFunction(()=>document.querySelector('#lessonLinkInput').value.includes('#p='));const link=await p.locator('#lessonLinkInput').inputValue();const sharedLink=new URL(link);sharedLink.pathname='/math/rezy/test.html';await p.goto(sharedLink.href);await p.waitForSelector('#lessonPlayer:not([hidden])',{state:'attached'});assert(await p.locator('#lessonCounter').textContent());await expectRetained(beforeIO);
  // Two real concurrent writes from the two patched pages must preserve each other.
  await open();await addPoint();await other.goto(base+'test.html?uloha=ang-skew-transfer&rezim=sam');await other.waitForSelector('#exerciseHeader:not([hidden])');await other.locator('[data-tool=point]:visible').first().click();await other.locator('#vpp-svg').click({position:{x:140,y:150}});
  const beforeConcurrent=await raw();
  await Promise.all([p.locator('[data-saved-browser]:visible').first().click(),other.locator('[data-saved-browser]:visible').first().click()]);
  await Promise.all([p.locator('#savedName').fill('QA simultaneous production'),other.locator('#savedName').fill('QA simultaneous test')]);
  await Promise.all([p.locator('#savedForm button[type=submit]').click(),other.locator('#savedForm button[type=submit]').click()]);
  await Promise.all([p.waitForSelector('#savedDialog',{state:'hidden'}),other.waitForSelector('#savedDialog',{state:'hidden'})]);
  const concurrent=await expectRetained(beforeConcurrent);assert(concurrent.some(r=>r?.drawing?.name==='QA simultaneous production'));assert(concurrent.some(r=>r?.drawing?.name==='QA simultaneous test'));
  // Older browser fallback with the Web Locks API absent; use a different
  // clean context and mobile viewport, not the user's storage.
  const fallback=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true});
  await fallback.addInitScript(()=>Object.defineProperty(navigator,'locks',{value:undefined}));
  const fp=await fallback.newPage();await fp.goto(base);await fp.evaluate(({key,initial})=>localStorage.setItem(key,JSON.stringify(initial)),{key,initial});
  assert.equal(await fp.evaluate(()=>navigator.locks),undefined);let fallbackConfirms=0;
  fp.on('dialog',async d=>{if(d.type()==='prompt')await d.accept('QA mobile fallback renamed');else{fallbackConfirms++;await d.accept()}});
  await fp.locator('[data-panel=menu]:visible').first().click();await fp.locator('[data-saved-browser]:visible').first().click();await fp.locator('#savedName').fill('QA test 3');await fp.locator('#savedForm button[type=submit]').click();await fp.waitForSelector('#savedDialog',{state:'hidden'});const fallbackRows=await fp.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);for(const r of initial)assert(fallbackRows.some(x=>JSON.stringify(x)===JSON.stringify(r)));
  const mobileNew=fallbackRows.find(x=>x.drawing.name==='QA test 3'&&x.id!==testRows[3].id);assert(mobileNew);assert.equal(fallbackConfirms,0);
  await fp.locator('[data-panel=menu]:visible').first().click();await fp.locator('[data-saved-list]:visible').first().click();
  await fp.locator('.saved-row').filter({has:fp.locator('strong',{hasText:/^QA test 3$/})}).getByRole('button',{name:'Přejmenovat'}).click();await fp.waitForFunction(()=>[...document.querySelectorAll('#savedList strong')].some(e=>e.textContent==='QA mobile fallback renamed'));
  await fp.locator('.saved-row').filter({has:fp.locator('strong',{hasText:/^QA mobile fallback renamed$/})}).getByRole('button',{name:'Smazat'}).click();await fp.waitForFunction(()=>![...document.querySelectorAll('#savedList strong')].some(e=>e.textContent==='QA mobile fallback renamed'));
  assert.deepEqual(await fp.evaluate(key=>JSON.parse(localStorage.getItem(key)),key),initial);await fallback.close();
  // Corrupt whole storage is never reset on a save attempt.
  await open();await p.evaluate(key=>localStorage.setItem(key,'{"unknown":"keep me"}'),key);await p.locator('[data-saved-browser]:visible').first().click();await p.locator('#savedName').fill('QA must fail');await p.locator('#savedForm button[type=submit]').click();await p.waitForFunction(()=>document.querySelector('#savedError').textContent.includes('čitelný'));assert.equal(await p.evaluate(key=>localStorage.getItem(key),key),'{"unknown":"keep me"}');await close();
  assert.deepEqual(errors,[]);console.log({synthetic:true,sharedRows:5,unknownTest:4,unknownProduction:1,unknownSchema:true,saveRenameDelete:true,sameNameHidden:true,overwriteVisibleById:true,latestRawDuringPrompt:true,exportImport:true,sharedLink:true,concurrentWrites:true,mobileNoLocksFallback:true,corruptStoragePreserved:true,errors});
 }finally{await ctx.close();await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exit(1)});
