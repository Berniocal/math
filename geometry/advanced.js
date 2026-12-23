/* Geometry constraints, measurements and compact construction links. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./core.js'):root.Geometry);if(typeof module==='object'&&module.exports)module.exports=api;else root.GeometryAdvanced=api;})(typeof globalThis==='object'?globalThis:this,function(G){
'use strict';
const copy=x=>JSON.parse(JSON.stringify(x)),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const unit=v=>G.mul(v,1/(G.len(v)||1));
function area(p){return Math.abs(p.reduce((s,a,i)=>s+G.cross(a,p[(i+1)%p.length]),0))/2;}
function angle(a,v,b){const u=G.sub(a,v),w=G.sub(b,v);return Math.acos(clamp(G.dot(u,w)/(G.len(u)*G.len(w)||1),-1,1));}
function triangleType(p){const d=p.map((a,i)=>G.dist(a,p[(i+1)%3])**2).sort((a,b)=>a-b),q=d[2]-d[1]-d[0];return Math.abs(q)<1e-7?'right':q>0?'obtuse':'acute';}
function constrainedResize(o,p,index,target){
 if(!p.every(Boolean)||area(p)<1e-7)return p;
 const center=G.mul(p.reduce(G.add,{x:0,y:0}),1/p.length),sides=o.sides||'any';
 if(o.kind==='regular'||o.kind==='square'||o.kind==='triangle'&&(sides==='equilateral'||sides==='isosceles'&&o.angle==='right')){
  const a=G.sub(p[index],center),b=G.sub(target,center),scale=clamp(G.len(b)/(G.len(a)||1),.03,100),rotation=Math.atan2(b.y,b.x)-Math.atan2(a.y,a.x);return G.transform(p.map(v=>G.sub(v,center)),center,scale,rotation);
 }
 if(o.kind==='triangle'&&sides!=='isosceles'){
  if(o.angle==='right'){
   const right=p.map((v,i)=>Math.abs(G.dot(unit(G.sub(p[(i+1)%3],v)),unit(G.sub(p[(i+2)%3],v))))).indexOf(Math.min(...p.map((v,i)=>Math.abs(G.dot(unit(G.sub(p[(i+1)%3],v)),unit(G.sub(p[(i+2)%3],v)))))));
   const out=p.map(v=>({...v}));if(index!==right){const v=G.sub(p[index],p[right]),u=unit(v),length=Math.max(.15,G.dot(G.sub(target,p[right]),u));out[index]=G.add(p[right],G.mul(u,length));}
   else{const a=p[(right+1)%3],b=p[(right+2)%3],c=G.mul(G.add(a,b),.5),r=G.dist(a,b)/2;let vector=G.sub(target,c);if(G.len(vector)<1e-8)vector=G.sub(p[right],c);let d=unit(vector);let q=G.add(c,G.mul(d,r));if(G.dist(q,a)<.15||G.dist(q,b)<.15)return p;out[right]=q;}return out;
  }
  const attempt=t=>p.map((v,i)=>i===index?G.add(v,G.mul(G.sub(target,v),t)):{...v});
  const valid=q=>area(q)>.03&&(o.angle==='any'||!o.angle||triangleType(q)===o.angle)&&q.every((v,i)=>G.dist(v,q[(i+1)%q.length])>.15);
  if(valid(attempt(1)))return attempt(1);let lo=0,hi=1;for(let k=0;k<32;k++){const mid=(lo+hi)/2;if(valid(attempt(mid)))lo=mid;else hi=mid;}return attempt(lo*.999);
 }
 let u=unit(G.sub(p[1],p[0])),v={x:-u.y,y:u.x};
 if(o.kind==='rhombus'||o.kind==='kite'){u=unit(G.sub(p[2],p[0]));v={x:-u.y,y:u.x};}
 const anchor=o.kind==='triangle'?center:p[(index+Math.floor(p.length/2))%p.length],a=G.sub(p[index],anchor),b=G.sub(target,anchor);
 let sx=Math.abs(G.dot(a,u))>.05?clamp(G.dot(b,u)/G.dot(a,u),.05,100):1,sy=Math.abs(G.dot(a,v))>.05?clamp(G.dot(b,v)/G.dot(a,v),.05,100):1;
 if(o.kind==='triangle'&&sides==='isosceles'){
  const half=G.dist(p[0],p[1])/2,h=G.dist(p[2],G.mul(G.add(p[0],p[1]),.5));
  if(o.angle==='acute')sy=Math.max(sy,half*sx/h*1.015);
  if(o.angle==='obtuse')sy=Math.min(sy,half*sx/h*.985);
 }
 return p.map(q=>{const d=G.sub(q,anchor);return G.add(anchor,G.add(G.mul(u,G.dot(d,u)*sx),G.mul(v,G.dot(d,v)*sy)));});
}
function fixedEndpoint(a,target,length){const d=G.sub(target,a),u=G.len(d)>1e-10?unit(d):{x:1,y:0};return G.add(a,G.mul(u,length));}
function scene(state){return {points:copy(state.points),objects:copy(state.objects)};}
function diff(before,after){const old=new Map([...before.points,...before.objects].map(o=>[o.id,JSON.stringify(o)])),now=[...after.points,...after.objects],ids=new Set(now.map(o=>o.id));return {p:after.points.filter(o=>old.get(o.id)!==JSON.stringify(o)),o:after.objects.filter(o=>old.get(o.id)!==JSON.stringify(o)),r:[...old.keys()].filter(id=>!ids.has(id))};}
function apply(base,patch){const removed=new Set(patch.r||[]);for(const [key,list]of [['points',patch.p||[]],['objects',patch.o||[]]]){const updates=new Map(list.map(o=>[o.id,copy(o)])),result=base[key].filter(o=>!removed.has(o.id)).map(o=>{const v=updates.get(o.id)||o;updates.delete(o.id);return v;});result.push(...updates.values());base[key]=result;}return base;}
function at(construction,index){const result=copy(construction.base);for(const step of construction.steps.slice(0,index))apply(result,step.patch);return result;}
// Grouped transformation steps retain their physical order using IDs of the
// elements in the outer patch. Old four-field share steps remain unchanged.
function microPatches(step){
 if(step.microsteps===undefined)return [step.patch];
 if(step.microtexts!==undefined&&(!Array.isArray(step.microtexts)||step.microtexts.length>128||step.microtexts.some(t=>typeof t!=='string'||t.length>1000)))throw Error('Neplatný popis dílčích kroků.');
 const phases=step.microsteps;
 if(!Array.isArray(phases)||!phases.length||phases.length>128||step.patch.r?.length)throw Error('Neplatné dílčí kroky konstrukce.');
 const maps=[new Map((step.patch.p||[]).map(x=>[x.id,x])),new Map((step.patch.o||[]).map(x=>[x.id,x]))];
 const seen=new Set(),take=(ids,map)=>ids.map(id=>{if(typeof id!=='string'||seen.has(id)||!map.has(id))throw Error('Neplatný dílčí prvek konstrukce.');seen.add(id);return map.get(id);});
 const patches=phases.map(phase=>{
  if(!Array.isArray(phase)||phase.length!==2||!phase.every(Array.isArray)||!phase[0].length&&!phase[1].length)throw Error('Neplatný dílčí krok konstrukce.');
  return {p:take(phase[0],maps[0]),o:take(phase[1],maps[1]),r:[]};
 });
 if(seen.size!==maps[0].size+maps[1].size)throw Error('Neúplné dílčí kroky konstrukce.');
 return patches;
}
// A construction is a list of surviving creation steps, not an edit log.
function reconcileConstruction(construction,current,describe,splitPoint=()=>false){
 const entries=[...current.points,...current.objects],ids=new Set(entries.map(e=>e.id)),birth=new Map();
 const byId=new Map(entries.map(e=>[e.id,e])),sketch=e=>!!(e.sketch||e.sketchAuto||e.type==='stroke');
 for(const e of entries)if(sketch(e))birth.set(e.id,0);
 const take=(items,index)=>{for(const e of items||[])if(ids.has(e.id)&&!birth.has(e.id)&&(!sketch(e)||sketch(byId.get(e.id))))birth.set(e.id,index);};
 const steps=construction?.steps||[];
 take(construction?.base?.points,0);take(construction?.base?.objects,0);
 for(const [i,s] of steps.entries()){take(s.patch?.p,i+1);take(s.patch?.o,i+1);}
 take(entries,steps.length+1);
 const known=key=>typeof key==='string'?key.split(':')[0]:null;
 const refs=e=>{
  const d=e.dep;
  return [e.owner,e.a,e.b,e.center,e.through,e.vertex,e.arm,e.end,e.base,...(e.vertices||[]),...(e.refs||[]),d?.from,d?.vertex,d?.arm,d?.edge,d?.a,d?.b].map(known).filter(id=>id&&ids.has(id));
 };
 // An edited dependency can require a later object. Introduce it no sooner than its dependencies.
 const followers=new Map();
 for(const e of entries)for(const id of refs(e)){if(!followers.has(id))followers.set(id,[]);followers.get(id).push(e.id);}
 const queue=entries.map(e=>e.id).sort((a,b)=>birth.get(b)-birth.get(a));
 for(let i=0;i<queue.length;i++)for(const id of followers.get(queue[i])||[]){
  const position=birth.get(queue[i]);
  if(position>birth.get(id)){birth.set(id,position);queue.push(id);}
 }
 const stages=new Map([[0,{p:[],o:[],r:[]}]]);
 for(const [kind,items] of [['p',current.points],['o',current.objects]])for(const e of items){
  const n=birth.get(e.id);
  if(!stages.has(n))stages.set(n,{p:[],o:[],r:[]});
  stages.get(n)[kind].push(copy(e));
 }
 const zero=stages.get(0);
 const ordered=[...stages].filter(([n])=>n>0).sort(([a],[b])=>a-b),output=[];
 let availableSplits=Math.max(0,2000-ordered.length);
 for(const [n,patch] of ordered){
  const original=steps[n-1];
  if(original?.microsteps){const d=diff({points:original.patch.p,objects:original.patch.o},{points:patch.p,objects:patch.o});if(!d.p.length&&!d.o.length&&!d.r.length){output.push({...original,patch});continue;}}
  if(patch.o.some(o=>!sketch(o))&&availableSplits){
   // A selected division point may be born with a circle, but its supporting edge must already exist.
   patch.p=patch.p.filter(point=>{
    if(!availableSplits||sketch(point)||!splitPoint(point)||refs(point).some(id=>birth.get(id)>=n))return true;
    const pointPatch={p:[point],o:[],r:[]};
    output.push({text:describe(pointPatch),patch:pointPatch});availableSplits--;
    return false;
   });
  }
  if([...patch.p,...patch.o].every(sketch)){
   const target=output.at(-1)?.patch||zero;target.p.push(...patch.p);target.o.push(...patch.o);
  }else output.push({text:describe(patch),patch});
 }
 return {base:{points:zero.p,objects:zero.o},steps:output};
}
function compact(state,view){const c=state.construction||{base:scene(state),steps:[]};return {v:2,av:state.appearanceVersion,...(state.constructionPolicyVersion===12?{cp:12}:{}),b:[c.base.points,c.base.objects],s:c.steps.map(s=>[s.text,s.patch.p||[],s.patch.o||[],s.patch.r||[],...(s.microsteps?[s.microsteps,...(s.microtexts?[s.microtexts]:[])]:[])]),d:state.defaults,t:state.settings,w:view,...(state.notes?.length?{n:state.notes}:{}),...(state.pictures?.length?{i:state.pictures}:{})};}
function expand(data){if(data?.v!==2||!Array.isArray(data.b)||data.b.length!==2||!Array.isArray(data.s)||data.s.length>2000)throw Error('Neplatný odkaz Geometry.');const construction={base:{points:data.b[0],objects:data.b[1]},steps:data.s.map(s=>{if(!Array.isArray(s)||![4,5,6].includes(s.length)||typeof s[0]!=='string'||s[0].length>1000||!s.slice(1).every(Array.isArray))throw Error('Neplatný krok konstrukce.');const step={text:s[0],patch:{p:s[1],o:s[2],r:s[3]},...(s.length>=5?{microsteps:s[4]}:{}),...(s.length===6?{microtexts:s[5]}:{})};microPatches(step);return step;})};const result=at(construction,construction.steps.length);return {state:{version:1,appearanceVersion:data.av,...(data.cp===12?{constructionPolicyVersion:12}:{}),nextId:1,...result,defaults:data.d,settings:data.t,notes:data.n,pictures:data.i,construction},view:data.w};}
function base64(bytes){let str='';for(let i=0;i<bytes.length;i+=8192)str+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(str).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
async function encode(state,view){const bytes=new TextEncoder().encode(JSON.stringify(compact(state,view)));if(typeof CompressionStream==='function'){const stream=new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate'));const compressed=new Uint8Array(await new Response(stream).arrayBuffer());return 'z'+base64(compressed);}return 'j'+base64(bytes);}
async function decode(code){if(typeof code!=='string'||code.length>2000000||!/^[zj][\w-]+$/.test(code))throw Error('Neplatný nebo příliš velký odkaz.');const raw=code.slice(1).replace(/-/g,'+').replace(/_/g,'/');let bytes=Uint8Array.from(atob(raw),c=>c.charCodeAt(0));if(code[0]==='z'){if(typeof DecompressionStream!=='function')throw Error('Tento prohlížeč neumí rozbalit odkaz. Otevři jej v novějším prohlížeči.');const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();const chunks=[];let total=0;while(true){const {value,done}=await reader.read();if(done)break;total+=value.length;if(total>8000000){await reader.cancel();throw Error('Nákres v odkazu je příliš velký.');}chunks.push(value);}bytes=new Uint8Array(total);let i=0;for(const c of chunks){bytes.set(c,i);i+=c.length;}}if(bytes.length>8000000)throw Error('Nákres v odkazu je příliš velký.');return expand(JSON.parse(new TextDecoder().decode(bytes)));}
// Shared by the angle tool and by prerecorded construction steps.
function angleObject(vertex,arm,end,angle,extra={}){
 return {type:'angle',vertex,arm,end,angle,label:'',showAngles:false,labelOffset:{x:23,y:-25},...extra};
}
return {area,angle,angleObject,triangleType,constrainedResize,fixedEndpoint,scene,diff,apply,at,reconcileConstruction,microPatches,compact,expand,encode,decode};
});
