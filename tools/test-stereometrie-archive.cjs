const { chromium }=require('playwright'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'..');
const base='file://'+root+'/rezy/test.html';
const vm=require('vm');const context={TextDecoder,Uint8Array,Uint16Array,Uint32Array,Int32Array,ArrayBuffer,atob};context.window=context;context.self=context;vm.createContext(context);vm.runInContext(fs.readFileSync(root+'/rezy/stereometrie-data.js','utf8'),context);const tasks=context.STEREO_ARCHIVE;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||(fs.existsSync('/tmp/chromium')?'/tmp/chromium':chromium.executablePath()),headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 let p=await b.newPage({viewport:{width:1280,height:850}}),errors=[];p.on('pageerror',e=>errors.push(String(e)));
 await p.goto(base);await p.locator('#exerciseCatalogButton').click();
 let counts={};for(const cat of ['projection','sections','angles','distances']){await p.locator('[data-chapter='+cat+']').click();counts[cat]=await p.locator('#exerciseList details').count();const sourceLinks=await p.locator('#exerciseList a[href*="uloha=stereo-"]').count();const expected=tasks.filter(t=>t.cat===cat).reduce((a,t)=>a+(t.frames.length===1?1:2),0);assert.equal(sourceLinks,expected,cat);}
 let shapes=0,frames=0;
 for(const t of tasks){
  await p.goto(base+'?uloha='+t.id+'&rezim=reseni');
  await p.waitForSelector('#stereoArchiveViewer');
  assert.equal(await p.locator('[data-step]').count(),t.frames.length,t.id);
  for(let i=0;i<t.frames.length;i++){await p.locator('[data-step="'+i+'"]').click();const actual=await p.locator('[data-scene] [data-source-object]').count();assert.equal(actual,t.frames[i].objects.length,t.id+' '+i);shapes+=actual;frames++;assert.equal(await p.locator('.stereo-counter').textContent(),(i+1)+' / '+t.frames.length);assert.equal(await p.locator('[data-a=ggb]').getAttribute('href'),new URL('https://bernio.cz/math/stereometrie/files/'+t.frames[i].file.split('/').map(encodeURIComponent).join('/'),base).href)}
 }
 await p.goto(base+'?uloha=stereo-50&rezim=sam');await p.waitForSelector('#stereoArchiveViewer');
 assert.equal(await p.locator('[data-step]').count(),1);assert.equal(await p.locator('.stereo-counter').textContent(),'1 / 11');
 assert(await p.locator('[data-a=showSolution]').isVisible());
 const svg=await p.locator('.stereo-canvas svg').boundingBox();assert(svg.width>300&&svg.height>180);
 await p.locator('.stereo-canvas svg').click({position:{x:svg.width*.3,y:svg.height*.4}});await p.locator('.stereo-canvas svg').click({position:{x:svg.width*.45,y:svg.height*.5}});
 assert.equal(await p.locator('[data-ink] line').count(),1);await p.locator('[data-a=undo]').click();assert.equal(await p.locator('[data-ink] line').count(),0);
 await p.goto(base+'?uloha=stereo-51&rezim=reseni');await p.locator('[data-step="6"]').click();assert(await p.locator('.stereo-current-notes math mfrac').count()>0);await p.screenshot({path:root+'/desktop-preview.png'});
 // Standalone HTML download must inline the complete corpus and viewer.
 await p.goto(base);const dlPromise=p.waitForEvent('download');await p.locator('#downloadHtmlBtn').click();const dl=await dlPromise;await dl.saveAs(root+'/standalone-archive-test.html');
 const html=fs.readFileSync(root+'/standalone-archive-test.html','utf8');assert(!/<script[^>]*src="stereometrie-data\.js"/.test(html));assert(html.includes('window.STEREO_ARCHIVE='));assert(!/<script[^>]*src="stereometrie-viewer\.js"/.test(html));
 await p.goto('file://'+root+'/standalone-archive-test.html?uloha=stereo-45&rezim=reseni');await p.waitForSelector('#stereoArchiveViewer');assert.equal(await p.locator('[data-step]').count(),7);
 await p.goto(base+'?uloha=ang-diag&rezim=reseni');await p.waitForSelector('#exerciseHeader:not([hidden])');assert.equal(await p.locator('#stereoArchiveViewer').count(),0);assert(await p.locator('#exerciseNumber').textContent());
 await p.setViewportSize({width:390,height:844});await p.goto(base+'?uloha=stereo-45&rezim=reseni');await p.waitForSelector('#stereoArchiveViewer');assert(await p.locator('.stereo-canvas svg').isVisible());await p.locator('[data-a=next]').click();await p.waitForTimeout(600);assert.equal(await p.locator('.stereo-counter').textContent(),'2 / 7');
 assert(await p.locator('[data-a=play]').isVisible());await p.screenshot({path:root+'/mobile-preview.png'});
 const overflow=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth);assert.equal(overflow,false);assert.deepEqual(errors,[]);
 console.log({counts,frames,shapes,mathml:true,mobile:true,practice:true,native:true,errors});
 await b.close()
})().catch(e=>{console.error(e);process.exit(1)});
