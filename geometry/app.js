/* Geometry board. Local only, buildless and dependency free. */
(() => {
'use strict';
const G=window.Geometry, A=window.GeometryAdvanced, V=window.GeometryExerciseVariants, S=window.GeometryShapes, N=window.GeometryNotes, I=window.GeometryPictures, $=id=>document.getElementById(id), NS='http://www.w3.org/2000/svg';
const svg=$('plot'), shell=$('plotShell'), STORAGE='bernio.geometry.v1', COPY_STORAGE=STORAGE+'.kopie';
const COPY_HASH='#kopie';
const mobileMedia=typeof matchMedia==='function'?matchMedia('(max-width:760px), (pointer:coarse) and (max-width:950px) and (max-height:480px)'):{matches:false};
let mobilePage='canvas',exportAll=false,wasMobile=mobileMedia.matches;
const phoneScale=()=>mobileMedia.matches?Math.max(20,Math.min(30,Math.floor(innerWidth/14))):44;
let savedDesktopView={x:0,y:0,scale:44},savedMobileView=null,boardPointer='mouse';
const fingers=new Map();
let thumbPending=null,pinch=null,blockTouchCommit=false;
const touchForDrawing=()=>onMobile()&&boardPointer==='touch';
const rawPractice=new URLSearchParams(location.search).get('cviceni')||'';
const variantSeed=V.seedOf(new URLSearchParams(location.search).get('varianta'));
const practiceKey=/^(?:tri|quad|reg|bas|circ|axis|cen|pos|rot|hom)-[a-z0-9][a-z0-9-]{0,62}$/.test(rawPractice)?STORAGE+'.cviceni.'+rawPractice+(variantSeed?'.'+variantSeed:''):null;
function draftStore(){
 if(sharedMode==='copy')return [sessionStorage,COPY_STORAGE];
 if(practiceKey)return [sessionStorage,practiceKey];
 return [localStorage,STORAGE];
}
const exerciseReview=typeof URLSearchParams!=='undefined'&&/^(?:tri|quad|reg|bas|circ|axis|cen|pos|rot|hom)-[a-z0-9][a-z0-9-]{0,62}$/.test(new URLSearchParams(location.search).get('reseni')||'');
let sharedMode=location.hash===COPY_HASH?'copy':exerciseReview?'view':null;
const segmentFractions=[2,3,4,5,6,8],measurementLabels=new Map(),DEFAULT_STROKE=1.5;
const initial=()=>({version:1,appearanceVersion:4,labelPolicyVersion:1,strokeDefaultsVersion:1,nextId:1,points:[],objects:[],notes:[],pictures:[],defaults:{color:'#000000',width:DEFAULT_STROKE,dash:'solid',labelVisible:true,hideSideNames:true,pointLabelsVisible:true,fill:false},settings:{showGrid:true,snapGrid:true,snapPoints:true,snapParts:true,snapObjects:true,snapArcFractions:true,compassMode:"free",compassRadius:3,compassHasRadius:false,showInstruments:true,autoNames:true,gridStep:1,parts:[...segmentFractions],snapLength:true,lengthStep:.1,angleStep:1},construction:{base:{points:[],objects:[]},steps:[]}});
let state=initial(),view={x:0,y:0,scale:phoneScale()},size={w:900,h:550},tool='select',family='triangle',selected=null,pending={},mouse=null,snapHint=null,drag=null,space=false,editing=null;
let multiSelection=new Set(),pulseSerial=0,objectRotation=null;
const selectedIds=()=>multiSelection.size?[...multiSelection]:selected?[selected]:[];
const isSelected=id=>selected===id||multiSelection.has(id);
let compassAnchor=null,drawingShift=false,angleMode='free';
const compassTool=t=>t==='circle'||t==='arc';
const compassMeasuresOnCanvas=()=>{const input=$('compassRadius');return !input.validity?.badInput&&!input.value.trim();};
let placing=null,shapeValues={},dimensionKey='';
let replaySource=null,replayCursor=0,recordedScene=A.scene(state);
let practiceCheck=null,checkTimer=null,lastCheckGeometry='',checkAnswer='';
const expandedTransformSteps=new Set();
const replayLabelLayouts=new WeakMap();
let recordingReplayLabels=null;
let undoStack=[],redoStack=[],lastInstrument=null,intersectionCache=null,pointLabelOwners=null,frame=0,storageOK=true;
const clone=x=>JSON.parse(JSON.stringify(x)),uid=prefix=>prefix+(state.nextId++),pBy=id=>state.points.find(p=>p.id===id),oBy=id=>state.objects.find(o=>o.id===id);
const toScreen=p=>({x:(p.x-view.x)*view.scale+size.w/2,y:(p.y-view.y)*view.scale+size.h/2});
const fromScreen=p=>({x:(p.x-size.w/2)/view.scale+view.x,y:(p.y-size.h/2)/view.scale+view.y});
const eventPoint=e=>{const r=svg.getBoundingClientRect();return fromScreen({x:e.clientX-r.left,y:e.clientY-r.top});};
const px=n=>n/view.scale,subscript=s=>'_'+String(s).toLowerCase();
function el(tag,attrs={},parent=svg){const node=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))if(v!==undefined&&v!==null)node.setAttribute(k,String(v));if(parent)parent.appendChild(node);return node;}
function status(text){$('status').textContent=text;}
function invalidate(){intersectionCache=null;pointLabelOwners=null;clearSelectionPulse();}
function saveLocal(){
 // Reviewing or zooming a link must never overwrite the browser's own drawing.
 if(sharedMode==='view'||location.hash.startsWith('#g2='))return;
 try{
  const [area,key]=draftStore();
  const payload={state:replaySource||state,view};
  if(typeof onMobile==='function'){
   if(onMobile())savedMobileView={...view};else savedDesktopView={...view};
   payload.view=savedDesktopView;if(savedMobileView)payload.mobileView=savedMobileView;
  }
  area.setItem(key,JSON.stringify(payload));storageOK=true;schedulePracticeCheck();
 }catch(e){storageOK=false;status('Nákres se nepodařilo automaticky uložit. Použij Uložit do PC nebo Uložit do prohlížeče.');}
}
let pendingPicture=null,selectedPicture=null,pictureRead=0;
let noteEdit=null,noteMeasure=null,selectedNote=null,noteTyping=null,noteInput=null,notePaletteTarget=null;
const historyLimit=80;
function historySnapshot(){return {drawing:JSON.stringify(state),ids:selectedIds(),picture:selectedPicture};}
function addHistory(snapshot){undoStack.push(snapshot);if(undoStack.length>historyLimit)undoStack.shift();redoStack=[];}
function before(){addHistory(historySnapshot());}
function changed(){invalidate();recordConstruction();saveLocal();refreshUI();render();}
function transact(fn){if(replaySource){status('Nejprve zvol Upravit celý nákres.');return;}const snapshot=historySnapshot();fn();if(snapshot.drawing!==JSON.stringify(state))addHistory(snapshot);changed();}
function runHistory(from,to,message){
 if(replaySource)return;
 if(drag?.snapshot){abortDrag();cancel(false);refreshUI();status('Rozpracovaná úprava byla zrušena.');render();return;}
 if(!from.length)return;
 const current=historySnapshot(),target=from.pop();
 cancel(false);to.push(current);if(to.length>historyLimit)to.shift();
 state=JSON.parse(target.drawing);selectedPicture=pictureBy(target.picture)?.id||null;
 const ids=target.ids.filter(id=>pBy(id)||oBy(id));
 selected=ids.length===1?ids[0]:null;multiSelection=new Set(ids.length>1?ids:[]);
 recordedScene=A.scene(state);changed();status(message);exerciseEvent();
}
function undo(){runHistory(undoStack,redoStack,'Poslední změna vrácena.');}
function redo(){runHistory(redoStack,undoStack,'Změna obnovena.');}
function beginDragChange(){
 drag.snapshot=historySnapshot();drag.moved=true;
 if(['move','resize','dependentPoint','rotate'].includes(drag.type)){
  drag.lengths=state.objects.filter(o=>o.type==='segment').map(o=>{
   const a=point(o.a),b=point(o.b);return a&&b?{a:o.a,b:o.b,r:G.dist(a,b)}:null;
  }).filter(Boolean);
 }
 if(drag.type==='dependentPoint')drag.originalDep=clone(pBy(drag.id).dep);
}
function keepsDragLengths(){
 return (drag.lengths||[]).every(({a,b,r})=>{const x=point(a),y=point(b);return x&&y&&Math.abs(G.dist(x,y)-r)<=Math.max(1e-6,r*1e-8);});
}
function shiftedMoveDelta(wanted){
 const original=new Map(drag.positions.map(p=>[p.id,p]));
 const circles=[];
 for(const {a,b,r} of drag.lengths){
  const ia=original.has(a),ib=original.has(b);if(ia===ib)continue;
  const moving=ia?a:b,still=ia?b:a;
  const dep=pBy(still)?.dep;
  if(dep?.kind==='distance'&&dep.from===moving)continue;
  const pos=point(still);if(!pos)continue;
  const c=G.sub(pos,original.get(moving));
  if(!circles.some(q=>G.dist(q.c,c)<1e-7&&Math.abs(q.r-r)<1e-7))circles.push({c,r});
 }
 if(!circles.length)return wanted;
 if(circles.length===1){const {c,r}=circles[0];return G.dist(c,wanted)<G.EPS?(G.dist(c,{x:0,y:0})>G.EPS?{x:0,y:0}:c):A.fixedEndpoint(c,wanted,r);}
 const hits=G.intersections({type:'circle',...circles[0]},{type:'circle',...circles[1]}).filter(p=>circles.every(c=>Math.abs(G.dist(p,c.c)-c.r)<1e-6));
 return hits.sort((a,b)=>G.dist(a,wanted)-G.dist(b,wanted))[0]||{x:0,y:0};
}
function abortDrag(){
 const d=drag;drag=null;if(!d?.snapshot)return;
 state=JSON.parse(d.snapshot.drawing);recordedScene=A.scene(state);invalidate();saveLocal();
}
const liveGeometry={point:pBy,object:oBy};
function point(id,seen=new Set(),lookup=liveGeometry){
 const p=lookup.point(id);if(!p)return null;if(!p.dep)return {x:p.x,y:p.y};if(seen.has(id))return null;seen.add(id);
 const d=p.dep;let q=null;
 if(d.kind==='ratio'){const c=curve(d.edge,new Set(seen),lookup);if(c&&c.a)q=G.add(c.a,G.mul(G.sub(c.b,c.a),d.t));}
 if(d.kind==='curveAngle'){const c=curve(d.edge,new Set(seen),lookup);if(c?.c){const a=c.type==='arc'?c.start+c.sweep*d.t:d.t;q=G.radial(c.c,c.r,a);}}
 if(d.kind==='foot'){const c=curve(d.edge,new Set(seen),lookup),a=point(d.from,new Set(seen),lookup);if(c&&c.a&&a)q=G.project(a,c.a,c.b);}
 if(d.kind==='distance'){const a=point(d.from,new Set(seen),lookup);if(a)q=G.add(a,{x:d.length*Math.cos(d.angle),y:d.length*Math.sin(d.angle)});}
 if(d.kind==='angle'){const v=point(d.vertex,new Set(seen),lookup),a=point(d.arm,new Set(seen),lookup);if(v&&a){const angle=Math.atan2(a.y-v.y,a.x-v.x)+d.angle;q=G.add(v,{x:d.radius*Math.cos(angle),y:d.radius*Math.sin(angle)});}}
 if(d.kind==='intersection'){const a=curve(d.a,new Set(seen),lookup),b=curve(d.b,new Set(seen),lookup);if(a&&b){const pts=G.intersections(a,b);q=pts[d.branch||0]||null;}}
 return q&&Number.isFinite(q.x)&&Number.isFinite(q.y)?{x:q.x,y:q.y}:null;
}
function curve(key,seen=new Set(),lookup=liveGeometry){
 if(!key)return null;const [id,index]=key.split(':'),o=lookup.object(id);if(!o)return null;let a,b;
 if(o.type==='measure')return null;
 if(o.type==='angle'){a=point(o.vertex,new Set(seen),lookup);b=point(index==='arm'?o.arm:o.end,new Set(seen),lookup);return a&&b?{type:'ray',a,b,key,visualLength:o.worksheetRayLimit}:null;}
 if(o.type==='polygon'){if(index===undefined)return null;const i=Number(index);a=point(o.vertices[i],new Set(seen),lookup);b=point(o.vertices[(i+1)%o.vertices.length],new Set(seen),lookup);return a&&b?{type:'segment',a,b,key}:null;}
 if(o.type==='circle'||o.type==='arc'){a=point(o.center,new Set(seen),lookup);b=point(o.through,new Set(seen),lookup);if(!a||!b)return null;return {type:o.type,c:a,r:G.dist(a,b),start:o.startFromThrough?Math.atan2(b.y-a.y,b.x-a.x):(o.start||0),sweep:o.sweep??G.TAU,key};}
 if(o.type==='parallel'||o.type==='perp'){if(seen.has('curve'+id))return null;seen.add('curve'+id);const base=curve(o.base,new Set(seen),lookup);a=point(o.through,new Set(seen),lookup);if(!a||!base?.a)return null;const v=G.sub(base.b,base.a);b=G.add(a,o.type==='perp'?{x:-v.y,y:v.x}:v);return {type:'line',a,b,key};}
 a=point(o.a,new Set(seen),lookup);b=point(o.b,new Set(seen),lookup);return a&&b?{type:o.type,a,b,key}:null;
}
function curves(){const all=[];for(const o of state.objects){if(o.hidden||!visibleOnBoard(o))continue;if(o.type==='polygon'){o.vertices.forEach((_,i)=>{const c=curve(o.id+':'+i);if(c)all.push(c);});}else{const c=curve(o.id);if(c)all.push(c);if(o.type==='angle'){const arm=curve(o.id+':arm');if(arm)all.push(arm);}}}return all;}
function insideSketchLine(c,p){const f=oBy(c.key?.split(':')[0])?.exerciseSketchBounds;return !f||!isSketch(oBy(c.key?.split(':')[0]))||p.x>=f.a.x-G.EPS&&p.x<=f.b.x+G.EPS&&p.y>=f.a.y-G.EPS&&p.y<=f.b.y+G.EPS;}
function intersections(){if(intersectionCache)return intersectionCache;const all=curves(),out=[];for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){const a=all[i],b=all[j];G.intersections(a,b).forEach((p,k)=>{if(insideSketchLine(a,p)&&insideSketchLine(b,p))out.push({...p,dep:{kind:'intersection',a:a.key,b:b.key,branch:k},kind:'intersection',hint:'Průsečík'});});}return intersectionCache=out;}
function parts(){const out=[];if(!state.settings.snapParts)return out;for(const c of curves())if(c.type==='segment')for(const n of segmentFractions)for(let i=1;i<n;i++)out.push({...G.add(c.a,G.mul(G.sub(c.b,c.a),i/n)),dep:{kind:'ratio',edge:c.key,t:i/n},kind:'part',hint:i+'/'+n+' úsečky'});return out;}
function gridSnapEnabled(){return onMobile()?state.settings.mobileSnapGrid===true:state.settings.snapGrid;}
function snap(raw,{grid=true,circle=null,objects=true}={}){
 const tolerance=px(touchForDrawing()?17:12),candidates=[];
 if(state.settings.snapPoints){for(const p of state.points){if(!pointIsShown(p))continue;const q=point(p.id);if(q)candidates.push({...q,existing:p.id,kind:'point',hint:p.label});}candidates.push(...intersections());}
 candidates.push(...parts());
 let best=null,bestScore=Infinity;
 for(const c of candidates){if(circle&&Math.abs(G.dist(c,circle.c)-circle.r)>1e-6)continue;const d=G.dist(raw,c);const score=d+(c.kind==='point'?0:px(1.3));if(d<tolerance&&score<bestScore){best=c;bestScore=score;}}
 if(best)return best;
 if(objects&&state.settings.snapObjects){
  for(const c of curves()){
   const candidates=circle?G.intersections(c,{type:'circle',...circle}):[G.closestOnCurve(raw,c)].filter(Boolean);
   for(const hit of candidates){
    if(!insideSketchLine(c,hit))continue;
    const d=G.dist(raw,hit);
    // When the radius is locked, consider both the cursor and the projected pencil tip.
    const tipDistance=circle?G.dist(G.radial(circle.c,circle.r,Math.atan2(raw.y-circle.c.y,raw.x-circle.c.x)),hit):d;
    if(tipDistance>=tolerance||d>=bestScore)continue;
    const hint=circle?'Průsečík oblouku s objektem':({line:'Přímka',ray:'Polopřímka',segment:'Úsečka',circle:'Kružnice',arc:'Oblouk'})[c.type];
    const dep=circle?null:{kind:c.a?'ratio':'curveAngle',edge:c.key,t:hit.t};
    best={x:hit.x,y:hit.y,kind:'object',hint,...(dep?{dep}:{})};bestScore=d;
   }
  }
  if(best)return best;
 }
 if(grid&&gridSnapEnabled()){const step=state.settings.gridStep,q={x:Math.round(raw.x/step)*step,y:Math.round(raw.y/step)*step,kind:'grid',hint:'Mřížka'};if(!circle||Math.abs(G.dist(q,circle.c)-circle.r)<1e-6)return q;}
 return {x:raw.x,y:raw.y,kind:'free',hint:''};
}
function labelKey(name){return String(name||'').trim().normalize('NFC');}
function labelGroup(entries,sketch=false){return entries.filter(e=>isSketch(e)===sketch&&!(e.exerciseGiven&&e.hidden));}
function availableLabel(name,used){
 if(!name||!used.has(labelKey(name)))return name;
 for(let n=1;;n++){const suffix='_'+n,candidate=name.slice(0,80-suffix.length)+suffix;if(!used.has(labelKey(candidate)))return candidate;}
}
function uniqueLabel(name,entries,id,sketch=isSketch(entries.find(e=>e.id===id))){
 const used=new Set(labelGroup(entries,sketch).filter(e=>e.id!==id).map(e=>labelKey(e.label)));
 return availableLabel(name,used);
}
function sequenceLabel(alphabet,entries){
 const used=new Set(entries.map(e=>labelKey(e.label)));
 for(let i=0;;i++){const name=alphabet[i%alphabet.length]+(i<alphabet.length?'':'_'+Math.floor(i/alphabet.length));if(!used.has(name))return name;}
}
function indexedCurveLabel(prefix,entries=state.objects,sketch=false){
 const taken=new Set(labelGroup(entries,sketch).map(o=>labelKey(o.label)));
 for(let i=1;;i++)if(!taken.has(prefix+'_'+i))return prefix+'_'+i;
}
function circleLabel(){return indexedCurveLabel('k');}
const printedIndices=value=>String(value??'').replace(/_(\d+)/g,(_,digits)=>[...digits].map(d=>'₀₁₂₃₄₅₆₇₈₉'[Number(d)]).join(''));
function freshLabel(sketch=false){return sequenceLabel('ABCDEFGHIJKLMNOPQRSTUVWXYZ',labelGroup(state.points,sketch));}
function straightLabel(){return sequenceLabel('pqrstuvwxyz',labelGroup(state.objects));}
function addPoint(q,options={}){
 if(q.existing&&pBy(q.existing))return q.existing;
 const p={id:uid('p'),x:q.x,y:q.y,labelOffset:null,labelVisible:state.defaults.pointLabelsVisible,style:clone(state.defaults),...(q.dep?{dep:clone(q.dep)}:{}),...options};
 p.label=options.helper&&!options.label?'':options.label?uniqueLabel(options.label,state.points,undefined,isSketch(p)):freshLabel(isSketch(p));state.points.push(p);return p.id;
}
function addObject(data){
 const o={id:uid('o'),label:'',labelOffset:{x:10,y:-10},...clone(state.defaults),...data};
 o.label=uniqueLabel(o.label,state.objects,o.id,isSketch(o));state.objects.push(o);pointLabelOwners=null;return o;
}
function triangleForEdge(key,vertex=null){
 const selectedCurve=curve(key);if(!selectedCurve?.a)return null;
 const candidates=state.objects.filter(o=>o.type==='polygon'&&o.vertices.length===3);
 for(const o of candidates)for(let index=0;index<3;index++){
  const opposite=(index+2)%3,v=o.vertices[opposite];if(vertex&&v!==vertex)continue;
  const side=curve(o.id+':'+index);if(!side)continue;const dir=G.sub(side.b,side.a),n=G.len(dir);if(n<G.EPS)continue;
  if(Math.abs(G.cross(G.sub(selectedCurve.a,side.a),dir))/n<1e-7&&Math.abs(G.cross(G.sub(selectedCurve.b,side.a),dir))/n<1e-7)return {o,index,opposite,vertex:v,name:pBy(v)?.label||'A'};
 }
 return null;
}
function segmentEndpoints(key,object=oBy){
 const [id,index]=key.split(':'),o=object(id);
 if(o?.type==='segment')return [o.a,o.b];
 if(o?.type==='polygon'&&index!==undefined){
  const i=Number(index);if(Number.isInteger(i)&&i>=0&&i<o.vertices.length)return [o.vertices[i],o.vertices[(i+1)%o.vertices.length]];
 }
 return null;
}
function midpointEndpoints(p,object=oBy){
 const dep=p.dep;
 if(dep?.kind==='ratio'&&Math.abs(dep.t-.5)<=1e-8)return segmentEndpoints(dep.edge,object);
 return Array.isArray(p.midpointOf)&&p.midpointOf.length===2?p.midpointOf:null;
}
function createPoint(q,options={}){
 const ids=state.settings.autoNames&&midpointEndpoints(q),label=ids&&G.midpointLabel(...ids.map(id=>pBy(id)?.label));
 return addPoint(q,{...(label?{label}:{}),...options});
}
function recognize(a,b){
 if(!state.settings.autoNames)return null;
 for(const o of state.objects.filter(o=>o.type==='polygon')){
  if(o.vertices.length===4){if([a,b].includes(o.vertices[0])&&[a,b].includes(o.vertices[2]))return {label:'e',semantic:'Úhlopříčka '+pBy(a).label+pBy(b).label};if([a,b].includes(o.vertices[1])&&[a,b].includes(o.vertices[3]))return {label:'f',semantic:'Úhlopříčka '+pBy(a).label+pBy(b).label};}
  if(o.vertices.length===3)for(let i=0;i<3;i++){
   const vertex=o.vertices[i],v=point(vertex),pa=a===vertex?b:b===vertex?a:null;if(!pa)continue;const p=point(pa),edge=o.id+':'+((i+1)%3),c=curve(edge);if(!p||!v||!c)continue;const mid=G.mul(G.add(c.a,c.b),.5),name=pBy(vertex).label;
   if(G.near(p,mid,1e-6)){const pp=pBy(pa);if(pp&&!pp.customLabel){pp.midpointOf=segmentEndpoints(edge);pp.label=uniqueLabel(G.midpointLabel(...pp.midpointOf.map(id=>pBy(id)?.label)),state.points,pp.id);}return {label:'t'+subscript(name),labelOffset:{x:-18,y:-8},semantic:'Těžnice strany '+name.toLowerCase()};}
   const foot=G.project(v,c.a,c.b);if(G.near(p,foot,1e-6)){const pp=pBy(pa);if(pp&&!pp.customLabel)pp.label=uniqueLabel(name+'_0',state.points,pp.id);return {label:'v'+subscript(name),labelOffset:{x:19,y:8},semantic:'Výška na stranu '+name.toLowerCase()};}
  }
 }
 return null;
}
function makeTwoPoint(type,a,b){const locked=type==='segment'&&$('segmentMode').value==='fixed'?Number($('segmentLength').value):null;const anchor=q=>type==='line'?addPoint(q,{helper:true,label:'',labelVisible:false}):createPoint(q);const one=anchor(a),two=locked?addPoint({x:b.x,y:b.y}):anchor(b);const special=type==='segment'?recognize(one,two):null;if(locked){const anchor=point(one),end=point(two);pBy(two).dep={kind:'distance',from:one,length:locked,angle:Math.atan2(end.y-anchor.y,end.x-anchor.x)};}return addObject({type,a:one,b:two,...(locked?{fixedLength:locked}:{}),label:type==='line'?straightLabel():'',...(type==='segment'?{labelOverride:false}:{}),...(special||{})});}
function makeConstraint(type,base,q){
 const through=addPoint(q,{helper:true,label:'',labelVisible:false});
 const t=type==='perp'?triangleForEdge(base,through):null;let special=null,foot=null;
 if(type==='perp'&&t&&through===t.vertex&&state.settings.autoNames){const v=point(through),c=curve(base),pos=G.project(v,c.a,c.b);foot=state.points.find(p=>{const x=point(p.id);return !p.helper&&x&&G.near(x,pos,1e-7);})?.id||addPoint(pos,{dep:{kind:'foot',edge:base,from:through},label:t.name+'_0'});const footPoint=pBy(foot),alias=t.name+'_0';if(footPoint.label!==alias&&!footPoint.customLabel){footPoint.aliases??=[];if(!footPoint.aliases.includes(alias))footPoint.aliases.push(alias);}special={label:'v'+subscript(t.name),labelOffset:{x:20,y:8},semantic:'Výška na stranu '+t.name.toLowerCase(),foot};}
 return addObject({type,base,through,label:type==='perp'&&usesDirectBisector(base,through)?'o':straightLabel(),...(special||{})});
}
const shapeMenuSections={triangle:'triangleSection',quad:'quadSection',regular:'regularSection',display:'displaySection',measure:'measureSection',construction:'constructionSection'};
const shapeMenuTitles={triangle:'Trojúhelníky',quad:'Čtyřúhelníky',regular:'Pravidelné mnohoúhelníky',display:'Zobrazení a přichytávání',measure:'Měření',construction:'Postup konstrukce'};
let openShapeDetails=null;
const shapeNames={square:'Čtverec',rectangle:'Obdélník',parallelogram:'Kosodélník',rhombus:'Kosočtverec',kite:'Deltoid',trapezoid:'Obecný lichoběžník','trapezoid-isosceles':'Rovnoramenný lichoběžník','trapezoid-right':'Pravoúhlý lichoběžník'};
function shapeSpec(){return {kind:family==='triangle'?'triangle':family==='trapezoid'?$('trapezoidType').value:family==='quad'?$('quadType').value:'regular',angle:$('triangleAngle').value||'any',sides:$('equilateral').checked?'equilateral':$('isosceles').checked?'isosceles':'any',n:Number($('vertexCount').value)};}
function shapeTitle(spec){return spec.kind==='triangle'?[spec.sides==='equilateral'?'Rovnostranný':spec.sides==='isosceles'?'Rovnoramenný':'',spec.sides==='equilateral'?'':({right:'pravoúhlý',acute:'ostroúhlý',obtuse:'tupoúhlý'})[spec.angle]||'', 'trojúhelník'].filter(Boolean).join(' '):S.names[spec.kind]||'Mnohoúhelník';}
function updateDimensionFields(){const spec=shapeSpec(),key=JSON.stringify([spec.kind,spec.angle,spec.sides]);if(key===dimensionKey)return;dimensionKey=key;const root=$('shapeDimensions');root.replaceChildren();for(const f of S.fields(spec)){const label=document.createElement('label');label.className='field';label.textContent=f.label+' ('+f.unit+')';const input=document.createElement('input');input.type='number';input.step='0.1';input.min=f.key==='offset'?'-1000':'0.1';input.max=f.unit==='°'?'179.9':'1000';input.value=f.value;shapeValues[f.key]=f.value;input.dataset.dimension=f.key;input.addEventListener('input',()=>{shapeValues[f.key]=input.value.trim()===''?NaN:Number(input.value);prepareShape();});label.appendChild(input);root.appendChild(label);}}
function prepareShape(){
 if(tool!=='shape')return;const spec=shapeSpec(),center=placing?.center||{x:view.x,y:view.y},rotation=placing?.rotation||0;
 $('shapeTitle').textContent=shapeTitle(spec);$('shapeOptions').dataset.pickerFamily=family==='trapezoid'?'quad':family;$('shapeDimensions').hidden=!$('exactSizes').checked;$('randomShape').hidden=$('exactSizes').checked;
 try{if(family==='regular'&&(!Number.isInteger(spec.n)||spec.n<3||spec.n>40))throw Error('Zadej celé číslo od 3 do 40.');const points=$('exactSizes').checked?S.exact(spec,shapeValues):S.center(spec.kind==='triangle'?G.triangle(spec.angle,spec.sides):G.polygon(spec.kind,spec.n));placing={...spec,base:points,center,rotation,scale:$('exactSizes').checked?1:Number($('shapeScale').value)||1};$('shapeError').hidden=true;status('Umísti útvar kliknutím; na mobilu ho přidrž, posuň a pusť. Natočení: posuvník nebo R / Shift+R.');}catch(e){placing={...spec,center,rotation,error:e.message};$('shapeError').textContent=e.message;$('shapeError').hidden=false;status(e.message);}
 requestRender();
}
function beginShape(nextFamily){if(replaySource){status('Nejprve zvol Upravit celý nákres.');return;}finishEdit();cancel(false);family=nextFamily;tool='shape';selected=null;$('segmentOptions').hidden=true;$('angleOptions').hidden=true;$('shapeOptions').hidden=false;$('placementToolbar').hidden=false;$('trapezoidOptions').hidden=family!=='trapezoid';placing={center:{x:view.x,y:view.y},rotation:Number($('placementRotation').value)||0};placing.rotation*=Math.PI/180;updateDimensionFields();prepareShape();refreshShapeButtons();$('helpTitle').textContent='Umístění útvaru';$('helpText').textContent='Klikni na místo vložení. Na mobilu posouvej útvar prstem a pusť. Před vložením nastav rozměry vlevo a natočení u plochy. Esc výběr zruší.';refreshUI();render();if(typeof innerWidth!=='undefined'&&innerWidth<=760&&shell.scrollIntoView)shell.scrollIntoView({behavior:'smooth',block:'center'});}
function refreshShapeButtons(){for(const b of document.querySelectorAll('[data-tool]'))b.classList.toggle('active',b.dataset.tool===tool);for(const b of document.querySelectorAll('[data-triangle]')){const v=b.dataset.triangle;b.classList.toggle('active',tool==='shape'&&family==='triangle'&&(v==='isosceles'?$('isosceles').checked:v==='equilateral'?$('equilateral').checked:v===$('triangleAngle').value));b.setAttribute('aria-pressed',String(tool==='shape'&&family==='triangle'&&(v==='isosceles'?$('isosceles').checked:v==='equilateral'?$('equilateral').checked:v===$('triangleAngle').value)));}for(const b of document.querySelectorAll('[data-quad]'))b.classList.toggle('active',tool==='shape'&&(family==='quad'&&b.dataset.quad===$('quadType').value||family==='trapezoid'&&b.dataset.quad==='trapezoid'));for(const b of document.querySelectorAll('[data-insert]'))b.classList.toggle('active',tool==='shape'&&family===b.dataset.insert);}
function placementPoints(){return placing?.base?G.transform(placing.base,placing.center,placing.scale,placing.rotation):[];}
function commitShape(){
 if(!placing||placing.error)return;const spec=placing,points=placementPoints();
 transact(()=>{const id=uid('o'),vertices=points.map(p=>addPoint(p,{owner:id}));const letters=vertices.map(p=>pBy(p).label);state.objects.push({id,type:'polygon',vertices,label:'',labelOffset:{x:0,y:0},...clone(state.defaults),fill:false,kind:spec.kind,angle:spec.angle,sides:spec.sides,sideLabels:letters.map((_,i)=>spec.kind==='triangle'?letters[(i+2)%3].toLowerCase():'')});selected=id;});
 // Keep the same dimensions, rotation and drawing colour for repeated placement.
 status('Útvar je vložen. Další kliknutí vloží stejný útvar. Pro úpravy zvol Vybrat a upravit.');refreshUI();render();
}
function rotatePlacement(degrees){if(!placing)return;const value=((degrees+180)%360+360)%360-180;placing.rotation=value*Math.PI/180;$('placementRotation').value=value;$('rotationValue').textContent=value+'°';requestRender();}
function rotationHandle(o){const p=o.vertices.map(id=>point(id)),center=polyCenter(o);return center&&p.every(Boolean)?{x:center.x,y:Math.min(...p.map(q=>q.y))-px(38)}:null;}
function drawRotationHandle(){const o=oBy(selected);if(tool!=='select'||o?.type!=='polygon'||o.hidden)return;const q=rotationHandle(o),center=polyCenter(o);if(!q)return;const s=toScreen(q),c=toScreen(center);const g=el('g',{'data-rotate':o.id,role:'button','aria-label':'Otočit útvar'});el('path',{d:`M${c.x} ${s.y+14}V${Math.min(...o.vertices.map(id=>toScreen(point(id)).y))}`,stroke:'#8b99ae','stroke-dasharray':'3 3','pointer-events':'none'},g);el('circle',{cx:s.x,cy:s.y,r:14,fill:'white',stroke:'#607899','stroke-width':1.5},g);const t=el('text',{x:s.x,y:s.y+1,'text-anchor':'middle','dominant-baseline':'central',fill:'#243c5e','font-size':20,'pointer-events':'none'},g);t.textContent='⟳';}
const rotationDegree=Math.PI/180;
function snapRotation(raw,radius,step=false,free=false){
 if(free)return raw;
 const degrees=raw/rotationDegree;
 if(step)return Math.round(degrees/15)*15*rotationDegree;
 // Wider magnetic zones at major divisions, without losing the one-degree scale.
 const strength=Math.max(.65,Math.min(1,px(130)/radius));
 // Preserve the familiar fractions of a revolution as additional landmarks.
 const amount=Math.abs(raw),turns=Math.floor(amount/G.TAU);
 const cardinal=Math.round(degrees/90)*90;
 if(Math.abs(degrees-cardinal)<=3.2*strength)return cardinal*rotationDegree||0;
 const fraction=G.arcFraction(amount-turns*G.TAU,radius,radius*2.15*rotationDegree*strength);
 if(fraction)return Math.sign(raw)*(turns*G.TAU+Math.abs(fraction.angle));
 for(const [interval,range] of [[10,1.8],[5,1.1]]){
  const nearest=Math.round(degrees/interval)*interval;
  if(Math.abs(degrees-nearest)<=range*strength)return nearest*rotationDegree;
 }
 const whole=Math.round(degrees)*rotationDegree;
 return whole===0?0:whole;
}
function rotationScale(r){
 const ticks=['','',''],labels=[];
 const interval=r>=218?10:r>=150?20:30;
 for(let d=0;d<360;d++){
  const kind=d%10===0?2:d%5===0?1:0,angle=d*rotationDegree;
  const x=Math.cos(angle),y=Math.sin(angle),inside=r-[4,8,13][kind];
  ticks[kind]+=`M${(x*inside).toFixed(2)} ${(y*inside).toFixed(2)}L${(x*r).toFixed(2)} ${(y*r).toFixed(2)}`;
  if(d%interval===0||d%90===0)labels.push({d,angle});
 }
 return {ticks,labels};
}
function drawRotationProtractor(){
 if(drag?.type!=='rotate'||!state.settings.showInstruments)return;
 const {center,zeroAngle,positions}=drag,c=toScreen(center),angle=objectRotation?.angle||0;
 const extent=Math.max(...positions.map(p=>G.dist(p,center)))*view.scale;
 const room=Math.min(c.x,size.w-c.x,c.y,size.h-c.y)-10;
 const r=Math.max(68,Math.min(Math.max(125,extent+34),Math.max(room,Math.min(size.w,size.h)*.39)));
 if(drag.scale?.r!==r)drag.scale={r,...rotationScale(r)};
 const {ticks,labels}=drag.scale;
 const g=el('g',{transform:`translate(${c.x} ${c.y})`,'data-rotation-protractor':'true','aria-hidden':'true','pointer-events':'none'});
 el('circle',{r,cx:0,cy:0,fill:'#b0dce8','fill-opacity':.23,stroke:'#6f9fb4','stroke-width':1.2},g);
 const relative=el('g',{transform:`rotate(${zeroAngle/rotationDegree})`},g);
 const active=G.radial({x:0,y:0},r,angle),guideR=r*.64;
 const angleMagnitude=Math.min(G.TAU,Math.abs(angle)),signed=Math.sign(angle)*angleMagnitude;
 const end=G.radial({x:0,y:0},guideR,signed);
 if(angleMagnitude>=G.TAU-1e-8)el('circle',{cx:0,cy:0,r:guideR,fill:'none',stroke:'#507bdd','stroke-width':2,'stroke-opacity':.45},relative);
 else if(angleMagnitude>1e-5)el('path',{d:`M${guideR} 0A${guideR} ${guideR} 0 ${angleMagnitude>Math.PI?1:0} ${angle>0?1:0} ${end.x} ${end.y}`,fill:'none',stroke:'#507bdd','stroke-width':2,'stroke-opacity':.55},relative);
 ticks.forEach((d,i)=>el('path',{d,fill:'none',stroke:'#426d84','stroke-width':[.65,.85,1.25][i],'stroke-opacity':[.48,.67,.95][i],'data-rotation-ticks':[1,5,10][i]},relative));
 el('path',{d:`M0 0H${r}M0 0L${active.x} ${active.y}`,fill:'none',stroke:'#416bd1','stroke-width':1.3,'stroke-opacity':.62},relative);
 el('circle',{cx:active.x,cy:active.y,r:4,fill:'#416bd1',stroke:'#fff','stroke-width':1},relative);
 el('circle',{cx:0,cy:0,r:2.5,fill:'#426d84'},g);
 for(const label of labels){
  const p=G.radial({x:0,y:0},r-22,zeroAngle+label.angle);
  const t=el('text',{x:p.x,y:p.y,fill:'#32546b','font-size':r<100?9:10,'font-weight':label.d%90===0?700:500,'text-anchor':'middle','dominant-baseline':'central','paint-order':'stroke',stroke:'#f4fbfe','stroke-width':2,'stroke-linejoin':'round','data-rotation-label':label.d},g);
  t.textContent=label.d+'°';
 }
}
function showObjectRotation(){
 const output=$('objectRotation'),valid=tool==='select'&&objectRotation?.id===selected;
 output.hidden=!valid;if(!valid)return;
 const angle=objectRotation.angle,degrees=Math.round(angle*1800/Math.PI)/10;
 const fraction=G.arcFraction(angle,1,1e-6);
 let part='';
 if(fraction)part=fraction.n===fraction.d?' · celá otáčka':fraction.d===2?' · půl otáčky':
  fraction.n===1&&fraction.d===4?' · čtvrt otáčky':fraction.n===1&&fraction.d===3?' · třetina otáčky':` · ${fraction.n}/${fraction.d} otáčky`;
 output.textContent=(drag?.type==='rotate'?'Otáčení: ':'Otočeno: ')+(degrees>0?'+':'')+String(degrees).replace('.',',')+'°'+part;
}
function rotateSelected(delta){
 const o=oBy(selected);if(o?.type!=='polygon')return;
 objectRotation={id:o.id,angle:delta};
 transact(()=>{const p=S.rotate(o.vertices.map(id=>point(id)),delta);o.vertices.forEach((id,i)=>Object.assign(pBy(id),p[i]));});
}
function dashPattern(o,closedLength=0){
 return window.GeometryDashes?.pattern(o.dash||o.style?.dash||'solid',view.scale,o.width||o.style?.width||DEFAULT_STROKE,closedLength)||null;
}
function style(o,closedLength=0){
 const width=o.width||o.style?.width||DEFAULT_STROKE,recipe=dashPattern(o,closedLength);
 return {stroke:o.color||o.style?.color||'#000000','stroke-width':width,
  'stroke-dasharray':recipe?.rhythm.join(' ')||null,'stroke-dashoffset':recipe?.offset||null,
  'stroke-linecap':'round','stroke-linejoin':'round','shape-rendering':'geometricPrecision',fill:'none'};
}
// Freehand ink uses world coordinates, not constraints or geometric points.
function strokePath(points){
 const p=points.map(toScreen);if(!p.length)return '';
 return 'M'+p[0].x+' '+p[0].y+(p.length===1?'l0.001 0':p.slice(1).map(q=>'L'+q.x+' '+q.y).join(''));
}
function strokeSegments(o){return o.samples.slice(1).map((b,i)=>({type:'segment',a:o.samples[i],b}));}
function nearStroke(o,p){return o.samples.some(q=>G.dist(q,p)<=px(8))||strokeSegments(o).some(c=>G.dist(p,G.project(p,c.a,c.b))<=px(8)&&G.project(p,c.a,c.b).t>=0&&G.project(p,c.a,c.b).t<=1);}
function sampleStroke(d,p,force=false){
 if(!d.samples.length||G.dist(d.samples.at(-1),p)>px(force?.1:1.5)){
  if(d.samples.length>=4096)d.samples=d.samples.filter((_,i,a)=>i%2===0||i===a.length-1);
  d.samples.push({x:p.x,y:p.y});
 }
}
function sketchFrame(o){
 const f=o?.exerciseSketchBounds;if(!isSketch(o)||!f)return null;
 // A phone has a separate sketch card: use its whole interior, not the
 // desktop worksheet's smaller rectangle centered inside that card.
 if(onMobile()&&mobilePage==='sketch'&&!exportAll)return {x:12,y:12,right:size.w-12,bottom:size.h-12};
 const a=toScreen(f.a),b=toScreen(f.b);return {x:a.x,y:a.y,right:b.x,bottom:b.y};
}
function straightEnds(c){
 const frame=sketchFrame(oBy(c.key?.split(':')[0]));
 if(c.type==='line'&&frame)return window.GeometryExerciseReplay.sketchLineEnds(toScreen(c.a),toScreen(c.b),frame);
 let a=c.a,b=c.b;
 if(c.type!=='segment'){
  const v=G.sub(b,a),n=G.len(v);if(n<G.EPS)return null;
  const limit=c.type==='ray'&&Number.isFinite(c.visualLength)&&c.visualLength>0?c.visualLength:null;
  const reach=limit??(Math.hypot(size.w,size.h)/view.scale+G.dist(a,view))*2,u=G.mul(v,reach/n);
  if(c.type!=='ray')a=G.sub(c.a,u);
  b=G.add(c.a,u);
 }
 return [a,b].map(toScreen);
}
function pathFor(c){if(!c)return '';if(c.a){const ends=straightEnds(c);return ends?'M'+ends[0].x+' '+ends[0].y+'L'+ends[1].x+' '+ends[1].y:'';}
 const center=toScreen(c.c),r=c.r*view.scale;if(c.type==='circle'||Math.abs(c.sweep)>=G.TAU-.01)return `M${center.x+r} ${center.y}A${r} ${r} 0 1 0 ${center.x-r} ${center.y}A${r} ${r} 0 1 0 ${center.x+r} ${center.y}`;
 const a={x:center.x+r*Math.cos(c.start),y:center.y+r*Math.sin(c.start)},b={x:center.x+r*Math.cos(c.start+c.sweep),y:center.y+r*Math.sin(c.start+c.sweep)};
 return `M${a.x} ${a.y}A${r} ${r} 0 ${Math.abs(c.sweep)>Math.PI?1:0} ${c.sweep>=0?1:0} ${b.x} ${b.y}`;
}
function polyCenter(o){const pts=o.vertices.map(id=>point(id));if(pts.some(p=>!p))return null;return G.mul(pts.reduce((a,b)=>G.add(a,b),{x:0,y:0}),1/pts.length);}
function labelSide(d){
 const R=window.GeometryExerciseReplay,o=d?.target;
 if(!R||!o)return null;
 const ids=d.side!==undefined?o.vertices:o.sideOutline;
 if(!Array.isArray(ids)||ids.length<3||ids.length>40)return null;
 const index=d.side??ids.findIndex((a,i)=>{
  const b=ids[(i+1)%ids.length];return a===o.a&&b===o.b||a===o.b&&b===o.a;
 });
 if(index<0)return null;
 const points=ids.map(id=>typeof id==='string'?point(id):null);
 if(!points.every(Boolean))return null;
 const side=R.polygonSideGeometry(points,index);
 return side&&{points,side,index};
}
function outwardLabel(d){
 const side=labelSide(d)?.side;
 if(!side)return d;
 const n=side.normal,off=d.offset;
 return {...d,offset:G.add(off,G.mul(n,Math.max(0,17-G.dot(off,n))))};
}
function labelDescriptor(key){
 if(measurementLabels.has(key))return measurementLabels.get(key);
 const [id,side,index]=key.split(':'),p=pBy(id),o=oBy(id);
 if(p){const pos=point(id);if(!pos)return null;let off=p.labelOffset;if(!off&&p.owner){const owner=oBy(p.owner),c=owner&&polyCenter(owner);if(c){const d=G.sub(pos,c),l=G.len(d)||1;off={x:d.x/l*18,y:d.y/l*18};}}return {target:p,owner:pBy(id).owner,text:p.label+(p.aliases?.length?' = '+p.aliases.join(' = '):''),pos,offset:off||footLabelOffset(p)||{x:12,y:-13},color:p.style?.color||'#000000',size:p.exerciseSketch?14:18,point:true};}
 if(!o)return null;
 if(o.type==='polygon'&&!side)return null;
 if(side==='side'){
  const i=Number(index),c=curve(id+':'+i);
  if(!c?.a)return null;
  return outwardLabel({target:o,side:i,text:o.sideLabels[i],pos:G.mul(G.add(c.a,c.b),.5),offset:o.sideOffsets?.[i]||{x:0,y:0},color:o.color,size:17});
 }
 let pos=null;if(o.type==='angle')pos=point(o.vertex);else if(o.type==='measure'){const ps=o.refs.map(id=>point(id));if(ps.every(Boolean))pos=o.mode==='angle'?ps[1]:G.mul(G.add(ps[0],ps[1]),.5);}else if(o.foot&&point(o.through)&&point(o.foot))pos=G.mul(G.add(point(o.through),point(o.foot)),.5);else if(o.type==='polygon')pos=polyCenter(o);else{const c=curve(id);if(c?.a)pos=G.mul(G.add(c.a,c.b),.5);else if(c){const angle=o.type==='arc'?c.start+c.sweep/2:-Math.PI/4;pos=G.add(c.c,{x:c.r*Math.cos(angle),y:c.r*Math.sin(angle)});}}
 const text=(o.exerciseSketchValue&&!o.customLabel?o.exerciseSketchValue:o.label)||(o.type==='segment'&&!o.customLabel?(pBy(o.a)?.label||'')+(pBy(o.b)?.label||''):'');
 return pos?outwardLabel({target:o,text,pos,offset:o.labelOffset||{x:10,y:-10},color:o.color,size:o.exerciseSketch?14:17}):null;
}
const pointRefs=o=>o.vertices||[o.a,o.b,o.center,o.through,o.vertex,o.arm,o.end,o.foot,...(o.refs||[])];
const ownLabel=(thing,key,fallback)=>typeof thing?.[key]==='boolean'?thing[key]:fallback;
function pointOwners(id){
 if(!pointLabelOwners){
  pointLabelOwners=new Map();
  for(const o of state.objects)for(const pid of new Set(pointRefs(o))){if(!pid)continue;const list=pointLabelOwners.get(pid)||[];list.push(o);pointLabelOwners.set(pid,list);}
 }
 return pointLabelOwners.get(id)||[];
}
function pointIsShown(p){
 if(!p||p.helper||p.hidden||!visibleOnBoard(p))return false;
 const owners=pointOwners(p.id);
 return !owners.length||owners.some(o=>!o.hidden);
}
function labelVisible(d){
 if(!d.point)return !d.target.hidden&&curveNameShown(d.target);
 const p=d.target;
 if(!pointIsShown(p))return false;
 if(typeof p.labelOverride==='boolean')return p.labelOverride;
 const related=pointOwners(p.id).filter(o=>!o.hidden);
 if(related.some(o=>o.pointLabelOverride===true))return true;
 if(related.length&&related.every(o=>o.pointLabelOverride===false))return false;
 return ownLabel(p,'legacyLabelOverride',state.defaults.pointLabelsVisible);
}
// Parse the tiny notation without treating labels as HTML. Nested midpoint indices
// can occur when the construction uses a half of a median.
function appendNotation(parent,text,{svgText=false,italic=new Set(),joined=new Map(),legacy=false}={}){
 // Some Android serif fonts draw U+2225 as slashes. Draw two upright
 // strokes independently of the font, while retaining the original text.
 function symbols(node,value){
  if(svgText||!value.includes('∥')){node.appendChild(document.createTextNode(value));return;}
  const parts=value.split('∥');
  for(let i=0;i<parts.length;i++){
   if(i){const symbol=document.createElement('span');symbol.className='parallel-symbol';const glyph=document.createElement('span');glyph.textContent='∥';symbol.appendChild(glyph);node.appendChild(symbol);}
   if(parts[i])node.appendChild(document.createTextNode(parts[i]));
  }
 }
 function plain(node,value){
  if(!italic.size||svgText){symbols(node,value);return;}
  let cursor=0;
  for(const m of value.matchAll(/[\p{L}][\p{L}\p{N}_]*/gu)){
   const parts=joined.get(m[0]);
   if(!parts&&!italic.has(m[0]))continue;
   symbols(node,value.slice(cursor,m.index));
   for(const part of parts||[m[0]]){
    if(italic.has(part)){const em=document.createElement('i');em.textContent=part;node.appendChild(em);}
    else node.appendChild(document.createTextNode(part));
   }
   cursor=m.index+m[0].length;
  }
  symbols(node,value.slice(cursor));
 }
 function write(node,value,depth=0){
  let at=0;
  for(let i=0;i<value.length;i++){
   if(value[i]!=='_')continue;
   let a=i+1,end=a;
   if(value[a]==='{'&&depth<6){
    let braces=1;end=++a;
    while(end<value.length&&braces){const c=value[end++];if(c==='{')braces++;if(c==='}')braces--;}
    if(braces)continue;
   }else if(legacy){
    const m=/^[a-zA-Z0-9]+/.exec(value.slice(a));if(!m)continue;end=a+m[0].length;
   }else continue;
   plain(node,value.slice(at,i));
   const sub=svgText?el('tspan',{'baseline-shift':'sub','font-size':depth?'72%':12},node):node.appendChild(document.createElement('sub'));
   write(sub,value.slice(a,value[i+1]==='{'?end-1:end),depth+1);
   at=end;i=end-1;
  }
  plain(node,value.slice(at));
 }
 write(parent,text);
}
function constructionStatus(text){const node=$('status');node.replaceChildren();appendNotation(node,printedIndices(symbolicStepText(text)));}
function drawLabel(key,parent){const d=labelDescriptor(key);if(!d||!d.text||!labelVisible(d))return;const s=toScreen(d.pos),o=d.offset,kind=d.point?'point':d.side!==undefined||['line','segment','parallel','perp','circle','arc'].includes(d.target.type)?'line':'object';const node=el('text',{x:s.x+o.x,y:s.y+o.y,fill:d.color,'font-size':d.size,'text-anchor':'middle','dominant-baseline':'central','paint-order':'stroke',stroke:'#ffffff','stroke-width':4,'stroke-linejoin':'round','data-label':key,'data-label-kind':kind,'pointer-events':tool==='select'&&!replaySource?'all':'none','font-family':'Inter, system-ui, Segoe UI, sans-serif','font-style':kind==='line'?'italic':'normal'},parent);appendNotation(node,d.text,{svgText:true,legacy:true});}
const noteBy=id=>state.notes?.find(n=>n.id===id);
const noteMetrics=new Map();
function measureNote(text,size,bold,italic=false){
 const font=(italic?'italic ':'')+(bold?'bold ':'')+size+'px Arial',key=font+'|'+text;
 if(!noteMetrics.has(key)){
  noteMeasure??=document.createElement('canvas').getContext?.('2d');
  if(noteMeasure)noteMeasure.font=font;
  if(noteMetrics.size>4096)noteMetrics.clear();
  noteMetrics.set(key,noteMeasure?.measureText(text).width??size*.56*[...text].length);
 }
 return noteMetrics.get(key);
}
function noteFrame(n){
 const p=toScreen(n),width=Math.min(n.width,Math.max(90,size.w-16));
 const layout=N.layout(n,width-16,measureNote),h=Math.max(n.height,layout.height+14);
 if(state.exerciseAssignment?.mode==='practice'&&n.id==='n1'&&!exportAll)return {x:12,y:12,width,h,layout};
 const rawX=n.left?p.x-width:p.x;
 const x=p.x>=0&&p.x<=size.w?Math.max(4,Math.min(size.w-width-4,rawX)):rawX;
 const y=p.y>=0&&p.y<=size.h&&h<=size.h-8?Math.max(4,Math.min(size.h-h-4,p.y)):p.y;
 return {x,y,width,h,layout};
}
// Double ticks denote constructed parallelism, not coincidental alignment.
function parallelMarkPath(c,avoid){
 const o=toScreen(c.a),end=toScreen(c.b),v=G.sub(end,o),len=G.len(v);
 if(len<G.EPS)return null;
 const u=G.mul(v,1/len),n={x:-u.y,y:u.x};
 let lo=c.type==='line'?-Infinity:11,hi=c.type==='segment'?len-11:Infinity;
 for(const [a,d,limit] of [[o.x,u.x,size.w],[o.y,u.y,size.h]]){
  if(Math.abs(d)<1e-8){if(a<16||a>limit-16)return null;continue;}
  const t=(16-a)/d,z=(limit-16-a)/d;lo=Math.max(lo,Math.min(t,z));hi=Math.min(hi,Math.max(t,z));
 }
 if(hi<lo)return null;
 // Use a margin inside the visible edge for lines and an outer quarter for segments.
 // Keep the middle of a segment free for its midpoint construction.
 const candidates=c.type==='segment'
  ?[.23,.77,.30,.70,.16,.84,.35,.65].map(f=>len*f)
  :[.12,.88,.18,.82,.25,.75].map(f=>lo+(hi-lo)*(u.x< -1e-8||Math.abs(u.x)<=1e-8&&u.y<0?1-f:f));
 const clear=t=>{
  if(t<lo||t>hi)return false;
  const q=G.add(o,G.mul(u,t));
  return !avoid.some(b=>q.x>=b.x-8&&q.x<=b.x+b.width+8&&q.y>=b.y-8&&q.y<=b.y+b.height+8);
 };
 const pos=candidates.find(clear);
 if(pos===undefined)return null;
 return [-3.8,3.8].map(t=>{
  const q=G.add(o,G.mul(u,pos+t)),a=G.add(q,G.mul(n,-5)),b=G.add(q,G.mul(n,5));
  return 'M'+a.x+' '+a.y+'L'+b.x+' '+b.y;
 }).join('');
}
function drawParallelMarks(parent,lineMask){
 const drawn=new Set();
 const pointSeats=state.points.filter(p=>visibleOnBoard(p)&&pointIsShown(p)).map(p=>point(p.id)).filter(Boolean)
  .map(p=>{const q=toScreen(p);return {x:q.x-4,y:q.y-4,width:8,height:8};});
 const masked=lineMask.mask?[...svg.querySelectorAll('#worksheetLineMask rect[fill="black"]')].map(e=>e.getBBox()):[];
 const item=key=>{
  if(typeof key!=='string')return null;
  const owner=oBy(key.split(':')[0]),c=owner&&!owner.hidden&&visibleOnBoard(owner)&&curve(key);
  if(!c?.a)return null;
  const d=parallelMarkPath(c,c.type!=='segment'&&!isSketch(owner)?[...pointSeats,...masked]:pointSeats);
  return {owner,c,d};
 };
 for(const o of state.objects){
  if(o.type!=='parallel')continue;
  const derived=item(o.id),base=item(o.base);
  if(!derived||!base||isSketch(derived.owner)!==isSketch(base.owner))continue;
  for(const entry of [base,derived]){
   const {owner,c,d}=entry;
   if(!d||drawn.has(c.key))continue;
   el('path',{d,...(c.type!=='segment'&&!isSketch(owner)?lineMask:{}),fill:'none',
    stroke:owner.color||'#000000','stroke-width':Math.max(1.35,Math.min(2.5,owner.width||DEFAULT_STROKE)),
    'stroke-linecap':'round','pointer-events':'none','data-parallel-mark':c.key},parent);
   drawn.add(c.key);
  }
 }
}
function drawNotes(){
 for(const n of state.notes||[]){
  if(state.exerciseAssignment?.mode==='practice'){
   if(n.id==='n2'&&!state.exerciseAssignment.assignmentOnly&&n.runs.map(r=>r.text).join('')==='Náčrtek')continue;
   if(onMobile()&&mobilePage==='sketch'&&n.id==='n1')continue;
  }else if(onMobile()&&!exportAll&&exerciseNote(n))continue;
  const {x,y,width,h,layout}=noteFrame(n);
  if(x+width<0||x>size.w||y>size.h||y+h<0)continue;
  const interactive=tool==='select'&&!replaySource&&!(state.exerciseAssignment?.mode==='practice'&&n.id==='n1');
  const g=el('g',{'data-note':n.id,'pointer-events':interactive?'all':'none',tabindex:interactive?0:null,role:interactive?'button':null,'aria-label':n.runs.map(r=>r.text).join('')});
  el('rect',{x,y,width,height:h,rx:3,fill:state.exerciseAssignment&&n.id==='n1'?'#ffffff':n.background||'transparent',stroke:n.borderWidth?n.borderColor:'none','stroke-width':n.borderWidth},g);
  for(const f of layout.fragments){
   const t=el('text',{x:x+8+f.x,y:y+6+f.y,fill:f.color,'font-family':'Arial, sans-serif','font-size':f.font,'font-weight':f.bold?700:400,style:'white-space:pre;font-family:Arial,sans-serif'},g);
   if(f.italic)t.setAttribute('font-style','italic');
   t.textContent=f.text;
  }
  if(interactive&&selectedNote===n.id){
   const outline=el('g',{'data-note-controls':n.id},g),right=x+width,down=y+h;
   el('rect',{x,y,width,height:h,rx:3,fill:'none',stroke:'#3969b9','stroke-width':1,'pointer-events':'none'},outline);
   const handles=[['n',x+6,y-5,width-12,10],['s',x+6,down-5,width-12,10],
    ['w',x-5,y+6,10,h-12],['e',right-5,y+6,10,h-12],
    ['nw',x-7,y-7,14,14],['ne',right-7,y-7,14,14],['sw',x-7,down-7,14,14],['se',right-7,down-7,14,14]];
   for(const [edge,hx,hy,w,hh] of handles){
    el('rect',{x:hx,y:hy,width:w,height:hh,fill:'transparent','data-note-resize':edge},outline);
    el('rect',{x:hx+w/2-3,y:hy+hh/2-3,width:6,height:6,rx:1,stroke:'#3969b9',fill:'#fff','pointer-events':'none'},outline);
   }
  }
 }
}
function resizeNote(n,edge,frame,delta){
 const west=edge.includes('w'),east=edge.includes('e'),north=edge.includes('n'),south=edge.includes('s');
 const horizontal=west||east,vertical=north||south;
 const width=horizontal?N.box({width:Math.min(Math.max(90,size.w-16),frame.width+delta.x*(west?-1:1))}).width:n.width;
 const height=vertical?N.box({height:frame.h+delta.y*(north?-1:1)}).height:n.height;
 const shownWidth=Math.min(width,Math.max(90,size.w-16));
 const shownHeight=Math.max(height,N.layout(n,shownWidth-16,measureNote).height+14);
 const x=west?frame.x+frame.width-shownWidth:frame.x,y=north?frame.y+frame.h-shownHeight:frame.y;
 const anchor=fromScreen({x:n.left?x+shownWidth:x,y});
 Object.assign(n,anchor,{width,height});
}
function implicitCrosses(){
 // Object vertices already carry their geometry. An isolated segment end is
 // different: it is marked by the normal of its own supporting segment.
 return new Set(state.objects.filter(o=>!o.hidden&&o.type==='angle').map(o=>o.vertex));
}
function tickPath(p,normal){
 const dx=4.5*normal.x,dy=4.5*normal.y;
 return `M${p.x-dx} ${p.y-dy}L${p.x+dx} ${p.y+dy}`;
}
function markForPoint(p,q,straightEdges,excluded){
 if(p.owner||excluded.has(p.id))return null;
 if(p.rulerTick){
  const key=p.rulerGuide?.edge??(p.dep?.kind==='ratio'?p.dep.edge:null);
  const c=straightEdges.find(c=>c.key===key);
  if(c){const v=G.sub(c.b,c.a),len=G.len(v);if(len>=G.EPS)return {x:-v.y/len,y:v.x/len};}
 }
 if(p.dep?.kind==='intersection')return null;
 let unit=null;
 for(const c of straightEdges){
  const v=G.sub(c.b,c.a),len=G.len(v);if(len<G.EPS)continue;
  const f=G.project(q,c.a,c.b);
  if(!G.inLine(f.t,c)||G.dist(q,f)>1e-6)continue;
  const u=G.mul(v,1/len);
  if(unit&&Math.abs(G.cross(unit,u))>1e-6)return null;
  unit=u;
 }
 return unit?{x:-unit.y,y:unit.x}:'cross';
}
const pictureBy=id=>state.pictures?.find(p=>p.id===id);
function renderPictures(){
 for(const p of state.pictures||[]){
  const q=toScreen(p),w=p.width*view.scale,h=p.height*view.scale;
  if(q.x+w<0||q.y+h<0||q.x>size.w||q.y>size.h)continue;
  const interactive=tool==='select'&&!replaySource;
  el('image',{x:q.x,y:q.y,width:w,height:h,href:p.src,preserveAspectRatio:'none','data-picture':p.id,'aria-label':p.name,'pointer-events':interactive?'all':'none'});
  if(!interactive||p.id!==selectedPicture)continue;
  const frame=el('g',{'data-picture-frame':p.id});
  el('rect',{x:q.x,y:q.y,width:w,height:h,fill:'none',stroke:'#3969b9','stroke-width':1,'pointer-events':'none'},frame);
  const x=q.x+w,y=q.y+h;
  el('rect',{x:x-10,y:y-10,width:20,height:20,fill:'transparent','data-picture':p.id,'data-picture-resize':p.id},frame);
  el('rect',{x:x-4,y:y-4,width:8,height:8,rx:1,fill:'white',stroke:'#3969b9','pointer-events':'none'},frame);
 }
}
function picturePlacement(p,q){
 const maxW=Math.max(.15,Math.min(11,px(size.w*.7))),maxH=Math.max(.15,Math.min(9,px(size.h*.7)));
 const width=Math.min(maxW,maxH/p.ratio),height=width*p.ratio,screen=toScreen(q);
 const top=fromScreen({x:Math.max(10,Math.min(size.w-width*view.scale-10,screen.x-width*view.scale/2)),y:Math.max(10,Math.min(size.h-height*view.scale-10,screen.y-height*view.scale/2))});
 return {...top,width,height,name:p.name,src:p.src};
}
function placePicture(q){
 const p=pendingPicture;if(!p)return;
 setTool('select');
 transact(()=>{
  state.pictures??=[];let index=1;while(pictureBy('i'+index))index++;
  selectedPicture='i'+index;selectedNote=null;selected=null;multiSelection.clear();
  state.pictures.push({id:selectedPicture,...picturePlacement(p,q)});
 });
 status('Obrázek je vložený. Tažením ho posuneš, za roh změníš velikost.');
}
$('insertPicture').addEventListener('click',()=>{
 if(replaySource){status('Nejprve zvol Upravit celý nákres.');return;}
 if((state.pictures||[]).length>=I.maxPictures){status('Na výkres lze vložit nejvýš '+I.maxPictures+' obrázků.');return;}
 $('pictureFile').click();
});
$('pictureFile').addEventListener('change',async()=>{
 const input=$('pictureFile'),file=input.files[0],ticket=++pictureRead;input.value='';
 if(!file)return;
 try{
  const asset=await I.fromFile(file);
  if(ticket!==pictureRead||replaySource)return;
  setTool('image');pendingPicture=asset;status('Klikni ve výkrese na místo, kam chceš obrázek vložit.');render();
 }catch(e){if(ticket===pictureRead)status(e.message||'Obrázek se nepodařilo otevřít.');}
});
function drawingDashCrossings(){
 const map=new Map();
 for(const p of intersections()){
  for(const key of [p.dep.a,p.dep.b]){
   if(!map.has(key))map.set(key,[]);
   map.get(key).push(toScreen(p));
  }
 }
 return map;
}
function protectDash(o,c,layer,map,clip={}){
 const D=window.GeometryDashes,hits=map?.get(c.key);
 if(!D||!hits?.length)return;
 const full=!c.a&&(c.type==='circle'||Math.abs(c.sweep)>=G.TAU-.01);
 const r=c.r*view.scale,closedLength=full?r*G.TAU:0,recipe=dashPattern(o,closedLength);
 if(!recipe)return;
 const cap={...style(o),...clip,'stroke-dasharray':null,'stroke-dashoffset':null,'pointer-events':'none','data-dash-crossing':c.key};
 if(c.a){
  const ends=straightEnds(c);if(!ends)return;
  for(const [a,b] of D.straightSpans(...ends,hits,recipe,o.width))el('path',{d:`M${a.x} ${a.y}L${b.x} ${b.y}`,...cap},layer);
 }else{
  for(const z of D.circularSpans(toScreen(c.c),r,full?0:c.start,full?-G.TAU:c.sweep,hits,recipe,o.width))
   el('path',{d:`M${z.start.x} ${z.start.y}A${r} ${r} 0 ${z.large} ${z.sweep} ${z.end.x} ${z.end.y}`,...cap},layer);
 }
}
function protectPolygonDash(o,coords,layer,map){
 const D=window.GeometryDashes;if(!D||!map)return;
 const edges=coords.map((a,i)=>({a,b:coords[(i+1)%coords.length]}));let length=0;const hit=[];
 for(const [i,p] of edges.entries()){
  p.start=length;p.length=G.dist(p.a,p.b);if(p.length<.0001)continue;
  const unit=G.mul(G.sub(p.b,p.a),1/p.length);
  for(const q of map.get(o.id+':'+i)||[])hit.push(length+G.dot(G.sub(q,p.a),unit));
  length+=p.length;
 }
 const recipe=dashPattern(o,length);if(!recipe||!hit.length)return;
 const cap={...style(o),'stroke-dasharray':null,'stroke-dashoffset':null,'pointer-events':'none','data-dash-crossing':o.id};
 for(const [lo,hi] of D.protectedSpans(length,hit,recipe,o.width))
  for(const p of edges){
   if(!p.length)continue;
   const a=Math.max(0,lo-p.start),b=Math.min(p.length,hi-p.start);if(a>=b)continue;
   const at=f=>G.add(p.a,G.mul(G.sub(p.b,p.a),f/p.length)),A=at(a),B=at(b);
   el('path',{d:`M${A.x} ${A.y}L${B.x} ${B.y}`,...cap},layer);
  }
}
function onMobile(){return mobileMedia.matches;}
function visibleOnBoard(entry){
 if(state.exerciseAssignment?.mode==='practice'&&entry.exerciseSketch)return false;
 if(exportAll||!onMobile())return true;
 if(mobilePage==='sketch')return isSketch(entry);
 return !state.exerciseAssignment||!isSketch(entry);
}
function exerciseNote(n){return state.exerciseAssignment&&['n1','n2'].includes(n.id);}
function render(){
 if(onMobile()&&mobilePage==='sketch'&&!exportAll){
  const beforeView=view,items=state.objects.filter(o=>isSketch(o)&&!o.hidden);
  const pts=state.points.filter(p=>isSketch(p)&&!p.helper&&!p.hidden).map(p=>point(p.id)).filter(Boolean);
  for(const o of items){
   const c=curve(o.id);
   if(o.exerciseSketchBounds)pts.push(o.exerciseSketchBounds.a,o.exerciseSketchBounds.b);
   if(c?.type==='circle')pts.push({x:c.c.x-c.r,y:c.c.y-c.r},{x:c.c.x+c.r,y:c.c.y+c.r});
   else if(c?.type==='arc'&&!o.exerciseSketch)for(let i=0;i<=16;i++)pts.push(G.radial(c.c,c.r,c.start+c.sweep*i/16));
  }
  if(pts.length){
   const xs=pts.map(p=>p.x),ys=pts.map(p=>p.y),a=Math.min(...xs),b=Math.max(...xs),c=Math.min(...ys),d=Math.max(...ys);
   view={x:(a+b)/2,y:(c+d)/2,scale:Math.max(.5,Math.min(88,(size.w-68)/Math.max(1,b-a),(size.h-68)/Math.max(1,d-c)))};
  }
  try{renderWithReplayLabels(true);}finally{view=beforeView;}
 }else renderWithReplayLabels(false);
 positionGivenToggle();
}
// Solve positions against the complete construction, not the currently revealed
// strokes. Keep screen-pixel offsets from each label's geometric anchor; a
// pan or zoom moves the anchor, but step navigation never moves the label.
function renderWithReplayLabels(sketchOnly){
 if(!replaySource){renderBoard(sketchOnly);return;}
 let layouts=replayLabelLayouts.get(replaySource);
 if(!layouts){layouts=new Map();replayLabelLayouts.set(replaySource,layouts);}
 const mode=exportAll?'export':sketchOnly?'sketch':onMobile()?'phone':'canvas';
 // A deliberate zoom or resize can change which labels fit; freeze again
 // at that scale, never in response to a step changing.
 const layoutKey=`${size.w}/${size.h}/${view.scale}/${view.x}/${view.y}`;
 const last=layouts.get(mode);
 let locked=last?.key===layoutKey?last.offsets:null;
 if(!locked&&size.w>=50&&size.h>=50){
  locked=new Map();
  const prior=state,oldIntersections=intersectionCache,oldOwners=pointLabelOwners;
  recordingReplayLabels=locked;
  try{
   state=replaySource;intersectionCache=null;pointLabelOwners=null;
   renderBoard(sketchOnly);
  }finally{
   state=prior;intersectionCache=oldIntersections;pointLabelOwners=oldOwners;
   recordingReplayLabels=null;
  }
  layouts.set(mode,{key:layoutKey,offsets:locked});
 }
 renderBoard(sketchOnly,locked);
}
// Protect the worksheet areas without changing the geometry of the lines.
function exerciseLineMask(){
 const sketchPoints=state.points.filter(p=>p.exerciseSketch&&!p.hidden&&visibleOnBoard(p));
 if(!sketchPoints.length&&state.exerciseAssignment?.mode!=='practice'||onMobile()&&!exportAll&&state.exerciseAssignment?.mode!=='practice')return {};
 const boxes=(state.notes||[]).filter(n=>['n1','n2'].includes(n.id)).map(n=>{
  const {x,y,width,h}=noteFrame(n);return {x,y,w:width,h};
 });
 const pts=sketchPoints.map(p=>point(p.id)).filter(Boolean).map(toScreen);
 const worksheetFrame=state.objects.map(sketchFrame).find(Boolean);
 if(worksheetFrame)pts.push({x:worksheetFrame.x,y:worksheetFrame.y},{x:worksheetFrame.right,y:worksheetFrame.bottom});
 for(const o of state.objects.filter(o=>o.exerciseSketch&&!o.hidden)){
  const c=curve(o.id);
  if(c?.type==='circle'){
   const at=toScreen(c.c),r=c.r*view.scale;
   pts.push({x:at.x-r,y:at.y-r},{x:at.x+r,y:at.y+r});
  }
 }
 for(const entry of [...sketchPoints,...state.objects.filter(o=>o.exerciseSketch&&!o.hidden)]){
  const d=labelDescriptor(entry.id);if(!d?.text||!labelVisible(d))continue;
  const at=G.add(toScreen(d.pos),d.offset),w=measureNote(d.text,d.size,false,!d.point)/2+4;
  pts.push({x:at.x-w,y:at.y-11},{x:at.x+w,y:at.y+11});
 }
 if(pts.length){
  const xs=pts.map(p=>p.x),ys=pts.map(p=>p.y),x=Math.min(...xs),y=Math.min(...ys);
  const sketchRight=Math.max(...xs),sketchBottom=Math.max(...ys);
  boxes.push({x,y,w:sketchRight-x,h:sketchBottom-y});
  if(state.objects.some(o=>o.circleSketchRole&&!isSketch(o))){
   const real=state.points.filter(p=>!isSketch(p)&&!p.hidden).map(p=>point(p.id)).filter(Boolean).map(toScreen);
   for(const o of state.objects.filter(o=>!isSketch(o)&&!o.hidden)){
    const c=curve(o.id);if(c?.type==='circle'){const at=toScreen(c.c),r=c.r*view.scale;real.push({x:at.x-r,y:at.y-r},{x:at.x+r,y:at.y+r});}
   }
   if(real.length){
    const left=Math.min(...real.map(p=>p.x)),top=Math.min(...real.map(p=>p.y));
    if(left>sketchRight+10)boxes.push({x:0,y:0,w:sketchRight+5,h:size.h});
    else if(top>sketchBottom+10)boxes.push({x:0,y:0,w:size.w,h:sketchBottom+5});
    const noteBottom=Math.max(0,...boxes.slice(0,2).map(b=>b.y+b.h));
    if(top>noteBottom+10)boxes.push({x:0,y:0,w:size.w,h:noteBottom+5});
   }
  }
 }
 if(!boxes.length)return {};
 const mask=el('mask',{id:'worksheetLineMask',maskUnits:'userSpaceOnUse',x:0,y:0,width:size.w,height:size.h},el('defs'));
 el('rect',{width:size.w,height:size.h,fill:'white'},mask);
 for(const {x,y,w,h} of boxes)el('rect',{x:x-5,y:y-5,width:w+10,height:h+10,fill:'black'},mask);
 return {mask:'url(#worksheetLineMask)'};
}
function applyLabelShift(node,dx,dy){
 if(!dx&&!dy)return;
 node.dataset.autoDx=dx;node.dataset.autoDy=dy;
 node.setAttribute('transform',`translate(${dx} ${dy})`);
}
// Includes explicit polygons, catalogue outlines and standalone segment loops.
function polygonLabelOutlines(){
 const result=[],keys=new Set(),graph=new Map();
 const add=ids=>{
  const key=[...ids].sort().join(':');if(keys.has(key))return;
  const ps=ids.map(id=>point(id));if(!ps.every(Boolean))return;
  keys.add(key);result.push({ids,points:ps.map(toScreen)});
 };
 for(const o of state.objects){
  if(o.hidden||!visibleOnBoard(o))continue;
  if(o.type==='polygon')add(o.vertices);
  else if(o.type==='segment'){
   if(o.sideOutline)add(o.sideOutline);
   else for(const [a,b] of [[o.a,o.b],[o.b,o.a]]){
    if(!graph.has(a))graph.set(a,new Set());
    graph.get(a).add(b);
   }
  }
 }
 const visited=new Set();
 for(const start of graph.keys()){
  if(visited.has(start)||graph.get(start).size!==2)continue;
  const loop=[];let p=start,prior=null;
  while(p&&!visited.has(p)&&graph.get(p)?.size===2&&loop.length<=40){
   visited.add(p);loop.push(p);
   const next=[...graph.get(p)].find(id=>id!==prior);prior=p;p=next;
  }
  if(p===start&&loop.length>=3&&loop.length<=40&&loop.every((id,i)=>isSketch(pBy(id))===isSketch(pBy(start))))add(loop);
 }
 return result;
}
function placeDrawingLabels(labels,pointLayer,marks,sketchOnly,locked){
 const hide=node=>{node.setAttribute('visibility','hidden');recordingReplayLabels?.set(node.dataset.label,null);};
 if(locked){
  for(const node of labels.children){
   const at=locked.get(node.dataset.label);
   if(at===null){hide(node);continue;}
   if(at){
    const d=labelDescriptor(node.dataset.label);
    if(d)applyLabelShift(node,at.x-d.offset.x,at.y-d.offset.y);
   }
  }
  return;
 }
 if(!labels.children.length)return;
 const worksheet=state.points.some(p=>p.exerciseSketch)&&(!!replaySource||sketchOnly);
 const R=window.GeometryExerciseReplay,bounds={x:5,y:5,right:size.w-5,bottom:size.h-5};
 if(!R||typeof svg.getBBox!=='function'||size.w<50||size.h<50)return;
 const obstacles=[],lines=[],nodes=[],outlineByVertex=new Map(),placedCurves=curves();
 for(const {ids,points} of polygonLabelOutlines()){
  ids.forEach((id,i)=>{
   const left=R.polygonSideGeometry(points,(i+ids.length-1)%ids.length),right=R.polygonSideGeometry(points,i);
   if(!left||!right)return;
   const datum={points,normal:G.add(left.normal,right.normal)},list=outlineByVertex.get(id)||[];
   list.push(datum);outlineByVertex.set(id,list);
  });
 }
 const sketchArea=state.objects.map(sketchFrame).find(Boolean);
 const masked=[...svg.querySelectorAll('#worksheetLineMask rect[fill="black"]')].map(n=>{
  const b=n.getBBox();return {l:b.x,r:b.x+b.width,t:b.y,b:b.y+b.height};
 });
 const reserve=(x,y,w,h,pad=0)=>obstacles.push({l:x-pad,r:x+w+pad,t:y-pad,b:y+h+pad});
 const push=(a,b,pad)=>{
  if(Math.max(a.x,b.x)+pad<0||Math.min(a.x,b.x)-pad>size.w||Math.max(a.y,b.y)+pad<0||Math.min(a.y,b.y)-pad>size.h)return;
  lines.push([a,b,pad]);
 };
 for(const c of placedCurves){
  const o=oBy(c.key.split(':')[0]),pad=(o?.width||DEFAULT_STROKE)/2+1.4;
  if(c.a){const ends=straightEnds(c);if(ends)push(...ends,pad);}
  else{const center=toScreen(c.c),r=c.r*view.scale;
   if(center.x+r+pad<0||center.y+r+pad<0||center.x-r-pad>size.w||center.y-r-pad>size.h)continue;
   for(const [a,b] of R.curveSegments(center,r,c.start,c.type==='circle'?G.TAU:c.sweep))push(a,b,pad);
  }
 }
 for(const p of pointLayer.querySelectorAll('path')){
  const b=p.getBBox();reserve(b.x,b.y,b.width,b.height,1.8);
 }
 for(const p of marks.querySelectorAll('[data-parallel-mark]')){const b=p.getBBox();reserve(b.x,b.y,b.width,b.height,2);}
 for(const p of new Set([...marks.querySelectorAll('[data-right-angle], text'),...svg.querySelectorAll('[data-angle-stroke], [data-measure-stroke], [data-right-angle]')])){
  if(p.hasAttribute('data-measure-stroke')){
   const n=p.getTotalLength();push(p.getPointAtLength(0),p.getPointAtLength(n),(Number(p.getAttribute('stroke-width'))||2)/2+1.4);
  }else if(p.tagName==='path'){
   const n=p.getTotalLength(),count=Math.max(1,Math.ceil(n/3));let from=p.getPointAtLength(0);
   for(let i=1;i<=count;i++){const to=p.getPointAtLength(n*i/count);push(from,to,2.1);from=to;}
  }else{const b=p.getBBox();reserve(b.x,b.y,b.width,b.height,2);}
 }
 if(!sketchOnly){
  for(const n of svg.querySelectorAll('g[data-note]')){const b=n.getBBox();reserve(b.x,b.y,b.width,b.height,1);}
  if(!onMobile()&&!exportAll&&!$('toolDrawer').hidden){
   const r=$('toolDrawer').getBoundingClientRect(),s=svg.getBoundingClientRect();
   if(worksheet&&r.width&&r.height)reserve(r.left-s.left,r.top-s.top,r.width,r.height,2);
  }
 }
 for(const n of svg.querySelectorAll('text[data-label-kind="measurement"]')){const b=n.getBBox();reserve(b.x,b.y,b.width,b.height,2);}
 for(const node of [...labels.children].sort((a,b)=>(b.dataset.labelKind==='point')-(a.dataset.labelKind==='point'))){
  const b=node.getBBox();if(!b.width||!b.height)continue;
  const x=b.x+b.width/2,y=b.y+b.height/2,w=b.width+4,h=b.height+4;
  const descriptor=labelDescriptor(node.dataset.label),side=labelSide(descriptor),o=descriptor?.target;
  const localFrame=isSketch(o)&&sketchArea;
  const inFrame=box=>!localFrame||box.l>=localFrame.x&&box.r<=localFrame.right&&box.t>=localFrame.y&&box.b<=localFrame.bottom;
  const c=!descriptor?.point&&['line','perp','parallel'].includes(o?.type)&&!o.foot&&curve(o.id);
  if(c?.a&&(localFrame||!o.labelOffset||o.labelOffset.x===10&&o.labelOffset.y===-10)){
   const ends=straightEnds(c),placement=ends&&R.lineLabelSeats(ends,localFrame||bounds,w,h);
   if(!placement){hide(node);continue;}
   const {seats,accept,backup}=placement;
   const clear=box=>inFrame(box)&&(!!localFrame||!masked.some(mask=>box.l<=mask.r&&box.r>=mask.l&&box.t<=mask.b&&box.b>=mask.t));
   nodes.push({node,x:seats[0].x,y:seats[0].y,originX:x,originY:y,w,h,seats,descriptor,
    accept:box=>accept(box)&&clear(box),backup:box=>backup(box)&&clear(box)});
   continue;
  }
  // Do not pull labels into view from objects deliberately panned offscreen.
  if(b.x+b.width<0||b.y+b.height<0||b.x>size.w||b.y>size.h)continue;
  let accept,normal=side?.side.normal;
  if(side){
   const poly=side.points.map(toScreen),screen=R.polygonSideGeometry(poly,side.index);
   if(screen)accept=box=>R.outsideSideBox(poly,screen,box);
  }else if(descriptor?.point){
   const polygons=outlineByVertex.get(o.id);
   if(polygons?.length){
    accept=box=>polygons.every(({points})=>R.outsidePolygonBox(points,box));
    normal=polygons.reduce((n,p)=>G.add(n,p.normal),{x:0,y:0});
   }else if(!o.labelOffset||o.exerciseSketch){
    const circles=placedCurves.filter(c=>c.type==='circle'&&c.r>G.EPS&&Math.abs(G.dist(c.c,descriptor.pos)-c.r)<1e-5);
    if(circles.length){
     accept=box=>circles.every(c=>R.outsideCircleBox(toScreen(c.c),c.r*view.scale,box));
     normal=circles.reduce((n,c)=>G.add(n,G.mul(G.sub(descriptor.pos,c.c),1/c.r)),{x:0,y:0});
    }
   }
  }
  if(normal&&G.len(normal)>G.EPS)normal=G.mul(normal,1/G.len(normal));
  else normal=null;
  const condition=accept;
  if(localFrame)accept=box=>inFrame(box)&&(!condition||condition(box));
  nodes.push({node,x,y,w,h,accept,descriptor,normal});
 }

 const positions=R.placeReadableLabels(nodes,lines,bounds,obstacles);
 nodes.forEach(({node,x,y,originX=x,originY=y,w,h,accept,descriptor,normal,seats},i)=>{
  let at=positions[i];
  if(!at&&accept&&normal&&!(sketchArea&&isSketch(descriptor?.target))){
   // A cropped outward label can remain outside the viewport instead of crossing the shape.
   for(let r=0;r<=Math.hypot(size.w,size.h)+w+h;r+=5){
    const q={x:x+normal.x*r,y:y+normal.y*r};
    if(accept({l:q.x-w/2,r:q.x+w/2,t:q.y-h/2,b:q.y+h/2})){at=q;break;}
   }
  }
  if(!at){if(seats||normal||worksheet&&!recordingReplayLabels)hide(node);return;}
  const dx=at.x-originX,dy=at.y-originY;
  if(descriptor)recordingReplayLabels?.set(node.dataset.label,{x:descriptor.offset.x+dx,y:descriptor.offset.y+dy});
  applyLabelShift(node,dx,dy);
 });
}
function renderBoard(sketchOnly,locked){
 frame=0;measurementLabels.clear();svg.replaceChildren();svg.setAttribute('viewBox',`0 0 ${size.w} ${size.h}`);svg.classList.toggle('select',tool==='select');svg.classList.toggle('pencil',tool==='pencil');svg.classList.toggle('placing-text',tool==='text');svg.classList.toggle('pan',space||drag?.type==='pan');
 if(!sketchOnly&&state.settings.showGrid){let step=state.settings.gridStep*view.scale;while(step<12)step*=2;while(step>180)step/=2;const origin=toScreen({x:0,y:0});const defs=el('defs'),pattern=el('pattern',{id:'grid',width:step,height:step,patternUnits:'userSpaceOnUse',x:G.mod(origin.x,step),y:G.mod(origin.y,step)},defs);el('path',{d:`M${step} 0H0V${step}`,fill:'none',stroke:'#e6ecf5','stroke-width':1},pattern);el('rect',{width:size.w,height:size.h,fill:'url(#grid)','pointer-events':'none'});}
 if(!sketchOnly){renderPictures();drawRotationProtractor();}
 const lineMask=sketchOnly?{}:exerciseLineMask();
 const frameBounds=state.objects.filter(o=>visibleOnBoard(o)&&!o.hidden).map(sketchFrame).find(Boolean);
 if(frameBounds){const clip=el('clipPath',{id:'worksheetSketchClip',clipPathUnits:'userSpaceOnUse'},el('defs'));
  el('rect',{x:frameBounds.x,y:frameBounds.y,width:frameBounds.right-frameBounds.x,height:frameBounds.bottom-frameBounds.y},clip);}

 const objectsLayer=el('g'),marks=el('g',{'pointer-events':'none'}),pointLayer=el('g'),labels=el('g'),measureValues=el('g');
 const dashCrossings=state.objects.some(o=>o.dash&&o.dash!=='solid'&&!o.hidden)?drawingDashCrossings():null;
 for(const o of state.objects){
  if(o.hidden||!visibleOnBoard(o))continue;
  if(o.type==='measure'){drawMeasureObject(o,objectsLayer,measureValues);continue;}
  if(o.type==='stroke'){
   const d=strokePath(o.samples);
   if(isSelected(o.id))el('path',{d,fill:'none',stroke:'#9cb6ff','stroke-width':o.width+6,opacity:.4,'stroke-linecap':'round','stroke-linejoin':'round','pointer-events':'none'},objectsLayer);
   el('path',{d,...style(o),'data-freehand':o.id,'data-object':o.id,'data-sketch':isSketch(o)?'true':null},objectsLayer);
   el('path',{d,fill:'none',stroke:'transparent','stroke-width':Math.max(14,o.width+6),'stroke-linecap':'round','stroke-linejoin':'round','data-object':o.id,'data-sketch':isSketch(o)?'true':null},objectsLayer);
   continue;
  }
  if(o.type==='angle'&&!o.reuseWorksheetArm){const c=curve(o.id+':arm');if(c){const d=pathFor(c);if(isSelected(o.id))el('path',{d,...lineMask,fill:'none',stroke:'#9cb6ff','stroke-width':(o.width||DEFAULT_STROKE)+6,opacity:.4,'pointer-events':'none'},objectsLayer);el('path',{d,...lineMask,...style(o),'data-object':o.id,'data-edge':o.id+':arm'},objectsLayer);protectDash(o,c,objectsLayer,dashCrossings,lineMask);}}
  if(o.type==='polygon'){const pts=o.vertices.map(p=>point(p));if(pts.some(p=>!p))continue;const coords=pts.map(toScreen),points=coords.map(p=>p.x+','+p.y).join(' ');el('polygon',{points,fill:'transparent','fill-opacity':0,stroke:'none','data-object':o.id,'data-sketch':isSketch(o)?'true':null},objectsLayer);
   const length=coords.reduce((sum,p,i)=>sum+G.dist(p,coords[(i+1)%coords.length]),0);
   if(isSelected(o.id))el('polygon',{points,fill:'none',stroke:'#9cb6ff','stroke-width':(o.width||DEFAULT_STROKE)+6,opacity:.4,'stroke-linejoin':'round','pointer-events':'none'},objectsLayer);
   el('polygon',{points,...style(o,length),'pointer-events':'none'},objectsLayer);protectPolygonDash(o,coords,objectsLayer,dashCrossings);
   o.vertices.forEach((_,i)=>{const c=curve(o.id+':'+i),d=pathFor(c);el('path',{d,fill:'none',stroke:'transparent','stroke-width':14,'data-edge':o.id+':'+i,'data-object':o.id,'data-sketch':isSketch(o)?'true':null},objectsLayer);});
  }else{const c=curve(o.id);if(!c)continue;const d=pathFor(c),clip=sketchFrame(o)?{'clip-path':'url(#worksheetSketchClip)'}:c.a&&c.type!=='segment'&&!isSketch(o)?lineMask:{};if(isSelected(o.id))el('path',{d,...clip,fill:'none',stroke:'#9cb6ff','stroke-width':(o.width||DEFAULT_STROKE)+6,opacity:.4,'pointer-events':'none'},objectsLayer);el('path',{d,...clip,...style(o,!c.a&&(c.type==='circle'||Math.abs(c.sweep)>=G.TAU-.01)?G.TAU*c.r*view.scale:0),'data-object':o.id,'data-edge':c.a?o.id:null},objectsLayer);protectDash(o,c,objectsLayer,dashCrossings,clip);el('path',{d,...clip,fill:'none',stroke:'transparent','stroke-width':14,'data-object':o.id,'data-edge':c.a?o.id:null},objectsLayer);
   if(o.type==='segment'&&o.orientedSegment){
    const a=toScreen(c.a),b=toScreen(c.b),v=G.sub(b,a),len=G.len(v);
    if(len>2){const u=G.mul(v,1/len),n={x:-u.y,y:u.x},h=Math.min(11,len*.35),base=G.sub(b,G.mul(u,h)),left=G.add(base,G.mul(n,h*.45)),right=G.sub(base,G.mul(n,h*.45));
     el('path',{d:`M${left.x} ${left.y}L${b.x} ${b.y}L${right.x} ${right.y}`,stroke:o.color,'stroke-width':Math.max(1.5,o.width||DEFAULT_STROKE),fill:'none','stroke-linecap':'round','stroke-linejoin':'round','pointer-events':'none','data-vector-arrow':o.id},objectsLayer);}
   }
   if(o.type==='arc'&&o.exerciseRightMark){
    const pt=toScreen(G.radial(c.c,c.r*.60,c.start+c.sweep/2));
    el('circle',{cx:pt.x,cy:pt.y,r:2,fill:o.color,'pointer-events':'none','data-right-angle':'dot'},marks);
   }
   if(o.type==='arc'&&o.exerciseAngleValue&&isSketch(o)){
    const pos=G.radial(c.c,c.r+px(11),c.start+c.sweep/2);
    textAt(pos,o.exerciseAngleValue,{x:0,y:0},marks,o.color,{'pointer-events':'none'});
   }

   if(o.type==='perp'){
    const mark=perpendicularMark(o);
    if(mark)drawAngleMark(mark.vertex,mark.start,mark.sweep,mark.radius,marks,o.color);
   }
  }
 }

 drawParallelMarks(marks,lineMask);
 if(!sketchOnly&&snapHint&&tool!=='select'&&snapHint.kind!=='free'){const s=toScreen(snapHint);el('circle',{cx:s.x,cy:s.y,r:8,fill:'#f4a92f20',stroke:'#d69a32','stroke-width':1.3},marks);const t=el('text',{x:s.x+13,y:s.y-12,fill:'#99732f','font-size':12,'paint-order':'stroke',stroke:'white','stroke-width':3},marks);t.textContent=snapHint.hint||'';}
 const noCross=implicitCrosses(),straightEdges=curves().filter(c=>c.a);
 if(replaySource&&!sketchOnly&&!exportAll)for(const p of state.points){
  const g=p.protractorGuide;if(!g||(g.untilPoint&&pBy(g.untilPoint))||state.objects.some(o=>o.type==='angle'&&o.vertex===g.vertex&&o.arm===g.arm&&Math.abs(G.angleDelta(o.angle,g.angle))<1e-7))continue;
  const q=point(p.id),c=point(g.vertex),arm=point(g.arm);if(!q||!c||!arm)continue;
  const at=replayProtractorMark(c,arm,g.angle,q).at;
  el('circle',{cx:at.x,cy:at.y,r:2.3,fill:'#242932','data-protractor-tick':'true','pointer-events':'none'},marks);
 }
 for(const p of state.points){if(!visibleOnBoard(p)||!pointIsShown(p))continue;const q=point(p.id);if(!q)continue;const s=toScreen(q),color=p.style?.color||'#000000';if(isSelected(p.id)||p.owner&&multiSelection.has(p.owner))el('circle',{cx:s.x,cy:s.y,r:9,fill:'#edf3ff',stroke:'#8aa7f1','pointer-events':'none'},pointLayer);const mark=markForPoint(p,q,straightEdges,noCross);
 if(mark){const isCross=mark==='cross';
  el('path',{[isCross?'data-point-cross':'data-point-tick']:p.id,d:isCross?`M${s.x-4} ${s.y-4}l8 8M${s.x-4} ${s.y+4}l8 -8`:tickPath(s,mark),stroke:color,'stroke-width':p.style?.width||DEFAULT_STROKE,'stroke-linecap':'round','pointer-events':'none'},pointLayer);
 }el('circle',{cx:s.x,cy:s.y,r:9,fill:'transparent','data-point':p.id,'data-sketch':isSketch(p)?'true':null,'data-resize':p.owner?true:null},pointLayer);}
 if(replaySource&&!sketchOnly)paintExerciseResults(marks,
  state.objects.filter(o=>o.exerciseResultHighlight===true).map(o=>o.id),
  state.points.filter(p=>p.exerciseResultHighlight).map(p=>[p.id,p.exerciseResultHighlight]));
 for(const o of state.objects){if(!visibleOnBoard(o))continue;drawLabel(o.id,labels);if(o.type==='polygon'&&o.sideLabels)o.sideLabels.forEach((_,i)=>drawLabel(o.id+':side:'+i,labels));}for(const p of state.points)if(!p.helper&&visibleOnBoard(p))drawLabel(p.id,labels);
 if(sketchOnly){placeDrawingLabels(labels,pointLayer,marks,true,locked);return;}
 drawMeasurements();drawNotes();placeDrawingLabels(labels,pointLayer,marks,false,locked);drawPreview();drawRotationHandle();showObjectRotation();
 if(onMobile()&&!exportAll&&!replaySource&&pending.first&&['line','segment'].includes(tool)){
  const at=toScreen(pending.first),g=el('g',{'pointer-events':'none','data-first-drawing-point':'true',role:'img','aria-label':'První vybraný bod'});
  el('circle',{cx:at.x,cy:at.y,r:9,fill:'#fff',stroke:'#2547ae','stroke-width':2},g);
  el('circle',{cx:at.x,cy:at.y,r:3.2,fill:'#2547ae'},g);
 }
 if(drag?.type==='box'&&drag.moved){const a=toScreen(drag.start),b=toScreen(drag.current),cross=b.x<a.x;el('rect',{x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),width:Math.abs(b.x-a.x),height:Math.abs(b.y-a.y),fill:cross?'#35a55a22':'#4169d522',stroke:cross?'#287943':'#426ee8','stroke-width':1.4,'stroke-dasharray':cross?'5 3':null,'data-selection-box':cross?'crossing':'enclosed','pointer-events':'none'});}
 if(state.exerciseAssignment){const assignment=svg.querySelector('[data-note="n1"]');if(assignment)svg.append(assignment);}

}
function requestRender(){if(!frame)frame=requestAnimationFrame(render);}
function previewPath(c,drawing=false){return el('path',{d:pathFor(c),...style(state.defaults),...(drawing?{'data-drawing-preview':c.type}:{'stroke-dasharray':'6 5'}),opacity:.7,'pointer-events':'none'});}
function instrumentFrame(anchor,direction,attrs,parent=svg){
 const start=toScreen(anchor),angle=Math.atan2(direction.y,direction.x)*180/Math.PI;
 return el('g',{transform:`translate(${start.x} ${start.y}) rotate(${angle})`,'pointer-events':'none',...attrs},parent);
}
function rulerLength(length){return Math.min(30,Math.max(15,Math.ceil((length-G.EPS)/5)*5));}
function drawRuler(anchor,direction,guide=null,parent=svg,shortLength=null){
 const n=G.len(direction);if(n<G.EPS)return;
 const cm=guide?.extent??shortLength??rulerLength(n),start=guide?-cm:0;
 const g=instrumentFrame(anchor,direction,{'data-ruler-cm':cm-start,'data-parallel-guide':guide?'true':null},parent);
 el('rect',{x:start*view.scale-7,y:0,width:(cm-start)*view.scale+14,height:43,rx:guide?0:4,fill:'#b5deec',stroke:'#66a5be','fill-opacity':.32,'stroke-width':1.2},g);
 const ticks=[],from=guide?Math.max(-cm,Math.floor(guide.low)-2):0,to=guide?Math.min(cm,Math.ceil(guide.high)+2):cm;
 for(let i=from*10;i<=to*10;i++){
  const x=i*view.scale/10,integer=i%10===0,half=i%5===0;
  if(integer||half&&view.scale>=17||view.scale>=32)ticks.push(`M${x} 0v${integer?16:half?11:6}`);
  const gap=view.scale>=22?1:view.scale>=13?2:5;
  if(integer&&(i/10%gap===0||i===cm*10)){
   const t=el('text',{x,y:29,'font-weight':guide&&i===0?700:null,fill:'#315f78','font-size':11,'text-anchor':'middle','data-ruler-number':i/10},g);t.textContent=String(Math.abs(i/10));
  }
 }
 el('path',{d:ticks.join(''),stroke:'#477587','stroke-width':.85,fill:'none'},g);
 const unit=el('text',{x:10,y:39,fill:'#315f78','font-size':8},g);unit.textContent='cm';
}
function setSquareSize(){return Math.min(145,Math.max(82,Math.min(size.w,size.h)*.28));}
function scaledSetSquare(corner,leg,d,mode,parent=svg){
 const g=instrumentFrame(corner,leg,{'data-set-square':'true','data-set-square-mode':mode},parent);
 // The 45° school set square has the scale on one leg and two separate cut-outs.
 const k=n=>n*d;
 const frame=`M0 0H${d}L0 ${d}Z M${k(.25)} ${k(.12)}Q${k(.41)} ${k(.07)} ${k(.61)} ${k(.12)}L${k(.34)} ${k(.36)}Z M${k(.12)} ${k(.25)}Q${k(.07)} ${k(.41)} ${k(.12)} ${k(.61)}L${k(.36)} ${k(.34)}Z`;
 el('path',{d:frame,fill:'#c0e0ed','fill-opacity':.38,'fill-rule':'evenodd',stroke:'#50788d','stroke-width':1.3,'stroke-linejoin':'round'},g);
 const ticks=[];
 for(let i=0;i*view.scale/10<d;i++){
  const x=i*view.scale/10,integer=i%10===0,half=i%5===0;
  if(integer||half&&view.scale>=17||view.scale>=32)ticks.push(`M${x} 0v${integer?10:half?7:4}`);
  if(integer&&i>0&&x+8<d){const t=el('text',{x,y:19,fill:'#315f78','font-size':9,'text-anchor':'middle'},g);t.textContent=String(i/10);}
 }
 el('path',{d:ticks.join(''),stroke:'#477587','stroke-width':.8,fill:'none'},g);
 el('path',{d:`M0 0L${d/2} ${d/2}`,stroke:'#85455a','stroke-width':1.5,'data-set-square-guide':'true'},g);
 el('path',{d:`M${d*.11} 0V${d*.11}H0`,stroke:'#557789','stroke-width':.85,fill:'none'},g);
}
function drawSetSquare(foot,direction,parent=svg,{span=setSquareSize(),mode='perpendicular'}={}){
 const l=G.len(direction);if(l<G.EPS)return;
 const d=span,edge=G.mul(direction,1/l),axis={x:edge.y,y:-edge.x};
 const firstLeg={x:(axis.x+axis.y)/Math.SQRT2,y:(axis.y-axis.x)/Math.SQRT2};
 scaledSetSquare(G.sub(foot,G.mul(axis,px(d/Math.SQRT2))),firstLeg,d,mode,parent);
}
function parallelInstrumentGeometry(base,target,anchor){
 const raw=G.sub(base.b,base.a),length=G.len(raw);if(length<G.EPS)return null;
 const origin=G.project(anchor||base.a,base.a,base.b);
 let leg=G.mul(raw,1/length);
 if(G.dot(G.sub(view,origin),leg)<0)leg=G.mul(leg,-1);
 const guide={x:-leg.y,y:leg.x};
 const offset=G.dot(G.sub(target,origin),guide);
 return {origin,leg,guide,corner:G.add(origin,G.mul(guide,offset)),offset};
}
function drawParallelInstruments(base,target,anchor,parent=svg){
 const f=parallelInstrumentGeometry(base,target,anchor);if(!f)return;
 const corners=[{x:0,y:0},{x:size.w,y:0},{x:0,y:size.h},{x:size.w,y:size.h}].map(fromScreen);
 const positions=corners.map(p=>G.dot(G.sub(p,f.origin),f.guide));
 const low=Math.min(...positions),high=Math.max(...positions);
 const extent=Math.max(15,Math.ceil(Math.max(-low,high,Math.abs(f.offset))/5)*5);
 drawRuler(f.origin,f.guide,{extent,low,high},parent);
 scaledSetSquare(f.corner,f.leg,setSquareSize(),'parallel',parent);
}
function drawCompass(center,tip,parent=svg){const c=toScreen(center),t=toScreen(tip),v=G.sub(t,c),n=G.len(v);if(n<2)return;const mid=G.mul(G.add(c,t),.5),h=Math.min(105,Math.max(45,n*.6)),perp={x:v.y/n*h,y:-v.x/n*h},hinge=G.add(mid,perp);const g=el('g',{'pointer-events':'none'},parent);el('path',{d:`M${c.x} ${c.y}L${hinge.x} ${hinge.y}L${t.x} ${t.y}`,fill:'none',stroke:'#60738c','stroke-width':7,'stroke-linecap':'round','stroke-linejoin':'round',opacity:.75},g);el('path',{d:`M${c.x} ${c.y}L${hinge.x} ${hinge.y}L${t.x} ${t.y}`,fill:'none',stroke:'#cbd7e6','stroke-width':3},g);el('circle',{cx:hinge.x,cy:hinge.y,r:6,fill:'#e7edf6',stroke:'#61748d','stroke-width':2},g);el('path',{d:`M${c.x} ${c.y-6}v12`,stroke:'#233a59','stroke-width':2},g);el('path',{d:`M${t.x-2} ${t.y-2}l4 4`,stroke:state.defaults.color,'stroke-width':4},g);el('path',{d:`M${c.x} ${c.y}L${t.x} ${t.y}`,stroke:'#a2b3c9','stroke-width':1,'stroke-dasharray':'4 4'},g);}
// Preserve snaps to existing geometry; only free measurements have the half-centimetre detents.
function measurementDetent(value){
 if(!state.settings.snapLength)return value;
 const rounded=Math.round(value*2)/2;
 return rounded!==0&&Math.abs(value-rounded)<=Math.min(.13,px(6))?rounded:value;
}
function compassEndpoint(raw,q){
 if(!state.settings.snapLength||q.existing||q.dep)return q;
 const delta=G.sub(raw,pending.center),length=G.len(delta),r=measurementDetent(length);
 if(length<G.EPS||r===length)return {...raw,kind:'free'};
 return {...G.add(pending.center,G.mul(delta,r/length)),kind:'free'};
}
function parallelEndpoint(base,raw,q){
 if(!state.settings.snapLength||q.existing||q.dep)return q;
 const f=parallelInstrumentGeometry(base,raw,pending.baseAnchor);if(!f)return q;
 return {...G.add(raw,G.mul(f.guide,measurementDetent(f.offset)-f.offset)),kind:'free'};
}
function liveMeasure(at,value,key){
 const p=toScreen(at),margin=Math.min(78,size.w/2);
 const pos={x:Math.max(margin,Math.min(size.w-margin,p.x)),y:p.y<35?Math.max(14,p.y+22):Math.min(size.h-14,p.y-19)};
 textAt(fromScreen(pos),value,{x:0,y:0},svg,state.defaults.color,{'font-size':16,'data-live-measure':key});
}
function drawConstruction(c){if(!c)return;const base=curve(c.base);if(!base?.a)return;const p=c.p,v=G.sub(base.b,base.a),n=G.len(v);if(n<G.EPS)return;const f=G.project(p,base.a,base.b);
 if(c.type==='perp'){const dir={x:-v.y,y:v.x};drawSetSquare(f,dir);previewPath({type:'line',a:p,b:G.add(p,dir)});}
 else{drawParallelInstruments(base,p,c.baseAnchor);previewPath({type:'line',a:p,b:G.add(p,v)});}
}
function drawPreview(){
 if(drag?.type==='pencil')el('path',{d:strokePath(drag.samples),...style(drag.pen),'data-freehand-preview':'true','pointer-events':'none'});
 if(tool==='shape'&&placing?.base&&mouse){const points=placementPoints(),coords=points.map(toScreen);const g=el('g',{'pointer-events':'none','data-placement-preview':'true',opacity:.7});el('polygon',{points:coords.map(p=>p.x+','+p.y).join(' '),...style(state.defaults),'stroke-dasharray':'6 4'},g);}
 const q=mouse?(snapHint||mouse):null;
 if(pending.first&&q&&(tool==='line'||tool==='segment')){const end=twoPointEndpoint(q,drawingShift);previewPath({type:tool,a:pending.first,b:end},true);if(tool==='segment')drawLiveLength(pending.first,end,true);if(state.settings.showInstruments)drawRuler(pending.first,G.sub(end,pending.first));}
 if(tool==='parallel'||tool==='perp'){
  const base=pending.base||(!pending.base&&mouse?edgeHit(mouse)?.key:null),p=pending.first||q;
  if(base&&p){
   const b=curve(base);
   if(b?.a){
    const target=tool==='parallel'?(pending.first|| (pending.base?parallelEndpoint(b,mouse||p,p):G.project(mouse||p,b.a,b.b))):p;
    const origin=pending.baseAnchor||mouse,v=G.sub(b.b,b.a);
    if(state.settings.showInstruments)drawConstruction({type:tool,base,p:target,baseAnchor:origin});
    else previewPath({type:'line',a:target,b:G.add(target,tool==='perp'?{x:-v.y,y:v.x}:v)});
    if(tool==='parallel'&&(pending.base||pending.first)){
     const f=parallelInstrumentGeometry(b,target,origin);
     if(f)liveMeasure(f.corner,fmtCm(Math.abs(f.offset))+' cm','parallel');
    }
   }
  }
  else if(pending.first&&q&&state.settings.showInstruments)drawSetSquare(pending.first,G.sub(q,pending.first));
 }
 if(q&&state.settings.compassMode==='fixed'&&!compassMeasuresOnCanvas()&&!pending.center&&tool==='circle'){
  const r=compassRadius();if(r){const tip=G.radial(q,r,0);previewPath({type:'circle',c:q,r});if(state.settings.showInstruments)drawCompass(q,tip);liveMeasure(tip,'r = '+fmtCm(r)+' cm','radius');}
 }
 if(pending.center&&q){
  const c=pending.center,raw=mouse||q,measuring=!pending.radius&&!pending.fixedRadius;
  const end=measuring?compassEndpoint(raw,q):q,r=pending.radius??pending.fixedRadius??G.dist(c,end);
  const tip=pending.radius?G.radial(c,r,pending.currentAngle??pending.start):pending.fixedRadius?fixedArcStart(raw,c,r):end;
  if(tool==='circle'||!pending.radius)previewPath({type:'circle',c,r});
  else previewPath({type:'arc',c,r,start:pending.start,sweep:pending.sweep||.0001});
  if(state.settings.showInstruments)drawCompass(c,tip);
  if(r>G.EPS)liveMeasure(G.mul(G.add(c,tip),.5),'r = '+fmtCm(r)+' cm','radius');
  if(tool==='arc'&&pending.arcLabel)textAt(tip,pending.arcLabel+' · '+fmtCm(Math.abs(pending.sweep)*180/Math.PI)+'°',{x:0,y:-30},svg,'#294aa0',{'data-arc-fraction':pending.arcLabel});
 }
 if(tool==='measureLength'&&pending.measure?.length===1&&q){previewPath({type:'segment',a:pending.measure[0],b:q});drawLiveLength(pending.measure[0],q);if(state.settings.showInstruments)drawRuler(pending.measure[0],G.sub(q,pending.measure[0]));}
 if(tool==='measureAngle'&&pending.measure?.length===2&&q)drawAngleMeasure(pending.measure[0],pending.measure[1],q);
 if(tool==='angle'&&pending.angleArm){if(pending.first)drawProtractor();else drawAngleAnchor(q);}
 if(tool==='image'&&pendingPicture&&mouse){
  const pic=picturePlacement(pendingPicture,mouse),p=toScreen(pic);
  el('rect',{x:p.x,y:p.y,width:pic.width*view.scale,height:pic.height*view.scale,fill:'#c8dbfb','fill-opacity':.26,stroke:'#3969b9','stroke-dasharray':'5 3','pointer-events':'none','data-picture-preview':'true'});
 }
 if(lastInstrument&&state.settings.showInstruments&&Date.now()<lastInstrument.until){if(lastInstrument.type==='circle')drawCompass(lastInstrument.center,lastInstrument.tip);else drawConstruction(lastInstrument);}
}
function edgeHit(raw,limit=touchForDrawing()?18:12){let best=null,d=px(limit);for(const c of curves()){if(!c.a)continue;const q=G.project(raw,c.a,c.b);if(!G.inLine(q.t,c))continue;const n=G.dist(raw,q);if(n<d){best=c;d=n;}}return best;}
function pointHit(raw){let id=null,d=px(touchForDrawing()?17:10);for(const p of state.points){if(!pointIsShown(p))continue;const q=point(p.id);if(q&&G.dist(raw,q)<d){id=p.id;d=G.dist(raw,q);}}return id;}
function objectHit(raw){const ink=[...state.objects].reverse().find(o=>o.type==='stroke'&&!o.hidden&&visibleOnBoard(o)&&nearStroke(o,raw));if(ink)return ink.id;const edge=edgeHit(raw);if(edge)return edge.key.split(':')[0];for(const c of curves())if(c.c&&Math.abs(G.dist(raw,c.c)-c.r)<px(12)&&G.onArc(raw,c))return c.key;for(const o of [...state.objects].reverse())if(o.type==='polygon'&&!o.hidden){const pts=o.vertices.map(id=>point(id));if(pts.some(p=>!p))continue;let inside=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i],b=pts[j];if(((a.y>raw.y)!==(b.y>raw.y))&&raw.x<(b.x-a.x)*(raw.y-a.y)/(b.y-a.y)+a.x)inside=!inside;}if(inside)return o.id;}return null;}
function pointerSnap(raw){
 const measuring=tool==='parallel'&&pending.base||compassTool(tool)&&pending.center&&!pending.radius&&!pending.fixedRadius;
 return snap(raw,{grid:!(measuring&&state.settings.snapLength)});
}
function chosenSnap(raw,explicitId=null){const hit=state.settings.snapPoints?(explicitId||pointHit(raw)):null;if(hit){const p=point(hit);return {...p,existing:hit,kind:'point',hint:pBy(hit).label};}return pointerSnap(raw);}
function keepInstrument(data){lastInstrument={...data,until:Date.now()+1400};setTimeout(()=>{lastInstrument=null;requestRender();},1450);}
function cancel(show=true){abortDrag();objectRotation=null;clearSelectionPulse();multiSelection.clear();if(tool==='shape'){placing=null;tool='select';$('shapeOptions').hidden=true;$('placementToolbar').hidden=true;refreshShapeButtons();}pending={};drag=null;snapHint=null;lastInstrument=null;if(tool==='image')pendingPicture=null;$('cancel').hidden=true;if(show)status(helpFor(tool)[1]);requestRender();}
function helpFor(t){const extra=extraHelp(t);if(extra)return extra;return ({image:['Vložit obrázek','Klikni do výkresu na místo pro obrázek.'],text:['Vložit text','Klikni do výkresu na místo pro zadání nebo popisek.'],shape:['Umístění útvaru','Klikni do plochy nebo na mobilu přidrž a pusť. Natočení nastav posuvníkem u plochy.'],pencil:['Tužka','Podrž tlačítko myši nebo prst a kresli volně po ploše. Barvu a tloušťku nastav dole.'],select:['Výběr a úpravy','Klikni na objekt a uprav jeho vlastnosti dole. Vrchol mění rozměry a zachovává vlastnosti útvaru. Vnitřek útvar posouvá, popisek lze přepsat nebo přetáhnout.'],point:['Bod','Klikni do plochy, na průsečík nebo na nabízený díl úsečky. Samostatný bod má křížek, na přímce nebo úsečce krátkou kolmou čárku.'],line:['Přímka dvěma body','Vyber první a druhý bod. Existující body můžeš použít znovu. Shift zarovná přímku vodorovně nebo svisle.'],segment:['Úsečka dvěma body','Vyber krajní body. Shift zarovná úsečku vodorovně nebo svisle.'],parallel:['Rovnoběžka','Klikni na přímku. Trojúhelník posouvej po pevném pravítku a dalším kliknutím narýsuj rovnoběžku. Můžeš také vybrat bod jako první.'],perp:['Kolmice','Vyber bod a přímku nebo stranu útvaru. Pravítko ukazuje polohu rysky i výslednou kolmici. Pořadí je libovolné.'],circle:['Kružnice','Klikni na střed a dalším kliknutím nastav poloměr. Volný konec poloměru není samostatný bod.'],arc:['Kružnicový oblouk','Klikni na střed a začátek oblouku. Pohybuj myší bez držení tlačítka a třetím kliknutím vyber konec. Úplná otočka vytvoří kružnici.']})[t];}
function setTool(t,trigger=null){if(replaySource&&t!=='select'){status('Nejprve zvol Upravit celý nákres.');return;}finishEdit();cancel(false);if(compassTool(t)||compassTool(tool))$('compassRadius').value='';tool=t;compassAnchor=trigger;$('shapeOptions').hidden=true;$('placementToolbar').hidden=true;refreshShapeButtons();$('segmentOptions').hidden=t!=='segment';$('angleOptions').hidden=t!=='angle';for(const b of document.querySelectorAll('[data-tool]')){const active=b.dataset.tool===t;b.classList.toggle('active',active);b.setAttribute('aria-pressed',active);}if(t!=='select'){selected=null;selectedNote=null;selectedPicture=null;}const [title,text]=helpFor(t);$('helpTitle').textContent=title;$('helpText').textContent=text;updatePendingStatus();refreshUI();render();}
function updatePendingStatus(){const has=Object.keys(pending).length>0;$('cancel').hidden=!has;if(!has){if(compassTool(tool)&&state.settings.compassMode==='fixed'&&compassMeasuresOnCanvas()){status('Klikni na střed a potom odměř pevný poloměr druhým kliknutím.');return;}status(state.settings.compassMode==='fixed'&&(tool==='circle'||tool==='arc')?'Klikni na střed. Nastavený poloměr zůstává stejný.':helpFor(tool)[1]);return;}if(tool==='angle'&&pending.angleArm){status(!pending.first?'Bod prvního ramene je vybraný. Klikni na vrchol úhlu.':angleMode==='fixed'?'Klikni na stranu, na kterou chceš narýsovat druhé rameno.':'Přejeď na libovolnou stranu prvního ramene a kliknutím potvrď druhé rameno.');return;}if(pending.radius)status('Poloměr je nastaven. Otáčej kružítkem bez držení a klikni na konec oblouku.');else if(pending.center)status(pending.fixedRadius?'Poloměr je pevný. Klikni na začátek oblouku.':'Vyber druhý bod – polohu tuhy a poloměr.');else if(pending.base)status(tool==='parallel'?'Posuň trojúhelník po pevném pravítku a klikni do místa rovnoběžky.':'Přímka je vybraná. Vyber bod, kterým konstrukce projde.');else if(pending.first)status(tool==='parallel'||tool==='perp'?'Bod je vybraný. Klikni na přímku nebo stranu útvaru.':(onMobile()?'První bod je vybraný. Klepni na druhý.':'Vyber druhý bod.'));}
function compassRadius(){
 const input=$('compassRadius'),value=Number(input.value);
 return input.value.trim()&&value>=.1&&value<=1000?value:null;
}
function fixedArcStart(raw,c,r){
 if(G.dist(raw,c)<G.EPS)return G.radial(c,r,0);
 const hit=snap(raw,{circle:{c,r}});
 if(hit.kind!=='free')return hit;
 return G.radial(c,r,Math.atan2(raw.y-c.y,raw.x-c.x));
}
function compassThrough(center,from,radius,angle,helper){
 const q=G.radial(from,radius,angle);
 return addPoint(q,{dep:{kind:'distance',from:center,length:radius,angle},...(helper?{helper:true,label:'',labelVisible:false}:{})});
}
function finishCircle(c,q,fixed=null,measured=false){
 transact(()=>{
  if(measured)rememberCompassRadius(fixed);
  const center=createPoint(c,state.settings.autoNames&&!c.dep?{label:'S'}:{}),through=fixed?compassThrough(center,c,fixed,Math.atan2(q.y-c.y,q.x-c.x),true):addPoint(q,{helper:true,label:'',labelVisible:false});
  selected=addObject({type:'circle',center,through,label:circleLabel()}).id;
 });
 keepInstrument({type:'circle',center:c,tip:q});pending={};snapHint=null;
 updatePendingStatus();status(fixed?'Kružnice hotová. Pro další klikni na střed.':'Kružnice je dokončená.');render();
}
function clearSelectionPulse(){
 pulseSerial++;$('selectionPulse').replaceChildren();
}
function flashSelection(ids){
 const was=new Set(selectedIds()),fresh=ids.filter(id=>!was.has(id)&&(pBy(id)?pointIsShown(pBy(id)):!oBy(id)?.hidden));
 if(!fresh.length)return;
 const overlay=$('selectionPulse');clearSelectionPulse();
 overlay.setAttribute('viewBox',`0 0 ${size.w} ${size.h}`);
 const group=el('g',{'data-selection-pulse':'true','class':'selection-pulse-wave'},overlay);
 const pen={fill:'none',stroke:'#3969ff','stroke-width':7,'stroke-linecap':'round','stroke-linejoin':'round'};
 for(const id of fresh){
  if(pBy(id)){const q=point(id);if(q){const d=toScreen(q);el('circle',{cx:d.x,cy:d.y,r:12,...pen,'stroke-width':4},group);}continue;}
  const o=oBy(id);if(!o)continue;
  if(o.type==='stroke'){el('path',{d:strokePath(o.samples),...pen},group);continue;}
  let pieces=o.vertices?o.vertices.map((_,i)=>curve(o.id+':'+i)):o.type==='angle'?[curve(id+':arm'),curve(id)]:[curve(id)];
  if(o.type==='measure'){const pts=o.refs.map(pid=>point(pid));pieces=pts.slice(1).map((b,i)=>pts[i]&&b?{type:'segment',a:pts[i],b}:null);}
  for(const c of pieces.filter(Boolean))el('path',{d:pathFor(c),...pen,'stroke-width':Math.max(7,(o.width||DEFAULT_STROKE)+5)},group);
 }
 const token=pulseSerial;
 setTimeout(()=>{if(token===pulseSerial)clearSelectionPulse();},window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?320:640);
}
function applySelection(ids){
 selectedNote=null;selectedPicture=null;
 const values=[...new Set(ids)];flashSelection(values);multiSelection=new Set(values.length>1?values:[]);selected=values.length===1?values[0]:null;
 refreshUI();render();if(values.length)status('Vybráno: '+values.length+' · Ctrl+klik přidá nebo odebere prvek.');
}
function toggleSelection(id){
 const ids=new Set(selectedIds());if(ids.has(id))ids.delete(id);else ids.add(id);applySelection(ids);
}
function pickRoot(id){return pBy(id)?.owner||id;}
function elementsInBox(a,b){
 const crossing=b.x<a.x,box=G.rectangle(a,b),viewport=G.rectangle(fromScreen({x:0,y:0}),fromScreen({x:size.w,y:size.h}));
 const ids=[];for(const p of state.points){const q=point(p.id);if(pointIsShown(p)&&!p.owner&&q&&box.contains(q))ids.push(p.id);}
 for(const o of state.objects){
  if(o.hidden)continue;
  let cs;
  if(o.type==='stroke'){const hit=crossing?(o.samples.some(q=>box.contains(q))||strokeSegments(o).some(c=>G.curveInRectangle(c,box,true,viewport))):o.samples.every(q=>box.contains(q));if(hit)ids.push(o.id);continue;}
  if(o.type==='polygon')cs=o.vertices.map((_,i)=>curve(o.id+':'+i));
  else if(o.type==='angle')cs=[curve(o.id+':arm'),curve(o.id)];
  else if(o.type==='measure'){const pts=o.refs.map(id=>point(id));cs=pts.slice(1).map((b,i)=>pts[i]&&b?{type:'segment',a:pts[i],b}:null);}
  else cs=[curve(o.id)];
  if(cs.length&&cs.every(Boolean)&&(crossing?cs.some(c=>G.curveInRectangle(c,box,true,viewport)):cs.every(c=>G.curveInRectangle(c,box,false,viewport))))ids.push(o.id);
 }
 return ids;
}
function freeGroupPoints(ids){
 const out=new Set();
 for(const id of ids){
  const o=oBy(id),p=pBy(id);
  const pts=p?[id]:o?.vertices||[o?.a,o?.b,o?.center,o?.through,o?.vertex,o?.arm,...(o?.refs||[])];
  for(const pid of pts){const q=pBy(pid);if(q&&!q.dep&&(!q.owner||ids.includes(q.owner)))out.add(pid);}
 }
 return [...out];
}
function pairFrame(){
 const [a,b]=fingers.values(),r=svg.getBoundingClientRect();
 return {x:(a.x+b.x)/2-r.left,y:(a.y+b.y)/2-r.top,d:Math.max(12,Math.hypot(a.x-b.x,a.y-b.y))};
}
function beginPinch(){
 abortDrag();thumbPending=null;mouse=null;snapHint=null;blockTouchCommit=true;
 const touch=pairFrame();pinch={touch,scale:view.scale,anchor:fromScreen(touch)};clearSelectionPulse();render();
}
function handleTouchDown(e){
 if(!onMobile()||e.pointerType!=='touch')return false;
 e.preventDefault();
 fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 svg.setPointerCapture(e.pointerId);
 if(fingers.size>1){if(fingers.size===2)beginPinch();return true;}
 if(replaySource||!['select','shape','text','image','pencil'].includes(tool)&&!(tool==='arc'&&pending.radius)){
  thumbPending={id:e.pointerId,tool};return true;
 }
 return false;
}
function handleTouchMove(e){
 if(!fingers.has(e.pointerId))return false;
 fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(pinch&&fingers.size>=2){
  const at=pairFrame(),scale=Math.max(10,Math.min(220,pinch.scale*at.d/pinch.touch.d));
  view={scale,x:pinch.anchor.x-(at.x-size.w/2)/scale,y:pinch.anchor.y-(at.y-size.h/2)/scale};requestRender();return true;
 }
 return blockTouchCommit||!!replaySource;
}
function handleTouchRelease(e,cancelled=false){
 if(!fingers.has(e.pointerId))return false;
 fingers.delete(e.pointerId);
 if(blockTouchCommit){
  if(fingers.size>=2)beginPinch();else pinch=null;
  if(!fingers.size){blockTouchCommit=false;saveLocal();render();}
  return true;
 }
 if(thumbPending?.id===e.pointerId){
  const startedWith=thumbPending.tool;thumbPending=null;
  const r=svg.getBoundingClientRect();
  if(!cancelled&&startedWith===tool&&!replaySource&&e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)pressDrawing(e);
  mouse=null;snapHint=null;render();
  return true;
 }
 if(cancelled){abortDrag();mouse=null;snapHint=null;updatePendingStatus();render();return true;}
 return false;
}
svg.addEventListener('pointerdown',e=>{
 boardPointer=e.pointerType||'mouse';
 if(!handleTouchDown(e))pressDrawing(e);
});
function pressDrawing(e){
 if(e.button!==0&&e.button!==1)return;e.preventDefault();if(!constructionDrawerPinned())setDrawer('tools',false);finishEdit();svg.focus({preventScroll:true});const raw=eventPoint(e);mouse=raw;
 if(e.button===1||space){drag={type:'pan',start:{x:e.clientX,y:e.clientY},view:{...view}};svg.setPointerCapture(e.pointerId);render();return;}
 if(replaySource){status('Pro změny zvol Upravit celý nákres; postup procházíš tlačítky ◀ a ▶.');return;}
 if(tool==='pencil'){
  drag={type:'pencil',samples:[{x:raw.x,y:raw.y}],pen:clone(state.defaults)};snapHint=null;
  svg.setPointerCapture(e.pointerId);render();return;
 }
 if(tool==='image'){placePicture(raw);return;}
 if(tool==='text'){const left=toScreen(raw).x>size.w/2;setTool('select');openNote({x:raw.x,y:raw.y,left});return;}
 if(tool==='shape'){if(placing?.error){status(placing.error);return;}if(!placing?.base)return;placing.center=snap(raw);if(e.pointerType==='touch'||e.pointerType==='pen'){drag={type:'place'};svg.setPointerCapture(e.pointerId);render();}else commitShape();return;}
 if(tool==='select'){
  const pictureHit=e.target.closest('[data-picture]'),pic=pictureHit&&pictureBy(pictureHit.dataset.picture);
  if(pic){
   selectedPicture=pic.id;selectedNote=null;selected=null;multiSelection.clear();clearSelectionPulse();
   drag={type:'picture',id:pic.id,original:{...pic},start:raw,resize:!!e.target.closest('[data-picture-resize]'),moved:false};
   svg.setPointerCapture(e.pointerId);refreshUI();render();return;
  }
  selectedPicture=null;
  const noteTarget=e.target.closest('[data-note]'),n=noteTarget&&noteBy(noteTarget.dataset.note);
  if(n){
   const edge=e.target.closest('[data-note-resize]')?.dataset.noteResize,wasSelected=selectedNote===n.id;
   const frame=noteFrame(n);
   selectedNote=n.id;selected=null;multiSelection.clear();clearSelectionPulse();
   drag={type:'note',id:n.id,edge,frame,wasSelected,start:raw,original:{...n},moved:false};svg.setPointerCapture(e.pointerId);
   refreshUI();render();return;
  }
  selectedNote=null;
  const modifier=e.ctrlKey||e.metaKey;
  const labelKey=e.target.closest('[data-label]')?.dataset.label;
  if(lastMeasurementLabelTap?.key!==labelKey)lastMeasurementLabelTap=null;
  const targetPoint=e.target.closest('[data-point]')?.dataset.point||pointHit(raw);
  const clicked=pickRoot((labelKey&&labelDescriptor(labelKey)?.target.id)||targetPoint||e.target.closest('[data-object]')?.dataset.object||objectHit(raw));
  if(modifier&&clicked){toggleSelection(clicked);return;}
  if(!clicked&&!e.target.closest('[data-rotate]')){
   const previous=modifier?selectedIds():[];
   if(!modifier)applySelection([]);
   drag={type:'box',start:raw,current:raw,previous,moved:false};svg.setPointerCapture(e.pointerId);return;
  }
  if(multiSelection.has(clicked)){
   const ids=freeGroupPoints(selectedIds());
   const strokes=selectedIds().map(oBy).filter(o=>o?.type==='stroke').map(o=>({id:o.id,samples:clone(o.samples)}));
   drag=ids.length||strokes.length?{type:'move',ids,start:raw,positions:ids.map(p=>({id:p,...point(p)})),strokes,moved:false,groupClick:clicked}:{type:'groupClick',groupClick:clicked};
   svg.setPointerCapture(e.pointerId);return;
  }
  multiSelection.clear();
  const rotateId=e.target.closest('[data-rotate]')?.dataset.rotate;if(rotateId){const o=oBy(rotateId),center=polyCenter(o);flashSelection([o.id]);selected=o.id;objectRotation={id:o.id,angle:0};const zeroAngle=Math.atan2(raw.y-center.y,raw.x-center.x);drag={type:'rotate',object:clone(o),center,positions:o.vertices.map(id=>point(id)),zeroAngle,lastAngle:zeroAngle,rawSweep:0,moved:false};svg.setPointerCapture(e.pointerId);render();return;}
  const hitLabel=e.target.closest('[data-label]'),key=hitLabel?.dataset.label;
  if(key){const d=labelDescriptor(key),offset=G.add(d.offset,{x:Number(hitLabel.dataset.autoDx)||0,y:Number(hitLabel.dataset.autoDy)||0});flashSelection([d.target.id]);selected=d.target.id;drag={type:'label',key,start:raw,offset,client:{x:e.clientX,y:e.clientY},moved:false};svg.setPointerCapture(e.pointerId);refreshUI();return;}
  const pid=e.target.closest('[data-point]')?.dataset.point||pointHit(raw),id=pid||e.target.closest('[data-object]')?.dataset.object||objectHit(raw);if(id)flashSelection([pickRoot(id)]);selected=id;refreshUI();
  if(id){const p=pBy(id),o=oBy(id);let ids=[];if(p){if(p.owner){const owner=oBy(p.owner);if(owner){selected=owner.id;drag={type:'resize',object:clone(owner),index:owner.vertices.indexOf(id),start:raw,positions:owner.vertices.map(id=>point(id)),moved:false};svg.setPointerCapture(e.pointerId);refreshUI();render();return;}}else if(p.dep?.kind==='distance'||p.dep?.kind==='angle'){drag={type:'dependentPoint',id,start:raw,moved:false};svg.setPointerCapture(e.pointerId);render();return;}else if(!p.dep)ids=[id];}else if(o?.type==='polygon')ids=o.vertices;else if(o&&['line','segment'].includes(o.type))ids=[o.a,o.b].filter(p=>!pBy(p)?.dep&&!pBy(p)?.owner);else if(o&&['circle','arc'].includes(o.type))ids=[o.center,o.through].filter(p=>!pBy(p)?.dep&&!pBy(p)?.owner);else if(o?.through&&!pBy(o.through)?.dep&&!pBy(o.through)?.owner)ids=[o.through];
   if(ids.length||o?.type==='stroke'){drag={type:'move',ids,start:raw,positions:ids.map(p=>({id:p,...point(p)})),strokes:o?.type==='stroke'?[{id:o.id,samples:clone(o.samples)}]:[],moved:false};svg.setPointerCapture(e.pointerId);}else if(p?.dep)status('Tento bod je svázaný s konstrukcí. Posuň jeho výchozí útvar.');
  }render();return;
 }
 let q=chosenSnap(raw,e.target.closest('[data-point]')?.dataset.point);drawingShift=!!e.shiftKey;if(pending.first&&(tool==='segment'||tool==='line'))q=twoPointEndpoint(q,drawingShift,raw);snapHint=q;
 if(handleExtraClick(raw,q,e))return;
 if(tool==='segment'&&$('segmentMode').value==='fixed'&&!(Number($('segmentLength').value)>=.1&&Number($('segmentLength').value)<=1000)){status('Zadej pevnou délku od 0,1 do 1000 cm.');$('segmentLength').focus();return;}
 if(tool==='point'){transact(()=>{selected=createPoint(q);});return;}
 if(tool==='line'||tool==='segment'){if(!pending.first)pending.first=clone(q);else{if(G.dist(pending.first,q)<1e-6){status('Druhý bod musí být jiný než první.');return;}transact(()=>{selected=makeTwoPoint(tool,pending.first,q).id;});pending={};snapHint=null;}updateSegmentToolbar();updatePendingStatus();render();return;}
 if(tool==='parallel'||tool==='perp'){
  const hitPoint=pointHit(raw),hit=edgeHit(raw);
  if(!pending.base&&!pending.first){if(hit&&!hitPoint){pending.base=hit.key;pending.baseAnchor=G.project(raw,hit.a,hit.b);}else pending.first=clone(q);}
  else if(pending.base){const b=curve(pending.base);if(tool==='parallel')q=parallelEndpoint(b,raw,q);if(tool==='parallel'&&G.dist(q,G.project(q,b.a,b.b))<1e-7){status('Bod leží na vybrané přímce. Vyber bod mimo ni pro odlišnou rovnoběžku.');return;}transact(()=>{selected=makeConstraint(tool,pending.base,q).id;});keepInstrument({type:tool,base:pending.base,p:q,baseAnchor:pending.baseAnchor});pending={};}
  else if(hit){if(tool==='parallel'&&G.dist(pending.first,G.project(pending.first,hit.a,hit.b))<1e-7){status('Vybraný bod leží na této přímce. Zvol jinou přímku.');return;}transact(()=>{selected=makeConstraint(tool,hit.key,pending.first).id;});keepInstrument({type:tool,base:hit.key,p:pending.first,baseAnchor:G.project(raw,hit.a,hit.b)});pending={};}
  else status('Klikni na přímku, úsečku nebo stranu útvaru.');updatePendingStatus();render();return;
 }
 if(tool==='circle'||tool==='arc'){
  if(!pending.center){
   if(state.settings.compassMode==='fixed'&&!compassMeasuresOnCanvas()){
    const r=compassRadius();if(!r){status('Zadej pevný poloměr od 0,1 do 1000 cm.');$('compassRadius').focus();return;}
    if(tool==='circle'){finishCircle(q,G.radial(q,r,0),r);return;}
    pending.fixedRadius=r;
   }
   pending.center=clone(q);
  }else if(!pending.radius){
   if(pending.fixedRadius&&G.dist(pending.center,raw)<G.EPS){status('Vyber začátek oblouku mimo střed.');return;}
   q=pending.fixedRadius?fixedArcStart(raw,pending.center,pending.fixedRadius):compassEndpoint(raw,q);
   const r=pending.fixedRadius??G.dist(pending.center,q);
   if(!pending.fixedRadius&&r<px(8)){status('Zvol větší poloměr.');return;}
   const measured=compassMeasuresOnCanvas()&&state.settings.compassMode==='fixed';
   if(measured&&(r<.1||r>1000)){status('Pevný poloměr musí být od 0,1 do 1000 cm.');return;}
   if(tool==='circle'){finishCircle(pending.center,q,measured?r:null,measured);return;}
   if(measured){pending.fixedRadius=r;pending.measuredRadius=true;}
   pending.through=clone(q);pending.radius=r;pending.start=Math.atan2(q.y-pending.center.y,q.x-pending.center.x);
   pending.currentAngle=pending.start;pending.rawAngle=pending.start;pending.rawSweep=0;pending.sweep=0;
  }else if(e.pointerType==='touch'||e.pointerType==='pen'){drag={type:'arcTouch'};svg.setPointerCapture(e.pointerId);updateArc(raw);render();return;}
  else{finishArc(raw);return;}
  updatePendingStatus();render();
 }
}
svg.addEventListener('pointermove',e=>{
 boardPointer=e.pointerType||'mouse';if(handleTouchMove(e))return;
 const raw=eventPoint(e);mouse=raw;drawingShift=!!e.shiftKey;
 if(drag?.type==='pencil'){
  const samples=e.getCoalescedEvents?.()||[];
  for(const sample of samples)sampleStroke(drag,eventPoint(sample));
  sampleStroke(drag,raw);requestRender();return;
 }
 if(tool==='angle'&&pending.first&&pending.angleArm)pending.angleSide=chooseAngleSide(pending.first,pending.angleArm,raw,pending.angleSide??-1);
 if(drag?.type==='picture'){
  const delta=G.sub(raw,drag.start);if(!drag.moved&&G.len(delta)<px(4))return;
  if(!drag.moved)beginDragChange();
  const pic=pictureBy(drag.id),o=drag.original;
  if(drag.resize){const ratio=o.height/o.width;Object.assign(pic,I.resized(o,o.width+(delta.x+delta.y*ratio)/(1+ratio*ratio)));}
  else{pic.x=o.x+delta.x;pic.y=o.y+delta.y;}
  requestRender();return;
 }
 if(drag?.type==='note'){
  const delta=G.sub(raw,drag.start);if(!drag.moved&&G.len(delta)<px(4))return;
  if(!drag.moved){drag.snapshot=historySnapshot();drag.moved=true;}
  const n=noteBy(drag.id),o=drag.original;
  if(drag.edge)resizeNote(n,drag.edge,drag.frame,G.mul(delta,view.scale));
  else{n.x=o.x+delta.x;n.y=o.y+delta.y;}
  requestRender();return;
 }
 if(drag?.type==='box'){drag.current=raw;drag.moved||=G.dist(raw,drag.start)>px(4);requestRender();return;}if(tool==='shape'&&placing&&drag?.type!=='pan'){placing.center=snap(raw);requestRender();return;}if(drag?.type==='rotate'){
  const radius=G.dist(raw,drag.center);if(radius<px(6))return;
  const angle=Math.atan2(raw.y-drag.center.y,raw.x-drag.center.x);
  drag.rawSweep+=G.angleDelta(angle,drag.lastAngle);drag.lastAngle=angle;
  const delta=snapRotation(drag.rawSweep,radius,e.shiftKey,e.altKey);
  if(!drag.moved&&Math.abs(delta)<.005)return;
  if(!drag.moved)beginDragChange();
  objectRotation={id:drag.object.id,angle:delta};
  const points=S.rotate(drag.positions,delta);
  drag.object.vertices.forEach((id,i)=>Object.assign(pBy(id),points[i]));
  if(e.shiftKey&&!keepsDragLengths())drag.object.vertices.forEach((id,i)=>Object.assign(pBy(id),drag.positions[i]));
  invalidate();requestRender();return;
 }
 if(drag?.type==='pan'){view.x=drag.view.x-(e.clientX-drag.start.x)/view.scale;view.y=drag.view.y-(e.clientY-drag.start.y)/view.scale;requestRender();return;}
 if(drag?.type==='label'){if(!drag.moved&&Math.hypot(e.clientX-drag.client.x,e.clientY-drag.client.y)<4)return;if(!drag.moved)beginDragChange();const d=labelDescriptor(drag.key),delta=G.mul(G.sub(raw,drag.start),view.scale),offset=G.add(drag.offset,delta);if(d.measureKey){const m=d.target.measureLabels??={};(m[d.measureKey]??={}).offset=offset;}else if(d.side!==undefined){d.target.sideOffsets??={};d.target.sideOffsets[d.side]=offset;}else d.target.labelOffset=offset;requestRender();return;}
 if(drag?.type==='resize'){
  if(!drag.moved&&G.dist(raw,drag.start)<px(3))return;if(!drag.moved)beginDragChange();
  const target=gridSnapEnabled()?snap(raw,{objects:false}):raw;
  const center=drag.positions.reduce((a,b)=>G.add(a,b),{x:0,y:0});center.x/=drag.positions.length;center.y/=drag.positions.length;
  const origin=drag.positions[drag.index],rotation=G.angleDelta(Math.atan2(raw.y-center.y,raw.x-center.x),Math.atan2(origin.y-center.y,origin.x-center.x));
  const resized=e.shiftKey?S.rotate(drag.positions,rotation):$('uniformResize').checked?S.similarity(drag.positions,drag.index,target):A.constrainedResize(drag.object,drag.positions,drag.index,target);
  drag.object.vertices.forEach((id,i)=>{const p=pBy(id);p.x=resized[i].x;p.y=resized[i].y;});
  if(e.shiftKey&&!keepsDragLengths())drag.object.vertices.forEach((id,i)=>Object.assign(pBy(id),drag.positions[i]));
  invalidate();requestRender();return;
 }
 if(drag?.type==='dependentPoint'){
  if(!drag.moved)beginDragChange();
  if(e.shiftKey)pBy(drag.id).dep=clone(drag.originalDep);
  if(!e.shiftKey||drag.originalDep.kind!=='angle')moveDependentPoint(drag.id,raw);
  if(e.shiftKey&&!keepsDragLengths())pBy(drag.id).dep=clone(drag.originalDep);
  invalidate();requestRender();return;
 }
 if(drag?.type==='move'){
  let delta=G.sub(raw,drag.start);if(!drag.moved&&G.len(delta)<px(3))return;if(!drag.moved)beginDragChange();
  if(drag.positions.length&&gridSnapEnabled()&&!e.shiftKey){const anchor=drag.positions[0],step=state.settings.gridStep;delta={x:Math.round((anchor.x+delta.x)/step)*step-anchor.x,y:Math.round((anchor.y+delta.y)/step)*step-anchor.y};}
  if(e.shiftKey&&drag.positions.length)delta=shiftedMoveDelta(delta);
  for(const original of drag.positions){const p=pBy(original.id),target={x:original.x+delta.x,y:original.y+delta.y};const q=e.shiftKey?target:constrainMovedPoint(p.id,target,drag.ids);p.x=q.x;p.y=q.y;}
  if(e.shiftKey&&!keepsDragLengths())for(const {id,x,y} of drag.positions)Object.assign(pBy(id),{x,y});
  for(const ink of drag.strokes||[])oBy(ink.id).samples=ink.samples.map(p=>G.add(p,delta));
  invalidate();requestRender();return;
 }
 if(tool==='arc'&&pending.radius){updateArc(raw);requestRender();return;}
 snapHint=tool!=='select'&&tool!=='text'&&tool!=='image'&&tool!=='pencil'&&!(tool==='angle'&&pending.first)?pointerSnap(raw):null;if(snapHint&&pending.first&&(tool==='segment'||tool==='line'))snapHint=twoPointEndpoint(snapHint,drawingShift);requestRender();
});
function updateArc(raw){
 const c=pending.center,r=pending.radius;if(G.dist(raw,c)<px(5))return false;
 const a=Math.atan2(raw.y-c.y,raw.x-c.x);
 pending.rawSweep=Math.max(-G.TAU,Math.min(G.TAU,pending.rawSweep+G.angleDelta(a,pending.rawAngle)));
 pending.rawAngle=a;
 const on=snap(raw,{circle:{c,r}}),base=pending.rawSweep;
 const fraction=G.arcFraction(base,r,px(9));
 let sweep=base;
 if(on.kind!=='free')sweep=base+G.angleDelta(Math.atan2(on.y-c.y,on.x-c.x),pending.start+base);
 else if(fraction&&state.settings.snapArcFractions)sweep=fraction.angle;
 pending.sweep=Math.max(-G.TAU,Math.min(G.TAU,sweep));pending.currentAngle=pending.start+pending.sweep;
 const label=G.arcFraction(pending.sweep,r,1e-6);
 pending.arcLabel=label?(label.n===label.d?'Celá kružnice':label.d===2?'Půlkruh · 1/2':label.n===1&&label.d===4?'Čtvrtkruh · 1/4':label.n+'/'+label.d+' kruhu'):'';
 snapHint={...G.radial(c,r,pending.currentAngle),kind:on.kind,hint:on.hint};
 return true;
}
function finishArc(raw){
 if(!updateArc(raw)||Math.abs(pending.sweep)<.025){status('Pohni kružítkem a klikni na konec oblouku.');render();return;}
 const c=clone(pending),full=Math.abs(c.sweep)>=G.TAU-.015,type=full?'circle':'arc';
 transact(()=>{if(c.measuredRadius)rememberCompassRadius(c.fixedRadius);const center=createPoint(c.center,full&&state.settings.autoNames&&!c.center.dep?{label:'S'}:{}),through=c.fixedRadius?compassThrough(center,c.center,c.fixedRadius,c.start,true):addPoint(c.through,{helper:true,label:'',labelVisible:false});selected=addObject({type,center,through,start:c.start,startFromThrough:!full,sweep:full?G.TAU:c.sweep,label:full?circleLabel():indexedCurveLabel('l')}).id;});
 keepInstrument({type:'circle',center:c.center,tip:G.radial(c.center,c.radius,c.currentAngle)});
 pending={};snapHint=null;updatePendingStatus();status(full?'Dokončena celá kružnice.':'Oblouk je dokončen.');render();
}
let lastMeasurementLabelTap=null;
function release(e){
 if(!drag)return;const d=drag;drag=null;if(svg.hasPointerCapture(e.pointerId))svg.releasePointerCapture(e.pointerId);
 if(d.type==='pencil'){
  sampleStroke(d,eventPoint(e),true);
  transact(()=>{selected=null;addObject({type:'stroke',samples:d.samples,label:'',labelOverride:false,fill:false,color:d.pen.color,width:d.pen.width,dash:d.pen.dash});});
  status('Tužka: můžeš pokračovat dalším tahem.');return;
 }
 if(d.type==='rotate'&&!d.moved){objectRotation=null;render();return;}
 if(d.type==='note'&&!d.moved){if(!d.edge&&d.wasSelected){const n=noteBy(d.id);if(n)openNote(n);}else status('Táhni za okraj pro změnu velikosti. Dalším kliknutím upravíš text.');return;}
 if(d.groupClick&&!d.moved){applySelection([d.groupClick]);return;}
 if(d.type==='box'){if(d.moved)applySelection([...d.previous,...elementsInBox(d.start,eventPoint(e))]);else render();return;}
 if(d.type==='arcTouch'){finishArc(eventPoint(e));return;}
 if(d.type==='place'){if(placing)placing.center=snap(eventPoint(e));commitShape();mouse=null;render();return;}
 if(d.snapshot){if(d.snapshot.drawing!==JSON.stringify(state))addHistory(d.snapshot);changed();}
 else if(d.type==='label'){
  if(labelDescriptor(d.key)?.target.type==='measure'){
   // Pointer capture can retarget a DOM double-click to the whole SVG.
   const last=lastMeasurementLabelTap,elapsed=e.timeStamp-last?.time;
   if(last?.key===d.key&&elapsed>=0&&elapsed<=380&&Math.hypot(e.clientX-last.x,e.clientY-last.y)<=12){
    lastMeasurementLabelTap=null;openEdit(d.key);
   }else{
    lastMeasurementLabelTap={key:d.key,time:e.timeStamp,x:e.clientX,y:e.clientY};
    status('Měření je vybrané. Delete ho smaže, dvojklik na hodnotu ji upraví.');
   }
  }else openEdit(d.key);
 }
 if(d.type==='pan'){saveLocal();render();}

}
svg.addEventListener('pointerup',e=>{if(!handleTouchRelease(e))release(e);});
svg.addEventListener('pointercancel',e=>{if(handleTouchRelease(e,true))return;if(drag?.type==='rotate')objectRotation=null;abortDrag();pending={};if(tool==='shape'){mouse=null;status('Vložení bylo zrušeno. Vyber místo znovu.');}else updatePendingStatus();refreshUI();render();});
svg.addEventListener('contextmenu',e=>{if(onMobile()&&boardPointer==='touch')e.preventDefault();});
svg.addEventListener('pointerleave',()=>{if(!drag){mouse=null;snapHint=null;requestRender();}});
svg.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.001),eventPoint(e));},{passive:false});
function zoom(factor,anchor={x:view.x,y:view.y}){clearSelectionPulse();const s=toScreen(anchor);view.scale=Math.max(10,Math.min(220,view.scale*factor));view.x=anchor.x-(s.x-size.w/2)/view.scale;view.y=anchor.y-(s.y-size.h/2)/view.scale;saveLocal();render();}
function fit(){clearSelectionPulse();const pts=[...state.points.filter(pointIsShown).map(p=>point(p.id)).filter(Boolean),...(state.notes||[]).filter(n=>!onMobile()||!exerciseNote(n)),...(state.pictures||[]).flatMap(p=>[p,{x:p.x+p.width,y:p.y+p.height}]),...state.objects.filter(o=>o.type==='stroke'&&!o.hidden&&visibleOnBoard(o)).flatMap(o=>o.samples)];for(const c of curves())if(c.c)pts.push({x:c.c.x-c.r,y:c.c.y-c.r},{x:c.c.x+c.r,y:c.c.y+c.r});if(!pts.length){view={x:0,y:0,scale:phoneScale()};}else{const margin=onMobile()?56:100,xs=pts.map(p=>p.x),ys=pts.map(p=>p.y),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);view={x:(minX+maxX)/2,y:(minY+maxY)/2,scale:Math.max(10,Math.min(onMobile()?phoneScale()*1.45:120,Math.min((size.w-margin)/Math.max(2,maxX-minX),(size.h-margin)/Math.max(2,maxY-minY))))};}saveLocal();render();}
const fractionDigits=text=>String(text).match(/[,.](\d+)$/)?.[1].length||0;
function roundedMeasurement(value,places){
 return value.toLocaleString('cs-CZ',{useGrouping:false,minimumFractionDigits:places,maximumFractionDigits:places});
}
let measurementEdit=null;
function openEdit(key){
 const d=labelDescriptor(key);if(!d)return;editing=key;measurementEdit=d.measureKey?{roundTo:null,initial:d.text}:null;
 const screen=toScreen(d.pos),input=$('inlineEdit');input.value=d.text;input.maxLength=80;
 input.style.left=Math.max(5,Math.min(size.w-140,screen.x+d.offset.x-35))+'px';input.style.top=Math.max(5,Math.min(size.h-38,screen.y+d.offset.y-17))+'px';
 input.hidden=false;input.focus();if(d.measureKey)input.setSelectionRange?.(input.value.length,input.value.length);else input.select();
 if(d.measureKey)status('Backspace za číslem ubere desetinné místo. Celý údaj můžeš přepsat nebo vymazat.');
}
function finishEdit(cancelEdit=false){
 if(!editing)return;const key=editing,edit=measurementEdit;editing=null;measurementEdit=null;
 const input=$('inlineEdit'),d=labelDescriptor(key),value=input.value.trim().slice(0,80);input.hidden=true;
 if(!d||cancelEdit||value===d.text&&edit?.roundTo===null||!edit&&value===d.text)return;
 transact(()=>{
  if(d.measureKey){
   const all=d.target.measureLabels??={},item=all[d.measureKey]??={};
   if(edit?.roundTo!==null&&edit?.roundTo!==undefined){item.places=edit.roundTo;delete item.text;}
   else{item.text=value;delete item.places;}
  }else if(d.side!==undefined)d.target.sideLabels[d.side]=value;
  else{d.target.label=uniqueLabel(value,d.point?state.points:state.objects,d.target.id);d.target.customLabel=true;delete d.target.aliases;}
 });
}
$('inlineEdit').addEventListener('keydown',e=>{
 e.stopPropagation();
 if(e.key==='Enter'){finishEdit();svg.focus({preventScroll:true});return;}
 const input=$('inlineEdit'),d=editing&&labelDescriptor(editing);
 if(e.key==='Backspace'&&d?.measureKey&&measurementEdit&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&
    input.selectionStart===input.value.length&&input.selectionEnd===input.value.length&&
    typeof d.target.measureLabels?.[d.measureKey]?.text!=='string'&&
    (input.value===measurementEdit.initial||measurementEdit.roundTo!==null)){
  const places=fractionDigits(input.value);
  if(places){e.preventDefault();measurementEdit.roundTo=places-1;input.value=roundedMeasurement(d.value,places-1);input.setSelectionRange?.(input.value.length,input.value.length);}
 }
});
$('inlineEdit').addEventListener('input',()=>{if(measurementEdit){measurementEdit.initial=null;measurementEdit.roundTo=null;}});
$('inlineEdit').addEventListener('blur',()=>finishEdit());
function selection(){return pBy(selected)||oBy(selected);}
function pointLabelTargets(ids){
 return ids.map(id=>oBy(id)||pBy(id)).filter(item=>item&&(!item.type||pointRefs(item).some(pid=>pBy(pid)&&!pBy(pid).helper))&&!item.helper);
}
function applyGlobalLabels(kind,visible){
 if(kind==='points'){
  state.defaults.pointLabelsVisible=visible;
  for(const p of state.points){delete p.labelOverride;delete p.legacyLabelOverride;}
  for(const o of state.objects)delete o.pointLabelOverride;
 }else{
  state.defaults.labelVisible=visible;state.defaults.hideSideNames=false;
  for(const o of state.objects)delete o.labelOverride;
 }
}
function setPointLabels(visible){
 const ids=selectedIds();transact(()=>{
  if(!ids.length){if(typeof visible==='boolean')applyGlobalLabels('points',visible);return;}
  for(const item of pointLabelTargets(ids)){
   const key=item.type?'pointLabelOverride':'labelOverride';
   if(typeof visible==='boolean')item[key]=visible;
   else{delete item[key];if(!item.type)delete item.legacyLabelOverride;}
  }
 });
}
function setCurveLabels(visible){
 const ids=selectedIds();transact(()=>{
  if(!ids.length){if(typeof visible==='boolean')applyGlobalLabels('names',visible);return;}
  for(const id of ids){const obj=oBy(id);if(!obj)continue;if(typeof visible==='boolean')obj.labelOverride=visible;else delete obj.labelOverride;}
 });
}
const choiceValue=v=>v===true?'show':v===false?'hide':'inherit';
function setElementVisibility(shown){
 const ids=selectedIds();if(!ids.length)return;
 transact(()=>{for(const id of ids){const e=oBy(id)||pBy(id);if(e){if(shown)delete e.hidden;else e.hidden=true;}}});
 status(shown?'Vybrané prvky jsou zobrazené.':'Skryté prvky můžeš znovu zobrazit ze seznamu Prvky.');
}
function curveNameShown(o){
 if(!isSketch(o)&&!o.customLabel&&o.type==='segment'&&o.sideOutline)return false;
 return ownLabel(o,'labelOverride',state.defaults.labelVisible&&(!state.defaults.hideSideNames||!['segment','polygon'].includes(o.type)));}
function labelKind(o){
 return o?.type==='polygon'?'Názvy stran':({line:'Název přímky',parallel:'Název přímky',perp:'Název přímky',segment:'Název úsečky',circle:'Název kružnice',arc:'Název oblouku',angle:'Název úhlu',measure:'Název měření'})[o?.type]||'Názvy čar';
}
const fromChoice=value=>value==='show'?true:value==='hide'?false:null;
function refreshUI(){
 const activeCompass=tool==='circle'||tool==='arc',fixed=state.settings.compassMode==='fixed';
 $('compassToolbar').hidden=!activeCompass;
 $('compassFree').setAttribute('aria-pressed',String(!fixed));$('compassFixed').setAttribute('aria-pressed',String(fixed));
 $('compassFree').disabled=$('compassFixed').disabled=$('compassRadius').disabled=!!replaySource;
 $('compassRadiusField').hidden=!fixed;
 updateSegmentToolbar();updateAngleToolbar();
 positionCompassToolbar();
 const obj=selection(),group=selectedIds(),sample=multiSelection.size?(oBy(group[0])||pBy(group[0])):obj,isPoint=!!pBy(selected),styleObj=sample?.style||sample||state.defaults;
 const sketchButton=$('markSketch');
 sketchButton.hidden=!!replaySource||!group.length;
 sketchButton.textContent=group.length&&group.every(id=>isSketch(oBy(id)||pBy(id)))?'Vrátit do postupu':'Označit jako náčrtek';
 $('selectionTitle').textContent=multiSelection.size?'Vybráno: '+multiSelection.size:obj?(isPoint?'Bod '+obj.label:'Vlastnosti: '+(obj.type==='polygon'?shapeTitle(obj):obj.label||'objekt')):'Vlastnosti nové kresby';
 $('newColor').value=state.defaults.color;$('transformSettings').hidden=obj?.type!=='polygon';$('toggleSelectedVisibility').hidden=!group.length;$('delete').hidden=!group.length&&!pictureBy(selectedPicture);$('color').value=styleObj?.color||'#000000';$('dash').value=styleObj?.dash||'solid';$('width').value=styleObj?.width||DEFAULT_STROKE;$('label').value=obj?.type==='polygon'?'':(obj&&labelDescriptor(obj.id)?.text)||obj?.label||'';$('label').disabled=!obj||['polygon','stroke'].includes(obj.type);
 $('colorButton').disabled=!!replaySource;if(replaySource)setColorPalette(false);
 $('colorPreview').style.backgroundColor=$('color').value;
 for(const b of $('colorPalette').querySelectorAll('[data-color]'))b.setAttribute('aria-pressed',String(b.dataset.color===$('color').value));
 const targets=pointLabelTargets(group),namesToShow=group.map(oBy).filter(o=>o&&o.type!=='stroke');
 $('defaultPointLabels').checked=state.defaults.pointLabelsVisible;$('defaultCurveLabels').checked=state.defaults.labelVisible;
 $('defaultPointLabels').disabled=$('defaultCurveLabels').disabled=!!replaySource;
 const pointToggle=$('pointLabelsVisible'),nameToggle=$('labelVisible'),pSelect=$('pointLabelOverride'),cSelect=$('curveLabelOverride');
 const pValues=targets.map(p=>p.type?ownLabel(p,'pointLabelOverride',state.defaults.pointLabelsVisible):ownLabel(p,'labelOverride',ownLabel(p,'legacyLabelOverride',state.defaults.pointLabelsVisible)));
 const nameValues=namesToShow.map(curveNameShown);
 pointToggle.checked=group.length?!!pValues.length&&pValues.every(b=>b):state.defaults.pointLabelsVisible;
 pointToggle.indeterminate=pValues.includes(true)&&pValues.includes(false);
 nameToggle.checked=group.length?!!nameValues.length&&nameValues.every(b=>b):state.defaults.labelVisible;
 nameToggle.indeterminate=nameValues.includes(true)&&nameValues.includes(false);
 $('labelOverrides').hidden=!group.length;
 const vis=$('elementVisible'),visibility=group.map(id=>!(oBy(id)||pBy(id))?.hidden);
 const quick=$('toggleSelectedVisibility');
 quick.disabled=!!replaySource||!group.length;
 const verb=visibility.every(v=>!v)?'Zobrazit':'Skrýt';
 quick.textContent=verb+(group.length>1?' vybrané':' prvek');
 quick.title=verb+(group.length>1?' celé vybrané prvky':' celý vybraný prvek');
 quick.setAttribute('aria-label',quick.title);
 vis.checked=visibility.every(Boolean);vis.indeterminate=visibility.includes(true)&&visibility.includes(false);vis.disabled=!!replaySource||!group.length;
 $('resetMeasureLabels').hidden=!obj?.measureLabels||!Object.keys(obj.measureLabels).length;
 $('resetMeasureLabels').disabled=!!replaySource;
 $('elementVisibilityText').textContent=group.length>1?'Zobrazit vybrané prvky':isPoint?'Zobrazit bod':'Zobrazit celý prvek';
 $('pointVisibilitySetting').hidden=!obj;
 $('curveVisibilitySetting').hidden=!obj?.type;
 $('curveLabelOverrideText').textContent=labelKind(obj);
 $('pointLabelOverrideText').textContent=obj?.type==='polygon'?'Popisky vrcholů':isPoint?'Název bodu':'Popisky bodů';
 pSelect.value=choiceValue(obj?.type?obj.pointLabelOverride:obj?.labelOverride??obj?.legacyLabelOverride);
 cSelect.value=choiceValue(obj?.type?obj.labelOverride:undefined);
 pSelect.disabled=!!replaySource||!obj||!targets.length;cSelect.disabled=!!replaySource||!obj?.type;
 $('pointLabelsText').textContent=obj?.type==='polygon'?'Vrcholy':obj?'Body':'Body a vrcholy';
 $('curveLabelsText').textContent=labelKind(obj);$('fill').checked=(obj||state.defaults).fill!==false;$('fill').disabled=!!obj&&obj.type!=='polygon';$('dash').disabled=isPoint;
 $('selectionInfo').textContent=obj?(obj.semantic||obj.dep?'Bod nebo přímka zachovává vazbu na původní konstrukci.':isPoint&&obj.owner?'Tažením vrcholu změníš rozměry při zachování vlastností útvaru.':obj.type==='polygon'?'Vrchol mění rozměry, vnitřek posouvá celý útvar.': 'Kliknutím na popisek jej přepíšeš.'):'Nastavení se použije pro další kreslení.';
 if(obj?.semantic)$('selectionInfo').textContent=obj.semantic;
 $('undo').disabled=!undoStack.length;$('redo').disabled=!redoStack.length;
 const count=state.objects.length;$('objectCount').textContent=`${count} ${count===1?'útvar':'útvarů'} · ${state.points.filter(p=>!p.helper).length} bodů`;
 const list=$('objectList'),offset=list.scrollLeft||0,listTop=list.scrollTop||0,focused=document.activeElement?.dataset?.elementId;
 const entries=[...state.objects,...state.points.filter(p=>!p.helper&&(!p.owner||p.hidden))];
 const names={stroke:'Kresba od ruky',line:'Přímka',parallel:'Rovnoběžka',perp:'Kolmice',circle:'Kružnice',arc:'Oblouk',angle:'Úhel',measure:'Měření'};
 $('objectShelf').hidden=!entries.length;if(!entries.length)setObjectShelfExpanded(false);
 list.replaceChildren();
 let focusTarget=null;
 for(const entry of entries){
  const b=document.createElement('button'),active=isSelected(entry.id);
  b.type='button';b.dataset.elementId=entry.id;b.className='object-chip'+(active?' active':'')+(entry.hidden?' is-hidden':'');
  b.setAttribute('aria-pressed',active);b.setAttribute('title',entry.hidden?'Skrytý prvek. Vyber ho a použij Zobrazit prvek.':'Vybrat prvek');
  b.textContent=entry.type==='polygon'?shapeTitle(entry)+' '+entry.vertices.slice(0,8).map(id=>pBy(id)?.label||'').join('')+(entry.vertices.length>8?'…':''):entry.label||(entry.type==='segment'?'Úsečka '+(pBy(entry.a)?.label||'')+(pBy(entry.b)?.label||''):names[entry.type])||'Bod';
  if(isSketch(entry)){b.setAttribute('title',(entry.hidden?'Skrytý prvek náčrtku':'Prvek náčrtku'));}
  if(entry.hidden||isSketch(entry))b.setAttribute('aria-label',b.textContent+(isSketch(entry)?' (náčrtek)':'')+(entry.hidden?' (skrytý prvek)':''));
  b.style.borderLeftColor=entry.color||entry.style?.color||'#000000';
  b.addEventListener('click',e=>{finishEdit();if(tool!=='select')setTool('select');if(e.ctrlKey||e.metaKey)toggleSelection(entry.id);else applySelection([entry.id]);});
  if(entry.id===focused)focusTarget=b;
  list.appendChild(b);
 }
 if(objectShelfExpanded)list.scrollTop=listTop;else list.scrollLeft=offset;
 positionObjectShelf();updateObjectScroll();
 focusTarget?.focus({preventScroll:true});
 refreshAdvancedUI();
 pointToggle.disabled=!!replaySource||group.length>0&&!targets.length;nameToggle.disabled=!!replaySource||group.length>0&&!namesToShow.length;
 for(const key of ['showGrid','snapGrid','snapPoints','snapParts','snapObjects','snapArcFractions','showInstruments','autoNames'])$(key).checked=key==='snapGrid'?gridSnapEnabled():state.settings[key];$('gridStep').value=state.settings.gridStep;
}
let objectShelfExpanded=false,objectShelfOffset=0;
function positionObjectShelf(){
 if(!objectShelfExpanded)return;
 const list=$('objectList'),bounds=$('objectShelf').getBoundingClientRect();
 const panelWidth=Math.max(0,Math.min(innerWidth-16,Math.max(300,bounds.width)));
 const bottom=Math.max(8,innerHeight-bounds.top+5);
 list.style.setProperty('--shelf-width',panelWidth+'px');
 list.style.setProperty('--shelf-left',Math.max(8,Math.min(innerWidth-panelWidth-8,bounds.right-panelWidth))+'px');
 list.style.setProperty('--shelf-bottom',bottom+'px');
 list.style.setProperty('--shelf-max-height',Math.max(50,Math.min(innerHeight*.6,bounds.top-13))+'px');
}
function setObjectShelfExpanded(open){
 const list=$('objectList'),shelf=$('objectShelf'),button=$('objectsExpand');
 if(open===objectShelfExpanded)return;
 if(open)objectShelfOffset=list.scrollLeft;
 objectShelfExpanded=open;
 shelf.classList.toggle('is-expanded',open);
 button.setAttribute('aria-expanded',String(open));
 button.textContent=open?'⌄':'⌃';
 button.title=open?'Sbalit seznam prvků':'Rozbalit všechny prvky';
 button.setAttribute('aria-label',button.title);
 if(open){positionObjectShelf();list.scrollTop=0;}else list.scrollLeft=objectShelfOffset;
 updateObjectScroll();
}
$('objectsExpand').addEventListener('click',()=>setObjectShelfExpanded(!objectShelfExpanded));
document.addEventListener('pointerdown',e=>{if(objectShelfExpanded&&!$('objectShelf').contains(e.target))setObjectShelfExpanded(false);},true);
$('toggleSelectedVisibility').addEventListener('click',()=>{
 const ids=selectedIds();if(replaySource||!ids.length)return;
 setElementVisibility(ids.every(id=>(oBy(id)||pBy(id))?.hidden));
});
function updateObjectScroll(){
 const list=$('objectList'),start=$('objectsPrevious'),end=$('objectsNext');
 const overflow=!objectShelfExpanded&&list.scrollWidth>list.clientWidth+2;
 start.disabled=!overflow||list.scrollLeft<2;
 end.disabled=!overflow||list.scrollLeft+list.clientWidth>=list.scrollWidth-2;
}
$('elementVisible').addEventListener('change',()=>setElementVisibility($('elementVisible').checked));
$('objectList').addEventListener('scroll',updateObjectScroll,{passive:true});
$('objectList').addEventListener('wheel',e=>{
 const list=$('objectList');if(objectShelfExpanded||list.scrollWidth<=list.clientWidth||Math.abs(e.deltaX)>=Math.abs(e.deltaY))return;
 e.preventDefault();list.scrollLeft+=e.deltaY*(e.deltaMode===1?18:e.deltaMode===2?list.clientWidth:1);
},{passive:false});
for(const [id,direction] of [['objectsPrevious',-1],['objectsNext',1]])$(id).addEventListener('click',()=>{const list=$('objectList');list.scrollBy({left:direction*Math.max(90,list.clientWidth*.7),behavior:'smooth'});});
window.addEventListener('resize',()=>{positionObjectShelf();updateObjectScroll();});
window.addEventListener('scroll',positionObjectShelf,{passive:true});
function editProperty(key,value){const ids=selectedIds();transact(()=>{if(ids.length){for(const id of ids){const obj=oBy(id)||pBy(id);if(!obj)continue;if(pBy(id)&&['color','width','dash'].includes(key))obj.style[key]=value;else obj[key]=key==='label'?uniqueLabel(value, obj.type?state.objects:state.points,obj.id):value;if(key==='label')obj.customLabel=true;}}else state.defaults[key]=value;});}
$('resetMeasureLabels').addEventListener('click',()=>{const obj=oBy(selected);if(obj)transact(()=>{delete obj.measureLabels;});});
$('defaultPointLabels').addEventListener('change',()=>transact(()=>{applyGlobalLabels('points',$('defaultPointLabels').checked);}));
$('pointLabelOverride').addEventListener('change',()=>setPointLabels(fromChoice($('pointLabelOverride').value)));
$('curveLabelOverride').addEventListener('change',()=>setCurveLabels(fromChoice($('curveLabelOverride').value)));
$('defaultCurveLabels').addEventListener('change',()=>transact(()=>{applyGlobalLabels('names',$('defaultCurveLabels').checked);}));
function positionColorPalette(){
 const panel=$('colorPalette');if(panel.hidden)return;
 const b=$('colorButton').getBoundingClientRect();
 const left=Math.max(8,Math.min(innerWidth-panel.offsetWidth-8,b.left));
 const top=b.top-panel.offsetHeight-7;
 panel.style.left=left+'px';panel.style.top=(top>=8?top:Math.min(innerHeight-panel.offsetHeight-8,b.bottom+7))+'px';
}
function setColorPalette(open,focus=false){
 const panel=$('colorPalette'),button=$('colorButton');
 panel.hidden=!open;button.setAttribute('aria-expanded',String(open));
 if(open){positionColorPalette();if(focus)(panel.querySelector('[aria-pressed=true]')||panel.querySelector('[data-color]'))?.focus();}
 else if(focus)button.focus({preventScroll:true});
}
$('colorButton').addEventListener('click',()=>setColorPalette($('colorPalette').hidden,true));
for(const b of $('colorPalette').querySelectorAll('[data-color]'))b.addEventListener('click',()=>{editProperty('color',b.dataset.color);setColorPalette(false,true);});
document.addEventListener('pointerdown',e=>{if(!$('colorPalette').hidden&&!e.target.closest('#colorPalette,#colorButton'))setColorPalette(false);});
window.addEventListener('resize',positionColorPalette);
document.addEventListener('scroll',positionColorPalette,{capture:true,passive:true});
$('color').addEventListener('change',()=>editProperty('color',$('color').value));$('dash').addEventListener('change',()=>editProperty('dash',$('dash').value));function changeWidth(commit){const n=Number($('width').value),obj=selection(),current=(pBy(selected)?obj.style:obj||state.defaults).width;if(n>=.5&&n<=12){if(n!==current||multiSelection.size)editProperty('width',n);}else if(commit)refreshUI();}$('width').addEventListener('input',()=>changeWidth(false));$('width').addEventListener('change',()=>changeWidth(true));$('label').addEventListener('change',()=>editProperty('label',$('label').value.trim().slice(0,80)));$('labelVisible').addEventListener('change',()=>setCurveLabels($('labelVisible').checked));$('pointLabelsVisible').addEventListener('change',()=>setPointLabels($('pointLabelsVisible').checked));$('fill').addEventListener('change',()=>editProperty('fill',$('fill').checked));
function deleteSelection(){if(replaySource)return;
 if(pictureBy(selectedPicture)){
  transact(()=>{state.pictures=state.pictures.filter(p=>p.id!==selectedPicture);selectedPicture=null;});
  status('Obrázek je smazaný. Změnu můžeš vrátit.');return;
 }
 const picked=selectedIds();if(!picked.length)return;transact(()=>{
 let ids=new Set(picked);let modified=true;while(modified){modified=false;for(const o of state.objects){const refs=[o.a,o.b,o.center,o.through,o.vertex,o.arm,o.end,...(o.refs||[]),o.base?.split(':')[0],...(o.vertices||[])].filter(Boolean);if(!ids.has(o.id)&&refs.some(r=>ids.has(r))){ids.add(o.id);modified=true;}}for(const p of state.points){const d=p.dep,refs=[p.owner,d?.from,d?.vertex,d?.arm,d?.edge?.split(':')[0],d?.a?.split(':')[0],d?.b?.split(':')[0]].filter(Boolean);if(!ids.has(p.id)&&refs.some(r=>ids.has(r))){ids.add(p.id);modified=true;}}}
 state.objects=state.objects.filter(o=>!ids.has(o.id));state.points=state.points.filter(p=>!ids.has(p.id));
 const used=pointDependencies(state);
 state.points=state.points.filter(p=>!p.helper||used.has(p.id));selected=null;multiSelection.clear();
 });status('Výběr a konstrukce, které na něm závisí, jsou smazané. Tlačítkem Zpět je obnovíš.');}
function updateTriangleOptions(){const eq=$('equilateral').checked;$('triangleAngle').disabled=eq;$('isosceles').disabled=eq;if(eq){$('triangleAngle').value='acute';$('isosceles').checked=true;}$('triangleHint').textContent=eq?'Rovnostranný trojúhelník je vždy ostroúhlý a rovnoramenný.':'Lze kombinovat typ úhlů a rovnoramennost.';}
$('equilateral').addEventListener('change',updateTriangleOptions);
for(const b of document.querySelectorAll('[data-tool]'))b.addEventListener('click',()=>setTool(b.dataset.tool,b));for(const b of document.querySelectorAll('[data-insert]'))b.addEventListener('click',()=>beginShape(b.dataset.insert));
for(const b of document.querySelectorAll('[data-triangle]'))b.addEventListener('click',()=>{const kind=b.dataset.triangle;if(kind==='equilateral'){$('equilateral').checked=!$('equilateral').checked;if(!$('equilateral').checked)$('isosceles').checked=false;}else if(kind==='isosceles'){const was=$('isosceles').checked;$('equilateral').checked=false;$('isosceles').checked=!was;}else{$('triangleAngle').value=kind;if($('equilateral').checked){$('equilateral').checked=false;$('isosceles').checked=false;}}updateTriangleOptions();beginShape('triangle');});
for(const b of document.querySelectorAll('[data-quad]'))b.addEventListener('click',()=>{if(b.dataset.quad==='trapezoid')beginShape('trapezoid');else{$('quadType').value=b.dataset.quad;beginShape('quad');}});
$('trapezoidType').addEventListener('change',()=>beginShape('trapezoid'));
for(const id of ['exactSizes','vertexCount','shapeScale'])$(id).addEventListener('input',()=>{if(tool==='shape'){updateDimensionFields();prepareShape();}saveLocal();});
$('vertexCount').addEventListener('change',()=>{if(!replaySource&&(tool!=='shape'||family!=='regular'))beginShape('regular');});
$('randomShape').addEventListener('click',prepareShape);
$('newColor').addEventListener('input',()=>{state.defaults.color=$('newColor').value;if(replaySource)replaySource.defaults.color=state.defaults.color;saveLocal();refreshUI();render();});
$('placementRotation').addEventListener('input',()=>rotatePlacement(Number($('placementRotation').value)));
$('placeRotateLeft').addEventListener('click',()=>rotatePlacement((placing?.rotation||0)*180/Math.PI-15));$('placeRotateRight').addEventListener('click',()=>rotatePlacement((placing?.rotation||0)*180/Math.PI+15));
$('rotateLeft').addEventListener('click',()=>rotateSelected(-Math.PI/12));$('rotateRight').addEventListener('click',()=>rotateSelected(Math.PI/12));
function rememberCompassRadius(r){
 $('compassRadius').value=String(r);
}
function setCompassMode(mode){
 if(replaySource)return;cancel(false);
 $('compassRadius').value='';
 transact(()=>{state.settings.compassMode=mode;});updatePendingStatus();
}
$('compassFree').addEventListener('click',()=>setCompassMode('free'));
$('compassFixed').addEventListener('click',()=>setCompassMode('fixed'));
function confirmCompassInput(){
 if(!compassMeasuresOnCanvas()&&!compassRadius()){
  status('Zadej poloměr od 0,1 do 1000 cm, nebo nech pole prázdné.');return false;
 }
 cancel(false);updatePendingStatus();render();return true;
}
$('compassRadius').addEventListener('input',confirmCompassInput);

for(const key of ['showGrid','snapGrid','snapPoints','snapParts','snapObjects','snapArcFractions','showInstruments','autoNames'])$(key).addEventListener('change',()=>{transact(()=>{state.settings[key==='snapGrid'&&onMobile()?'mobileSnapGrid':key]=$(key).checked;});});
$('gridStep').addEventListener('change',()=>{const step=Number($('gridStep').value);if(step>=.1&&step<=10){transact(()=>{state.settings.gridStep=step;});}else refreshUI();});
$('undo').addEventListener('click',undo);$('redo').addEventListener('click',redo);$('cancel').addEventListener('click',()=>cancel());$('delete').addEventListener('click',deleteSelection);
function clearDrawing(){
 // In playback, restore the editable drawing before taking the undo snapshot.
 leaveReplay();setTool('select');
 transact(()=>{
  state.points=[];state.objects=[];state.notes=[];state.pictures=[];selectedPicture=null;state.nextId=1;
  state.construction={base:{points:[],objects:[]},steps:[]};
  replayCursor=0;recordedScene=A.scene(state);selected=null;
 });
 status('Nákres i postup konstrukce jsou vymazané.');
}
function download(blob,name){const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function saveToComputer(){
 finishEdit();
 download(new Blob([JSON.stringify({format:'bernio-geometry',version:1,state:replaySource||state,view},null,2)],{type:'application/json'}),'geometry.json');
}
$('save').addEventListener('click',saveToComputer);
const noteColorFields={noteColor:'Barva písma',noteFill:'Podbarvení',noteBorderColor:'Okraj'};
const notePreviewColor=()=>noteTyping?.color||N.formatAt(noteEdit.runs,$('noteText').selectionStart,$('noteText').selectionEnd).color;
function noteTextStyle(){
 const t=$('noteText');
 return t.selectionStart===t.selectionEnd&&noteTyping?noteTyping:N.formatAt(noteEdit.runs,t.selectionStart,t.selectionEnd);
}
function refreshNoteControls(){
 if(!noteEdit)return;
 const s=noteTextStyle();
 for(const [id,pressed] of [['noteBold',s.bold],['noteSup',s.script==='sup'],['noteSub',s.script==='sub']])$(id).setAttribute('aria-pressed',String(pressed));
 const size=$('noteSize');
 size.querySelector('[data-current]')?.remove();
 if(![...size.options].some(o=>Number(o.value)===s.size)){const opt=new Option(s.size,s.size);opt.dataset.current='';size.append(opt);}
 size.value=String(s.size);
 for(const [id,color] of [['noteColor',s.color],['noteFill',noteEdit.background],['noteBorderColor',noteEdit.borderWidth?noteEdit.borderColor:null]])
  $(id).style.setProperty('--note-color',color||'transparent');
}
function previewNote(){
 if(!noteEdit)return;
 const preview=$('notePreview');
 Object.assign(preview.style,{width:noteEdit.width+'px',minHeight:noteEdit.height+'px',
  border:noteEdit.borderWidth+'px solid '+noteEdit.borderColor,background:noteEdit.background||'transparent'});
 preview.replaceChildren();
 for(const r of noteEdit.runs){
  const node=document.createElement(r.script||'span');node.textContent=r.text;
  node.style.color=r.color;node.style.fontSize=(r.script?r.size*.72:r.size)+'px';node.style.fontWeight=r.bold?'700':'400';
  preview.appendChild(node);
 }
 refreshNoteControls();
}
function openNote(n){
 if(!n.id&&(state.notes||[]).length>=N.maxNotes){status('Na výkres se vejde nejvýš '+N.maxNotes+' textových polí.');return;}
 const old=!!n.id,box=N.box(n);
 if(old){selectedNote=n.id;selected=null;multiSelection.clear();refreshUI();render();}
 else box.width=Math.min(box.width,Math.max(90,size.w-28));
 noteEdit={...n,...box,runs:clone(n.runs||[])};noteTyping=null;noteInput=null;toggleNotePalette(null);
 const t=$('noteText');t.value=noteEdit.runs.map(r=>r.text).join('');
 $('noteDialogTitle').textContent=old?'Upravit text':'Vložit text na výkres';
 $('noteSave').textContent=old?'Uložit':'Vložit';$('noteDelete').hidden=!old;
 $('noteBorderWidth').value=box.borderWidth;
 $('noteDialog').showModal();t.focus();t.setSelectionRange(t.value.length,t.value.length);previewNote();
}
function formatNote(change,focus=true){
 if(!noteEdit)return;
 const t=$('noteText'),a=t.selectionStart,b=t.selectionEnd;
 if(a===b){
  const base=noteTextStyle();
  noteTyping=N.style({...base,...(typeof change==='function'?change([base]):change)});
 }else{
  noteTyping=null;noteEdit.runs=N.format(noteEdit.runs,a,b,change);
 }
 if(focus){t.focus({preventScroll:true});if(t.selectionStart!==a||t.selectionEnd!==b)t.setSelectionRange(a,b);}
 previewNote();
}
for(const [id,change] of [
 ['noteBold',a=>({bold:!a.every(x=>x.bold)})],
 ['noteSup',a=>({script:a.every(x=>x.script==='sup')?'':'sup'})],
 ['noteSub',a=>({script:a.every(x=>x.script==='sub')?'':'sub'})],
 ['noteSmaller',a=>({size:Math.max(10,a[0].size-2)})],
 ['noteLarger',a=>({size:Math.min(52,a[0].size+2)})]
]){
 $(id).addEventListener('pointerdown',e=>e.preventDefault());
 $(id).addEventListener('click',()=>formatNote(change));
}
const noteText=$('noteText');
noteText.addEventListener('beforeinput',e=>{
 if(!noteEdit)return;
 noteInput=e.inputType.startsWith('history')?null:{start:noteText.selectionStart,end:noteText.selectionEnd,type:e.inputType,style:noteTyping||noteTextStyle()};
});
noteText.addEventListener('input',()=>{
 if(!noteEdit)return;
 noteEdit.runs=N.updateText(noteEdit.runs,noteText.value,noteInput);noteInput=null;
 previewNote();
});
function resetNoteTyping(){if(noteEdit){noteTyping=null;refreshNoteControls();}}
noteText.addEventListener('pointerup',resetNoteTyping);
noteText.addEventListener('keyup',e=>{
 if(e.key.startsWith('Arrow')||['Home','End','PageUp','PageDown'].includes(e.key)||((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='a'))resetNoteTyping();
});
$('noteSize').addEventListener('change',()=>formatNote({size:Number($('noteSize').value)}));
function toggleNotePalette(id){
 notePaletteTarget=id;$('notePalette').hidden=!id;
 for(const key of Object.keys(noteColorFields))$(key).setAttribute('aria-expanded',String(key===id));
 if(!id)return;
 $('notePalette').setAttribute('aria-label',noteColorFields[id]);
 const color=id==='noteColor'?notePreviewColor():id==='noteFill'?noteEdit.background:noteEdit.borderColor;
 $('noteCustomColor').value=color||(id==='noteFill'?'#fff5d6':'#637592');
 for(const b of $('noteSwatches').children)b.setAttribute('aria-pressed',String(b.dataset.color===color));
 $('noteClearColor').hidden=id==='noteColor';
 $('noteClearColor').textContent=id==='noteFill'?'Bez podbarvení':'Bez okraje';
}
function setNoteColor(color){
 if(!noteEdit||!notePaletteTarget)return;
 if(notePaletteTarget==='noteColor')formatNote({color});
 if(notePaletteTarget==='noteFill')noteEdit.background=color;
 if(notePaletteTarget==='noteBorderColor'){
  if(color){noteEdit.borderColor=color;noteEdit.borderWidth=noteEdit.borderWidth||1;}
  else noteEdit.borderWidth=0;
  $('noteBorderWidth').value=noteEdit.borderWidth;
 }
 toggleNotePalette(null);previewNote();
}
for(const source of document.querySelectorAll('.color-swatches [data-color]')){
 const b=source.cloneNode(true);b.addEventListener('pointerdown',e=>e.preventDefault());b.addEventListener('click',()=>setNoteColor(b.dataset.color));$('noteSwatches').append(b);
}
for(const id of Object.keys(noteColorFields)){
 $(id).addEventListener('pointerdown',e=>e.preventDefault());
 $(id).addEventListener('click',()=>toggleNotePalette(notePaletteTarget===id?null:id));
}
$('noteCustomColor').addEventListener('change',e=>setNoteColor(e.target.value));
$('noteClearColor').addEventListener('click',()=>setNoteColor(null));
$('noteBorderWidth').addEventListener('input',e=>{if(noteEdit){noteEdit.borderWidth=N.box({borderWidth:e.target.value}).borderWidth;previewNote();}});
$('noteCancel').addEventListener('click',()=>$('noteDialog').close());
$('noteDialog').addEventListener('close',()=>{noteEdit=null;noteTyping=null;noteInput=null;toggleNotePalette(null);});
$('noteSave').addEventListener('click',()=>{
 if(!noteEdit||replaySource)return;
 if(!noteEdit.runs.map(r=>r.text).join('').trim()){status('Napiš text zadání.');noteText.focus();return;}
 const draft={...noteEdit};
 transact(()=>{
  state.notes??=[];
  if(draft.id)Object.assign(noteBy(draft.id),draft);
  else{let i=1;while(noteBy('n'+i))i++;draft.id='n'+i;state.notes.push(draft);}
  selectedNote=draft.id;selected=null;multiSelection.clear();
 });
 $('noteDialog').close();status('Text je na výkrese. Tažením okraje změníš velikost, kliknutím upravíš text.');
});
$('noteDelete').addEventListener('click',()=>{
 const id=noteEdit?.id;if(!id||replaySource)return;
 transact(()=>{selectedNote=null;state.notes=state.notes.filter(n=>n.id!==id);});
 $('noteDialog').close();status('Text byl odstraněn. Změnu můžeš vrátit.');
});
function worksheetNote(text,x,y,width){
 const at=fromScreen({x,y});let id=1;while(noteBy('n'+id))id++;
 const runs=String(text).split(/(<(?:i|sub|sup)>[^<>]+<\/(?:i|sub|sup)>)/gi).filter(Boolean).map(part=>{
  const m=part.match(/^<(i|sub|sup)>([^<>]+)<\/\1>$/i);
  return {text:m?m[2]:part,bold:false,size:16,color:'#000000',italic:m?.[1]==='i',script:['sub','sup'].includes(m?.[1])?m[1]:''};
 });
 const note={...N.box({width,height:24}),id:'n'+id,...at,left:false,runs};
 state.notes.push(note);return noteFrame(note).h;
}
function addExerciseSketch(sketch,bounds,sideCount=0){
 if(!sketch||!Array.isArray(sketch.points)||!sketch.points.length||sketch.points.length>40||
    !sketch.points.every(p=>Array.isArray(p)&&typeof p[0]==='string'&&Number.isFinite(p[1])&&Number.isFinite(p[2])&&Math.abs(p[1])<=1&&Math.abs(p[2])<=1&&typeof p[3]==='string'))throw Error('Chybí geometrie náčrtku.');
 const R=window.GeometryExerciseReplay,normal='#233652',given='#bd293b';
 const logical=new Map(sketch.points.map(([k,x,y])=>[k,{x,y}]));
 const all=[...logical.values()];
 for(const [a,b] of sketch.circles||[]){
  const A=logical.get(a),B=logical.get(b),r=G.dist(A,B);
  all.push({x:A.x-r,y:A.y-r},{x:A.x+r,y:A.y+r});
 }
 for(const [a,b,sweep] of sketch.arcs||[]){
  const A=logical.get(a),B=logical.get(b),r=G.dist(A,B),start=Math.atan2(B.y-A.y,B.x-A.x);
  for(const theta of [0,Math.PI/2,Math.PI,3*Math.PI/2,start+sweep]){
   if(G.onArc(G.radial(A,r,theta),{type:'arc',c:A,start,sweep}))all.push(G.radial(A,r,theta));
  }
 }
 const lo={x:Math.min(...all.map(p=>p.x)),y:Math.min(...all.map(p=>p.y))};
 const hi={x:Math.max(...all.map(p=>p.x)),y:Math.max(...all.map(p=>p.y))};
 const sx=bounds.right-bounds.x,sy=bounds.bottom-bounds.y;
 const prop=Math.max(24,Math.min(260,(sx-Math.min(88,sx*.4))/Math.max(.4,hi.x-lo.x),(sy-Math.min(70,sy*.39))/Math.max(.4,hi.y-lo.y)));
 const xy=(x,y)=>({x:bounds.x+sx/2+(x-(hi.x+lo.x)/2)*prop,y:bounds.y+sy/2+(y-(hi.y+lo.y)/2)*prop});
 const pts=new Map(sketch.points.map(([k,x,y])=>[k,xy(x,y)]));
 const ids=new Map(),segments=[],labels=[];
 const exerciseSketchBounds={a:fromScreen({x:bounds.x,y:bounds.y}),b:fromScreen({x:bounds.right,y:bounds.bottom})};
 const specs=(color,width)=>({sketch:true,exerciseSketch:true,color,width,dash:'solid',labelOverride:false,fill:false});
 const addLabel=(pos,where,label,apply)=>{
  const w=Math.ceil(measureNote(label.replace(/_([a-z0-9])|_\{|\}/gi,'$1'),14,false,true))+12;
  labels.push({x:where.x,y:where.y,w,h:20,apply:z=>apply(G.sub(z,pos))});
 };
 const mid={x:bounds.x+sx/2,y:bounds.y+sy/2};
 const fmt=n=>Number(n).toLocaleString('cs-CZ',{maximumFractionDigits:2});
 for(const [k,,,raw,isGiven=false] of sketch.points){
  const median=sideCount===3&&/^S_([abc])$/.exec(raw);
  const label=median?G.midpointLabel(...[...'ABC'].filter(l=>l.toLowerCase()!==median[1])):raw;
  const pos=pts.get(k),id=addPoint(fromScreen(pos),{sketch:true,exerciseSketch:true,helper:!label,label,labelVisible:!!label,labelOverride:!!label,style:{...state.defaults,color:isGiven?given:normal,width:1.55}});
  ids.set(k,id);
  if(label){
   let u=G.sub(pos,mid);if(G.len(u)<.01)u={x:0,y:1};u=G.mul(u,1/G.len(u));
   addLabel(pos,G.add(pos,G.mul(u,16)),label,o=>{pBy(id).labelOffset=o;});
  }
 }
 const outline=sketch.outlineKeys||Array.from({length:sideCount},(_,i)=>sketch.points.find(p=>p[3]===String.fromCharCode(65+i))?.[0]);
 const outlineIds=outline.map(k=>ids.get(k));
 for(const [a,b,k,h,name='',len=null,dash='solid',oriented=false,kind='segment'] of sketch.edges||[])if(ids.has(a)&&ids.has(b)&&a!==b&&G.dist(pts.get(a),pts.get(b))>.01){
  const A=pts.get(a),B=pts.get(b),m=G.mul(G.add(A,B),.5),ab=G.sub(B,A);
  const fullLine=kind==='line',ends=fullLine?R.sketchLineEnds(A,B,bounds):[A,B];
  if(ends)segments.push(ends);
  let u=G.mul({x:-ab.y,y:ab.x},1/G.len(ab));if(G.dot(u,G.sub(m,mid))<0)u=G.mul(u,-1);
  const label=Number.isFinite(len)?(name?name+' = ':'')+fmt(len)+' cm':name;
  const sideOutline=!fullLine&&outlineIds.every(Boolean)&&outline.some((x,i)=>{
   const y=outline[(i+1)%outline.length];return x===a&&y===b||x===b&&y===a;
  })?outlineIds:undefined;
  const item=addObject({type:fullLine?'line':'segment',...(fullLine?{exerciseSketchBounds}:{}),a:ids.get(a),b:ids.get(b),...specs(k?given:normal,k?2.45:h?1.15:1.5),dash,label:Number.isFinite(len)?name:label,...(Number.isFinite(len)?{exerciseSketchValue:label}:{}),labelOverride:!!label,sideOutline,...(oriented?{orientedSegment:true}:{})});
  if(label){
   const distance=13+Math.abs(u.x)*Math.min(38,measureNote(label,14,false)/2);
   addLabel(m,G.add(m,G.mul(u,distance)),label,o=>{item.labelOffset=o;});
  }
 }
 for(const [a,b,isGiven=true,label=''] of sketch.circles||[])if(ids.has(a)&&ids.has(b)&&G.dist(pts.get(a),pts.get(b))>.01){
  const center=pts.get(a),radius=G.dist(center,pts.get(b));
  const item=addObject({type:'circle',center:ids.get(a),through:ids.get(b),...specs(isGiven?given:normal,2.1),label,labelOverride:!!label});
  segments.push(...R.curveSegments(center,radius,0,G.TAU));
  if(label){
   // Default circle label anchor in drawLabel is the point at -45°.
   const pos=G.radial(center,radius,-Math.PI/4);
   addLabel(pos,G.radial(center,radius+16,-Math.PI/4),label,o=>{item.labelOffset=o;});
  }
 }
 for(const [a,b,sweep,isGiven=false,label=''] of sketch.arcs||[])if(ids.has(a)&&ids.has(b)){
  const center=pts.get(a),radius=G.dist(center,pts.get(b)),start=Math.atan2(pts.get(b).y-center.y,pts.get(b).x-center.x);
  if(radius<.01)continue;
  const item=addObject({type:'arc',center:ids.get(a),through:ids.get(b),start,sweep,...specs(isGiven?given:normal,2.1),label,labelOverride:!!label});
  segments.push(...R.curveSegments(center,radius,start,sweep));
  if(label){
   const theta=start+sweep/2,pos=G.radial(center,radius,theta);
   addLabel(pos,G.radial(center,radius+16,theta),label,o=>{item.labelOffset=o;});
  }
 }
 for(const [a,b,c,deg,isGiven=true] of sketch.angles||[])if([a,b,c].every(x=>ids.has(x))){
  const p=pts.get(b),u=G.sub(pts.get(a),p),v=G.sub(pts.get(c),p);
  if(G.len(u)<.01||G.len(v)<.01)continue;
  const start=Math.atan2(u.y,u.x),sweep=Math.atan2(G.cross(u,v),G.dot(u,v)),r=Math.min(24,G.len(u)*.37,G.len(v)*.37);
  const through=addPoint(fromScreen(G.radial(p,r,start)),{sketch:true,helper:true,labelVisible:false});
  const label=Number.isFinite(deg)?fmt(deg)+'°':'';
  const item=addObject({type:'arc',center:ids.get(b),through,start,sweep,exerciseRightMark:Math.abs(Math.abs(sweep)-Math.PI/2)<.01,...specs(isGiven?given:normal,2.1),label:'',exerciseSketchValue:label,labelOverride:!!label});
  segments.push(...R.curveSegments(p,r,start,sweep));
  if(label){
   const where=start+sweep/2,pos=G.radial(p,r,where);
   addLabel(pos,G.radial(p,r+17,where),label,o=>{item.labelOffset=o;});
  }
 }
 for(const [i,z] of R.placeLabels(labels,segments,bounds).entries())labels[i].apply({x:z.x,y:z.y});
}
const Given=window.GeometryExerciseGivens;
let givenGuide=null;
function positionGivenToggle(){
 const x=(replaySource||state).exerciseAssignment,node=$('exerciseGivenToggle'),note=noteBy('n1');
 const enabled=!!(x?.givensAvailable&&note&&(x.mode==='practice'||givenGuide&&replaySource)&&!location.hash.startsWith('#g2='));
 node.hidden=!enabled||onMobile()&&mobilePage!=='canvas';
 $('mobileGivenToggle').hidden=!enabled;
 for(const id of ['exerciseGiven','mobileGiven'])$(id).checked=!!x?.showGivens;
 if(node.hidden)return;
 const box=noteFrame(note),w=245;
 node.style.left=Math.max(8,Math.min(size.w-w-8,onMobile()?12:box.x))+'px';
 node.style.top=Math.max(8,Math.min(size.h-42,onMobile()&&x.mode==='guide'?8:box.y+box.h+3))+'px';
}
function changeGivenUrl(checked){
 const u=new URL(location.href);if(u.searchParams.has('reseni')||u.searchParams.has('cviceni')){
  u.searchParams.set('zadane',checked?'1':'0');history.replaceState(null,'',u.href);
 }
}
function toggleExerciseGivens(checked){
 const assignment=(replaySource||state).exerciseAssignment;
 if(!assignment?.givensAvailable)return;
 stopReplayDemo();
 if(replaySource&&givenGuide){
  const next=checked?givenGuide.short:givenGuide.full;
  Object.assign(replaySource,A.scene(next.scene),{construction:clone(next.construction),nextId:next.nextId});
  replaySource.exerciseAssignment.showGivens=checked;
  // A fresh start either contains the supplied geometry or animates its creation.
  replayCursor=0;showReplay(0,{skipDemo:true});changeGivenUrl(checked);
 }else if(!replaySource&&assignment.mode==='practice'){
  const source=assignment.givenScene;if(!source||!validData({version:1,nextId:1,...source}))return;
  finishEdit();abortDrag();cancel(false);
  const old=historySnapshot();recordConstruction();
  const ids=new Set([...source.points,...source.objects].map(q=>q.id));
  const references=q=>[...objectPointIds(q),q.base,q.dep?.a,q.dep?.b,q.dep?.edge,q.dep?.from,q.dep?.vertex,q.dep?.arm].filter(Boolean).map(id=>id.split(':')[0]);
  const needed=[...state.points,...state.objects].some(q=>!ids.has(q.id)&&references(q).some(id=>ids.has(id)));

  // The added givens are base geometry, not numbered student steps.
  // Leave the student's own objects and dependencies untouched on both toggles.
  for(const [key,field] of [['points','p'],['objects','o']]){
   const items=source[key].map(q=>({...clone(q),...(!checked||q.hidden?{hidden:true}:{hidden:false}),exerciseGiven:true}));
   state[key]=state[key].filter(q=>!ids.has(q.id));
   state.construction.base[key]=state.construction.base[key].filter(q=>!ids.has(q.id));
   if(checked||needed){
    state[key].push(...items);state.construction.base[key].push(...clone(items));
   }
   for(const step of state.construction.steps){step.patch[field]=step.patch[field].filter(q=>!ids.has(q.id));step.patch.r=step.patch.r.filter(id=>!ids.has(id));}
  }
  state.construction.steps=state.construction.steps.filter(s=>s.patch.p.length||s.patch.o.length||s.patch.r.length);
  assignment.showGivens=checked;state.constructionPolicyVersion=12;recordedScene=A.scene(state);
  addHistory(old);invalidate();saveLocal();refreshUI();render();changeGivenUrl(checked);exerciseEvent();
 }
 positionGivenToggle();
}
function checkModel(scene){
 const points=new Map(scene.points.map(p=>[p.id,p])),objects=new Map(scene.objects.map(o=>[o.id,o]));
 const lookup={point:id=>points.get(id),object:id=>objects.get(id)};
 return window.GeometryExerciseCheck.model(scene,id=>point(id,new Set(),lookup),id=>curve(id,new Set(),lookup));
}
function installPracticeCheck(p,frames){
 const x=state.exerciseAssignment;
 if(!x||x.mode!=='practice'||x.id!==p.id||(x.variantSeed||0)!==(p.variantSeed||0))return;
 const built=buildExercise(p,frames,{points:[],objects:[]},1);
 const starter=Given.available(p)?Given.split(p,built).starter:{points:[],objects:[]};
 practiceCheck={id:p.id,seed:p.variantSeed||0,p,scene:built.scene,ref:checkModel(built.scene),given:checkModel(starter)};
 lastCheckGeometry='';checkAnswer='';
 $('exerciseCheck').hidden=false;$('exerciseCheckStatus').textContent='';
 schedulePracticeCheck();
}
function activePracticeCheck(){
 const x=state.exerciseAssignment;
 return !replaySource&&x?.mode==='practice'&&practiceCheck?.id===x.id&&practiceCheck.seed===(x.variantSeed||0);
}
function showCheck(result,manual){
 const out=$('exerciseCheckStatus');
 out.hidden=!result.complete&&!manual;out.textContent=result.complete||manual?result.message:'';
 out.classList.toggle('success',!!result.complete);out.classList.toggle('unsure',!result.complete);

}
function runPracticeCheck(manual=false){
 if(!activePracticeCheck())return;
 const x=state.exerciseAssignment,geometry=JSON.stringify([state.points,state.objects,x.showGivens,checkAnswer]);
 if(!manual&&lastCheckGeometry===geometry)return;
 lastCheckGeometry=geometry;
 try{
  const c=practiceCheck;
  const result=window.GeometryExerciseCheck.check(c.p,c.ref,c.given,checkModel(state),c.scene,{locked:!!x.showGivens,answer:checkAnswer});
  showCheck(result,manual);
 }catch(e){if(manual)showCheck({complete:false,message:'Výsledek se nepodařilo spolehlivě ověřit.'},true);}
}
function schedulePracticeCheck(){
 const b=$('exerciseCheck'),out=$('exerciseCheckStatus');
 if(!b||!out)return;
 b.hidden=!activePracticeCheck();
 if(b.hidden){clearTimeout(checkTimer);out.hidden=true;return;}
 const x=state.exerciseAssignment,geometry=JSON.stringify([state.points,state.objects,x.showGivens,checkAnswer]);
 if(geometry===lastCheckGeometry)return;
 out.hidden=true;clearTimeout(checkTimer);checkTimer=setTimeout(()=>runPracticeCheck(),350);
}
$('exerciseCheck').addEventListener('click',()=>{
 if(!activePracticeCheck())return;
 const id=practiceCheck.id,dialog=$('exerciseAnswerDialog'),input=$('exerciseAnswerInput'),label=$('exerciseAnswerLabel'),choices=$('exerciseAnswerChoices');
 const fixed=/^(?:cen|rot)-fixed-point$|^(?:axis|cen|pos)-fixed-lines?$|^axis-fixed-point$|^hom-fixed-point$/.test(id);
 if(id==='circ-common-nested'||id==='hom-find-coefficient'||fixed){
  input.hidden=id!=='hom-find-coefficient';choices.hidden=!input.hidden;
  label.textContent=id==='hom-find-coefficient'?'Koeficient stejnolehlosti (číslo nebo zlomek):':fixed?'Splývá obraz se vzorem?':'Mají kružnice společnou tečnu?';
  choices.replaceChildren(new Option('Vyber odpověď',''),new Option(fixed?'Ano, obraz splývá se vzorem.':'Ne, nemají společnou tečnu.',fixed?'same':'none'),new Option(fixed?'Ne, obraz je jiný.':'Ano, mají společnou tečnu.','other'));
  if(input.hidden)choices.value=checkAnswer||'';else input.value=checkAnswer||'';
  dialog.showModal();return;
 }
 runPracticeCheck(true);
});
$('exerciseAnswerConfirm').addEventListener('click',()=>{
 const input=$('exerciseAnswerInput');checkAnswer=input.hidden?$('exerciseAnswerChoices').value:input.value.trim().replace('−','-');
 $('exerciseAnswerDialog').close();runPracticeCheck(true);
});
function fullGivenGuide(p,baked){
 if(!Given.baseIds.has(p.id))return baked;
 const base=A.scene(baked.construction.base),given={p:base.points.filter(q=>!isSketch(q)),o:base.objects.filter(q=>!isSketch(q)),r:[]};
 if(!given.p.length&&!given.o.length)return baked;
 base.points=base.points.filter(isSketch);base.objects=base.objects.filter(isSketch);
 return {...baked,construction:{base,steps:[{text:p.id==='circ-find-center'?'k':'A, B, C',patch:given},...baked.construction.steps]}};
}
const exerciseEvent=()=>{if(typeof window.CustomEvent==='function')window.dispatchEvent(new window.CustomEvent('geometry:exercise',{detail:window.GeometryExerciseBoard.current()}));};
function guideView(frames,box){
 if(!frames)return {x:(size.w/2-(box.x+box.right)/2)/phoneScale(),y:(size.h/2-(box.y+box.bottom)/2)/phoneScale(),scale:phoneScale()};
 const pts=frames.flatMap(f=>[
  ...f.points.map(([x,y])=>({x,y})),
  ...f.edges.flatMap(([x,y,X,Y])=>[{x,y},{x:X,y:Y}]),
  ...f.circles.flatMap(([x,y,r])=>[{x:x-r,y:y-r},{x:x+r,y:y+r}])
 ]);
 const xs=pts.map(p=>p.x),ys=pts.map(p=>p.y);
 const a=Math.min(...xs),b=Math.max(...xs),c=Math.min(...ys),d=Math.max(...ys);
 const scale=Math.max(10,Math.min(88,(box.right-box.x-30)/Math.max(3,b-a),(box.bottom-box.y-32)/Math.max(3,d-c)));
 return {x:(a+b)/2+(size.w/2-(box.x+box.right)/2)/scale,y:(c+d)/2+(size.h/2-(box.y+box.bottom)/2)/scale,scale};
}
function openConstructionPlayback(){
 if(onMobile())setMobilePage('canvas');else setDrawer('tools',true,'construction');showReplay(0);
}
function exerciseWorksheet(p,frames,starterFrames=null,rawFrames=frames){
 // Measure the real canvas and the existing, open procedure drawer.
 const rect=shell.getBoundingClientRect();
 size={w:Math.max(1,rect.width),h:Math.max(1,rect.height)};
 const drawer=$('toolDrawer').getBoundingClientRect();
 const mobile=onMobile();
 const margin=12,right=size.w-14;
 const x=frames&&!mobile?Math.max(margin,drawer.right-rect.left+18):margin;
 const y=margin;
 // Choose layout before projecting world objects. The note uses the same
 // model and measured line layout as manually inserted text.
 const width=Math.min(760,right-x), noteAt={x:0,y:0};
 const height=worksheetNote((Number.isInteger(p.number)?p.number+'. ':'')+p.prompt,noteAt.x,noteAt.y,width);
 const givenSpace=Given.available(p)?32:0;
 const yCaption=y+height+3+givenSpace,top=yCaption+26;
 const sketchW=mobile?right-x:Math.min(330,Math.max(140,(right-x)*.43));
 const sketchH=Math.min(272,Math.max(98,size.h-top-14));
 const drawing={x:x+sketchW+12,y:Math.max(y+height+12,top-5),right,bottom:size.h-12};
 if(drawing.right-drawing.x<145){
  drawing.x=x;drawing.y=top+Math.min(sketchH,Math.max(125,(size.h-top)*.47))+8;
 }
 const sketchEnd=drawing.x===x?Math.min(top+sketchH,drawing.y-8):top+sketchH;
 const practiceArea={x:22,y:y+height+23+givenSpace,right,bottom:size.h-25};
 view=guideView(V.framing(starterFrames||frames,p.variantSpec),starterFrames?practiceArea:mobile?{x:16,y:20,right:size.w-16,bottom:size.h-30}:drawing);
 Object.assign(state.notes[0],fromScreen({x,y}));
 if(!frames)return;
 worksheetNote('Náčrtek',x,yCaption,110);
 const atlas=/^(tri|quad)-/.test(p.id);
 const sketch=atlas?window.GeometryExerciseReplay.bindWorksheetSketch(p,nameWorksheetMidpoints(p,window.GeometryExerciseReplay.build(p,rawFrames,{points:[],objects:[]},A.diff,1,A.angleObject,exerciseNames))):p.sketch;
 addExerciseSketch(V.sketch(sketch,p.variantSpec),{x,y:top,right:x+sketchW,bottom:sketchEnd},p.id.startsWith('tri-')?3:p.id.startsWith('quad-')?4:0);
}
const exerciseNames={
 point:entries=>sequenceLabel('ABCDEFGHIJKLMNOPQRSTUVWXYZ',entries),
 circle:entries=>indexedCurveLabel('k',entries),
 arc:entries=>indexedCurveLabel('l',entries),
 line:entries=>sequenceLabel('pqrstuvwxyz',entries),
};
function nameWorksheetMidpoints(p,baked){return window.GeometryExerciseReplay.nameWorksheetPoints(p,baked,G.midpointLabel);}

function buildExercise(p,frames,base,nextId){
 const baked=/^(bas|circ|axis|cen|pos|rot|hom)-/.test(p.id)?window.GeometryBasicExercises.build(p,base,nextId):
  p.id.startsWith("reg-")?window.GeometryRegularExercises.build(p,base,nextId):
   nativeExerciseSteps(nameWorksheetMidpoints(p,window.GeometryExerciseReplay.build(p,frames,base,A.diff,nextId,A.angleObject,exerciseNames)));
 return V.baked(window.GeometryExerciseResults.addStep(p,baked),p.variantSpec);
}
function nativeExerciseSteps(baked){
 const final=state,steps=[],source=baked.construction;
 const raw=clone(source.base),shown=clone(source.base);
 const lookup=(scene,id)=>[...scene.points,...scene.objects].find(o=>o.id===id);
 const real=o=>!isSketch(o)&&!o.helper&&!o.exerciseRightMark;
 const refs=o=>[...objectPointIds(o),o.base?.split(':')[0]].filter(Boolean);
 const isNamed=o=>!!o?.label&&!o.helper;
 const useScene=scene=>{state={...final,...scene};invalidate();};
 let lastStart=clone(shown);
 try{
  for(const [index,entry] of source.steps.entries()){
   A.apply(raw,entry.patch);
   const target=clone(raw),next=source.steps[index+1]?.patch;
   const born=o=>!lookup(shown,o.id);
   const newName=p=>isNamed(p)&&!isNamed(lookup(shown,p.id));
   target.points=target.points.filter(p=>!(real(p)&&born(p)&&!p.worksheetTransfer&&!p.worksheetRatio&&
    !target.objects.some(o=>refs(o).includes(p.id))&&
    next?.o.some(o=>o.type==='segment'&&!lookup(raw,o.id)&&refs(o).includes(p.id))));
   const natural=s=>s.replace(/_/g,'').replace(/[₀₁₂₃₄₅₆₇₈₉]/g,c=>String('₀₁₂₃₄₅₆₇₈₉'.indexOf(c)));
   const newPoints=target.points.filter(p=>real(p)&&newName(p)).sort((a,b)=>natural(a.label).localeCompare(natural(b.label),'cs',{numeric:true}));
   const objects=target.objects.filter(o=>real(o)&&born(o));
   const covered=new Set(entry.outlines.flatMap(out=>out.edges));
   const attached=new Set(objects.flatMap(objectPointIds));
   const append=(ids,label,{rename=false,marks=[]}={})=>{
    const start=clone(shown);
    const add=(id,announce=false)=>{
     const present=lookup(shown,id),o=lookup(target,id);if(!o)return;
     if(present){
      if(announce&&isNamed(o)&&!isNamed(present)){
       const index=shown.points.indexOf(present);if(index>=0)shown.points[index]=o;
      }
      return;
     }
     for(const dep of refs(o))add(dep,true);
     (target.points.includes(o)?shown.points:shown.objects).push(o);
    };
    ids.forEach(id=>add(id,rename));marks.forEach(id=>add(id));
    useScene(shown);
    const patch=A.diff(start,shown);
    if(patch.p.length||patch.o.length||patch.r.length){
     steps.push({text:label().slice(0,1000),patch});lastStart=start;
    }
   };
   const showPoint=p=>{
    const follow=p.worksheetTransfer;
    if(follow){
     for(const id of [follow.center,follow.source]){
      const q=target.points.find(x=>x.id===id);if(q&&newName(q))showPoint(q);
     }
     for(const id of [follow.line,follow.arc]){const refer=toolById.get(id);if(refer)drawTool(refer);}
    }
    append([p.id],()=>describeConstructionPoint(p,exercisePointFacts(p)),{rename:true});
   };
   const tools=objects.filter(o=>!covered.has(o.id));
   const marksFor=o=>target.objects.filter(m=>m.exerciseRightMark&&born(m)&&m.center===(o.through||o.vertex)).map(m=>m.id);
   const toolById=new Map(tools.map(o=>[o.id,o]));
   const derivedTool=new Map(newPoints.flatMap(p=>p.worksheetTransfer?[[p.worksheetTransfer.line,p],[p.worksheetTransfer.arc,p]]:[]));
   const drawTool=o=>{
    if(!born(o))return;
    if(o.base){
     const prior=toolById.get(o.base.split(':')[0]);if(prior)drawTool(prior);
    }
    const standalone=o.type==='perp'||o.type==='parallel'?[o.through]:['circle','arc'].includes(o.type)?[o.center]:[];
    for(const id of standalone){const p=target.points.find(p=>p.id===id);if(p&&newName(p))showPoint(p);}
    if(o.type==='segment'){
     useScene(shown);
     for(const p of newPoints)if(refs(o).includes(p.id)&&newName(p)&&(p.worksheetTransfer||p.worksheetRatio||p.worksheetMidpoint||exercisePointFacts(p)?.intersection))showPoint(p);
    }
    append([o.id],()=>describeStep({o:[o],p:[]},{worksheet:true}),{marks:marksFor(o)});
   };
   for(const o of tools)if(!derivedTool.has(o.id))drawTool(o);
   const vertices=new Set(entry.outlines.flatMap(x=>x.vertices));
   for(const p of newPoints)if(newName(p)&&(p.worksheetTransfer||p.worksheetRatio||p.worksheetMidpoint||!attached.has(p.id)||vertices.has(p.id)))showPoint(p);
   for(const out of entry.outlines){
    // Reaching C, for example, is a distinct act from joining the vertices.
    // Helper endpoints created in earlier atlas stages must receive their real
    // names before the polygon is drawn or written.
    for(const id of out.vertices){const p=target.points.find(q=>q.id===id);if(p&&newName(p))showPoint(p);}
    append(out.edges,()=>constructionOutlineTitle(out.vertices));
   }
   const pending=A.diff(shown,target);
   if(pending.p.length||pending.o.length||pending.r.length){
    if(!steps.length)continue;
    A.apply(shown,pending);
    steps.at(-1).patch=A.diff(lastStart,shown);
   }
  }
  const remainder=A.diff(shown,baked.scene);
  if(!steps.length||remainder.p.length||remainder.o.length||remainder.r.length)throw Error('Chybí kroky konstrukce.');
  // Number compass curves in the order actually drawn, even when the atlas
  // introduced a later curve before one needed for an earlier point.
  const numbers=new Map(),sequence={circle:0,arc:0};
  for(const {patch} of steps)for(const o of patch.o){
   if(!isSketch(o)&&!o.exerciseRightMark&&['circle','arc'].includes(o.type)&&o.label&&!numbers.has(o.label))
    numbers.set(o.label,(o.type==='circle'?'k_':'l_')+(++sequence[o.type]));
  }
  const sideOutlines=new Map();
  for(const entry of source.steps)for(const outline of entry.outlines)
   for(const id of outline.edges)if(!sideOutlines.has(id))sideOutlines.set(id,outline.vertices);
  const relabel=o=>{
   const next=numbers.has(o.label)&&!isSketch(o)?{...o,label:numbers.get(o.label)}:o;
   return sideOutlines.has(o.id)?{...next,sideOutline:sideOutlines.get(o.id)}:next;
  };
  const rename=text=>text.replace(/\b[kl]_\d+\b/g,name=>numbers.get(name)||name);
  // When the guide opens with a known circle, introducing its center is
  // part of setting the compass, not a second numbered construction.
  const [centerStep,circleStep]=steps,firstCircle=circleStep?.patch.o[0];
  const center=centerStep?.patch.p.find(p=>p.id===firstCircle?.center);
  if(center&&firstCircle?.type==='circle'&&centerStep.patch.p.filter(p=>p.label&&!p.helper).length===1&&
     (centerStep.text===center.label||centerStep.text===center.label+'; bod')&&/^k(?:_\d+)?; \(.+; [\d,.]+ cm\)$/.test(circleStep.text)&&
     !centerStep.patch.o.length&&circleStep.patch.o.length===1&&
     !centerStep.patch.r.length&&!circleStep.patch.r.length&&!circleStep.patch.p.some(p=>p.label&&!p.helper)){
   const first=clone(source.base);A.apply(first,centerStep.patch);A.apply(first,circleStep.patch);
   steps.splice(0,2,{text:circleStep.text,patch:A.diff(source.base,first)});
  }else if(firstCircle?.type==='circle'&&center&&centerStep.patch.o.length===1&&circleStep.patch.o.length===1&&
     !centerStep.patch.r.length&&!circleStep.patch.r.length&&centerStep.patch.o[0].type==='segment'){
   const radius=centerStep.patch.o[0],end=[radius.a,radius.b].find(id=>id!==center.id),P=centerStep.patch.p.find(p=>p.id===end),
    tip=circleStep.patch.p.find(p=>p.id===firstCircle.through);
   // A radius needed for a later tangent is still drawn, but after the
   // already given circle and its independently chosen contact point.
   if([radius.a,radius.b].includes(center.id)&&P?.label&&tip?.helper&&
      firstCircle.worksheetRadiusRef===P.id&&G.near({x:G.dist(center,P),y:0},{x:G.dist(center,tip),y:0},1e-5)&&
      centerStep.patch.p.every(p=>p===center||p===P)&&circleStep.patch.p.every(p=>p.helper)){
    steps.splice(0,2,
     {text:firstCircle.label+'; ('+center.label+'; '+fmtCm(G.dist(center,tip))+' cm)',patch:{p:[center,...circleStep.patch.p],o:[firstCircle],r:[]}},
     {text:center.label+P.label+'; '+P.label+' ∈ '+firstCircle.label,patch:{p:[P],o:[radius],r:[]}});
   }
  }
  return {...baked,scene:{...baked.scene,objects:baked.scene.objects.map(relabel)},
   construction:{base:source.base,steps:steps.map(s=>({...s,text:rename(s.text),patch:{...s.patch,o:s.patch.o.map(relabel)}}))}};
 }finally{state=final;invalidate();}
}
function exercisePointFacts(p){
 const transfer=p.worksheetTransfer;
 if(transfer&&oBy(transfer.line)&&oBy(transfer.arc))
  return {intersection:[constructionBaseName(transfer.arm?transfer.line+':'+transfer.arm:transfer.line),constructionBaseName(transfer.arc)]};
 const middle=p.worksheetMidpoint?.map(id=>pBy(id));
 if(middle?.every(q=>q?.label&&!q.helper)){
  const [a,b]=middle;
  if(state.objects.some(o=>o.type==='segment'&&!isSketch(o)&&[o.a,o.b].includes(a.id)&&[o.a,o.b].includes(b.id)))
   return {division:{name:a.label+b.label,denominator:2}};
 }
 const part=p.worksheetRatio;
 if(part&&pBy(part.start)?.label&&pBy(part.end)?.label)
  return part.denominator===2?{division:{name:pBy(part.start).label+pBy(part.end).label,denominator:2}}:
   {ratio:{start:pBy(part.start).label,end:pBy(part.end).label,denominator:part.denominator}};
 const hits=curves().filter(c=>{
  const o=oBy(c.key.split(':')[0]);
  if(!o||isSketch(o)||o.exerciseRightMark||o.type==='measure'||o.center===p.id||o.vertex===p.id)return false;
  return !!(o.label||['segment','angle'].includes(o.type));
 });
 const nearest=hits.find(c=>{
  if(c.type!=='segment')return false;
  const M=G.mul(G.add(c.a,c.b),.5);return G.dist(M,p)<.00015;
 });
 for(let i=0;i<hits.length;i++)for(let j=i+1;j<hits.length;j++){
  const a=hits[i],b=hits[j],names=[constructionBaseName(a.key),constructionBaseName(b.key)];
  if(names.some(n=>!n)||names[0]===names[1])continue;
  if(G.intersections(a,b).some(q=>G.dist(q,p)<.00015))return {intersection:names};
 }
 if(nearest)return {division:{name:constructionBaseName(nearest.key),denominator:2}};
 const support=hits.find(c=>{
  if(c.a){
   const proj=G.project(p,c.a,c.b),axis=G.sub(c.b,c.a),n=G.dot(axis,axis);
   if(!n||G.dist(proj,p)>.00025)return false;
   const t=G.dot(G.sub(p,c.a),axis)/n;
   return c.type==='line'||t>=-.0001&&(c.type==='ray'||t<=1.0001);
  }
  return Math.abs(G.dist(p,c.c)-c.r)<.00025&&G.onArc(p,c);
 });
 return support?{on:constructionBaseName(support.key),free:hits.length===1&&support.type==='circle'}:null;
}
// New tabs copy only editor preferences, never scene objects or clipboard data.
function exercisePreferences(source){
 const pick=(data,keys)=>Object.fromEntries(keys.filter(k=>typeof data?.[k]==='boolean').map(k=>[k,data[k]]));
 const raw=source?.settings,style=source?.defaults;
 const settings=pick(raw,['showGrid','snapGrid','mobileSnapGrid','snapPoints','snapParts','snapObjects',
  'snapArcFractions','showInstruments','autoNames','snapLength','compassHasRadius']);
 const defaults=pick(style,['labelVisible','hideSideNames','pointLabelsVisible','fill']);
 const range=(v,lo,hi)=>typeof v==='number'&&Number.isFinite(v)&&v>=lo&&v<=hi;
 if(range(raw?.gridStep,.1,10))settings.gridStep=raw.gridStep;
 if(range(raw?.compassRadius,.1,1000))settings.compassRadius=raw.compassRadius;
 if(['free','fixed'].includes(raw?.compassMode))settings.compassMode=raw.compassMode;
 if([.1,.5,1].includes(raw?.lengthStep))settings.lengthStep=raw.lengthStep;
 if([1,5,10,15].includes(raw?.angleStep))settings.angleStep=raw.angleStep;
 if(typeof style?.color==='string'&&/^#[a-f\d]{6}$/i.test(style.color))defaults.color=style.color;
 if(range(style?.width,.5,12))defaults.width=style.width;
 if(['solid','dashed','dashdot'].includes(style?.dash))defaults.dash=style.dash;
 return {settings,defaults};
}
function exerciseOpeningPreferences(isolated,previous){
 if(!isolated)return exercisePreferences(previous);
 const transfer=new URLSearchParams(location.hash.slice(1)).get('nastaveni');
 if(transfer&&transfer.length<=2000){
  try{
   const p=exercisePreferences(JSON.parse(transfer));
   if(Object.keys(p.settings).length||Object.keys(p.defaults).length)return p;
  }catch{}
 }
 try{
  // A directly opened link can still use the local browser's normal preferences.
  return exercisePreferences(JSON.parse(localStorage.getItem(STORAGE))?.state);
 }catch{return exercisePreferences(null);}
}
function beginExercise(p,frames,onStart,{isolated=false,practiceFrames=null}={}){
 const guide=Array.isArray(frames),hasGivens=Given.available(p),setting=new URLSearchParams(location.search).get('zadane'),showGivens=hasGivens&&(setting===null?Given.baseIds.has(p.id):setting==='1'),beforeState=replaySource||state,preferences=exerciseOpeningPreferences(isolated,beforeState);
 let previewSteps=[];
 if(guide){
  const test=buildExercise(p,frames,{points:[],objects:[]},1);
  if(!validConstruction(test.construction,{...initial(),...test.scene}))throw Error('Konstrukční postup se nepodařilo načíst.');
  previewSteps=window.GeometryTransformSteps.collapse(p,showGivens?Given.split(p,test):fullGivenGuide(p,test)).construction.steps;
 }
 const start=()=>{
  stopReplayDemo();finishEdit();abortDrag();cancel(false);
  if(location.hash&&!new URLSearchParams(location.hash.slice(1)).has('nastaveni'))history.replaceState(null,'',location.pathname+location.search);
  sharedMode=isolated&&guide?'view':null;replaySource=null;givenGuide=null;selected=null;selectedNote=null;selectedPicture=null;multiSelection.clear();
  const fresh=initial(),userShowGrid=preferences.settings.showGrid??(isolated?false:beforeState.settings.showGrid);
  state={...fresh,settings:{...fresh.settings,...preferences.settings,showGrid:userShowGrid},
   defaults:{...fresh.defaults,...preferences.defaults},exerciseAssignment:{id:p.id,number:p.number,variantSeed:p.variantSeed||0,mode:guide?'guide':'practice',assignmentOnly:!guide,userShowGrid,givensAvailable:hasGivens,showGivens}};
  undoStack=[];redoStack=[];setTool('select');
  $('app').classList.toggle('exercise-guide',guide);
  if(onMobile())setMobilePage('canvas');else setDrawer('tools',guide,guide?'construction':'');
  if(guide){
   // Reserve space for the actual list height even when the previous board
   // had fewer steps. At this point the drawables are still off the board.
   state.construction.steps=previewSteps.map(({text})=>({text,patch:{p:[],o:[],r:[]}}));
   refreshAdvancedUI();state.construction.steps=[];
  }
  const starter=!guide&&hasGivens;
  exerciseWorksheet(p,guide?(window.GeometryExerciseReplay.exactStages(p.id,frames)||frames):null,starter?practiceFrames:null,frames);
  if(starter){
   const raw=buildExercise(p,practiceFrames,A.scene(state),state.nextId),given=Given.split(p,raw).starter;
   state.exerciseAssignment.givenScene=given;state.nextId=raw.nextId;
   if(showGivens)Object.assign(state,{points:given.points.map(q=>({...q,exerciseGiven:true})),objects:given.objects.map(q=>({...q,exerciseGiven:true}))});
  }
  if(guide){
   const raw=buildExercise(p,frames,A.scene(state),state.nextId),full=window.GeometryTransformSteps.collapse(p,fullGivenGuide(p,raw));
   const short=hasGivens?window.GeometryTransformSteps.collapse(p,Given.split(p,raw)):full;
   givenGuide=hasGivens?{full,short}:null;
   const baked=showGivens?short:full;
   if(!validConstruction(baked.construction,{...initial(),...baked.scene}))throw Error('Zadané útvary se nepodařilo načíst.');
   Object.assign(state,baked.scene,{construction:baked.construction,nextId:baked.nextId,constructionPolicyVersion:12});
   recordedScene=A.scene(state);invalidate();openConstructionPlayback();saveLocal();
  }else{
   state.construction={base:A.scene(state),steps:[]};
   recordedScene=A.scene(state);invalidate();saveLocal();refreshUI();render();
   installPracticeCheck(p,practiceFrames);
   status('Rýsuj přímo na ploše. Řešení si můžeš otevřít vedle svého výkresu.');
  }
  exerciseEvent();onStart?.();
 };
 if(isolated)start();else requestTaskReplacement(start,guide?'Otevřít řešení':'Začít samostatné rýsování');
}
let exerciseNavigation=null;
function catalogueExercise(){
 const x=(replaySource||state).exerciseAssignment;
 if(!x||sharedMode==='copy'||location.hash.startsWith('#g2='))return null;
 const query=new URLSearchParams(location.search);
 const route=x.mode==='guide'&&replaySource?query.get('reseni'):x.mode==='practice'?query.get('cviceni'):null;
 if(route!==x.id||V.seedOf(query.get('varianta'))!==(x.variantSeed||0))return null;
 return x;
}
function navigationForCurrent(){
 const x=catalogueExercise();
 return x&&exerciseNavigation?.id===x.id&&exerciseNavigation?.mode===x.mode&&exerciseNavigation?.variantSeed===(x.variantSeed||0)?exerciseNavigation:null;
}
function updateExerciseNavigation(){
 const x=catalogueExercise(),nav=navigationForCurrent(),steps=(replaySource||state).construction.steps.length;
 const previous=!!nav?.previous,next=!!nav?.next;
 for(const [id,direction] of [['replayStart',-1],['replayEnd',1]]){
  const button=$(id),label=direction<0?'Předchozí úloha':'Další úloha';
  button.disabled=x?!(direction<0?previous:next):!steps;
  button.title=x?(nav?(direction<0?previous:next)?label+' – '+(direction<0?nav.number-1:nav.number+1)+'. úloha':direction<0?'První úloha kapitoly':'Poslední úloha kapitoly':'Načítám seznam úloh'):direction<0?'Na začátek konstrukce':'Všechny kroky konstrukce';
  button.setAttribute('aria-label',x?label:direction<0?'Na začátek konstrukce':'Na konec konstrukce');
 }
 for(const [id,desktop] of [['mobileExercisePrev','replayStart'],['mobileExerciseNext','replayEnd']]){
  const button=$(id),source=$(desktop);button.hidden=!x||x.mode!=='guide';button.disabled=source.disabled;button.title=source.title;
 }
 for(const [id,direction] of [['practiceExercisePrev',-1],['practiceExerciseNext',1]]){
  const button=$(id);button.hidden=x?.mode!=='practice';button.disabled=!(direction<0?previous:next);
  button.title=nav?button.disabled?(direction<0?'První úloha kapitoly':'Poslední úloha kapitoly'):(direction<0?'Předchozí úloha':'Další úloha'):'Načítám seznam úloh';
 }
}
function setExerciseNavigation(info){
 exerciseNavigation=info;
 // Old sessionStorage practice drafts may have been created before numbers
 // appeared in the assignment. Add just the prefix; never replace the note
 // or any drawn work, and do not duplicate it on subsequent visits.
 if(info&&catalogueExercise()?.mode==='practice'){
  const assignment=state.exerciseAssignment,note=noteBy('n1'),prefix=info.number+'. ';
  if(assignment.number!==info.number){
   const first=note?.runs?.[0];
   if(first&&!first.text.startsWith(prefix)){
    const old=Number.isInteger(assignment.number)?assignment.number+'. ':null;
    if(old&&first.text.startsWith(old))first.text=prefix+first.text.slice(old.length);
    else note.runs.unshift({...N.style(first),text:prefix,italic:false,script:''});
   }
   assignment.number=info.number;saveLocal();render();updateMobileUI();
  }
 }
 updateExerciseNavigation();
}
function navigateReplay(direction){
 if(catalogueExercise()){
  if(navigationForCurrent()?.[direction<0?'previous':'next'])window.GeometryExerciseNavigation?.go(direction);
  return;
 }
 showReplay(direction<0?0:(replaySource||state).construction.steps.length,{skipDemo:true});
}
for(const id of ['exerciseGiven','mobileGiven'])$(id).addEventListener('change',e=>{toggleExerciseGivens(e.target.checked);if(id==='mobileGiven'&&onMobile())setMobilePage('canvas');});
window.GeometryExerciseBoard={
 open:beginExercise,preferences:()=>exercisePreferences(replaySource||state),
 current(){const x=(replaySource||state).exerciseAssignment;return x?{...x,catalogue:!!catalogueExercise(),index:replaySource?replayCursor:0,total:replaySource?replaySource.construction.steps.length:0}:null;},
 setNavigation:setExerciseNavigation,
 attachPracticeCheck:installPracticeCheck,
 attachPracticeGivens(p,frames){
  const x=state.exerciseAssignment;
  if(!x||x.mode!=='practice'||x.id!==p.id||x.givensAvailable!==undefined)return;
  x.givensAvailable=Given.available(p);x.showGivens=false;
  if(x.givensAvailable){
   if(Given.baseIds.has(p.id)&&state.construction.base.points.length){
    x.givenScene=A.scene(state.construction.base);x.showGivens=true;
   }else{
    const b=buildExercise(p,frames,{points:[],objects:[]},state.nextId);
    x.givenScene=Given.split(p,b).starter;state.nextId=b.nextId;
   }
  }
  saveLocal();render();
 },
 prepareNavigation(){
  // Practice attempts live in seed-specific keys in this tab's sessionStorage.
  // Flush any inline edit and the current view before changing the URL.
  if(catalogueExercise()?.mode==='practice'){finishEdit();recordConstruction();saveLocal();return storageOK;}
  stopReplayDemo();return true;
 },
};
let pendingReplacement=null;
function requestTaskReplacement(action,title='Nová úloha'){
 finishEdit();
 const drawing=replaySource||state;
 if(!(drawing.points.length||drawing.objects.length||drawing.notes?.length||drawing.pictures?.length)){action();return;}
 pendingReplacement=action;$('newTaskTitle').textContent=title;
 $('newTaskDialog').showModal();
}
function acceptTaskReplacement(){
 const action=pendingReplacement;pendingReplacement=null;
 $('newTaskDialog').close();action?.();
}
function startNewTask(){
 if(onMobile()&&mobilePage!=='canvas')setMobilePage('canvas');
 clearDrawing();
 if(state.exerciseAssignment?.userShowGrid!==undefined)state.settings.showGrid=state.exerciseAssignment.userShowGrid;
 delete state.exerciseAssignment;practiceCheck=null;checkAnswer='';schedulePracticeCheck();givenGuide=null;$('app').classList.toggle('exercise-guide',false);
 const url=new URL(location.href);if(url.searchParams.has('reseni')||new URLSearchParams(url.hash.slice(1)).has('g2')){url.searchParams.delete('reseni');url.hash='';history.replaceState(null,'',url);sharedMode=null;}
 view={x:0,y:0,scale:phoneScale()};saveLocal();render();exerciseEvent();
 status('Nová úloha je připravená.');
}
$('newTask').addEventListener('click',()=>requestTaskReplacement(startNewTask));
$('newTaskCancel').addEventListener('click',()=>$('newTaskDialog').close());
$('newTaskDialog').addEventListener('close',()=>{pendingReplacement=null;});
$('newTaskDiscard').addEventListener('click',acceptTaskReplacement);
$('newTaskPC').addEventListener('click',()=>{saveToComputer();acceptTaskReplacement();});
$('newTaskBrowser').addEventListener('click',()=>browserDrawingControls?.openSave(acceptTaskReplacement,()=>{
 if($('newTaskDialog').open)$('newTaskBrowser').focus({preventScroll:true});
}));
$('load').addEventListener('click',()=>$('fileInput').click());
/* Dimensions, protractor, measurements, construction recorder and sharing. */
$('compassRadius').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();if(confirmCompassInput())svg.focus({preventScroll:true});}});
function updateSegmentToolbar(){
 const fixed=$('segmentMode').value==='fixed';
 $('segmentToolbar').hidden=tool!=='segment';$('segmentLengthField').hidden=!fixed;
 $('segmentFree').setAttribute('aria-pressed',String(!fixed));$('segmentFixed').setAttribute('aria-pressed',String(fixed));
 const reserved=labelGroup(state.points),a=pending.first?.existing?pBy(pending.first.existing)?.label:null;
 const first=a||sequenceLabel('ABCDEFGHIJKLMNOPQRSTUVWXYZ',reserved);if(!a)reserved.push({label:first});
 const second=sequenceLabel('ABCDEFGHIJKLMNOPQRSTUVWXYZ',reserved);
 $('segmentLengthName').textContent='|'+first+second+'| =';
}
for(const [id,mode] of [['segmentFree','free'],['segmentFixed','fixed']])$(id).addEventListener('click',()=>{
 $('segmentMode').value=mode;updateSegmentToolbar();updatePendingStatus();requestRender();
 if(mode==='fixed')$('segmentLength').focus();
});
function fmtCm(n){return Number(n.toFixed(3)).toLocaleString('cs-CZ',{maximumFractionDigits:3});}
function textAt(pos,text,offset={x:0,y:0},parent=svg,color='#000000',attrs={}){const s=toScreen(pos),t=el('text',{x:s.x+offset.x,y:s.y+offset.y,fill:color,'font-size':14,'text-anchor':'middle','dominant-baseline':'central','paint-order':'stroke',stroke:'#fff','stroke-width':4,'stroke-linejoin':'round','pointer-events':'none',...attrs},parent);t.textContent=text;return t;}
function twoPointEndpoint(q,shift,raw=mouse||q){
 if(shift&&pending.first){
  const first=pending.first,delta=G.sub(raw,first);
  const horizontal=Math.abs(delta.x)>=Math.abs(delta.y);
  const along=horizontal?'x':'y',across=horizontal?'y':'x';
  // Pick the axis using the actual pointer, not a snapped point on the other side of 45°.
  // Keep a snap reference only when its real location lies on the chosen axis.
  if(q[across]!==first[across]||q[along]===first[along]&&raw[along]!==first[along]){
   q={[along]:q[along]===first[along]?raw[along]:q[along],[across]:first[across],kind:'free'};
  }
 }
 return tool==='segment'?segmentEndpoint(q):q;
}
function redrawDrawingAxis(shift){
 drawingShift=shift;
 if(!mouse||!pending.first||!['line','segment'].includes(tool))return;
 snapHint=twoPointEndpoint(pointerSnap(mouse),drawingShift,mouse);requestRender();
}
function segmentEndpoint(q){if(!pending.first)return q;const start=pending.first,delta=G.sub(q,start),distance=G.len(delta),fixed=$('segmentMode').value==='fixed',length=fixed?Number($('segmentLength').value):state.settings.snapLength?Math.max(state.settings.lengthStep,Math.round(distance/state.settings.lengthStep)*state.settings.lengthStep):distance;if(!Number.isFinite(length)||length<.001)return q;if(!fixed&&(q.existing||q.dep||q.kind==='grid'))return q;const end=A.fixedEndpoint(start,q,length);return {...end,kind:fixed?'fixed':'length',hint:fmtCm(length)+' cm'};}
function drawLiveLength(a,b,endTicks=false){const mid=G.mul(G.add(a,b),.5);textAt(mid,fmtCm(G.dist(a,b))+' cm',{x:0,y:-19},svg,state.defaults.color,{'font-size':16});
 if(endTicks){
  const v=G.sub(b,a),len=G.len(v);if(len<G.EPS)return;
  const normal={x:-v.y/len,y:v.x/len};
  for(const [i,p] of [a,b].entries())el('path',{d:tickPath(toScreen(p),normal),stroke:state.defaults.color,'stroke-width':state.defaults.width,'stroke-linecap':'round','pointer-events':'none','data-segment-preview-tick':i});
  return;
 }
 const s=toScreen(b);el('path',{d:`M${s.x-4} ${s.y-4}l8 8M${s.x-4} ${s.y+4}l8 -8`,stroke:state.defaults.color,'stroke-width':2,'pointer-events':'none'});}
function extraHelp(t){return ({angle:['Úhel úhloměrem','Klikni na bod prvního ramene a pak na vrchol. Třetím kliknutím určíš druhé rameno, u pevného úhlu vybíráš jen stranu.'],measureLength:['Měření délky','Klikni na úsečku či stranu útvaru, nebo vyber dva body. Údaj v cm lze ponechat zobrazený ve vlastnostech.'],measureAngle:['Měření úhlu','Vyber tři body v pořadí A, vrchol, B. U existujícího úhlu můžeš kliknout na jedno z jeho ramen.'],measureArea:['Měření obsahu','Klikni dovnitř mnohoúhelníku nebo na kružnici. Obsah se zobrazí v cm² a zůstane svázaný s útvarem.']})[t];}
function protractorRadius(){return Math.min(185,Math.max(100,size.w*.22),Math.max(80,size.h*.38));}
// The mark is on the outer scale, not a dot placed somewhere off the
// protractor. A very short/long construction ray still gets a usable
// instrument, with the mark on its extension or interior respectively.
function replayProtractorMark(c,arm,sweep,at=null){
 const normal=protractorRadius(),ideal=at?G.dist(c,at)*view.scale:normal;
 const radius=Math.min(normal,Math.max(Math.min(100,normal),ideal));
 return {radius,at:toScreen(G.radial(c,px(radius),Math.atan2(arm.y-c.y,arm.x-c.x)+sweep))};
}
function updateAngleToolbar(){
 const fixed=angleMode==='fixed';
 $('angleOptions').hidden=tool!=='angle';
 $('angleFixed').setAttribute('aria-pressed',String(fixed));
 $('angleFree').setAttribute('aria-pressed',String(!fixed));
 $('angleValueField').hidden=!fixed;
}
function fixedAngleValue(){
 const raw=$('angleValue').value.trim(),n=Number(raw.replace(',','.'));
 return /^\d+(?:[,.]\d+)?$/.test(raw)&&n>=0&&n<=180?n:null;
}
function chooseAngleSide(v,a,q,previous=-1){
 const arm=G.sub(a,v),pointer=G.sub(q,v),len=G.len(arm);
 const distance=len>G.EPS?G.cross(arm,pointer)/len:0;
 return Math.abs(distance)>px(1)?Math.sign(distance):previous;
}
function angleChoice(q){
 const v=pending.first,a=pending.angleArm,dir=G.sub(a,v),delta=G.sub(q,v),base=Math.atan2(dir.y,dir.x);
 const side=chooseAngleSide(v,a,q,pending.angleSide??-1),step=state.settings.angleStep||1;
 const free=G.len(delta)>G.EPS?Math.abs(Math.atan2(G.cross(dir,delta),G.dot(dir,delta)))*180/Math.PI:0;
 const degrees=angleMode==='fixed'?fixedAngleValue():Math.min(180,Math.round(free/step)*step);
 if(degrees===null)return {side,degrees:null};
 const radius=px(protractorRadius()),angle=side*degrees*Math.PI/180;
 return {side,angle,degrees,radius,point:G.radial(v,radius,base+angle)};
}
function anglePreviewMarker(p,key){
 const s=toScreen(p);
 el('circle',{cx:s.x,cy:s.y,r:7,fill:'#fff','fill-opacity':.76,stroke:'#426ee8','stroke-width':1.4,'pointer-events':'none','data-angle-anchor':key});
}
function drawAngleAnchor(q){
 const a=pending.angleArm;if(!a)return;
 if(q&&G.dist(a,q)>.01){
  previewPath({type:'ray',a:q,b:a});
  anglePreviewMarker(q,'vertex');
 }
 anglePreviewMarker(a,'arm');
}
function makeAngle(vq,aq,choice){const arm=createPoint(aq),vertex=createPoint(vq),end=addPoint(choice.point,{dep:{kind:'angle',vertex,arm,angle:choice.angle,radius:choice.radius}});return addObject(A.angleObject(vertex,arm,end,choice.angle));}
function drawAngleInstrument(v,a,side,degrees,parent=svg,radius=null){
 const u=G.sub(a,v);if(G.len(u)<1e-8)return;
 const s=toScreen(v),rotation=Math.atan2(u.y,u.x)*180/Math.PI,r=radius??protractorRadius();
 const g=el('g',{transform:`translate(${s.x} ${s.y}) rotate(${rotation})`,'pointer-events':'none','data-protractor':'true','data-angle-side':side},parent);el('path',{d:`M${-r} 0A${r} ${r} 0 0 ${side<0?1:0} ${r} 0Z`,fill:'#b0dce8','fill-opacity':.32,stroke:'#65a3bb','stroke-width':1.4},g);el('path',{d:`M${-r*.72} 0A${r*.72} ${r*.72} 0 0 ${side<0?1:0} ${r*.72} 0`,fill:'none',stroke:'#90becf','stroke-width':1},g);for(let d=0;d<=180;d++){const angle=d*Math.PI/180,inner=r-(d%10===0?16:d%5===0?10:5),x=Math.cos(angle),y=side*Math.sin(angle);el('path',{d:`M${x*inner} ${y*inner}L${x*r} ${y*r}`,stroke:'#527f98','stroke-width':d%10===0?1.1:.55},g);if(d%10===0){const t=el('text',{x:x*(r-29),y:y*(r-29),fill:'#456c86','font-size':10,'text-anchor':'middle','dominant-baseline':'central'},g);t.textContent=d;}}el('path',{d:'M-8 0H8M0 -8V8',stroke:'#af6274','stroke-width':1.4},g);if(degrees!==null){const rad=degrees*Math.PI/180;el('circle',{cx:Math.cos(rad)*r,cy:side*Math.sin(rad)*r,r:5,fill:'#426ee8'},g);}
}
function drawProtractor(){const v=pending.first,a=pending.angleArm,u=G.sub(a,v);if(G.len(u)<1e-8)return;const choice=angleChoice(mouse||a);if(state.settings.showInstruments)drawAngleInstrument(v,a,choice.side,choice.degrees);
 previewPath({type:'ray',a:v,b:a});
 if(choice.point){previewPath({type:'ray',a:v,b:choice.point});const badgeAt=G.radial(v,px(44),Math.atan2(u.y,u.x)+choice.angle/2);textAt(badgeAt,fmtCm(choice.degrees)+'°',{x:0,y:0},svg,state.defaults.color,{'font-size':17,'data-angle-preview':'true'});}
 anglePreviewMarker(a,'arm');anglePreviewMarker(v,'vertex');
}
function handleExtraClick(raw,q,e){
 if(tool==='angle'){
  if(!pending.angleArm)pending.angleArm=clone(q);
  else if(!pending.first){
   if(G.dist(q,pending.angleArm)<.01){status('Vrchol musí být jiný než bod prvního ramene.');return true;}
   pending.first=clone(q);pending.angleSide=-1;
  }else{
   if(G.dist(raw,pending.first)<px(5)){status('Klikni dál od vrcholu a vyber stranu úhlu.');return true;}
   const choice=angleChoice(raw);
   if(choice.degrees===null){status('Zadej velikost pevného úhlu od 0° do 180°.');$('angleValue').focus();return true;}
   if(angleMode==='fixed'&&chooseAngleSide(pending.first,pending.angleArm,raw,0)===0&&choice.degrees>0&&choice.degrees<180){status('Klikni na jednu ze stran prvního ramene, ne přímo na něj.');return true;}
   transact(()=>{selected=makeAngle(pending.first,pending.angleArm,choice).id;});pending={};snapHint=null;
  }
  updatePendingStatus();render();return true;
 }
 if(tool==='measureArea'){const id=objectHit(raw),o=oBy(id);if(o&&(o.type==='polygon'||o.type==='circle')){transact(()=>{o.showArea=true;selected=o.id;});status(measurementSummary(o));}else status('Vyber mnohoúhelník nebo kružnici.');return true;}
 if(tool==='measureLength'){
  const hit=edgeHit(raw),pid=pointHit(raw);if(hit&&!pid&&!pending.measure){const o=oBy(hit.key.split(':')[0]);transact(()=>{o.showLengths=true;selected=o.id;});status(measurementSummary(o));return true;}
  pending.measure??=[];pending.measure.push(clone(q));if(pending.measure.length===2){if(G.dist(pending.measure[0],q)<.001){pending.measure.pop();return true;}transact(()=>{const refs=pending.measure.map(p=>createPoint(p));selected=addObject({type:'measure',mode:'distance',refs,dash:'dashed',label:'Měření '+refs.map(id=>pBy(id).label).join('')}).id;});pending={};}else status('Vyber druhý bod měřené vzdálenosti.');$('cancel').hidden=!pending.measure;render();return true;
 }
 if(tool==='measureAngle'){
  const existing=oBy(objectHit(raw));if(existing?.type==='angle'&&!pending.measure){transact(()=>{existing.showAngles=true;selected=existing.id;});status(measurementSummary(existing));return true;}
  pending.measure??=[];if(pending.measure.some(p=>G.dist(p,q)<.001)){status('Vyber odlišný bod.');return true;}pending.measure.push(clone(q));if(pending.measure.length===3){transact(()=>{const refs=pending.measure.map(p=>createPoint(p));selected=addObject({type:'measure',mode:'angle',refs,label:''}).id;});pending={};}else status(pending.measure.length===1?'Vyber vrchol měřeného úhlu.':'Vyber bod druhého ramene.');$('cancel').hidden=!pending.measure;render();return true;
 }
 return false;
}
function moveDependentPoint(id,target){const p=pBy(id),d=p.dep;if(d.kind==='distance'){const a=point(d.from);if(a)d.angle=Math.atan2(target.y-a.y,target.x-a.x);}else if(d.kind==='angle'){const v=point(d.vertex);if(v)d.radius=Math.max(.1,G.dist(v,target));}}
function constrainMovedPoint(id,target,moving){const lengths=state.objects.filter(o=>o.type==='segment'&&o.fixedLength&&[o.a,o.b].includes(id)&&!(pBy(o.b)?.dep?.kind==='distance'&&pBy(o.b).dep.from===id)&&!moving.includes(o.a===id?o.b:o.a)).map(o=>({c:point(o.a===id?o.b:o.a),r:o.fixedLength})).filter(c=>c.c);if(!lengths.length)return target;if(lengths.length===1)return A.fixedEndpoint(lengths[0].c,target,lengths[0].r);const hits=G.intersections({type:'circle',...lengths[0]},{type:'circle',...lengths[1]}).filter(p=>lengths.every(c=>Math.abs(G.dist(p,c.c)-c.r)<1e-6));return hits.sort((a,b)=>G.dist(a,target)-G.dist(b,target))[0]||point(id);}
function lockSegment(o,length,locked){if(!o||o.type!=='segment'||!(length>=.1&&length<=1000))return false;const p=pBy(o.b),v=point(o.a),q=point(o.b);if(!v||!q||p.owner||p.dep&&!(p.dep.kind==='distance'&&p.dep.from===o.a)){status('Pevnou délku lze zadat, když je koncový bod volný. Použij nástroj Úsečka s pevnou délkou.');return false;}transact(()=>{if(locked){p.dep={kind:'distance',from:o.a,length,angle:Math.atan2(q.y-v.y,q.x-v.x)};o.fixedLength=length;}else{p.x=q.x;p.y=q.y;delete p.dep;delete o.fixedLength;}});return true;}
const angleSign='∡';
function angleName(refs){return angleSign+refs.map(id=>pBy(id)?.label||'').join('');}
function angleSize(name,a,v,b){return '|'+name+'| = '+fmtCm(A.angle(a,v,b)*180/Math.PI)+'°';}
function measurementSummary(o){if(!o)return '';if(o.type==='polygon'){const p=o.vertices.map(id=>point(id));if(p.some(v=>!v))return '';return 'o = '+fmtCm(p.reduce((s,v,i)=>s+G.dist(v,p[(i+1)%p.length]),0))+' cm · S = '+fmtCm(A.area(p))+' cm²';}if(o.type==='angle'){const v=point(o.vertex),a=point(o.arm),b=point(o.end);return v&&a&&b?angleSize(angleName([o.arm,o.vertex,o.end]),a,v,b):'';}if(o.type==='measure'){const p=o.refs.map(id=>point(id));if(p.some(v=>!v))return '';return o.mode==='distance'?'|'+o.refs.map(id=>pBy(id).label).join('')+'| = '+fmtCm(G.dist(...p))+' cm':angleSize(angleName(o.refs),...p);}const c=curve(o.id);if(c?.c)return 'r = '+fmtCm(c.r)+' cm · '+(o.type==='arc'?'l = '+fmtCm(c.r*Math.abs(c.sweep))+' cm':'S = '+fmtCm(Math.PI*c.r*c.r)+' cm²');if(c?.a&&o.type==='segment')return '|'+pBy(o.a).label+pBy(o.b).label+'| = '+fmtCm(G.dist(c.a,c.b))+' cm';return '';}
function perpendicularMark(o){
 if(oBy(o.base.split(':')[0])?.hidden)return null;
 const base=curve(o.base),p=point(o.through);
 if(!base?.a||!p)return null;
 const v=G.sub(base.b,base.a),length=G.len(v);
 if(length<G.EPS)return null;
 const f=G.project(p,base.a,base.b);
 if((base.type==='segment'||base.type==='ray')&&f.t<-G.EPS||base.type==='segment'&&f.t>1+G.EPS)return null;
 const tangent=G.mul(v,1/length),normal={x:-tangent.y,y:tangent.x};
 const towardPoint=G.dot(G.sub(p,f),normal);
 // Choose an actual branch of the baseline. For heights choose the
 // triangle's interior, not whichever way the supporting line was drawn.
 const before=base.type==='line'?Infinity:Math.max(0,f.t*length);
 const after=base.type==='segment'?Math.max(0,(1-f.t)*length):Infinity;
 const triangle=o.foot?triangleForEdge(o.base,o.through)?.o:null;
 const center=triangle&&polyCenter(triangle);
 const half=center?G.dot(G.sub(center,f),tangent):0;
 let sign=half<-G.EPS?-1:half>G.EPS?1:after>=before?1:-1;
 if((sign===1?after:before)<px(8))sign=-sign;
 const available=sign===1?after:before;
 const radius=Math.min(15,available*view.scale*.93);
 if(radius<6)return null;
 const u=G.mul(tangent,sign),w=G.mul(normal,towardPoint<-G.EPS?-1:1);
 return {vertex:f,start:Math.atan2(u.y,u.x),sweep:Math.atan2(G.cross(u,w),G.dot(u,w)),radius};
}
function footLabelOffset(p){
 const height=state.objects.find(o=>o.type==='perp'&&o.foot===p.id&&!o.hidden);
 const mark=height&&perpendicularMark(height);
 if(!mark)return null;
 const away=mark.start+mark.sweep/2+Math.PI;
 return {x:Math.cos(away)*21,y:Math.sin(away)*21};
}
function drawAngleMark(vertex,start,sweep,radius,parent=svg,color='#000000',measurement=null){
 const r=px(radius),right=Math.abs(Math.abs(sweep)-Math.PI/2)<1e-7;
 const d=pathFor({type:'arc',c:vertex,r,start,sweep});
 if(measurement&&isSelected(measurement.id))el('path',{d,fill:'none',stroke:'#9cb6ff','stroke-width':measurement.width+6,opacity:.4,'pointer-events':'none'},parent);
 el('path',{d,fill:'none',stroke:color,'stroke-width':1.25,...(measurement?style(measurement):{}),'pointer-events':'none','stroke-linecap':'round','data-right-angle':right?'arc':null,'data-angle-stroke':'true'},parent);
 if(measurement)el('path',{d,fill:'none',stroke:'transparent','stroke-width':14,'data-object':measurement.id},parent);
 if(right){const dot=toScreen(G.radial(vertex,r*.60,start+sweep/2));el('circle',{cx:dot.x,cy:dot.y,r:radius>20?2.45:1.9,fill:color,'pointer-events':'none','data-right-angle':'dot'},parent);}
}
function drawMeasuredValue(o,key,pos,value,unit,offset,parent,color=o.color,prefix=''){
 if(!Number.isFinite(value))return;const custom=o.measureLabels?.[key],where=custom?.offset??offset;
 const automatic=Number.isInteger(custom?.places)&&custom.places>=0&&custom.places<=3?roundedMeasurement(value,custom.places):fmtCm(value);
 const text=typeof custom?.text==='string'?custom.text:automatic,id=o.id+':value:'+key;
 measurementLabels.set(id,{target:o,measureKey:key,text,pos,offset:where,value});
 if(!text)return;
 const numeric=/^[+-]?\d+(?:[,.]\d+)?$/.test(text);
 textAt(pos,numeric?prefix+text+unit:text,where,parent,color,{'data-label':id,'data-label-kind':'measurement','pointer-events':tool==='select'&&!replaySource?'all':'none'});
}
function drawAngleMeasure(a,v,b,parent=svg,color='#000000',object=null,key='angle',showValue=true,valueParent=parent){
 if(!a||!v||!b)return;const u=G.sub(a,v),w=G.sub(b,v);if(G.len(u)<G.EPS||G.len(w)<G.EPS)return;
 const start=Math.atan2(u.y,u.x),delta=Math.atan2(G.cross(u,w),G.dot(u,w)),mid=start+delta/2;
 drawAngleMark(v,start,delta,28,parent,color,object?.type==='measure'?object:null);
 if(!showValue)return;
 const pos=G.radial(v,px(48),mid),degrees=Math.abs(delta)*180/Math.PI;
 if(object)drawMeasuredValue(object,key,pos,degrees,'°',{x:0,y:0},valueParent,color);
 else textAt(pos,fmtCm(degrees)+'°',{x:0,y:0},parent,color);
}
function drawMeasureObject(o,parent,values){
 const p=o.refs.map(id=>point(id));if(p.some(v=>!v))return;
 if(o.mode==='angle'){drawAngleMeasure(...p,parent,o.color,o,'angle',true,values);return;}
 const d=pathFor({type:'segment',a:p[0],b:p[1]});
 if(isSelected(o.id))el('path',{d,fill:'none',stroke:'#9cb6ff','stroke-width':o.width+6,opacity:.4,'pointer-events':'none'},parent);
 const visual={...style(o),'pointer-events':'none','data-measure-stroke':'true'};
 if(o.dash==='dashed')visual['stroke-dasharray']=[1.5*o.width,2*o.width].join(' ');
 el('path',{d,...visual},parent);
 el('path',{d,fill:'none',stroke:'transparent','stroke-width':14,'data-object':o.id},parent);
 drawMeasuredValue(o,'length',G.mul(G.add(p[0],p[1]),.5),G.dist(p[0],p[1]),' cm',{x:0,y:-17},values);
}
function drawMeasurements(){
 const layer=el('g',{'pointer-events':'none','data-measurements':'true'});
 for(const o of state.objects){
  if(o.hidden)continue;
  if(o.type==='polygon'){
   const p=o.vertices.map(id=>point(id));if(p.some(v=>!v))continue;
   const center=polyCenter(o);
   if(o.showArea)drawMeasuredValue(o,'area',center,A.area(p),' cm²',{x:0,y:29},layer,o.color,'S = ');
   p.forEach((v,i)=>{
    const b=p[(i+1)%p.length];
    if(o.showLengths){const mid=G.mul(G.add(v,b),.5),d=G.sub(mid,center),n=G.len(d)||1;drawMeasuredValue(o,'side'+i,mid,G.dist(v,b),' cm',{x:d.x/n*34,y:d.y/n*34},layer);}
    if(o.showAngles)drawAngleMeasure(p[(i+p.length-1)%p.length],v,b,layer,o.color,o,'angle'+i);
   });
  }else if(o.type==='angle'){
   drawAngleMeasure(point(o.arm),point(o.vertex),point(o.end),layer,o.color,o,'angle',!!o.showAngles);
  }else if(o.type!=='measure'){
   const c=curve(o.id);if(!c)continue;
   if(c.a&&o.showLengths&&o.type==='segment')drawMeasuredValue(o,'length',G.mul(G.add(c.a,c.b),.5),G.dist(c.a,c.b),' cm',{x:0,y:19},layer);
   if(c.c){
    if(o.showArea&&o.type==='circle')drawMeasuredValue(o,'area',c.c,Math.PI*c.r*c.r,' cm²',{x:0,y:25},layer,o.color,'S = ');
    if(o.showLengths)drawMeasuredValue(o,'length',G.add(c.c,{x:c.r*.7,y:-c.r*.7}),o.type==='arc'?c.r*Math.abs(c.sweep):c.r,' cm',{x:0,y:-18},layer,o.color,o.type==='arc'?'l = ':'r = ');
    if(o.showAngles&&o.type==='arc')drawMeasuredValue(o,'angle',c.c,Math.abs(c.sweep)*180/Math.PI,'°',{x:0,y:5},layer);
   }
  }
 }
}
const lineSign='↔',raySign='↦';
function lineThroughPoints(o){
 const a=pBy(o.a),b=pBy(o.b);
 return a?.label&&b?.label&&!a.helper&&!b.helper?lineSign+a.label+b.label:'';
}
function constructionBaseName(key){
 const [id,index]=key.split(':'),o=oBy(id);
 if(o?.type==='polygon'&&index!==undefined){const i=Number(index),a=pBy(o.vertices[i]),b=pBy(o.vertices[(i+1)%o.vertices.length]);if(a&&b)return a.label+b.label;}
 if(o?.type==='segment'){const a=pBy(o.a),b=pBy(o.b);if(a&&b)return a.label+b.label;}
 if(o?.type==='angle'){const a=pBy(o.vertex),b=pBy(index==='arm'?o.arm:o.end);if(a&&b)return raySign+a.label+b.label;}
 return o?.label||key;
}
function parallelDistanceName(o,baseName=constructionBaseName(o.base)){
 return baseName+o.label;
}
function describeParallel(o){
 const baseName=constructionBaseName(o.base),base=curve(o.base),through=point(o.through),description=o.label+'; '+o.label+' ∥ '+baseName;
 if(!base?.a||!through||G.dist(base.a,base.b)<G.EPS)return description;
 const distance=G.dist(through,G.project(through,base.a,base.b));
 return description+'; |'+parallelDistanceName(o,baseName)+'| = '+fmtCm(distance)+' cm';
}
function usesDirectBisector(base,through){
 const ends=segmentEndpoints(base);
 const anchor=pBy(through);
 if(!ends||!anchor||anchor.dep?.kind==='intersection'||anchor.rulerGuide)return false;
 const [a,b]=ends.map(id=>point(id)),at=point(through);
 return !!(a&&b&&at&&G.dist(a,b)>G.EPS&&G.near(at,G.mul(G.add(a,b),.5),1e-7));
}
function describePerpendicular(o){
 const through=pBy(o.through),name=constructionBaseName(o.base);
 if(usesDirectBisector(o.base,o.through))return o.label+'; '+o.label+' – osa úsečky '+name;
 return o.label+'; '+o.label+' ⟂ '+name
  +(through&&!through.helper&&through.label?'; '+through.label+' ∈ '+o.label:'');
}
function segmentDivision(p){
 const dep=p.dep;
 if(p.helper)return null;
 if(Array.isArray(p.midpointOf)&&p.midpointOf.length===2){
  const names=p.midpointOf.map(id=>pBy(id)?.label);
  if(names.every(Boolean))return {name:names.join(''),numerator:1,denominator:2};
 }
 if(dep?.kind!=='ratio'||curve(dep.edge)?.type!=='segment')return null;
 const [id,index]=dep.edge.split(':'),base=oBy(id);
 const start=pBy(base.type==='polygon'?base.vertices[Number(index)]:base.a)?.label;
 const name=constructionBaseName(dep.edge);
 if(!start||!name)return null;
 for(const denominator of segmentFractions){
  const numerator=Math.round(dep.t*denominator);
  if(numerator>0&&numerator<denominator&&Math.abs(dep.t-numerator/denominator)<1e-8)return {name,start,numerator,denominator};
 }
 return null;
}
function constructionIntersection(p){
 const d=p.dep;
 if(p.helper||d?.kind!=='intersection'||!curve(d.a)||!curve(d.b))return null;
 return [constructionBaseName(d.a),constructionBaseName(d.b)];
}
function describeConstructionPoint(p,facts=null){
 const intersection=constructionIntersection(p)||facts?.intersection;
 if(intersection)return p.label+'; '+p.label+' ∈ '+intersection.join(' ∩ ');
 const ratio=facts?.ratio;
 if(ratio){const {start,end,denominator}=ratio,side=start+end;return p.label+'; '+p.label+' ∈ '+side+'; |'+start+p.label+'| = |'+side+'|/'+denominator;}
 const division=segmentDivision(p)||facts?.division;
 if(division){const {name,start,numerator,denominator}=division;
  if(denominator===2)return p.label+'; '+p.label+' – střed '+(p.dep?.kind==='ratio'?'strany ':'úsečky ')+name;
  return p.label+'; '+p.label+' ∈ '+name+'; |'+start+p.label+'| = '+numerator+'/'+denominator+' · |'+name+'|';
 }
 const dep=p.dep,on=facts?.on||(dep?.edge&&['ratio','curveAngle'].includes(dep.kind)&&curve(dep.edge)?constructionBaseName(dep.edge):'');
 return p.label+(on?'; '+p.label+' ∈ '+on:'');
}
function symbolicStepText(text){
 // Display old automatically generated records in the same notation as new ones.
 return text.split(' · ').map(part=>part.trim()
  .replace(/^([^;]+); bod na ([^;]+)$/u,'$1; $1 ∈ $2')
  .replace(/^([^;]+); (?:bod|přímka|polopřímka|úsečka)$/u,'$1')
  .replace(/^([^;]+); daný úhel$/u,'$1')
  .replace(/; ramena ↦[^;]+$/u,'')
  .replace(/ \(libovolně\)$/u,'')).join(' · ');
}
function isSketch(e){return !!(e?.sketch||e?.sketchAuto);}
function toggleSketch(ids=selectedIds()){
 if(replaySource)return;
 const chosen=ids.map(id=>oBy(id)||pBy(id)).filter(Boolean);if(!chosen.length)return;
 const mark=!chosen.every(isSketch),chosenIds=new Set(chosen.map(e=>e.id));
 transact(()=>{
  const previous=new Map([...state.points,...state.objects].map(e=>[e.id,isSketch(e)]));
  for(const entry of chosen){
   if(mark){entry.sketch=true;delete entry.sketchAuto;}
   else{delete entry.sketch;delete entry.sketchAuto;delete entry.exerciseSketchBounds;}
  }
  const touched=new Set(chosen.flatMap(e=>e.id.startsWith('o')?objectPointIds(e):[]));
  for(const p of state.points){
   if(chosenIds.has(p.id)||!touched.has(p.id)||p.sketch)continue;
   if(mark&&!state.objects.some(o=>!isSketch(o)&&objectPointIds(o).includes(p.id)))p.sketchAuto=true;
   else if(!mark)delete p.sketchAuto;
  }
  // Existing labels in the destination group win. Only incoming conflicts change;
  // reserve the incoming labels that are already free before introducing suffixes.
  const pointRenames=new Map();
  for(const entries of [state.points,state.objects])for(const sketch of [false,true]){
   const group=labelGroup(entries,sketch),used=new Set();
   const incoming=group.filter(e=>previous.get(e.id)!==sketch&&e.label);
   const residents=group.filter(e=>previous.get(e.id)===sketch&&e.label);
   for(const e of residents)used.add(labelKey(e.label));
   const conflicts=[];
   for(const e of incoming){const key=labelKey(e.label);if(used.has(key))conflicts.push(e);else used.add(key);}
   for(const e of conflicts){
    const old=e.label;e.label=availableLabel(old,used);used.add(labelKey(e.label));
    if(entries===state.points)pointRenames.set(e.id,old);
   }
  }
  for(const o of state.objects)if(o.type==='polygon'&&o.kind==='triangle')
   o.vertices.forEach((id,i)=>{
    const old=pointRenames.get(id),side=(i+1)%3;
    if(old&&o.sideLabels[side]===old.toLowerCase())o.sideLabels[side]=pBy(id).label.toLowerCase();
   });
 });
 status(mark?'Výběr je náčrtek. Zůstává ve výkrese, ale neuvádí se v postupu.':'Výběr je znovu součástí postupu konstrukce.');
}
$('markSketch').addEventListener('click',()=>toggleSketch());
function describeStep(patch,{worksheet=false}={}){const objects=patch.o.filter(o=>!isSketch(o));if(objects.length)return objects.map(o=>{if(o.type==='segment'){
 const points=[pBy(o.a),pBy(o.b)];
 if(worksheet&&!points.every(p=>p?.label&&!p.helper))return o.label;
 return ((worksheet?'':o.label)||points.map(p=>p.label).join(''))+'; '+measurementSummary(o);
 }if(o.type==='line'){
 const line=lineThroughPoints(o);if(line)return o.label+'; '+o.label+' = '+line;
 if(worksheet){
  const c=curve(o.id),on=c&&state.points.filter(p=>p.label&&!p.helper&&!isSketch(p)&&point(p.id)&&G.dist(point(p.id),G.project(point(p.id),c.a,c.b))<.00024);
  const tangent=c&&state.objects.find(q=>q.type==='circle'&&q.id!==o.id&&!isSketch(q)&&(()=>{const z=curve(q.id);return z&&Math.abs(G.dist(z.c,G.project(z.c,c.a,c.b))-z.r)<.00018;})());
  const named=on?.map(p=>p.label)||[];
  if(tangent)return o.label+'; |'+pBy(tangent.center)?.label+o.label+'| = '+fmtCm(curve(tangent.id).r)+' cm'+(named.length?'; '+named[0]+' ∈ '+o.label:'');
  if(named.length===1)return o.label+'; '+named[0]+' ∈ '+o.label;
 }
 return o.label;
 }if(o.type==='polygon')return o.vertices.length<=4?constructionOutlineTitle(o.vertices):o.vertices.map(id=>pBy(id).label).join('');if(o.type==='parallel'){
 const p=worksheet&&pBy(o.through),name=constructionBaseName(o.base);
 return (p?.label&&!p.helper?o.label+'; '+o.label+' ∥ '+name+'; '+p.label+' ∈ '+o.label:describeParallel(o))+(worksheet&&o.worksheetReason?'; '+o.worksheetReason:'');
 }if(o.type==='perp')return describePerpendicular(o);if(o.type==='circle'||o.type==='arc'){
 const center=pBy(o.center).label,r=curve(o.id)?.r,radius=worksheet&&pBy(o.worksheetRadiusRef)?.label;
 const formula=o.worksheetReason&&/^2 · \|/.test(o.worksheetReason);
 return o.label+'; ('+center+(formula?'; '+o.worksheetReason:radius?'; |'+center+radius+'|':Number.isFinite(r)?'; '+fmtCm(r)+' cm':'')+')'+
  (worksheet&&o.worksheetReason&&!formula?'; '+o.worksheetReason:'');
 }if(o.type==='angle')return angleName([o.arm,o.vertex,o.end])+'; '+measurementSummary(o)+(worksheet?(o.worksheetReason?'; '+o.worksheetReason:''):'');if(o.type==='measure')return measurementSummary(o);return o.label;}).join(' · ');return patch.p.filter(p=>!isSketch(p)).map(describeConstructionPoint).join(' · ').slice(0,1000);}
function constructionOutlineTitle(ids){
  const labels=ids.map(id=>pBy(id).label),compare=(a,b)=>a.localeCompare(b,'cs',{numeric:true});
  const first=labels.reduce((min,_,i)=>compare(labels[i],labels[min])<0?i:min,0);
  const ordered=[...labels.slice(first),...labels.slice(0,first)];
  if(compare(ordered[1],ordered.at(-1))>0)ordered.splice(1,ordered.length-1,...ordered.slice(1).reverse());
  return (ids.length===3?'△':'Čtyřúhelník ')+ordered.join('');
 }
// Recognize the perimeter in the construction log; don't replace the drawn segments by a new object.
function groupClosedOutlines(c){
 const graph=new Map(),output=[],finishedQuads=[],outlineSteps=new WeakSet();
 const link=(a,b)=>{if(!graph.has(a))graph.set(a,new Set());graph.get(a).add(b);};
 const add=e=>{if(!isSketch(e)&&e.type==='segment'){link(e.a,e.b);link(e.b,e.a);}};
 const edge=(a,b)=>[a,b].sort().join(':');
 const perimeter=ids=>new Set(ids.map((a,i)=>edge(a,ids[(i+1)%ids.length])));
 const simple=ids=>{
  const ps=ids.map(id=>point(id));if(ps.some(p=>!p))return false;
  const vectors=ps.map((a,i)=>G.sub(ps[(i+1)%ps.length],a));
  if(vectors.some((v,i)=>{const u=vectors[(i+1)%vectors.length];return G.len(v)<G.EPS||Math.abs(G.cross(v,u))<=G.EPS*G.len(v)*G.len(u);}))return false;
  if(ps.length!==4)return true;
  const side=i=>({type:'segment',a:ps[i],b:ps[(i+1)%4]});
  return !G.intersections(side(0),side(2)).length&&!G.intersections(side(1),side(3)).length;
 };
 const find=e=>{
  if(graph.get(e.a)?.has(e.b)||finishedQuads.some(q=>q.ids.includes(e.a)&&q.ids.includes(e.b)&&!q.edges.has(edge(e.a,e.b))))return null;
  const triangles=[],quads=[];
  for(const x of graph.get(e.a)||[]){
   if(x===e.b)continue;
   if(graph.get(x)?.has(e.b)&&simple([e.a,x,e.b]))triangles.push([e.a,x,e.b]);
   for(const y of graph.get(x)||[]){
    if(y===e.a||y===e.b||!graph.get(y)?.has(e.b))continue;
    if(simple([e.a,x,y,e.b]))quads.push([e.a,x,y,e.b]);
    if(quads.length>1)return null; // Ambiguous boundary: preserve individual drawing steps.
   }
  }
  if(quads.length===1&&triangles.every(triangle=>triangle.every(id=>quads[0].includes(id))))return quads[0];
  return !quads.length&&triangles.length===1?triangles[0]:null;
 };
 const isConnection=p=>!p.p.length&&!p.r.length&&p.o.length===1&&!isSketch(p.o[0])&&p.o[0].type==='segment';
 c.base.objects.forEach(add);
 for(const step of c.steps){
  const {patch}=step;
  if(step.microsteps||patch.p.length||patch.r.length||!patch.o.length||!patch.o.every(o=>o.type==='segment'&&!isSketch(o))){
   output.push(step);patch.o.forEach(add);continue;
  }
  for(const o of patch.o){
   const outline=find(o),single={p:[],o:[o],r:[]};
   add(o);
   if(!outline){output.push({text:describeStep(single),patch:single});continue;}
   const sides=perimeter(outline);
   if(outline.length===4)finishedQuads.push({ids:outline,edges:sides});
   // Keep the original basis and every intervening construction. Only coalesce consecutive
   // plain side connections immediately before closure, without hiding prerequisite objects.
   while(output.length&&!outlineSteps.has(output.at(-1))&&isConnection(output.at(-1).patch)){
    const prev=output.at(-1).patch.o[0];
    if(!sides.has(edge(prev.a,prev.b)))break;
    single.o.unshift(prev);output.pop();
   }
   const completed={text:constructionOutlineTitle(outline),patch:single};output.push(completed);outlineSteps.add(completed);
  }
 }
 return {...c,steps:output};
}
function refreshAutomaticMidpoints(data){
 const points=new Map(data.points.map(p=>[p.id,p])),objects=new Map(data.objects.map(o=>[o.id,o]));
 const resolved=new Set(),renamed=new Map();
 function update(p,visiting=new Set()){
  if(!p||p.helper||p.customLabel||resolved.has(p.id)||visiting.has(p.id)||isSketch(p))return;
  const ends=midpointEndpoints(p,id=>objects.get(id)),left=ends?.map(id=>points.get(id));
  if(!left?.every(Boolean)||!data.settings.autoNames&&!p.label.startsWith('S_{'))return;
  visiting.add(p.id);left.forEach(q=>update(q,visiting));visiting.delete(p.id);
  const name=G.midpointLabel(...left.map(q=>q.label));
  if(name&&name.length<=75){
   const label=uniqueLabel(name,data.points,p.id,isSketch(p));
   if(label!==p.label){renamed.set(p.id,{old:p.label,label});p.label=label;}
  }
  resolved.add(p.id);
 }
 data.points.forEach(p=>update(p));
 return renamed;
}
function migrateAutomaticMidpoints(data){
 const renamed=refreshAutomaticMidpoints(data);
 if(!renamed.size)return;
 const sync=xs=>{for(const p of xs||[]){const pair=renamed.get(p.id);if(pair?.old===p.label)p.label=pair.label;}};
 sync(data.construction?.base?.points);
 for(const step of data.construction?.steps||[])sync(step.patch?.p);
 data.constructionPolicyVersion=0;
}
function recordConstruction(){
 if(replaySource)return;
 refreshAutomaticMidpoints(state);
 const now=A.scene(state),patch=A.diff(recordedScene,now);
 if(state.constructionPolicyVersion!==12||patch.p.length||patch.o.length||patch.r.length){
  state.construction=groupClosedOutlines(A.reconcileConstruction(state.construction||{base:recordedScene,steps:[]},now,p=>describeStep(p).slice(0,1000),p=>segmentDivision(p)||constructionIntersection(p)));
  state.constructionPolicyVersion=12;
 }
 recordedScene=now;
}
// Shared and local replay use the same animations; the authored steps remain authoritative.
let demoMotion=null,demoPlaying=false,demoDelay=0;
const replayDemo=()=>window.GeometryReplayDemo;
const hasReplayDemo=()=>!!(replaySource||state).construction?.steps?.length&&!!replayDemo();
function updateReplayDemo(){
 const visible=hasReplayDemo();
 for(const id of ['replayAnimate','mobileReplayAnimate']){
  const b=$(id);if(!b)return;b.hidden=!visible||(id==='mobileReplayAnimate'&&!replaySource);
  b.textContent=id==='replayAnimate'?(demoPlaying?'Zastavit animaci':'Přehrát animaci'):(demoPlaying?'■':'▷');
  b.setAttribute('aria-label',demoPlaying?'Zastavit animaci':'Přehrát animaci');
  b.setAttribute('aria-pressed',String(demoPlaying));
 }
}
function stopReplayDemo(clear=true){
 if(demoDelay)clearTimeout(demoDelay);
 demoDelay=0;demoPlaying=false;
 if(clear&&demoMotion){
  cancelAnimationFrame(demoMotion.frame);demoMotion=null;
  svg.querySelector('[data-replay-preview]')?.remove();
  if(replaySource)constructionStatus(replayCursor?replaySource.construction.steps[replayCursor-1].text:'Začátek konstrukce. Pokračuj šipkou doprava.');
 }
 updateReplayDemo();
}
function paintExerciseResults(parent,objectIds,pointRoles,progress=1){
 if(!objectIds.length&&!pointRoles.length||!(progress>0))return;
 const color='#205bc4',width=2.2+1.6*progress;
 const mask=svg.querySelector('#worksheetLineMask')?'url(#worksheetLineMask)':null;
 const layer=el('g',{'data-exercise-result':'true',opacity:progress,'pointer-events':'none','aria-hidden':'true'},parent);
 const paint=(c,o,part='')=>{
  if(!c)return;
  el('path',{d:pathFor(c),...style({color,width:Math.max(width,o.width+.65),dash:o.dash||'solid'}),
   mask:c.a&&c.type!=='segment'?mask:null,'data-result-object':o.id,'data-result-part':part},layer);
 };
 for(const id of objectIds){
  const o=oBy(id);if(!o||o.hidden||isSketch(o))continue;
  if(o.type==='polygon'){
   for(let i=0;i<o.vertices.length;i++)paint(curve(id+':'+i),o,'side');
  }else if(o.type==='angle'||o.type==='measure'&&o.mode==='angle'){
   const [a,v,b]=(o.type==='angle'?[o.arm,o.vertex,o.end]:o.refs).map(id=>point(id));if(!v||!a||!b)continue;
   const start=Math.atan2(a.y-v.y,a.x-v.x),sweep=G.angleDelta(Math.atan2(b.y-v.y,b.x-v.x),start);
   for(const tip of [a,b]){
    const len=G.dist(v,tip);if(len>G.EPS)paint({type:'segment',a:v,b:G.add(v,G.mul(G.sub(tip,v),Math.min(1,px(49)/len)))},o,'arm');
   }
   paint({type:'arc',c:v,r:px(28),start,sweep},o,'arc');
   if(Math.abs(Math.abs(sweep)-Math.PI/2)<1e-7){
    const c=toScreen(G.radial(v,px(17),start+sweep/2));
    el('circle',{cx:c.x,cy:c.y,r:2.6,fill:color,'data-result-object':id,'data-result-part':'dot'},layer);
   }
  }else paint(curve(id),o);
 }
 for(const [id,role] of pointRoles){
  const p=pBy(id),q=point(id);if(!p||p.hidden||isSketch(p)||!q)continue;
  const c=toScreen(q),excluded=role==='excluded';
  el('circle',{cx:c.x,cy:c.y,r:excluded?4.7:5.7,fill:excluded?'#fff':color,stroke:excluded?color:'#fff',
   'stroke-width':excluded?2.3:1.75,'data-result-point':id,'data-result-role':role},layer);
 }
}
function renderReplayDemo(part){
 svg.querySelector('[data-replay-preview]')?.remove();
 if(exportAll||onMobile()&&mobilePage!=='canvas')return;
 const {done,item,settle,progress,t}=part,api=replayDemo();
 const layer=el('g',{'data-replay-preview':item.type,'pointer-events':'none','aria-hidden':'true'});
 const low=fromScreen({x:0,y:0}),high=fromScreen({x:size.w,y:size.h});
 const bounds={l:low.x,t:low.y,r:high.x,b:high.y};
 const bottom=shape=>{
  if(shape.setSquareGuide){
   const {edge,crossing}=shape.setSquareGuide,foot=G.project(crossing,edge.a,edge.b),dir=G.sub(crossing,foot),length=G.len(dir);
   if(length>G.EPS)return [foot,G.add(crossing,G.mul(dir,.28/length))];
  }
  if(shape.guideCrossings){
   const [a,b]=shape.guideCrossings,v=G.sub(b,a),len=G.len(v);
   if(len>G.EPS){const pad=G.mul(v,.3/len);return [G.sub(a,pad),G.add(b,pad)];}
  }
  return api.visibleStraight(shape,bounds);
 };
 const ink=(shape,curve,mask=false)=>{
  if(!curve)return;
  el('path',{d:pathFor(curve),...style(shape.appearance),'data-replay-stroke':shape.type,
   mask:mask&&svg.querySelector('#worksheetLineMask')?'url(#worksheetLineMask)':null},layer);
 };
 const pencil=tip=>{
  const shaft=el('g',{'data-replay-pencil':'true'},layer);
  el('path',{d:`M${tip.x} ${tip.y}l8 -16 4 2 -12 14Z`,fill:'#dda551',stroke:'#825628','stroke-width':.85},shaft);
  el('circle',{cx:tip.x,cy:tip.y,r:1.55,fill:'#242932'},shaft);
 };
 const tickStroke=(shape,amount)=>{
  const q=toScreen(shape.at),v=G.sub(shape.edge.b,shape.edge.a),l=G.len(v);
  if(l<G.EPS)return null;
  const n={x:-v.y/l,y:v.x/l};
  return [G.add(q,G.mul(n,-4.5)),G.add(q,G.mul(n,-4.5+9*amount))];
 };
 const rulerThrough=([a,b],offset,mode)=>{
  const dir=G.sub(b,a),length=G.len(dir);if(length<G.EPS)return;
  const u=G.mul(dir,1/length),shift=G.mul({x:-u.y,y:u.x},offset);
  const marker=el('g',{'data-replay-guide':mode},layer);
  drawRuler(G.add(G.sub(a,G.mul(u,.35)),shift),dir,null,marker,Math.max(3,Math.ceil(length+.7)));
 };
 const protractorTarget=shape=>replayProtractorMark(shape.c,shape.arm,shape.sweep,shape.at).at;
 const draw=(shape,amount)=>{
  if(amount<=0)return;
  if(shape.type==='point'){
   if(shape.persist&&amount>=.9)for(const p of shape.points){const q=toScreen(p);el('path',{d:`M${q.x-3} ${q.y-3}l6 6M${q.x-3} ${q.y+3}l6 -6`,stroke:'#000','stroke-width':1.2,'data-replay-stroke':'point'},layer);}return;
  }
  if(shape.type==='result'){paintExerciseResults(layer,shape.objectIds,shape.pointRoles,amount);return;}
  if(shape.type==='protractorMark'){
   const at=protractorTarget(shape);
   el('circle',{cx:at.x,cy:at.y,r:2.5,fill:'#242932','data-protractor-tick':'true','data-replay-degrees':Math.round(Math.abs(shape.sweep)*180/Math.PI)},layer);
   return;
  }
  if(shape.type==='rulerTick'){
   const ends=tickStroke(shape,amount);
   if(ends){const [a,b]=ends;el('path',{d:`M${a.x} ${a.y}L${b.x} ${b.y}`,stroke:'#000000','stroke-width':1.55,'stroke-linecap':'round','data-replay-stroke':'rulerTick'},layer);}
   return;
  }
  if(shape.type==='angleMark'){
   const {c,start,sweep,appearance}=shape;
   drawAngleMark(c,start,sweep*amount,28,layer,appearance.color);
  }else if(shape.a){
   const ends=bottom(shape);
   if(ends)ink(shape,api.trace({type:'segment',a:ends[0],b:ends[1]},amount),shape.type!=='segment');
  }else{
   ink(shape,api.trace(shape,amount));
   if(shape.rightMark&&amount>=.9){
    const mark=toScreen(G.radial(shape.c,shape.r*.60,shape.start+shape.sweep/2));
    el('circle',{cx:mark.x,cy:mark.y,r:2,fill:shape.appearance.color||'#000'},layer);
   }
  }
 };
 done.forEach(item=>draw(item,1));draw(item,progress);
 if(item.type==='point'){
  for(const p of item.points){
   const q=toScreen(p);
   el('circle',{cx:q.x,cy:q.y,r:4+8*t,fill:'none',stroke:'#426ee8','stroke-width':2,opacity:.85*(1-t)},layer);
  }
  return;
 }
 if(!state.settings.showInstruments||item.rightMark||item.noInstrument)return;
 if(item.type==='protractorMark'){
  const shift={x:0,y:px(22)*(1-settle)},c=G.add(item.c,shift),arm=G.add(item.arm,shift);
  const degrees=Math.abs(item.sweep)*180/Math.PI;
  drawAngleInstrument(c,arm,item.sweep<0?-1:1,progress>0?degrees:null,layer,replayProtractorMark(item.c,item.arm,item.sweep,item.at).radius);
  if(progress>0){
   const tip=protractorTarget(item);pencil(tip);
   el('text',{x:tip.x+8,y:tip.y-7,fill:'#243c5e','font-size':13,'font-weight':700,'data-protractor-reading':'true'},layer).textContent=fmtCm(Number(degrees.toFixed(1)))+'°';
  }
 }else if(item.type==='rulerTick'){
  if(item.instrument==='straight')rulerThrough(item.crossings,px(18)*(1-settle),'midpoint-straight');
  else{
   const base=G.sub(item.edge.b,item.edge.a),l=G.len(base);
   if(l>G.EPS){
    const along=G.mul(base,1/l),n={x:-along.y,y:along.x};
    const hit=item.crossings[0],distance=hit?G.dist(hit,item.at)*view.scale:0;
    const direction=hit&&G.dot(G.sub(hit,item.at),n)<0?G.mul(n,-1):n;
    const foot=G.add(item.at,G.mul(along,px(18)*(1-settle)));
    drawSetSquare(foot,direction,layer,{span:Math.max(setSquareSize(),(distance+12)*Math.SQRT2),mode:'midpoint'});
   }
  }
  if(progress>0){const ends=tickStroke(item,progress);if(ends)pencil(ends[1]);}
 }else if(item.type==='angleMark'){
  drawAngleInstrument(item.c,item.arm,item.sweep<0?-1:1,Math.abs(item.sweep)*180/Math.PI,layer);
 }else if(item.a){
  const ends=bottom(item);if(!ends)return;
  const [a,b]=ends,dir=G.sub(b,a),length=G.len(dir),unit=G.mul(dir,1/length);
  // A brief approach from below the edge, followed by the moving pencil.
  const approach=G.mul({x:-unit.y,y:unit.x},px(28)*(1-settle));
  if(item.setSquareGuide){
   const {edge,crossing}=item.setSquareGuide,foot=G.project(crossing,edge.a,edge.b);
   const shift=G.mul(G.sub(edge.b,edge.a),px(18)*(1-settle)/G.dist(edge.a,edge.b));
   drawSetSquare(G.add(foot,shift),dir,layer,{span:Math.max(setSquareSize(),(length*view.scale+12)*Math.SQRT2),mode:'segment-axis'});
  }else if(item.tool==='perp'){
   const foot=G.project(item.a,item.base.a,item.base.b);
   drawSetSquare(G.add(foot,approach),dir,layer);
  }
  else if(item.tool==='parallel'){
   const base=item.base,foot=G.project(item.a,base.a,base.b);
   drawParallelInstruments(base,G.add(foot,G.mul(G.sub(item.a,foot),settle)),item.a,layer);
  }else if(item.guideCrossings)rulerThrough(item.guideCrossings,px(20)*(1-settle),'segment-bisector');
  else drawRuler(G.add(a,approach),dir,null,layer,item.type==='segment'?Math.max(4,Math.min(30,Math.ceil(length+1))):rulerLength(length));
  if(progress>0){
   pencil(toScreen(G.add(a,G.mul(dir,progress))));
  }
 }else{
  const c=G.add(item.c,{x:px(18)*(1-settle),y:-px(33)*(1-settle)});
  const tip=G.radial(c,item.r,item.start+item.sweep*progress);
  drawCompass(c,tip,layer);
  if(settle>=1){const pin=toScreen(c);el('circle',{cx:pin.x,cy:pin.y,r:2.3,fill:'#273e5a','data-replay-pivot':'true'},layer);}
 }
}
function scheduleReplayDemo(){
 if(!demoPlaying)return;
 if(!hasReplayDemo()||replayCursor>=replaySource.construction.steps.length){stopReplayDemo(false);return;}
 demoDelay=setTimeout(()=>showReplay(replayCursor+1,{fromDemo:true}),430);
}
function startReplayMotion(index,scene){
 if(!replaySource||!hasReplayDemo()||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return false;
 const points=new Map(scene.points.map(p=>[p.id,p])),objects=new Map(scene.objects.map(o=>[o.id,o]));
 const lookup={point:id=>points.get(id),object:id=>objects.get(id)},positions=new Map();
 const resolve=id=>{if(!positions.has(id))positions.set(id,point(id,new Set(),lookup));return positions.get(id);};
 const entry=replaySource.construction.steps[index-1],previous=A.at(replaySource.construction,replayCursor);
 const items=entry.microsteps?replayDemo().planPhases(previous,A.microPatches(entry),(prior,patch)=>A.apply(A.scene(prior),patch),resolve):
  replayDemo().plan(previous,scene,resolve);
 if(!items.length)return false;
 const demo={index,items,start:null,frame:0};demoMotion=demo;
 constructionStatus(replaySource.construction.steps[index-1].text);
 const draw=now=>{
  if(demoMotion!==demo)return;
  demo.start??=now;
  const part=replayDemo().sample(items,now-demo.start);
  if(!part.item){demoMotion=null;commitReplay(index,scene);scheduleReplayDemo();return;}
  renderReplayDemo(part);demo.frame=requestAnimationFrame(draw);
 };
 demo.frame=requestAnimationFrame(draw);return true;
}
function toggleReplayDemo(){
 if(demoPlaying){stopReplayDemo();return;}
 if(!hasReplayDemo())return;
 demoPlaying=true;
 if(demoMotion){updateReplayDemo();return;}
 if(onMobile()&&mobilePage!=='canvas')setMobilePage('canvas');
 if(!replaySource||replayCursor>=replaySource.construction.steps.length)showReplay(0,{fromDemo:true,skipDemo:true});
 else showReplay(replayCursor+1,{fromDemo:true});
 updateReplayDemo();
}
function showReplay(index,{fromDemo=false,skipDemo=false}={}){
 const jumping=demoMotion?.index===index;
 if(!fromDemo)stopReplayDemo();
 else{if(demoDelay)clearTimeout(demoDelay);demoDelay=0;}
 if(!replaySource){finishEdit();cancel(false);replaySource=clone(state);}
 const c=replaySource.construction,target=Math.max(0,Math.min(c.steps.length,index)),scene=A.at(c,target);
 if(!skipDemo&&!jumping&&target===replayCursor+1&&startReplayMotion(target,scene))return;
 commitReplay(target,scene);scheduleReplayDemo();
}
function commitReplay(index,scene){
 finishEdit();cancel(false);const c=replaySource.construction;
 replayCursor=index;state={...clone(replaySource),...scene};
 selected=null;invalidate();refreshUI();render();revealConstructionStep();
 constructionStatus(replayCursor?c.steps[replayCursor-1].text:'Začátek konstrukce. Pokračuj šipkou doprava.');
 if(state.exerciseAssignment)exerciseEvent();
}
function leaveReplay(){
 if(!replaySource)return;
 stopReplayDemo();
 const fromLink=sharedMode==='view';
 if(fromLink){
  if(typeof history==='undefined')return;
  try{const search=new URLSearchParams(location.search);search.delete('reseni');history.replaceState(null,'',location.pathname+(search.size?'?'+search:'')+COPY_HASH);}catch{status('Kopii se nepodařilo otevřít k úpravám.');return;}
  sharedMode='copy';
 }
 state=replaySource;replaySource=null;recordedScene=A.scene(state);invalidate();refreshUI();render();
 if(fromLink){saveLocal();if(storageOK)status('Upravuješ samostatnou kopii. Natrvalo ji uložíš do prohlížeče nebo do PC.');}
 else status('Nákres je připravený k úpravám.');
 $('app').classList.toggle('exercise-guide',false);if(state.exerciseAssignment)exerciseEvent();
}
function appendStepLabel(node,step){
 const text=printedIndices(symbolicStepText(step.text));
 const names=new Set(),joined=new Map();
 for(const o of step.patch?.o||[]){
  for(const label of [o.label,o.base&&constructionBaseName(o.base)])
   if(label&&/^[a-z]/.test(label))names.add(printedIndices(label));
  if(o.type==='parallel'&&o.base){
   const parts=[constructionBaseName(o.base),o.label].map(printedIndices);
   joined.set(parts.join(''),parts);
  }
 }
 for(const p of step.patch?.p||[]){
  const carriers=constructionIntersection(p)||(p.dep?.edge?[constructionBaseName(p.dep.edge)]:[]);
  for(const label of carriers)if(/^[a-z]/.test(label))names.add(printedIndices(label));
 }
 appendNotation(node,text,{italic:names,joined});
}
// Scroll only the construction panel, never the canvas or the browser page.
function revealConstructionStep(){
 if(!replaySource)return;
 const list=$('constructionSteps'),drawer=$('toolDrawer');
 if(!list?.clientHeight||drawer?.hidden||!$('constructionSection')?.open)return;
 if(!replayCursor){list.scrollTop=0;drawer.scrollTop=0;return;}
 const active=list.querySelector('[aria-current="step"]')?.closest('li');
 if(!active)return;
 for(const pane of [list,drawer]){
  if(pane.scrollHeight<=pane.clientHeight+1)continue;
  const top=pane.getBoundingClientRect().top+pane.clientTop+4,bottom=top+pane.clientHeight-8;
  const r=active.getBoundingClientRect();
  if(r.top<top)pane.scrollTop+=r.top-top;
  else if(r.bottom>bottom)pane.scrollTop+=r.bottom-bottom;
 }
}
function refreshAdvancedUI(){
 const obj=selection(),isPoint=!!pBy(selected),type=obj?.type;
 const ids=selectedIds(),lengthTargets=ids.map(oBy),lengthToggle=$('showLengths');
 const useful=lengthTargets.length>0&&lengthTargets.every(o=>o&&['polygon','segment'].includes(o.type));
 $('lengthVisibility').hidden=!useful;
 $('lengthVisibilityText').textContent=lengthTargets.every(o=>o?.type==='segment')?'Zobrazit délku úsečky':lengthTargets.every(o=>o?.type==='polygon')?'Zobrazit délky stran':'Zobrazit délky';
 const shown=useful?lengthTargets.map(o=>!!o.showLengths):[];
 lengthToggle.checked=shown.length>0&&shown.every(Boolean);
 lengthToggle.indeterminate=shown.includes(true)&&shown.includes(false);
 lengthToggle.disabled=!!replaySource||!useful;
 $('snapLength').checked=state.settings.snapLength!==false;$('lengthStep').value=state.settings.lengthStep||.1;$('angleStep').value=state.settings.angleStep||1;
 const c=(replaySource||state).construction||{steps:[]},steps=c.steps,position=replaySource?replayCursor:steps.length;$('stepCount').textContent=steps.length;$('replayPosition').textContent=position+' / '+steps.length;$('replayPrev').disabled=position<=0;$('replayNext').disabled=position>=steps.length;updateExerciseNavigation();$('replayEdit').hidden=!replaySource;$('exerciseGenerate').hidden=catalogueExercise()?.mode!=='guide';$('exerciseGenerate').disabled=(replaySource||state).exerciseAssignment?.id==='cen-fixed-point';$('exerciseGenerate').title=$('exerciseGenerate').disabled?'Samodružný střed nemá číselný parametr.':'Vygeneruje obdobnou úlohu v této kartě.';$('replayEdit').textContent=sharedMode==='view'?'Upravit kopii':'Upravit celý nákres';
 updateMobileUI();updateReplayDemo();
 const list=$('constructionSteps'),scroll=list.scrollTop||0;list.replaceChildren();steps.forEach((step,i)=>{const li=document.createElement('li'),b=document.createElement('button');appendStepLabel(b,step);if(i+1===position)b.setAttribute('aria-current','step');b.className=i+1===position?'active':i+1>position?'future':'';b.addEventListener('click',()=>{if(onMobile())setMobilePage('canvas');showReplay(i+1);});li.appendChild(b);
 if(step.microtexts?.length>1&&/[OSTRH]\([^)]*\):[^]*→/.test(step.text)){
  const details=document.createElement('details'),summary=document.createElement('summary'),sub=document.createElement('ol'),key=i+'|'+step.text;
  details.className='transform-details';summary.textContent='Dílčí konstrukce';details.append(summary,sub);
  for(const text of step.microtexts){const part=document.createElement('li');appendStepLabel(part,{text,patch:step.patch});sub.append(part);}
  details.open=expandedTransformSteps.has(key);details.addEventListener('toggle',()=>{if(details.open)expandedTransformSteps.add(key);else expandedTransformSteps.delete(key);});li.append(details);
 }
 list.appendChild(li);});list.scrollTop=scroll;$('constructionHint').hidden=!!replaySource;$('constructionHint').textContent='Kroky se ukládají automaticky při rýsování.';
 for(const node of document.querySelectorAll('[data-insert],[data-triangle],[data-quad],#vertexCount,#rotateLeft,#rotateRight,#undo,#redo,#color,#dash,#width,#label,#labelVisible,#fill,#delete'))node.disabled=!!replaySource||(node.id==='undo'&&!undoStack.length)||(node.id==='redo'&&!redoStack.length)||(node.id==='label'&&(!obj||['polygon','stroke'].includes(type)))||(node.id==='fill'&&!!obj&&type!=='polygon')||(node.id==='dash'&&isPoint);
}
let longShareUrl='',longShareInfo='',shortShareRequest=null;
function resetShareDialog(){
 shortShareRequest?.abort();shortShareRequest=null;
 $('restoreShare').hidden=true;$('shortShare').hidden=false;$('shortShare').disabled=false;
}
async function shareDrawing(){
 finishEdit();const button=$('share');button.disabled=true;
 try{
  const code=await A.encode(replaySource||state,view),url=new URL(location.href);
  for(const name of ['cviceni','reseni','ulohy','varianta'])url.searchParams.delete(name);
  url.hash='g2='+code;
  resetShareDialog();
  $('shareUrl').value=longShareUrl=url.href;
  $('shareInfo').textContent=longShareInfo=(replaySource||state).construction.steps.length+' kroků · '+url.href.length.toLocaleString('cs-CZ')+' znaků v odkazu';
  $('shareDialog').showModal();
 }catch(e){status('Odkaz se nepodařilo vytvořit: '+e.message);}
 finally{button.disabled=false;}
}
$('restoreShare').addEventListener('click',()=>{
 resetShareDialog();$('shareUrl').value=longShareUrl;$('shareInfo').textContent=longShareInfo;
 $('shortShare').focus({preventScroll:true});
});
$('shareDialog').addEventListener('close',resetShareDialog);
$('shortShare').addEventListener('click',async()=>{
 if(shortShareRequest)return;
 if(longShareUrl.length>window.GeometryShareShortener.limit){
  $('shareInfo').textContent='Odkaz má víc než 8 192 znaků. Můžeš zkopírovat původní.';
  return;
 }
 if(location.protocol!=='https:'){$('shareInfo').textContent='Zkrácení je dostupné jen na webu přes HTTPS.';return;}
 const controller=new AbortController();shortShareRequest=controller;
 $('shortShare').disabled=true;$('shareInfo').textContent='Zkracuju odkaz…';
 const timer=setTimeout(()=>controller.abort(),18000);
 try{
  const short=await window.GeometryShareShortener.shorten(longShareUrl,{signal:controller.signal});
  if(shortShareRequest!==controller||!$('shareDialog').open)return;
  $('shareUrl').value=short;$('restoreShare').hidden=false;$('shortShare').hidden=true;
  $('shareInfo').textContent='Krátký odkaz je připravený.';
  $('copyShare').focus({preventScroll:true});
 }catch(error){
  if(shortShareRequest===controller&&$('shareDialog').open)
   $('shareInfo').textContent=(error.name==='AbortError'||error instanceof TypeError)?
    'Zkracovač neodpověděl. Můžeš to zkusit znovu nebo zkopírovat dlouhý odkaz.':error.message;
 }finally{
  clearTimeout(timer);
  if(shortShareRequest===controller){shortShareRequest=null;$('shortShare').disabled=false;}
 }
});

let sharedRead=0;
async function loadShared(){
 const hash=location.hash,ticket=++sharedRead;
 const code=new URLSearchParams(hash.slice(1)).get('g2');
 if(!code){if(!hash&&sharedMode&&!exerciseReview)location.reload();return;}
 try{
  const result=await A.decode(code),data=result.state;
  if(ticket!==sharedRead||hash!==location.hash)return;
  if(!validData(data))throw Error('Neplatný nákres v odkazu.');
  const next=normalize(data);
  if(!validConstruction(next.construction,next))throw Error('Neplatný postup konstrukce.');
  stopReplayDemo();finishEdit();cancel(false);
  sharedMode='view';state=next;replaySource=null;recordedScene=A.scene(state);recordConstruction();undoStack=[];redoStack=[];
  if(validSavedView(result.view))view=onMobile()?{...result.view,scale:Math.min(result.view.scale,phoneScale())}:result.view;
  if(onMobile())setMobilePage('canvas');else setDrawer('tools',true,'construction');showReplay(0);
  status('Nákres z odkazu je načtený. Tvůj rozpracovaný výkres zůstává beze změny.');exerciseEvent();
 }catch(e){if(ticket===sharedRead&&hash===location.hash)status('Odkaz se nepodařilo otevřít: '+e.message);}
}
function validSavedView(v){return v&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&v.scale>=10&&v.scale<=220;}
function validConstruction(c,finalScene=null){try{if(!c||!c.base||!Array.isArray(c.steps)||c.steps.length>2000)return false;let scene=clone(c.base);const check=scene=>validData({version:1,nextId:1,...scene});if(!check(scene))return false;for(const step of c.steps){if(typeof step.text!=='string'||step.text.length>1000||!step.patch||!['p','o','r'].every(k=>Array.isArray(step.patch[k]||[])))return false;for(const sub of A.microPatches(step)){scene=A.apply(scene,sub);if(!check(scene))return false;}}if(finalScene){const delta=A.diff(scene,A.scene(finalScene));if(delta.p.length||delta.o.length||delta.r.length)return false;}return true;}catch(e){return false;}}
function setupAdvanced(){$('showLengths').addEventListener('change',()=>{
 const ids=selectedIds();
 if(!ids.length||!ids.every(id=>['polygon','segment'].includes(oBy(id)?.type)))return;
 editProperty('showLengths',$('showLengths').checked);
});$('segmentMode').addEventListener('change',()=>{$('segmentLengthField').hidden=$('segmentMode').value!=='fixed';requestRender();});for(const id of ['angleValue','segmentLength'])$(id).addEventListener('input',requestRender);
for(const [id,mode] of [['angleFree','free'],['angleFixed','fixed']])$(id).addEventListener('click',()=>{angleMode=mode;updateAngleToolbar();positionCompassToolbar();updatePendingStatus();requestRender();if(mode==='fixed'){$('angleValue').focus();$('angleValue').select();}else svg.focus({preventScroll:true});});
$('angleValue').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();if(fixedAngleValue()!==null){svg.focus({preventScroll:true});updatePendingStatus();}else status('Zadej velikost v rozsahu od 0° do 180°.');}});
 for(const key of ['snapLength','lengthStep','angleStep'])$(key).addEventListener('change',()=>{state.settings[key]=key==='snapLength'?$(key).checked:Number($(key).value);changed();});$('replayStart').addEventListener('click',()=>navigateReplay(-1));$('replayPrev').addEventListener('click',()=>showReplay((replaySource?replayCursor:state.construction.steps.length)-1));$('replayNext').addEventListener('click',()=>showReplay((replaySource?replayCursor:0)+1));$('replayEnd').addEventListener('click',()=>navigateReplay(1));
 for(const id of ['replayAnimate','mobileReplayAnimate'])$(id).addEventListener('click',toggleReplayDemo);
 $('constructionSection').addEventListener('toggle',()=>{if($('constructionSection').open)revealConstructionStep();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&(demoMotion||demoPlaying))stopReplayDemo();});$('replayEdit').addEventListener('click',leaveReplay);$('share').addEventListener('click',shareDrawing);$('shareSteps').addEventListener('click',shareDrawing);$('closeShare').addEventListener('click',()=>$('shareDialog').close());$('copyShare').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('shareUrl').value);$('shareInfo').textContent='Odkaz je zkopírovaný.';}catch(e){$('shareUrl').focus();$('shareUrl').select();$('shareInfo').textContent='Odkaz je označený. Zkopíruj jej klávesami Ctrl+C nebo podržením.';}});
 try{const panels=JSON.parse(localStorage.getItem(STORAGE+'.panels'));if(panels)for(const el of document.querySelectorAll('details[id]'))if(el.id in panels)el.open=panels[el.id];}catch(e){}for(const el of document.querySelectorAll('details[id]'))el.addEventListener('toggle',()=>{try{const panels={};for(const d of document.querySelectorAll('details[id]'))panels[d.id]=d.open;localStorage.setItem(STORAGE+'.panels',JSON.stringify(panels));}catch(e){}});window.addEventListener('hashchange',loadShared);loadShared();}

function validData(data){
 if(!data||data.version!==1||!Array.isArray(data.points)||!Array.isArray(data.objects)||data.notes!==undefined&&!N.valid(data.notes)||data.pictures!==undefined&&!I.valid(data.pictures)||data.points.length>2000||data.objects.length>1000)return false;
 const finite=n=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<1e7,id=x=>typeof x==='string'&&/^[po]\d+$/.test(x),label=x=>typeof x==='string'&&x.length<=80,color=x=>/^#[\da-f]{6}$/i.test(x),offset=x=>!x||(finite(x.x)&&finite(x.y));
 const ids=new Set();for(const e of [...data.points,...data.objects]){if(!id(e.id)||ids.has(e.id)||!label(e.label)||!offset(e.labelOffset))return false;ids.add(e.id);}
 const pointIds=new Set(data.points.map(p=>p.id)),objectIds=new Set(data.objects.map(o=>o.id));const ref=x=>pointIds.has(x),base=x=>typeof x==='string'&&objectIds.has(x.split(':')[0]);
 for(const p of data.points){if(!finite(p.x)||!finite(p.y)||!color(p.style?.color)||!finite(p.style?.width)||p.style.width<.5||p.style.width>12||(p.owner&&!objectIds.has(p.owner)))return false;const d=p.dep;if(d&&!(d.kind==='distance'&&ref(d.from)&&d.from!==p.id&&finite(d.length)&&d.length>0&&finite(d.angle)||d.kind==='angle'&&ref(d.vertex)&&ref(d.arm)&&d.vertex!==p.id&&d.arm!==p.id&&finite(d.radius)&&d.radius>0&&finite(d.angle)||['ratio','curveAngle'].includes(d.kind)&&base(d.edge)&&finite(d.t)||d.kind==='foot'&&base(d.edge)&&ref(d.from)||d.kind==='intersection'&&base(d.a)&&base(d.b)&&Number.isInteger(d.branch)&&d.branch>=0&&d.branch<2))return false;}
 for(const o of data.objects){if(o.exerciseSketchBounds!==undefined&&(!o.exerciseSketch||o.type!=='line'||!o.exerciseSketchBounds?.a||!o.exerciseSketchBounds?.b||![o.exerciseSketchBounds.a.x,o.exerciseSketchBounds.a.y,o.exerciseSketchBounds.b.x,o.exerciseSketchBounds.b.y].every(finite)||o.exerciseSketchBounds.a.x>=o.exerciseSketchBounds.b.x||o.exerciseSketchBounds.a.y>=o.exerciseSketchBounds.b.y))return false;if(o.sideOutline!==undefined&&(o.type!=='segment'||!Array.isArray(o.sideOutline)||o.sideOutline.length<3||o.sideOutline.length>40||!o.sideOutline.every(id)))return false;if(!color(o.color)||!finite(o.width)||o.width<.5||o.width>12||!['solid','dashed','dashdot'].includes(o.dash))return false;if(o.type==='stroke'){if(!Array.isArray(o.samples)||o.samples.length<1||o.samples.length>4096||!o.samples.every(p=>finite(p.x)&&finite(p.y)))return false;}else if(o.type==='polygon'){if(!Array.isArray(o.vertices)||o.vertices.length<3||o.vertices.length>40||!o.vertices.every(ref)||!Array.isArray(o.sideLabels)||!o.sideLabels.every(label))return false;}else if(o.type==='angle'){if(!ref(o.vertex)||!ref(o.arm)||!ref(o.end)||!finite(o.angle))return false;}else if(o.type==='measure'){if(!['distance','angle'].includes(o.mode)||!Array.isArray(o.refs)||o.refs.length!==(o.mode==='distance'?2:3)||!o.refs.every(ref))return false;}else if(['segment','line','ray'].includes(o.type)){if(!ref(o.a)||!ref(o.b)||o.a===o.b)return false;}else if(['perp','parallel'].includes(o.type)){if(!base(o.base)||!ref(o.through))return false;}else if(['arc','circle'].includes(o.type)){if(!ref(o.center)||!ref(o.through)||o.type==='arc'&&(!finite(o.start)||!finite(o.sweep)))return false;}else return false;}
 return Number.isInteger(data.nextId)&&data.nextId>0&&data.nextId<1e7;
}
function objectPointIds(o){return [o.a,o.b,o.center,o.through,o.vertex,o.arm,o.end,o.foot,...(o.refs||[]),...(o.vertices||[])].filter(Boolean);}
function pointDependencies(data){
 return new Set([...data.objects.flatMap(objectPointIds),...data.points.flatMap(p=>[p.dep?.from,p.dep?.vertex,p.dep?.arm])].filter(Boolean));
}
function normalizeConstructionHelpers(data){
 const births=new Map();
 for(const [i,step] of (data.construction?.steps||[]).entries())
  for(const e of [...(step.patch?.p||[]),...(step.patch?.o||[])])if(!births.has(e.id))births.set(e.id,i);
 const occurrences=new Map(),pointRefs=new Set(data.points.flatMap(p=>[p.dep?.from,p.dep?.vertex,p.dep?.arm]));
 for(const o of data.objects)for(const id of objectPointIds(o))occurrences.set(id,(occurrences.get(id)||0)+1);
 const byId=new Map(data.points.map(p=>[p.id,p])),helpers=new Set();
 for(const o of data.objects){
  const n=births.get(o.id);if(n===undefined)continue;
  const endpoints=o.type==='line'?[o.a,o.b]:['arc','circle','parallel','perp'].includes(o.type)?[o.through]:[];
  for(const id of endpoints){const p=byId.get(id);
   if(p&&!p.helper&&!p.customLabel&&!p.owner&&!p.circleSketchRole&&!p.exerciseSketch&&births.get(id)===n&&occurrences.get(id)===1&&!pointRefs.has(id))helpers.add(id);
  }
 }
 if(!helpers.size)return;
 const sync=points=>{for(const p of points||[])if(helpers.has(p.id))Object.assign(p,{helper:true,label:'',labelVisible:false});};
 sync(data.points);sync(data.construction?.base?.points);
 for(const step of data.construction?.steps||[])sync(step.patch?.p);
 data.constructionPolicyVersion=0;
}
function normalizeCircleNames(data){
 const repairs=new Map();
 for(const o of data.objects){
  if(o.type!=='circle'||o.customLabel||!(/^[kl]_?\d+$/i.test(o.label))||/^k_\d+$/.test(o.label))continue;
  const before=o.label,wanted='k_'+before.match(/\d+$/)[0];
  const group=labelGroup(data.objects,isSketch(o));
  o.label=group.some(e=>e.id!==o.id&&e.label===wanted)?indexedCurveLabel('k',group,isSketch(o)):wanted;
  repairs.set(o.id,{before,after:o.label});
 }
 if(!repairs.size)return;
 const sync=entries=>{for(const e of entries||[]){const pair=repairs.get(e.id);if(pair&&e.label===pair.before)e.label=pair.after;}};
 sync(data.construction?.base?.objects);
 for(const step of data.construction?.steps||[])sync(step.patch?.o);
 data.constructionPolicyVersion=0;
}
function normalizeDuplicateLabels(data){
 const repairs=new Map();
 for(const entries of [data.points,data.objects])for(const sketch of [false,true]){
  const ordered=labelGroup(entries,sketch).sort((a,b)=>Number(!!b.customLabel)-Number(!!a.customLabel)),seen=new Set();
  for(const e of ordered){
   const key=labelKey(e.label);if(!key)continue;
   if(seen.has(key)){const before=e.label;e.label=uniqueLabel(before,entries,e.id);repairs.set(e.id,{before,after:e.label});}
   seen.add(labelKey(e.label));
  }
 }
 if(!repairs.size||!data.construction)return;
 const patch=entries=>{for(const e of Array.isArray(entries)?entries:[]){const fix=repairs.get(e?.id);if(fix&&e.label===fix.before)e.label=fix.after;}};
 patch(data.construction.base?.points);patch(data.construction.base?.objects);
 for(const step of Array.isArray(data.construction.steps)?data.construction.steps:[]){patch(step?.patch?.p);patch(step?.patch?.o);}
}
function normalize(data){const fresh=initial();data.notes=N.normalize(data.notes);data.pictures=I.normalize(data.pictures);data.settings={...fresh.settings,...data.settings};data.defaults={...fresh.defaults,...data.defaults};if(data.strokeDefaultsVersion!==1){if(data.defaults.width===2)data.defaults.width=DEFAULT_STROKE;data.strokeDefaultsVersion=1;}if(data.appearanceVersion!==4){if(data.appearanceVersion!==3&&data.defaults.color==='#355fe0')data.defaults.color='#000000';data.defaults.labelVisible=true;data.defaults.pointLabelsVisible=true;data.appearanceVersion=4;}if(data.labelPolicyVersion!==1){
 const migrate=(points,objects)=>{
  for(const point of points||[])if(!point.helper&&typeof point.labelVisible==='boolean'&&point.labelVisible!==data.defaults.pointLabelsVisible)point.legacyLabelOverride=point.labelVisible;
  for(const o of objects||[])if(typeof o.labelVisible==='boolean'&&o.labelVisible!==data.defaults.labelVisible)o.labelOverride=o.labelVisible;
 };
 migrate(data.points,data.objects);
 if(data.construction?.base)migrate(data.construction.base.points,data.construction.base.objects);
 for(const step of Array.isArray(data.construction?.steps)?data.construction.steps:[])if(step?.patch)migrate(step.patch.p,step.patch.o);
 data.labelPolicyVersion=1;
}
normalizeConstructionHelpers(data);normalizeCircleNames(data);
 for(const o of data.objects)if(!o.customLabel&&(o.type==='angle'&&/^[αβγδ](?:_\d+)?$/.test(o.label)||o.type==='measure'&&o.mode==='angle'&&o.label.startsWith('∠')))o.label='';
 normalizeDuplicateLabels(data);migrateAutomaticMidpoints(data);data.defaults.fill=false;const s=data.settings;s.gridStep=Number(s.gridStep);if(!Number.isFinite(s.gridStep)||s.gridStep<.1||s.gridStep>10)s.gridStep=1;s.parts=[...segmentFractions];for(const key of ['showGrid','snapGrid','snapPoints','snapParts','snapObjects','snapArcFractions','showInstruments','autoNames'])s[key]=s[key]!==false;s.compassMode=s.compassMode==='fixed'?'fixed':'free';s.compassRadius=Number(s.compassRadius);if(!(s.compassRadius>=.1&&s.compassRadius<=1000))s.compassRadius=3;s.compassHasRadius=!!s.compassHasRadius||s.compassRadius!==3;s.lengthStep=[.1,.5,1].includes(Number(s.lengthStep))?Number(s.lengthStep):.1;s.angleStep=[1,5,10,15].includes(Number(s.angleStep))?Number(s.angleStep):1;data.nextId=Math.max(data.nextId,...[...data.points,...data.objects].map(o=>Number(o.id.slice(1))+1));if(!data.construction)data.construction={base:A.scene(data),steps:[]};return data;}
$('fileInput').addEventListener('change',async()=>{const file=$('fileInput').files[0];if(!file)return;try{if(file.size>8e6)throw Error('Soubor je příliš velký.');const data=JSON.parse(await file.text());if(data.format!=='bernio-geometry'||!validData(data.state))throw Error('Neplatný soubor Geometry.');const next=normalize(data.state);if(!validConstruction(next.construction,next))throw Error('Neplatný postup konstrukce v souboru.');leaveReplay();cancel(false);before();state=next;recordedScene=A.scene(state);selected=null;changed();fit();status('Nákres i postup jsou otevřené.');exerciseEvent();}catch(e){status(e.message||'Soubor se nepodařilo načíst.');}$('fileInput').value='';});
$('export').addEventListener('click',()=>{
 finishEdit();cancel(false);exportAll=true;try{render();}finally{exportAll=false;}const copy=svg.cloneNode(true);if(onMobile())render();copy.querySelectorAll('[data-point],[data-rotate],[data-note-controls],[data-picture-frame],[data-picture-preview]').forEach(e=>e.remove());copy.querySelectorAll('path[stroke="transparent"]').forEach(e=>e.remove());copy.querySelectorAll('[data-label],[data-object],[data-edge]').forEach(e=>{e.removeAttribute('data-label');e.removeAttribute('data-object');e.removeAttribute('data-edge');});const bg=document.createElementNS(NS,'rect');bg.setAttribute('width','100%');bg.setAttribute('height','100%');bg.setAttribute('fill','white');copy.insertBefore(bg,copy.firstChild);copy.setAttribute('width',size.w);copy.setAttribute('height',size.h);copy.setAttribute('xmlns',NS);const blob=new Blob([new XMLSerializer().serializeToString(copy)],{type:'image/svg+xml;charset=utf-8'}),url=URL.createObjectURL(blob),img=new Image();img.onload=()=>{const canvas=document.createElement('canvas');canvas.width=size.w*2;canvas.height=size.h*2;const ctx=canvas.getContext('2d');ctx.scale(2,2);ctx.drawImage(img,0,0);canvas.toBlob(b=>{if(b)download(b,'geometry.png');else status('PNG se nepodařilo vytvořit.');});URL.revokeObjectURL(url);};img.onerror=()=>{URL.revokeObjectURL(url);status('PNG se nepodařilo vytvořit.');};img.src=url;
});
document.addEventListener('keydown',e=>{
 if($('exercisesDialog')?.open)return;
 if(e.key==='Shift')redrawDrawingAxis(true);
 if(e.key!=='Escape')return;
 if(demoMotion||demoPlaying)stopReplayDemo();
 if(onMobile()&&mobilePage!=='canvas'&&!document.querySelector('dialog[open]')){e.preventDefault();e.stopImmediatePropagation();setMobilePage('canvas');return;}
 e.preventDefault();e.stopImmediatePropagation();
 finishEdit(true);
 setColorPalette(false);setObjectShelfExpanded(false);
 for(const id of ['newTaskDialog','shareDialog','noteDialog','browserDrawingsDialog','browserDrawingSaveDialog'])if($(id)?.open)$(id).close();
 abortDrag();
 if(!constructionDrawerPinned())setDrawer('tools',false);setDrawer('properties',false);selected=null;selectedNote=null;selectedPicture=null;++pictureRead;setTool('select');svg.focus({preventScroll:true});
},true);
document.addEventListener('keydown',e=>{
 if(['browserDrawingsDialog','browserDrawingSaveDialog','newTaskDialog','shareDialog','noteDialog','exercisesDialog'].some(id=>$(id)?.open))return;
 const key=e.key.toLowerCase(),modifier=(e.ctrlKey||e.metaKey)&&!e.altKey,target=e.target;
 const focusedNote=target.closest?.('[data-note]');
 if(focusedNote&&!replaySource&&tool==='select'&&(key==='enter'||key===' ')){
  const note=noteBy(focusedNote.dataset.note);
  if(note){e.preventDefault();openNote(note);return;}
 }
 if(key==='escape'&&(demoMotion||demoPlaying))stopReplayDemo();
 const nativeText=target.isContentEditable||target.matches('textarea,input:not([type]),input:is([type=text],[type=number],[type=search],[type=email],[type=url],[type=password],[type=tel])');
 if(replaySource&&!modifier&&!e.altKey&&!nativeText&&!target.matches('select')&&(key==='arrowleft'||key==='arrowright'||key==='home'||key==='end')){
  e.preventDefault();if(key==='home'||key==='end'){showReplay(key==='home'?0:replaySource.construction.steps.length,{skipDemo:true});return;}const direction=key==='arrowleft'?-1:1;
  const dest=Math.max(0,Math.min(replaySource.construction.steps.length,replayCursor+direction));
  if(dest!==replayCursor)showReplay(dest);
  return;
 }
 if(!replaySource&&modifier&&!nativeText&&(key==='z'||key==='y')){
  e.preventDefault();if(key==='y'||e.shiftKey)redo();else undo();return;
 }
 if(target===svg&&!replaySource&&modifier&&key==='a'){
  e.preventDefault();if(tool!=='select')setTool('select');else cancel(false);
  applySelection([...state.objects.filter(o=>!o.hidden).map(o=>o.id),...state.points.filter(p=>pointIsShown(p)&&!p.owner&&point(p.id)).map(p=>p.id)]);return;
 }
 // A clicked object chip is a selection, not a text input. Keep its Delete
 // shortcut active without taking Delete out of actual editors and controls.
 const boardTarget=!target.matches('input,select,button,summary,a')||!!target.closest('#objectList [data-element-id]');
 if(!replaySource&&!nativeText&&boardTarget&&(e.key==='Delete'||e.key==='Backspace')){
  e.preventDefault();
  if(noteBy(selectedNote))transact(()=>{state.notes=state.notes.filter(n=>n.id!==selectedNote);selectedNote=null;});
  else deleteSelection();
  return;
 }
 if(nativeText||target.matches('input,select,button,summary,a'))return;
 if(e.code==='Space'){e.preventDefault();space=true;render();}
 if(tool==='shape'&&key==='r'){e.preventDefault();rotatePlacement((placing?.rotation||0)*180/Math.PI+(e.shiftKey?-15:15));}
});
document.addEventListener('keyup',e=>{if(e.key==='Shift')redrawDrawingAxis(false);if(e.code==='Space'){space=false;render();}});window.addEventListener('blur',()=>{space=false;redrawDrawingAxis(false);});
function positionCompassToolbar(){
 const panel=tool==='angle'?$('angleOptions'):tool==='segment'?$('segmentToolbar'):$('compassToolbar');if(panel.hidden)return;
 const app=$('app'),bounds=app.getBoundingClientRect();
 const fallback=$(tool==='angle'?'dockAngle':tool==='segment'?'dockSegment':tool==='arc'?'dockArc':'dockCircle');
 const active=compassAnchor?.getClientRects?.().length?compassAnchor:fallback;
 const r=active.getBoundingClientRect(),width=panel.offsetWidth||160,height=panel.offsetHeight||80;
 const phone=onMobile();
 if(phone){panel.style.left='8px';const note=state.exerciseAssignment?.mode==='practice'&&noteBy('n1');const offset=note?noteFrame(note).y+noteFrame(note).h+(state.exerciseAssignment.givensAvailable?34:4):6;panel.style.top=(shell.getBoundingClientRect().top-bounds.top+offset)+'px';return;}
 const x=phone?r.left-bounds.left:r.right-bounds.left+8,y=phone?r.bottom-bounds.top+5:r.top-bounds.top;
 panel.style.left=Math.max(6,Math.min(bounds.width-width-6,x))+'px';
 panel.style.top=Math.max(6,Math.min(bounds.height-height-6,y))+'px';
}
window.addEventListener('resize',positionCompassToolbar);
document.addEventListener('scroll',positionCompassToolbar,{capture:true,passive:true});
function constructionDrawerPinned(){
 const panel=$('toolDrawer'),family=panel.dataset.quickFamily;
 return !panel.hidden&&(family==='construction'||(!family&&$('constructionSection').open));
}
function setDrawer(which,open,shapeMenu=''){
 const panel=$(which==='tools'?'toolDrawer':'propertiesDrawer'),button=$(which==='tools'?'showTools':'showProperties');
 if(open){const other=which==='tools'?'properties':'tools';setDrawer(other,false);}
 panel.hidden=!open;
 if(which==='tools'){
  if(openShapeDetails){openShapeDetails.element.open=openShapeDetails.before;openShapeDetails=null;}
  const menu=open?shapeMenu:'';
  panel.dataset.quickFamily=menu;
  panel.setAttribute('aria-label',shapeMenuTitles[menu]||'Další nástroje a nastavení');
  if(menu){const details=$(shapeMenuSections[menu]);openShapeDetails={element:details,before:details.open};details.open=true;}
  if(open){panel.scrollTop=0;revealConstructionStep();}
  for(const b of document.querySelectorAll('.tool-dock [data-shape-menu]'))b.setAttribute('aria-expanded',menu===b.dataset.shapeMenu);
  button.setAttribute('aria-expanded',open&&!menu);
 }else button?.setAttribute('aria-expanded',open);
 positionCompassToolbar();
}
function closeToolsAndFocus(){
 if(onMobile()){setMobilePage('canvas');$('mobileNav').querySelector('[data-mobile-page=canvas]').focus();return;}
 const menu=$('toolDrawer').dataset.quickFamily;
 const trigger=menu?Array.from(document.querySelectorAll('.tool-dock [data-shape-menu]')).find(b=>b.dataset.shapeMenu===menu):$('showTools');
 setDrawer('tools',false);trigger?.focus();
}
$('showTools').addEventListener('click',()=>{
 if(onMobile()){setMobilePage('tools');$('precisionSection').open=true;$('precisionSection').scrollIntoView({block:'nearest'});return;}
 const open=$('toolDrawer').hidden||!!$('toolDrawer').dataset.quickFamily;setDrawer('tools',open);if(open)$('precisionSection').open=true;
});
$('closeTools').addEventListener('click',closeToolsAndFocus);
for(const b of document.querySelectorAll('.tool-dock [data-shape-menu]')){
 b.addEventListener('click',()=>{const panel=$('toolDrawer'),menu=b.dataset.shapeMenu;setDrawer('tools',panel.hidden||panel.dataset.quickFamily!==menu,menu);});
}
for(const b of document.querySelectorAll('.tool-dock [data-tool]')){
 const [name,help]=helpFor(b.dataset.tool);b.title=name+' – '+help;b.setAttribute('aria-label',name);
}
function splitter(node,axis){node.addEventListener('pointerdown',e=>{e.preventDefault();node.setPointerCapture(e.pointerId);const move=ev=>{if(axis==='x')document.documentElement.style.setProperty('--sidebar-width',Math.max(250,Math.min(500,ev.clientX))+'px');else document.documentElement.style.setProperty('--bottom-height',Math.max(145,Math.min(innerHeight*.48,innerHeight-ev.clientY-32))+'px');};const up=()=>{node.removeEventListener('pointermove',move);node.removeEventListener('pointerup',up);};node.addEventListener('pointermove',move);node.addEventListener('pointerup',up);});node.addEventListener('keydown',e=>{if(!e.key.startsWith('Arrow'))return;e.preventDefault();const key=axis==='x'?'--sidebar-width':'--bottom-height',now=parseInt(getComputedStyle(document.documentElement).getPropertyValue(key))||(axis==='x'?315:205);document.documentElement.style.setProperty(key,Math.max(axis==='x'?250:145,Math.min(axis==='x'?500:innerHeight*.48,now+(e.key==='ArrowRight'||e.key==='ArrowUp'?10:-10)))+'px');});}
splitter($('sideSplitter'),'x');
try{
 const [area,key]=draftStore();
 const data=JSON.parse(area.getItem(key));
 if(data&&validData(data.state)){
  state=normalize(data.state);
  if(practiceKey&&state.exerciseAssignment?.id===rawPractice&&new URLSearchParams(location.hash.slice(1)).has('nastaveni')){
   const prefs=exerciseOpeningPreferences(true,state);
   Object.assign(state.settings,prefs.settings);Object.assign(state.defaults,prefs.defaults);
   state.exerciseAssignment.userShowGrid=state.settings.showGrid;
  }
  if(!validConstruction(state.construction,state))state.construction={base:A.scene(state),steps:[]};
  if(validSavedView(data.view))savedDesktopView={...data.view};
  if(validSavedView(data.mobileView))savedMobileView={...data.mobileView};
  view=onMobile()?savedMobileView||{...savedDesktopView,scale:Math.min(savedDesktopView.scale,phoneScale())}:{...savedDesktopView};
 }
}catch(e){storageOK=false;}
recordedScene=A.scene(state);recordConstruction();saveLocal();setupAdvanced();
if(sharedMode==='copy'&&storageOK)status('Upravuješ samostatnou kopii. Natrvalo ji uložíš do prohlížeče nebo do PC.');
const browserDrawingControls=window.GeometryDrawings?.setup({button:$('browserDrawings'),saveButton:$('saveBrowserDrawing'),notify:status,
 capture:()=>{finishEdit();return {state:replaySource||state,view};},
 restore:drawing=>{
  if(!drawing||!validData(drawing.state))throw Error('Uložená úloha není platný nákres Geometry.');
  const next=normalize(clone(drawing.state));
  if(!validConstruction(next.construction,next))throw Error('Uložený postup konstrukce není platný.');
  leaveReplay();finishEdit();setTool('select');before();state=next;selected=null;recordedScene=A.scene(state);
  const v=drawing.view,validView=v&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&v.scale>=10&&v.scale<=220;
  if(validView)view={x:v.x,y:v.y,scale:v.scale};
  changed();if(!validView)fit();status('Úloha z prohlížeče je otevřená. Tlačítkem Zpět obnovíš předchozí nákres.');exerciseEvent();
 }
});
new ResizeObserver(()=>{const r=shell.getBoundingClientRect(),w=Math.max(1,r.width),h=Math.max(1,r.height);if(w!==size.w||h!==size.h)clearSelectionPulse();size={w,h};render();}).observe(shell);
function updateMobileUI(){
 if(!onMobile())return;
 $('mobileToolName').textContent=tool==='select'?'Rýsovací plocha':helpFor(tool)[0];
 const steps=(replaySource||state).construction.steps.length, current=replaySource?replayCursor:steps;
 $('mobileReplay').hidden=!replaySource||!steps;
 $('mobilePosition').textContent=current+' / '+steps;
 $('mobilePrev').disabled=current<=0;$('mobileNext').disabled=current>=steps;
 $('mobileUndo').disabled=$('undo').disabled;$('mobileRedo').disabled=$('redo').disabled;
 const practice=state.exerciseAssignment?.mode==='practice';
 const heading=$('mobileSketchIntro').querySelector('strong');
 heading.textContent=practice?'Zadání':'Náčrtek';
 $('mobileSketchIntro').setAttribute('aria-label',practice?'Zadání':'Zadání a náčrtek');
 const tab=$('mobileNav').querySelector('[data-mobile-page=sketch]');
 tab.lastChild.textContent=practice?'Zadání':'Náčrtek';
 const prompt=$('mobileSketchPrompt'),note=state.exerciseAssignment&&noteBy('n1');
 prompt.replaceChildren();
 if(note)for(const run of note.runs){
  const piece=document.createElement(run.script==='sub'?'sub':run.script==='sup'?'sup':run.italic?'i':'span');
  if(run.italic)piece.style.fontStyle='italic';piece.textContent=run.text;prompt.append(piece);
 }
 else if(![...state.points,...state.objects].some(e=>isSketch(e)&&!e.hidden))prompt.textContent='Náčrtek zatím není. Označ prvky na výkrese a v Nabídce zvol „Označit jako náčrtek“.';
}
function setMobilePage(page){
 if(!onMobile())return;
 if(page!=='canvas'&&(demoMotion||demoPlaying))stopReplayDemo();
 const prev=mobilePage,app=$('app');
 mobilePage=prev===page&&page!=='canvas'?'canvas':page;
 const pane=mobilePage==='tools'||mobilePage==='steps',drawer=$('toolDrawer');
 app.dataset.mobilePage=mobilePage;
 setObjectShelfExpanded(false);setColorPalette(false);
 if(pane){
  setDrawer('tools',true,mobilePage==='steps'?'construction':'');
  if(mobilePage==='tools')for(const section of drawer.querySelectorAll('details.accordion'))section.open=section.id==='basicSection';
 }else setDrawer('tools',false);
 $('mobileOptionsLabel').textContent={project:'Nabídka výkresu',objects:'Prvky výkresu',properties:'Vlastnosti'}[mobilePage]||'';
 for(const button of $('mobileNav').querySelectorAll('button')){
  const p=button.dataset.mobilePage,active=p===mobilePage||(p==='project'&&['objects','properties'].includes(mobilePage));
  if(active)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');
 }
 svg.toggleAttribute('inert',mobilePage!=='canvas');
 updateMobileUI();positionCompassToolbar();render();
}
function syncMobileLayout(){
 const phone=onMobile();
 if(phone!==wasMobile){
  if(phone){savedDesktopView={...view};view=savedMobileView?{...savedMobileView}:{...view,scale:Math.min(view.scale,phoneScale())};}
  else{savedMobileView={...view};view={...savedDesktopView};}
  wasMobile=phone;refreshUI();
 }
 if(phone){
  if(!$('app').hasAttribute?.('data-mobile-page'))setMobilePage('canvas');
 }else{
  if($('app').hasAttribute?.('data-mobile-page')){delete $('app').dataset.mobilePage;mobilePage='canvas';svg.removeAttribute('inert');setColorPalette(false);setDrawer('tools',false);render();}
 }
}
for(const button of document.querySelectorAll('[data-mobile-page]'))button.addEventListener('click',()=>setMobilePage(button.dataset.mobilePage));
$('mobileZoomOut')?.addEventListener('click',()=>zoom(1/1.2));
$('mobileZoomIn')?.addEventListener('click',()=>zoom(1.2));
$('mobileFit')?.addEventListener('click',fit);
$('mobilePlaceShape')?.addEventListener('click',()=>setMobilePage('canvas'));
for(const [m,d] of [['mobileUndo','undo'],['mobileRedo','redo'],['mobilePrev','replayPrev'],['mobileNext','replayNext'],['mobileExercisePrev','replayStart'],['mobileExerciseNext','replayEnd'],['practiceExercisePrev','replayStart'],['practiceExerciseNext','replayEnd']]){
 $(m)?.addEventListener('click',()=>$(d).click());
}
$('toolDrawer').addEventListener('click',e=>{
 if(!onMobile()||mobilePage!=='tools')return;
 const summary=e.target.closest('summary');
 if(summary){
  const target=summary.parentElement;
  for(const s of $('toolDrawer').querySelectorAll('details.accordion'))if(s!==target)s.open=false;
 }
 if(e.target.closest('[data-tool]'))setMobilePage('canvas');
});
for(const id of ['insertText','insertPicture','fileInput'])$(id).addEventListener(id==='fileInput'?'change':'click',()=>{if(onMobile()&&mobilePage!=='canvas')setMobilePage('canvas');});
$('replayEdit').addEventListener('click',()=>{if(onMobile())setMobilePage('canvas');});
$('objectList').addEventListener('click',e=>{if(onMobile()&&e.target.closest('[data-element-id]'))setMobilePage('properties');});
$('newTaskDialog').addEventListener('close',()=>{if(onMobile()&&mobilePage==='project'&&!state.points.length&&!state.objects.length)setMobilePage('canvas');});
mobileMedia.addEventListener?.('change',syncMobileLayout);

refreshUI();syncMobileLayout();render();
if(!exerciseReview&&state.exerciseAssignment?.mode==='guide'&&state.construction.steps.length&&!location.hash){$('app').classList.add('exercise-guide');openConstructionPlayback();}
})();
