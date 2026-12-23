const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const rel=n=>fs.readFileSync(require('node:path').join(__dirname,n),'utf8');
const catalogs={tri:JSON.parse(rel('exercises/tri.json')),quad:JSON.parse(rel('exercises/quad.json'))};
test('imports both complete 3A8 atlases with unique stable IDs and original source provenance',()=>{
 const ids=new Set();
 for(const [kind,catalog] of Object.entries(catalogs)){
  assert.equal(catalog.source.repository,'Berniocal/3A8');
  assert.match(catalog.source.revision,/^[a-f0-9]{40}$/);
  assert.equal(catalog.exercises.length,kind==='tri'?31:40);
  for(const row of catalog.exercises){
   assert.match(row.id,new RegExp('^'+kind+'-[a-z0-9-]+$'));
   assert.ok(!ids.has(row.id));ids.add(row.id);
   assert.match(row.prompt,/\. (Sestrojte|Určete|Najděte)\b/);
   assert.ok([2,3].includes(row.prompt.match(/[.!?](?= |$)/g).length));
   assert.ok(!/(?:t|v)[ₐᵦ_]|\d =/.test(row.prompt));
   assert.ok(row.cat&&row.title&&row.prompt&&row.discussion);
   assert.ok(row.steps.length>=3&&row.steps.every(x=>x.length===2&&x.every(Boolean)));
   assert.ok(row.notation.length>0);
  }
 }
 assert.equal(ids.size,71);
 assert.ok(ids.has('tri-r-angles')&&ids.has('tri-circum-angles'));
});
test('all sketches use valid Geometry primitives with known items, not atlas images',()=>{
 for(const cat of Object.values(catalogs))for(const r of cat.exercises){
  const s=r.sketch, pts=new Set(s.points.map(p=>p[0]));
  assert.equal(pts.size,s.points.length);
  assert.ok(s.points.every(p=>Number.isFinite(p[1])&&Number.isFinite(p[2])&&Math.abs(p[1])<=.5&&Math.abs(p[2])<=.5));
  assert.ok(s.edges.length>=3&&s.edges.every(x=>pts.has(x[0])&&pts.has(x[1])));
  assert.ok(s.angles.every(a=>a.slice(0,3).every(x=>pts.has(x)))&&s.circles.every(a=>a.every(x=>pts.has(x))));
  assert.ok(s.edges.some(x=>x[2])||s.angles.length||s.circles.length,r.id);
 }
});
test('representative tasks retain the lengths and the symbols from the source',()=>{
 const sss=catalogs.tri.exercises[0];
 assert.equal(sss.id,'tri-sss');
 assert.match(sss.prompt,/6 cm, 5 cm a 4,5 cm/);
 assert.equal(sss.steps[0][1],'Narýsuj úsečku BC délky a = 6 cm.');
 const q=catalogs.quad.exercises.find(p=>p.id==='quad-rec-ae');
 assert.match(q.prompt,/Strana <i>a<\/i> měří 2,6 cm a úhlopříčka AC měří 7,8 cm/);
 assert.match(q.notation[0],/2,6 cm/);
 assert.equal(catalogs.tri.exercises.find(p=>p.id==='tri-usu').sketch.angles.length,2);
 assert.match(catalogs.tri.exercises.find(p=>p.id==='tri-a-beta-va').prompt,/výška na stranu <i>a<\/i> je 4 cm/i);
});

test('positioned exercises define their initial given; other tasks leave the start open',()=>{
 const rows=Object.values(catalogs).flatMap(c=>c.exercises);
 assert.equal(rows.filter(p=>p.positioned).length,5);
 for(const p of rows){
  assert.equal(/^Je dána (?:úsečka|kružnice) /.test(p.prompt),Boolean(p.positioned),p.id);
  assert.doesNotMatch(p.prompt,/začněte|(?:výška|těžnice) z vrcholu/i);
 }
 assert.match(rows.find(p=>p.id==='tri-b-va-tb').prompt,/těžnice strany <i>b<\/i>/i);
 assert.match(rows.find(p=>p.id==='tri-ab-ta').prompt,/^Je dána úsečka BC dlouhá 6 cm/);
});

test('existing triangle and quadrilateral sketches already contain the complete result outline',()=>{
 for(const [key,n] of [['tri',3],['quad',4]]){
  const {exercises}=require('./exercises/'+key+'.json');
  for(const p of exercises){
   const {points,edges}=p.sketch,labels=new Map(points.map(q=>[q[0],q[3]]));
   const corners=points.slice(0,n).map(q=>q[3]).sort();
   for(let i=0;i<n;i++){
    const [a,b]=[corners[i],corners[(i+1)%n]].sort(),side=a+b;
    assert.ok(edges.some(e=>[labels.get(e[0]),labels.get(e[1])].sort().join('')===side),p.id+' '+side);
   }
  }
 }
});

test('each given height or median in the 3A8 sketches uses a lower-case indexed label',()=>{
 let checked=0;
 for(const [kind,catalog] of Object.entries(catalogs))for(const p of catalog.exercises){
  const points=new Map(p.sketch.points.map(q=>[q[0],q[3]]));
  for(const [a,b,known,helper,name,length] of p.sketch.edges){
   if(!known||!helper||!Number.isFinite(length))continue;
   const source=points.get(a),target=points.get(b);
   if(target==='S_{'+[...'ABC'].filter(x=>x!==source).join('')+'}'){assert.equal(name,'t_'+source.toLowerCase(),p.id);checked++;}
   else if(target===source+'_0'){assert.equal(name,'v_'+(kind==='quad'?'a':source.toLowerCase()),p.id);checked++;}
  }
 }
 assert.ok(checked>30);
});
