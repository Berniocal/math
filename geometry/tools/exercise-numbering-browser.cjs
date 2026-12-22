const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const B=require('../basic-exercises'),R=require('../regular-exercises');
const origin=process.env.GEOM_URL||'http://127.0.0.1:8805/geometry/';
const size=[
 B.catalogue.filter(p=>p.locusGroup===undefined).length,
 B.catalogue.filter(p=>p.locusGroup!==undefined).length+B.circleCatalogue(true).length,
 require('../exercises/tri.json').exercises.length,
 require('../exercises/quad.json').exercises.length,
 R.catalogue.length,
 B.circleCatalogue().length,
];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const width of [1240,393]){
   const mobile=width<500,p=await browser.newPage({viewport:{width,height:820},isMobile:mobile,hasTouch:mobile}),errors=[];
   p.on('pageerror',e=>errors.push(String(e)));p.setDefaultTimeout(7500);
   await p.goto(origin+'?ulohy=bas');
   const choices=p.locator('.exercise-choice'),tab=p.locator('.exercise-tab');
   for(let i=0;i<size.length;i++){
    await tab.nth(i).click();
    await p.waitForFunction(()=>document.querySelector('.exercise-results:not([aria-busy]) .exercise-choice'));
    const numbers=await choices.evaluateAll(bs=>bs.map(b=>Number(b.dataset.exerciseNumber)));
    assert.deepEqual(numbers,Array.from({length:size[i]},(_,i)=>i+1),'chapter '+i);
    for(const [j,label] of (await choices.locator('strong').allTextContents()).entries()){
     assert.match(label,new RegExp('^'+(j+1)+'\\. (?![0-9]+\\. )'));
    }
   }
   await tab.nth(2).click();
   await p.waitForFunction(()=>document.querySelector('.exercise-results:not([aria-busy]) .exercise-choice'));
   const tri=choices.filter({hasText:'Tři těžnice'});
   const previous=await tri.getAttribute('data-exercise-number');assert.equal(previous,'20');
   await p.getByRole('searchbox').fill('Tři těžnice');
   assert.equal(await choices.count(),1);
   assert.equal(await tri.getAttribute('data-exercise-number'),previous);
   await tri.click();
   assert.match(await p.locator('.exercise-statement h3').textContent(),/^20\. Tři těžnice/);
   assert.match(await p.getByRole('link',{name:'Postup krok po kroku'}).getAttribute('href'),/reseni=tri-3tez\b/);
   assert.deepEqual(errors,[]);
   console.log(width+' px: sequential numbering in six chapters, stable search number, original exercise URL');
   await p.close();
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1);});
