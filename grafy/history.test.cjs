const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
function app(){
 const code=html.slice(html.indexOf('const graphPast='),html.indexOf('function load(){'));
 const nodes=new Map();
 const ctx=vm.createContext({el:id=>{if(!nodes.has(id))nodes.set(id,{setAttribute(){}});return nodes.get(id)},document:{querySelector(){return {classList:{toggle(){}}}}},localStorage:{setItem(){}}});
 vm.runInContext(`
 const $=el;
 let s={type:'select',curves:[],drawColor:'#365fdb'},pending=[],selected=new Set(),drag=null,preview=null,intersectionCache=null,intersectionHover=null;
 function syncUI(){} function render(){}
 ${code}
 graphCommitted=graphSnapshot();
 globalThis.app={get:()=>s,pending,save,undo:()=>stepGraphHistory(),redo:()=>stepGraphHistory(true),depth:()=>[graphPast.length,graphFuture.length],setGraphPanel};`,ctx);
 return ctx.app;
}
const same=(v,e)=>assert.deepEqual(JSON.parse(JSON.stringify(v)),e);
test('graph undo restores edits and deletion; redo reapplies and a new edit clears the redo branch',()=>{
 const a=app();a.get().curves.push({id:1,color:'blue'});a.save();
 a.get().curves[0].color='red';a.save();
 a.get().curves=[];a.save();
 a.undo();same(a.get().curves,[{id:1,color:'red'}]);
 a.undo();same(a.get().curves,[{id:1,color:'blue'}]);
 a.redo();same(a.get().curves,[{id:1,color:'red'}]);
 a.get().curves[0].color='orange';a.save();
 a.redo();same(a.get().curves,[{id:1,color:'orange'}]);
});
test('typing and slider bursts coalesce; tool and panel changes do not become graph edits',()=>{
 const a=app();a.get().curves.push({id:1,label:''});a.save();
 a.get().type='point';a.setGraphPanel('graphFunctions');a.save();
 same(a.depth(),[1,0]);
 a.get().curves[0].label='a';a.save('label:1');
 a.get().curves[0].label='ab';a.save('label:1');
 same(a.depth(),[2,0]);a.undo();assert.equal(a.get().curves[0].label,'');
 assert.equal(a.get().type,'point');
});
test('undo erases a pending point before stepping back through the finished drawing',()=>{
 const a=app();a.get().curves.push({id:1});a.save();a.pending.push({x:1,y:2});
 a.undo();assert.equal(a.pending.length,0);assert.equal(a.get().curves.length,1);
 a.undo();assert.equal(a.get().curves.length,0);
});
test('manual numbering is in axis units even when the grid uses a different scale or zoom',()=>{
 const fn=vm.runInNewContext(html.slice(html.indexOf('function axisTickIndices'),html.indexOf('const esc='))+'\naxisTickIndices',{MIN_ZOOM:1e-6});
 const labels=(pitch,scale)=>JSON.parse(JSON.stringify(fn(pitch,0,1.05,'1',scale,40).map(x=>Number((x*scale).toFixed(8)))));
 assert.deepEqual(labels(240,5),[0,1,2,3,4,5]);
 assert.deepEqual(labels(12,5),[0]);
 assert.deepEqual(labels(100,2),[0,1,2]);
 same(fn(3,-10,150,'1',1,27),[-9,0,9,18,27,36,45,54,63,72,81,90,99,108,117,126,135,144]);
 same(fn(3,-10,150,'auto',1,27),[-10,0,10,20,30,40,50,60,70,80,90,100,110,120,130,140,150]);
});
test('existing valid point names survive and new or duplicate names get unused capitals',()=>{
 const code=html.slice(html.indexOf('const pointNamePattern'),html.indexOf('function pointCoordText'));
 const d={curves:[{pts:[{name:'B'},{name:'B'},{}]}]};
 const run=vm.runInNewContext(code+'\n({ensurePointNames,pointNameInput})',{s:d});
 run.ensurePointNames();
 assert.deepEqual(d.curves[0].pts.map(p=>p.name),['B','A','C']);
 assert.equal(run.pointNameInput('z'),'Z');assert.throws(()=>run.pointNameInput('A'));
 assert.equal(run.pointNameInput('A',d.curves[0].pts[1]),'A');
});
test('custom numeric steps accept Czech decimals and explicit Auto without constraining the other layer',()=>{
 const code=html.slice(html.indexOf('function niceGridStep'),html.indexOf('function normalizeBounds'));
 const x=vm.runInNewContext(code+'\n({niceGridStep,parseAxisStep,readGridStep})',{
  s:{scaleX:1,scaleY:2,gridStepX:.5,gridStepY:null},
  layout:{pitchX:47,pitchY:10},num:t=>Number(t.replace(',','.')),validStep:n=>Number.isFinite(n)&&n>0&&n<=1e7
 });
 assert.equal(x.parseAxisStep('1,25','auto'),1.25);
 assert.equal(x.parseAxisStep('Automaticky',null),null);
 assert.equal(x.parseAxisStep('','auto'),'auto');
 assert.equal(x.parseAxisStep('-4','auto'),undefined);
 assert.equal(x.readGridStep('x'),.5);
 assert.equal(x.readGridStep('y'),5);
});
test('colored filled endpoint markers use actual limits rather than the defining points',()=>{
 const code=html.slice(html.indexOf('function curveEndpoints'),html.indexOf('function rangeMarker'));
 const ctx={
  s:{scaleX:2,scaleY:4}, validRange:r=>r&&r.to>r.from, rangeIsY:c=>c.vertical!==undefined,
  toPixel:(x,y)=>({x,y}), activeAt:()=>true, inPlot:(x,y)=>Math.abs(x)<=5&&Math.abs(y)<=10,
  fitCurve:c=>c, circle:(x,y,r,fill,attr)=>JSON.stringify({x,y,r,fill,attr})+'\n'
 };
 const {curveEndpoints,drawCurveEnds,isEndpointControl}=vm.runInNewContext(code+'\n({curveEndpoints,drawCurveEnds,isEndpointControl})',ctx);
 const c={id:1,type:'quad',pts:[{x:1,y:1}],f:x=>x*x,range:{from:-2,to:3},color:'#123456'};
 same(curveEndpoints(c,c),[{x:-2,y:4},{x:3,y:9}]);
 assert.equal(drawCurveEnds(c).trim().split('\n').map(JSON.parse).filter(p=>p.fill===c.color).length,2);
 assert.equal(isEndpointControl(c,0),false);
 const v={...c,type:'line',vertical:4,range:{from:1,to:2},pts:[{x:2,y:2},{x:2,y:5}]};
 same(curveEndpoints(v,v),[{x:2,y:1},{x:2,y:2}]);assert.equal(isEndpointControl(v,0),true);
 assert.equal(drawCurveEnds({...c,range:null}),'');
 assert.equal(drawCurveEnds({...c,range:{from:2,to:20}}).trim().split('\n').length,1);
 assert.equal(drawCurveEnds({...c,f:x=>x===-4?NaN:x}).trim().split('\n').length,1);
 const broken={...c,type:'polyline',pts:[{x:3,y:1},{x:2,y:3},{x:-1,y:2}]};
 same(curveEndpoints(broken,{}),[{x:3,y:1},{x:-1,y:2}]);assert.equal(isEndpointControl(broken,1),false);
});
test('dragging a calibrated axis is relative to the grabbed limit and not snapped to the label cadence',()=>{
 const s=html.slice(html.indexOf('function dragAxisLimit'),html.indexOf('function polynomialFocus'));
 const drag=vm.runInNewContext(s+'\ndragAxisLimit',{niceGridStep:()=>.1,clamp:(v,a,b)=>Math.max(a,Math.min(v,b)),sNum:n=>+n.toPrecision(11)});
 assert.equal(drag(9,0,3/47,1),9);assert.equal(drag(9,16,3/47,1),10);
 assert.equal(drag(-9,16,3/47,-1),-10);
 assert.equal(drag(1,-100,3/47,1),.05);
});
test('focus centers on quadratic landmarks, limited curves, or coordinates near the origin',()=>{
 const extract=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b));
 const script=extract('function solve','function polynomial(pts')+extract('function polynomialFocus','function autoFocusGraph')+extract('function computeSquareFrame','function leaveSquareView');
 const {polynomialFocus,graphFocusAnchor,computeSquareFrame}=vm.runInNewContext(script+'\n({polynomialFocus,graphFocusAnchor,computeSquareFrame})',{validRange:r=>!!r});
 const shifted={f:x=>(x-30)**2+7};
 same(polynomialFocus(shifted),{x:30,y:7});
 assert.equal(polynomialFocus({f:x=>Math.sin(x)}),null);
 same(graphFocusAnchor({type:'quadratic',pts:[{x:1,y:1}],range:{from:29,to:33}},shifted,1,1),{x:31,y:8});
 same(graphFocusAnchor({type:'formula',pts:[]},{f:x=>x/2},1,1),{x:0,y:0});
 assert.ok(graphFocusAnchor({type:'formula',pts:[]},{f:x=>Math.sqrt(x-25)},1,1).x>=25);
 for(const span of [5,10,20])for(const [w,h] of [[1000,380],[280,590]]){
  const f=computeSquareFrame(0,w,0,h,{span,zoom:1});
  assert.equal(f.right-f.left,f.bottom-f.top);
  assert.equal((f.right-f.left)/f.unitPitch,span);
 }
});
