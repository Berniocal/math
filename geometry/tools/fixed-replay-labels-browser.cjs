const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const URL=process.env.GEOM_URL||'http://127.0.0.1:8765/geometry/';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
 try{
  const open=cfg=>b.newPage({reducedMotion:'reduce',...cfg});
  const snapshot=p=>p.evaluate(()=>Object.fromEntries([...document.querySelectorAll('#plot text[data-label]')].map(n=>{
   const matrix=n.transform.baseVal.consolidate()?.matrix;
   return [n.dataset.label,{x:+n.getAttribute('x')+(matrix?.e||0),y:+n.getAttribute('y')+(matrix?.f||0),name:n.textContent}];
  })));
  const audit=async p=>{
   const observed=new Map();
   const step=async()=>{
    for(const [k,v] of Object.entries(await snapshot(p))){
     const prior=observed.get(k);
     if(prior?.name===v.name)assert.ok(Math.hypot(prior.x-v.x,prior.y-v.y)<.06,JSON.stringify({k,prior,v}));
     observed.set(k,v);
    }
   };
   await step();
   let n=0;
   while(await p.locator('#replayNext').isEnabled()){
    await p.keyboard.press('ArrowRight');await step();assert.ok(++n<100);
   }
   for(let i=0;i<Math.min(n,6);i++){await p.keyboard.press('ArrowLeft');await step();}
   assert.ok(observed.size>=5);
  };
  const desk=await open({viewport:{width:1280,height:850}});
  const phone=await open({viewport:{width:393,height:852},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  for(const p of [desk,phone]){
   await p.goto(URL+'?reseni=tri-sus');
   await p.waitForFunction(()=>window.GeometryExerciseBoard?.current()?.total>0);
   await audit(p);
  }
  await desk.goto(URL+'?reseni=tri-sss');
  await desk.waitForFunction(()=>window.GeometryExerciseBoard?.current()?.total>0);
  await desk.locator('#replayEnd').click();
  await desk.locator('#share').evaluate(n=>n.click());
  await desk.locator('#shareDialog').waitFor();
  const exerciseLink=await desk.locator('#shareUrl').inputValue();
  await desk.locator('#closeShare').click();
  const exerciseSides=await desk.evaluate(async link=>{
   const {state,view}=await window.GeometryAdvanced.decode(new URLSearchParams(new URL(link).hash.slice(1)).get('g2')),svg=document.querySelector('#plot'),{width,height}=svg.viewBox.baseVal;
   const lookup=new Map(state.points.map(p=>[p.id,p]));
   const toScreen=p=>({x:(p.x-view.x)*view.scale+width/2,y:(p.y-view.y)*view.scale+height/2});
   const R=window.GeometryExerciseReplay;
   return state.objects.filter(o=>o.sideOutline&&!o.exerciseSketch).flatMap(o=>{
    const n=svg.querySelector('text[data-label="'+o.id+'"]');if(!n)return [];
    const ps=o.sideOutline.map(id=>toScreen(lookup.get(id)));
    const i=o.sideOutline.findIndex((a,i)=>[o.a,o.b].includes(a)&&[o.a,o.b].includes(o.sideOutline[(i+1)%o.sideOutline.length]));
    const b=n.getBBox(),m=n.transform.baseVal.consolidate()?.matrix,l=b.x+(m?.e||0),t=b.y+(m?.f||0);
    return [R.outsideSideBox(ps,R.polygonSideGeometry(ps,i),{l,r:l+b.width,t,b:t+b.height})];
   });
  },exerciseLink);
  assert.equal(exerciseSides.length,3);assert.ok(exerciseSides.every(Boolean));
  await desk.goto(URL+'?reseni=tri-bc-va');
  await desk.waitForFunction(()=>window.GeometryExerciseBoard?.current()?.total>0);
  await desk.locator('#replayEnd').click();
  await desk.locator('#share').evaluate(n=>n.click());
  const catalogueLink=await desk.locator('#shareUrl').inputValue();
  await desk.locator('#closeShare').click();
  const cataloguePlacement=await desk.evaluate(async link=>{
   const {state}=await window.GeometryAdvanced.decode(new URLSearchParams(new URL(link).hash.slice(1)).get('g2')),
    svg=document.querySelector('#plot'),{width,height}=svg.viewBox.baseVal;
   const nearEdge=n=>{
    const b=n.getBBox(),m=n.transform.baseVal.consolidate()?.matrix;
    const x=b.x+b.width/2+(m?.e||0),y=b.y+b.height/2+(m?.f||0);
    return Math.min(x,width-x,y,height-y)<Math.min(70,Math.min(width,height)*.21);
   };
   return state.objects.filter(o=>['line','perp','parallel'].includes(o.type)).flatMap(o=>{
    const n=svg.querySelector('text[data-label="'+o.id+'"]:not([visibility=hidden])');return n?[nearEdge(n)]:[];
   });
  },catalogueLink);
  assert.ok(cataloguePlacement.length&&cataloguePlacement.every(Boolean),'catalogue line names at edge');
  const share=await desk.evaluate(async ({url,link})=>{
   const st=(await window.GeometryAdvanced.decode(new URLSearchParams(new URL(link).hash.slice(1)).get('g2'))).state;
   const point=(id,x,y,label)=>({id,x,y,label,customLabel:true,labelOverride:true,style:{color:'#000000',width:2,dash:'solid'}});
   const pts=[point('p1',-3,-2,'A'),point('p2',3,-2,'B'),point('p3',3,2,'C'),point('p4',0,.2,'D'),point('p5',-3,2,'E')];
   const poly={id:'o1',type:'polygon',vertices:pts.map(p=>p.id),sideLabels:['a','b','c','d','e'],sideOffsets:Array.from({length:5},()=>({x:0,y:20})),label:'',labelOverride:true,color:'#000000',width:2,dash:'solid'};
   const q=[point('p6',-6,-3,'F'),point('p7',6,-3,'G')];
   const line={id:'o2',type:'line',a:'p6',b:'p7',label:'p',labelOverride:true,color:'#000000',width:2,dash:'solid'};
   const center=point('p8',0,4,'S'),onCircle=point('p9',1,4,'H');
   const circle={id:'o3',type:'circle',center:center.id,through:onCircle.id,label:'k',labelOverride:true,color:'#000000',width:2,dash:'solid'};
   const construction={base:{points:[],objects:[]},steps:[{text:'ABCDE',patch:{p:pts,o:[poly],r:[]}},{text:'p',patch:{p:[...q,center,onCircle],o:[line,circle],r:[]}}]};
   return url+'#g2='+await window.GeometryAdvanced.encode({...st,notes:[],pictures:[],points:[...pts,...q,center,onCircle],objects:[poly,line,circle],construction},{x:0,y:0,scale:35});
  },{url:URL,link:exerciseLink});
  for(const p of [desk,phone]){
   await p.goto(share);
   await p.waitForFunction(()=>document.querySelector('#replayPosition').textContent==='0 / 2');
   await audit(p);
   await p.keyboard.press('ArrowRight');
   const outside=await p.evaluate(()=>{
    const svg=document.querySelector('#plot'),polygon=svg.querySelector('polygon[data-object=o1]');
    const ps=Array.from(polygon.points,a=>({x:a.x,y:a.y})),R=window.GeometryExerciseReplay;
    return [...svg.querySelectorAll('text[data-label^="o1:side:"]')].map((n,i)=>{
     const b=n.getBBox(),m=n.transform.baseVal.consolidate()?.matrix,l=b.x+(m?.e||0),t=b.y+(m?.f||0);
     return R.outsideSideBox(ps,R.polygonSideGeometry(ps,i),{l,r:l+b.width,t,b:t+b.height});
    });
   });
   assert.equal(outside.length,5);assert.ok(outside.every(Boolean));
   await p.keyboard.press('ArrowRight');
   const placement=await p.evaluate(()=>{
    const svg=document.querySelector('#plot'),polygon=svg.querySelector('polygon[data-object=o1]'),
     R=window.GeometryExerciseReplay,{width,height}=svg.viewBox.baseVal;
    const poly=Array.from(polygon.points,a=>({x:a.x,y:a.y}));
    const labelBox=id=>{
     const n=svg.querySelector('text[data-label="'+id+'"]:not([visibility=hidden])');
     if(!n)throw Error('Missing visible label: '+id);
     const b=n.getBBox(),m=n.transform.baseVal.consolidate()?.matrix,l=b.x+(m?.e||0),t=b.y+(m?.f||0);
     return {l,r:l+b.width,t,b:t+b.height};
    };
    const screenPoint=id=>{
     const p=svg.querySelector('circle[data-point="'+id+'"]');return {x:+p.getAttribute('cx'),y:+p.getAttribute('cy')};
    };
    const line=labelBox('o2'),x=(line.l+line.r)/2,y=(line.t+line.b)/2,c=screenPoint('p8'),h=screenPoint('p9');
    return {edge:Math.min(x,width-x,y,height-y),lineGap:Math.abs(y-screenPoint('p6').y),
     polygon:['p1','p2','p3','p4','p5'].map(id=>R.outsidePolygonBox(poly,labelBox(id))),
     circle:R.outsideCircleBox(c,Math.hypot(c.x-h.x,c.y-h.y),labelBox('p9'))};
   });
   assert.ok(placement.edge<63&&placement.lineGap<40,JSON.stringify(placement));
   assert.ok(placement.polygon.every(Boolean)&&placement.circle,JSON.stringify(placement));
  }
  console.log('Catalogue and portable links retain label coordinates through all steps; lines are named at an edge, polygon side and vertex glyphs and circumference point labels are outside on desktop and phone.');
 }finally{await b.close();}
})().catch(err=>{console.error(err);process.exit(1);});
