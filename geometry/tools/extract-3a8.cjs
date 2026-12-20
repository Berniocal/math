const fs=require('node:fs'),vm=require('node:vm');
const [checkout,pinnedHtml,out]=process.argv.slice(2);
if(!checkout||!pinnedHtml||!out)throw Error('Usage: node extract-3a8.cjs 3A8 pinned.html raw.json');
const f=n=>fs.readFileSync(n,'utf8');
const uuid=/^[a-z0-9-]+$/i;
function run(family){
 const stub={addEventListener(){},classList:{toggle(){}}};
 const ctx=vm.createContext({console,document:{querySelector(){return stub},createElement(){return {}},head:{appendChild(){}},body:stub},addEventListener(){},matchMedia:()=>({matches:false})});
 ctx.window=ctx;
 const add=(code,file)=>vm.runInContext(code,ctx,{filename:file,timeout:9999});
 if(family==='tri'){
  add(f(pinnedHtml).match(/<script>([\s\S]*?)<\/script>/)[1].replace(/renderFilters\(\); renderAll\(\);\s*$/,'renderAll=()=>{};'),'pinned');
  for(const name of ['tri-scale1','tri-scale2','tri-scale3','tri-cz','tri-audit','atlas-numbering'])add(f(require('node:path').join(checkout,name+'.js')),name);
 }else{
  for(const name of ['cty-data0','cty-data1','cty-data2','cty-data3','cty-data4','cty-core1','cty-core2','cty-core3','cty-core4','cty-core5','cty-core6','cty-ui1','cty-audit','atlas-numbering'])add(f(require('node:path').join(checkout,name+'.js')),name);
 }
 return add(`P.map((p,i)=>{
  const world=typeof triWorld==='function'?triWorld(p):worldShape(p);
  const frames=p.steps.map((_,i)=>draw(p,i));
  return {id:p.id,diagram:p.diagram,title:p.title,cat:p.cat,given:fmtSegments(p.given),find:fmtSegments(p.find),existence:fmtSegments(p.existence),steps:p.steps,construction:(typeof czConstructionForProblem==="function"?czConstructionForProblem(p):p.construction),world,frames}
 })`,'export');
}
let d={tri:run('tri'),quad:run('quad')};
for(const [k,v] of Object.entries(d)){console.log(k,v.length,new Set(v.map(x=>x.cat)),v.filter(x=>!uuid.test(x.id)||!x.world).map(x=>x.id));}
fs.writeFileSync(out,JSON.stringify(d));
