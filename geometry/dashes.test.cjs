const assert=require('node:assert/strict');
const test=require('node:test');
const D=require('./dashes.js');
test('dense default, shorter as view zooms in, positive space after rounded caps',()=>{
 const middle=D.pattern('dashed',44,2),near=D.pattern('dashed',132,2),far=D.pattern('dashed',10,2);
 assert.ok(middle.rhythm[0]<10);
 assert.ok(near.rhythm[0]<middle.rhythm[0]&&middle.rhythm[0]<far.rhythm[0]);
 assert.ok(near.rhythm[1]>2);
 assert.equal(D.pattern('solid',44,2),null);
});
test('all designated positions are inside paint or a protected interval',()=>{
 for(const kind of ['dashed','dashdot'])for(const width of [1,2,6]){
  const length=131.6,recipe=D.pattern(kind,64,width,length);
  const hits=[0,.03,3.8,5,7,9,10,10.05,33,90,102,131.6];
  const spans=D.protectedSpans(length,[...hits,1e6,-42,NaN],recipe,width);
  const cycle=recipe.rhythm.reduce((a,b)=>a+b,0);
  assert.ok(spans.some(([a,b])=>b>a));
  for(const hit of hits){
   let wasPainted=false,d=(hit+recipe.offset)%cycle;
   for(const [i,n] of recipe.rhythm.entries()){
    if(d<n){wasPainted=i%2===0;break;}d-=n;
   }
   assert.ok(wasPainted||spans.some(([a,b])=>a<=hit&&hit<=b),String(hit));
  }
  assert.ok(spans.every(([a,b],i)=>a>=0&&b<=length&&b>a&&(!i||a>spans[i-1][1])));
 }
});
test('diagonal endpoints and multiple crossings are preserved, not canvas aligned',()=>{
 const a={x:2,y:4},b={x:8,y:12};
 const recipe={rhythm:[3,3],offset:0};
 assert.deepEqual(D.straightSpans(a,b,[{x:100,y:100}],recipe),[]);
 const spans=D.straightSpans(a,b,[a,{x:4.4,y:7.2},b],recipe);
 assert.equal(spans.length,3);
 assert.deepEqual(spans[0][0],a);
 assert.deepEqual(spans[2][1],b);
 assert.equal(D.straightSpans(a,a,[a],recipe).length,0);
});
test('arcs protect crossings in either SVG sweep direction on the correct arc',()=>{
 const center={x:100,y:100},r=20,start=0;
 const recipe={rhythm:[3,3],offset:0};
 for(const sign of [-1,1]){
  const angle=sign*.25;
  const hit={x:100+r*Math.cos(angle),y:100+r*Math.sin(angle)};
  const ignored={x:hit.x,y:200-hit.y};
  const spans=D.circularSpans(center,r,start,sign*Math.PI/2,[hit,ignored],recipe);
  assert.equal(spans.length,1);
  assert.equal(spans[0].sweep,Number(sign>0));
  assert.equal(spans[0].large,0);
  assert.ok(Math.abs(Math.hypot(spans[0].start.x-100,spans[0].start.y-100)-r)<1e-8);
  assert.ok(sign*(spans[0].start.y-hit.y)<0&&sign*(spans[0].end.y-hit.y)>0);
 }
});
