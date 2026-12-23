/* Deterministic analogous worksheets: transform actual construction data, not just its printed labels. */
((root,factory)=>{const cjs=typeof module==='object'&&module.exports;const api=factory(cjs?require('./core'):root.Geometry);if(cjs)module.exports=api;else root.GeometryExerciseVariants=api;})(globalThis,G=>{
 'use strict';
 const letters='ABCDEFGIJKLMNPQRUWXYZ'; // H, O, S, T, V retain their geometric roles.
 const factors=[1.2,.8,1.1,.9,1.3,.7,1.5];
 const legacyAngles=[49,73,56,81,67,44,58],angles=[49,73,112,81,137,44,105,58,124,151,67,96];
 const VERSION=1000000, POLYGONS=2*VERSION, SPECIFIED=3*VERSION; // Each released seed band stays immutable.
 const seedOf=s=>/^\d{1,7}$/.test(String(s??''))&&Number(s)>0&&Number(s)<4*VERSION&&Number(s)%VERSION!==0?Number(s):0;
 const nextSeed=(current,last=0,random=Math.random)=>{
  const prior=new Set([seedOf(current),seedOf(last)].filter(Boolean).map(n=>(n-1)%140));
  const shapes=[seedOf(current),seedOf(last)].filter(Boolean).map(n=>(n%VERSION-1)%7);
  let n=SPECIFIED+1+Math.min(999998,Math.max(0,Math.floor(random()*999999)));
  while(prior.has((n-1)%140)||shapes.includes((n%VERSION-1)%7))n=SPECIFIED+(n-SPECIFIED)%999999+1;
  return n;
 };
 const fmt=n=>Number(n.toFixed(3)).toString().replace('.',',');
 const spec=(p,seed)=>{
  seed=seedOf(seed);if(!seed)return null;
  const legacy=seed<VERSION,i=seed%VERSION-1,shift=(i*7+5)%(letters.length-1)+1;
  const names=Object.fromEntries([...letters].map((c,k)=>[c,letters[(k+shift)%letters.length]]));
  const triangle=/^(tri|quad)-/.test(p.id)||/trojúhelník|čtyřúhelník|čtverec|kosočtverec|lichoběžník|rovnoběžník/i.test(p.prompt);
  const freeOrientation=/^(axis|cen|pos|rot|hom)-(?:point|point-negative|point-preimage|point-measured|point-on-line|segment|ray|angle|triangle|quadrilateral|line|fixed-line|fixed-lines|circle)$/.test(p.id)||['bas-locus-crossing-lines','circ-find-center'].includes(p.id);
  // Reflections are isometries, but an explicitly prescribed handedness
  // (notably a directed rotation) must stay unchanged.
  const fixedDirection=(legacy?/(?:vodorovn|svisl|sever|jih)/i:/(?:vodorovn|svisl|sever|jih|vlevo|vpravo|nahoře|dole)/i).test(p.prompt);
  const handed=/^rot-/.test(p.id)||/(?:směr[u]? hodinových|kladném směru|záporném směru|orientovaného úhlu)/i.test(p.prompt);
  const flip=i%4,mirrorX=flip===1||flip===3?-1:1,mirrorY=flip>=2?-1:1;
  const sx=legacy||fixedDirection?1:mirrorX,sy=legacy||fixedDirection?1:handed?mirrorX:mirrorY;
  const rotation=freeOrientation&&!fixedDirection?(legacy?[12,-20,7,-12,20,-7,15]:[12,-30,65,-12,90,-40,15])[i%7]*Math.PI/180:0;
  return {seed,...(seed>POLYGONS?{polygonGeneration:true}:{}),...(seed>SPECIFIED?{specifiedGeometry:true}:{}),scale:factors[i%factors.length],rotation,names,triangle,sx,sy,hand:sx*sy,legacy};
 };
 const replaceLetters=(s,v)=>String(s).replace(/[A-Z]/g,c=>v.names[c]||c);
 const endpoints=s=>s.match(/[A-Z](?:_[0-9]+|[₀₁₂₃₄₅₆₇₈₉]+)?[′']?/g)||[];
 function label(s,v){
  if(!v||!s)return s;
  if(/^S_\{[VO]\}$/.test(s)||/^S_[VO]$/.test(s))return s;
  const mid=/^S_\{(.+)\}$/.exec(s);
  if(mid){
   const ends=endpoints(mid[1]);if(ends.length===2)return G.midpointLabel(...ends.map(n=>replaceLetters(n,v)));
  }
  return /^[A-Z]/.test(s)?replaceLetters(s,v):s;
 }
 const side=(s,v)=>!s||!v?.triangle?s:s.replace(/^([vto]_)?([abcd])(?=(_\d+)?$)/,(_,a='',b)=>a+(v.names[b.toUpperCase()]||b.toUpperCase()).toLowerCase());
 const text=(s,v)=>{
  if(!v||typeof s!=='string')return s;
  const stash=[],save=t=>'\uE000'+(stash.push(t)-1)+'\uE001';
  // Braced/HTML midpoint indices are semantic endpoint pairs, not independent text.
  s=s.replace(/S_\{[^{}]+\}|S<sub>[A-Z₀₁₂₃₄₅₆₇₈₉′]+<\/sub>/g,t=>{
   if(t.includes('<sub>')){const q=t.slice(6,-6),l=label('S_{'+q+'}',v);return save('S<sub>'+l.slice(3,-1)+'</sub>');}
   return save(label(t,v));
  });
  // Joined absolute-distance notation such as |ABp| and |pAB| mixes
  // point names with a lower-case line name. Change only uppercase parts.
  s=s.replace(/\|([^|]+)\|/g,(_,n)=>save('|'+replaceLetters(n,v).replace(/\b([tvo]_[abcd])(?=\b|_\d)/g,(_,n)=>side(n,v))+'|'));
  // Only notation tokens, not the initial letters of Czech sentences or HTML tags.
  // Transformation symbols R, T, O, S, H are operators when followed by '('.
  s=s.replace(/(?<![\p{L}])([A-Z]+)(?![\p{L}])/gu,(t,word,at,all)=>{
   if(word.length===1&&'RTOSH'.includes(word)&&/^\s*\(/.test(all.slice(at+word.length)))return word;
   return replaceLetters(word,v);
  });
  s=s.replace(/<i>([abcd])<\/i>/g,(_,n)=>'<i>'+side(n,v)+'</i>').replace(/\b([tvo]_[abcd])(?=\b|_\d)/g,(_,n)=>side(n,v));
  s=s.replace(/(\bstran(?:a|u|ě|y|ou)\s+)([abcd])(?=\b)/g,(_,a,b)=>a+side(b,v));
  // Also cover comma-separated length lists sharing the final unit. Coefficients,
  // ratios, degrees and indices are intentionally outside this dimensional rule.
  s=s.replace(/\d+(?:[,.]\d+)?(?:,\s+\d+(?:[,.]\d+)?)*(?:\s+a\s+\d+(?:[,.]\d+)?)?(?=\s*cm(?:²|\b))/g,(chunk,at,all)=>{
   const power=/^\s*cm²/.test(all.slice(at+chunk.length))?2:1;
   return chunk.replace(/\d+(?:[,.]\d+)?/g,n=>fmt(Number(n.replace(',','.'))*v.scale**power));
  });
  while(/\uE000(\d+)\uE001/.test(s))s=s.replace(/\uE000(\d+)\uE001/g,(_,i)=>stash[+i]);
  return s;
 };
 // Native source shapes on a unit AB baseline. The entire construction is
 // rebuilt from these vertices (not stretched after computing intersections).
 const triangleForms=[
  ['ostroúhlý',.4,.82],['tupoúhlý',.35,.35],['pravoúhlý',0,.75],
  ['rovnoramenný',.5,.72],['rovnostranný',.5,Math.sqrt(3)/2],
  ['tupoúhlý rovnoramenný',.5,.36],['pravoúhlý rovnoramenný',0,1],
 ];
 const rhombusY=Math.sqrt(1-.35*.35),kiteX=.7,kiteY=1.2,kiteT=2*kiteX/(kiteX*kiteX+kiteY*kiteY);
 const quadrilateralForms=[
  ['čtverec',[1,1],[0,1]],['obdélník',[1,.63],[0,.63]],['kosodélník',[1.28,.65],[.28,.65]],
  ['kosočtverec',[1.35,rhombusY],[.35,rhombusY]],['lichoběžník',[.76,.65],[-.18,.65]],
  ['deltoid',[kiteX,kiteY],[kiteT*kiteX-1,kiteT*kiteY]],['čtyřúhelník',[.9,.86],[-.19,.48]],
 ];
 // Several aspect ratios for each non-rigid family, independently of
 // the global scaling. Square and equilateral keep their defining ratios.
 function triangleForm(index,variation){
  const [name,u,v]=triangleForms[index],k=variation%3;
  const alternatives={0:[[.4,.82],[.27,.68],[.65,.91]],1:[[.35,.35],[.62,.38],[.25,.32]],2:[[0,.75],[0,.65],[0,.9]],3:[[.5,.72],[.5,.62],[.5,1.04]],5:[[.5,.36],[.5,.30],[.5,.44]]};
  return [name,...(alternatives[index]?.[k]||[u,v])];
 }
 function quadrilateralForm(index,variation){
  const k=variation%3,[name,C,D]=quadrilateralForms[index];
  if(k===0)return [name,C,D];
  if(index===1){const y=[.63,.48,.82][k];return [name,[1,y],[0,y]];}
  if(index===2){const [x,y]=[[.28,.65],[.22,.58],[.40,.82]][k];return [name,[1+x,y],[x,y]];}
  if(index===3){const x=[.35,.20,.50][k],y=Math.sqrt(1-x*x);return [name,[1+x,y],[x,y]];}
  if(index===4)return [name,...[[[.76,.65],[-.18,.65]],[[.64,.85],[.12,.85]],[[.88,.5],[-.32,.5]]][k]];
  if(index===5){const x=[.7,.58,.86][k],y=[1.2,.98,1.14][k],t=2*x/(x*x+y*y);return [name,[x,y],[t*x-1,t*y]];}
  if(index===6)return [name,...[[[.9,.86],[-.19,.48]],[[1.17,.77],[-.18,.51]],[[.81,1.08],[.14,.63]]][k]];
  return [name,C,D];
 }
 function polygonSource(p,i){
  const match=/^(axis|cen|pos|rot|hom)-(triangle|quadrilateral|triangle-target)$/.exec(p.id);
  if(match){
   const [,family,key]=match,quad=key==='quadrilateral';
   const form=(quad?quadrilateralForm:triangleForm)(i%7,Math.floor(i/7)),shapeType=form[0];
   const points=quad?[[0,0],[1,0],form[1],form[2]]:[[0,0],[1,0],[form[1],form[2]]];
   const length=family==='hom'?2.5:family==='axis'&&quad?4:3;
   let x=-4.3,y=-4.2,angle=0;
   if(family==='pos'){x=-5;y=-1;}
   if(family==='hom'){x=-3.7;y=-3.75;}
   if(family==='axis'){x=-5.3;y=-3;if(quad){angle=40*Math.PI/180;x=-length*Math.cos(angle);y=-3-length*Math.sin(angle);}}
   const c=Math.cos(angle),s=Math.sin(angle);
   let polygonPoints=points.map(([u,v])=>[x+length*(u*c-v*s),y+length*(u*s+v*c)]);
   if(family==='hom'&&!quad){const [cx,cy]=polygonPoints[2];polygonPoints=polygonPoints.map(([x,y])=>[x-cx,y-cy]);}
   const prompt=quad?p.prompt.replace('čtyřúhelník ABCD',shapeType+' ABCD'):
    p.prompt.replace(/(?:různostranný )?trojúhelník ABC/,shapeType+' trojúhelník ABC');
   return {...p,polygonPoints,shapeType,prompt};
  }
  if(/^bas-(altitude|median|midline|incircle|circumcircle(?:-right|-obtuse)?)$/.test(p.id)){
   const key=p.key;
   const allowed=key==='circumcircle'?[0,3,4]:key==='circumcircle-obtuse'?[1,5]:key==='circumcircle-right'?[2,6]:[0,1,2,3,4,5,6];
   const [shapeType,u,v]=triangleForm(allowed[i%allowed.length],Math.floor(i/allowed.length));
   let triangleCoords={A:{x:-3+6*u,y:1.8-6*v},B:{x:-3,y:1.8},C:{x:3,y:1.8}};
   if(key==='circumcircle-right')triangleCoords={A:{x:-3,y:-2},B:{x:-3,y:-2+6*v},C:{x:3,y:-2}};
   const prompt=/^circumcircle/.test(key)?p.prompt:p.prompt.replace('trojúhelník ABC',shapeType+' trojúhelník ABC');
   return {...p,triangleCoords,shapeType,prompt};
  }
  return p;
 }
 // The pupil must be able to reproduce the input, not guess the position
 // of a third/fourth vertex. Build the coordinates FROM the stated sizes.
 function specifiedPolygon(p,i=0){
  const match=/^(axis|cen|pos|rot|hom)-(triangle|quadrilateral|triangle-target)$/.exec(p.id);
  const basic=/^bas-(altitude|median|midline|incircle|circumcircle(?:-right|-obtuse)?)$/.test(p.id);
  const inscribed=p.id==='hom-inscribed-square';
  if(!match&&!basic&&!inscribed)return p;
  const n=i%7,k=Math.floor(i/7)%3,cm=x=>fmt(x)+' cm',angle=[60,70,50][k];
  const triangle=(c,a,b)=>{
   const x=(b*b+c*c-a*a)/(2*c),y=Math.sqrt(Math.max(0,b*b-x*x));return [[0,0],[c,0],[x,y]];
  };
  const at=(d,deg)=>[d*Math.cos(deg*Math.PI/180),d*Math.sin(deg*Math.PI/180)];
  const sum=(a,b)=>a.map((x,j)=>x+b[j]);
  const replace=(name,dimensions)=>{
   const namePattern=match?.[2]==='quadrilateral'?/(?:čtyřúhelník) ABCD(?: se stranou AB dlouhou [\d,]+ cm)?/:/(?:různostranný |ostroúhlý |tupoúhlý |pravoúhlý )?trojúhelník ABC(?: se stranou (?:AB|BC|AC) dlouhou [\d,]+ cm(?: a pravým úhlem při vrcholu A)?)?/;
   const body=p.prompt.replace(namePattern,name),stop=body.indexOf('. ');
   if(stop<0)return {...p,prompt:body+' '+dimensions};
   return {...p,prompt:body.slice(0,stop+1)+' '+dimensions+' '+body.slice(stop+2)};
  };
  if(basic){
   const key=p.key,kind=key==='circumcircle-right'?2:key==='circumcircle-obtuse'?1:key==='circumcircle'?[0,3,4][n%3]:n;
   const a=6,b=kind===2?6:kind===4?6:kind===1?3.5:kind===5?4:kind===6?Math.sqrt(18):[5,4.8,5.4][k];
   let c=kind===2?4.5:kind===4?6:kind===1?3.5:kind===5?4:kind===6?Math.sqrt(18):kind===3?b:[4.5,5,4.8][k];
   let coords,type,dimensions;
   if(kind===2){type='pravoúhlý';if(key==='circumcircle-right'){coords={A:{x:-3,y:-2},B:{x:-3,y:2.5},C:{x:3,y:-2}};dimensions='Strana <i>b</i> měří 6 cm, strana <i>c</i> měří 4,5 cm a při vrcholu A je pravý úhel.';}else{coords={A:{x:-3,y:-2.7},B:{x:-3,y:1.8},C:{x:3,y:1.8}};dimensions='Strana <i>a</i> měří 6 cm, strana <i>c</i> měří 4,5 cm a při vrcholu B je pravý úhel.';}}
   else if(kind===6){coords={A:{x:-3,y:-4.2},B:{x:-3,y:1.8},C:{x:3,y:1.8}};type='pravoúhlý rovnoramenný';dimensions='Odvěsny AB a BC měří 6 cm, při vrcholu B je pravý úhel.';}
   else{
    const x=(c*c+a*a-b*b)/(2*a),y=Math.sqrt(c*c-x*x);
    coords={A:{x:-3+x,y:1.8-y},B:{x:-3,y:1.8},C:{x:3,y:1.8}};
    type=['ostroúhlý','tupoúhlý','pravoúhlý','rovnoramenný','rovnostranný','tupoúhlý rovnoramenný'][kind];
    dimensions=kind===4?'Každá jeho strana měří 6 cm.':'Strana <i>a</i> měří '+cm(a)+', strana <i>b</i> měří '+cm(b)+' a strana <i>c</i> měří '+cm(c)+'.';
   }
   return {...replace(type+' trojúhelník ABC',dimensions),triangleCoords:coords,shapeType:type};
  }
  if(inscribed){
   const a=6,b=6,c=8,x=(b*b+c*c-a*a)/(2*c),y=Math.sqrt(b*b-x*x);
   return {...replace('rovnoramenný trojúhelník ABC','Strana <i>c</i> měří 8 cm a obě zbývající strany měří 6 cm.'),triangleCoords:{A:{x:-4,y:2},B:{x:4,y:2},C:{x:-4+x,y:2-y}}};
  }
  const [,family,key]=match,quad=key==='quadrilateral',L=family==='hom'?2.5:family==='axis'&&quad?4:3;
  let points,name,dimensions;
  if(!quad){
   let a,b;
   switch(n){
    case 0:a=L*.9;b=L*.8;name='ostroúhlý';break;
    case 1:a=L*.65;b=L*.55;name='tupoúhlý';break;
    case 2:a=L*1.25;b=L*.75;name='pravoúhlý';break;
    case 3:a=b=L*[.8,.9,1.1][k];name='rovnoramenný';break;
    case 4:a=b=L;name='rovnostranný';break;
    case 5:a=b=L*[.6,.62,.65][k];name='tupoúhlý rovnoramenný';break;
    case 6:a=L*Math.SQRT2;b=L;name='pravoúhlý rovnoramenný';break;
   }
   b=Number(b.toFixed(2));a=n===2||n===6?Math.hypot(L,b):Number(a.toFixed(2));
   points=triangle(L,a,b);
   dimensions=n===4?'Každá jeho strana měří '+cm(L)+'.':n===2||n===6?'Strana <i>b</i> měří '+cm(b)+', strana <i>c</i> měří '+cm(L)+' a při vrcholu A je pravý úhel.':'Strana <i>a</i> měří '+cm(a)+', strana <i>b</i> měří '+cm(b)+' a strana <i>c</i> měří '+cm(L)+'.';
   name+=' trojúhelník ABC';
  }else{
   const A0=[0,0],B0=[L,0],b=Number((L*[.6,.8,.9][k]).toFixed(2));let C,D;
   switch(n){
    case 0:C=[L,L];D=[0,L];name='čtverec';dimensions='Jeho strana <i>a</i> měří '+cm(L)+'.';break;
    case 1:C=[L,b];D=[0,b];name='obdélník';dimensions='Strana AB měří '+cm(L)+' a strana BC měří '+cm(b)+'.';break;
    case 2:D=at(b,angle);C=sum(B0,D);name='kosodélník';dimensions='Strana AB měří '+cm(L)+', strana BC měří '+cm(b)+' a úhel DAB má velikost '+angle+'°.';break;
    case 3:D=at(L,angle);C=sum(B0,D);name='kosočtverec';dimensions='Jeho strana <i>a</i> měří '+cm(L)+' a úhel DAB má velikost '+angle+'°.';break;
    case 4:D=[(L-b)/2,L*.6];C=[(L+b)/2,L*.6];name='rovnoramenný lichoběžník';dimensions='Základna AB měří '+cm(L)+', základna CD měří '+cm(b)+' a výška mezi základnami měří '+cm(L*.6)+'.';break;
    case 5:{
     D=at(L,90);const mid=at(1,45),d=L*Math.SQRT1_2+Math.sqrt((L*.9)**2-L*L/2);C=mid.map(x=>x*d);name='deltoid';
     dimensions='Strany AB a AD měří '+cm(L)+', strany BC a CD měří '+cm(L*.9)+' a úhel DAB je pravý.';break;}
    case 6:D=[0,L*.6];C=[b,L*.6];name='pravoúhlý lichoběžník';dimensions='Základna AB měří '+cm(L)+', základna CD měří '+cm(b)+' a strana AD je kolmá na základny a měří '+cm(L*.6)+'.';break;
   }
   points=[A0,B0,C,D];name+=' ABCD';
  }
  let x=-4.3,y=-4.2,phi=0;
  if(family==='pos'){x=-5;y=-1;}
  if(family==='hom'){x=-3.7;y=-3.75;}
  if(family==='axis'){x=quad?-L*Math.cos(40*Math.PI/180):-5.3;y=quad?-3-L*Math.sin(40*Math.PI/180):-3;phi=quad?40*Math.PI/180:0;}
  const cos=Math.cos(phi),sin=Math.sin(phi);let polygonPoints=points.map(([u,v])=>[x+u*cos-v*sin,y+u*sin+v*cos]);
  if(family==='hom'&&!quad){const [cx,cy]=polygonPoints[2];polygonPoints=polygonPoints.map(([x,y])=>[x-cx,y-cy]);}
  return {...replace(name,dimensions),shapeType:name.split(' ABC')[0],polygonPoints};
 }
 function sourceProblem(p,seed,B){
  const v=spec(p,seed);if(!v)return specifiedPolygon(p,p.id.endsWith('-quadrilateral')?1:0);
  let source=p;
  if(/^bas-(angle-bisector|midpoint|ratio|extend|shorten)(?:-|$)/.test(p.id)){
   const key=p.key,canonical={midpoint:6,'angle-bisector':68,ratio:'2-3',extend:'3-2',shorten:'2-3'},previous=p.id==='bas-'+key?'bas-'+key+'-'+canonical[key]:p.id;
   const choices=B.vary({[key]:previous},()=>v.seed*.618033988749895%1).find(q=>q.key===key);
   if(choices&&choices.id!==p.id){source={...choices,id:p.id,sourceId:choices.id,title:p.title,number:p.number};if(key==='angle-bisector'||key==='midpoint')v.scale=1;}
  }
  const i=v.seed%VERSION-1,degree=(v.legacy?legacyAngles:angles)[i%(v.legacy?legacyAngles:angles).length];
  if(/^(axis|cen|pos|rot|hom)-angle$/.test(p.id)){
   source={...source,givenAngle:degree,prompt:source.prompt.replace(/AVB o velikosti \d+°/,'AVB o velikosti '+degree+'°').replace(/ostrý úhel AVB/,degree>90?'tupý úhel AVB':'ostrý úhel AVB')};
  }
  if(!v.legacy&&p.id==='pos-shortest-bridge'){
   const locations=[[-3,2.4,4,-4.4],[2.5,3.2,-4,-3.6],[-4,3.4,-.8,-5.1],[3.6,1.8,1.2,-3.8],[-1.6,4.1,4.5,-2.9],[4.2,2.1,-2.9,-4.8]];
   source={...source,riverPoints:locations[Math.floor(i/4)%locations.length]};
  }
  if(p.id==='rot-fixed-point'){source={...source,prompt:source.prompt.replace('60°',degree+'°')};}
  if(p.id==='hom-fixed-point'){source={...source,prompt:source.prompt.replace('koeficient 3','koeficient '+[-2,2,4,-3,1.5,2.5][i%6].toString().replace('.',','))};}
  if(p.id==='rot-point-measured'){
   const n=degree;
   source={...source,rotationDegrees:n,prompt:source.prompt.replace(/35°/,n+'°')};
  }
  if(v.specifiedGeometry)source=specifiedPolygon(source,i);else if(v.polygonGeneration)source=polygonSource(source,i);
  return {...source,variantSpec:v,variantSeed:v.seed};
 }
 function prepare(p,seed,B){
  let source=sourceProblem(p,seed,B);if(!source.variantSpec){if(source.polygonPoints||source.triangleCoords){if(/^(axis|cen|pos|rot|hom|circ)-/.test(p.id))return {...source,sketch:B.nativeData(source).exercise.sketch};return {...source,sketch:B.variantSketch(source)};}return source;}
  if(/^(axis|cen|pos|rot|hom|circ)-/.test(p.id))source={...source,sketch:B.nativeData(source).exercise.sketch};
  else if(source.triangleCoords)source={...source,sketch:B.variantSketch(source)};
  return {...source,prompt:text(source.prompt,source.variantSpec)};
 }
 const transform=(x,y,v)=>{
  const c=Math.cos(v.rotation||0),s=Math.sin(v.rotation||0);
  x*=v.sx??1;y*=v.sy??1;
  return {x:v.scale*(x*c-y*s),y:v.scale*(x*s+y*c)};
 };
 const turn=(a,v)=>{if(v.legacy)return a+(v.rotation||0);const u=transform(Math.cos(a),Math.sin(a),{...v,scale:1});return Math.atan2(u.y,u.x);};
 const handedness=v=>v.hand??1;
 // Use the actually transformed geometry to recover branch indices. A
 // reflection reverses circle intersections and perpendicular carriers;
 // a single surviving arc intersection must retain branch zero.
 function rawCurve(key,points,objects,seen=new Set()){
  if(!key||seen.has(key))return null;seen.add(key);
  const [id,index]=key.split(':'),o=objects.get(id),p=i=>points.get(i);
  if(!o)return null;let a,b;
  if(o.type==='angle'){a=p(o.vertex);b=p(index==='arm'?o.arm:o.end);return a&&b?{type:'ray',a,b}:null;}
  if(o.type==='polygon'){if(index===undefined)return null;const i=Number(index);a=p(o.vertices[i]);b=p(o.vertices[(i+1)%o.vertices.length]);return a&&b?{type:'segment',a,b}:null;}
  if(o.type==='arc'||o.type==='circle'){
   const c=p(o.center),q=p(o.through);return c&&q?{type:o.type,c,r:G.dist(c,q),start:o.startFromThrough?Math.atan2(q.y-c.y,q.x-c.x):o.start||0,sweep:o.sweep??G.TAU}:null;
  }
  if(o.type==='parallel'||o.type==='perp'){
   const base=rawCurve(o.base,points,objects,seen);a=p(o.through);
   if(!base?.a||!a)return null;
   const d=G.sub(base.b,base.a);b=G.add(a,o.type==='perp'?{x:-d.y,y:d.x}:d);return {type:'line',a,b};
  }
  a=p(o.a);b=p(o.b);return a&&b?{type:o.type,a,b}:null;
 }
 const newPoint=(p,v,objects,points)=>{
  if(!v||p.sketch||p.sketchAuto)return p;
  const out={...p,...transform(p.x,p.y,v),label:label(p.label,v)};
  if(p.aliases)out.aliases=p.aliases.map(q=>label(q,v));
  if(p.protractorGuide)out.protractorGuide={...p.protractorGuide,angle:p.protractorGuide.angle*handedness(v)};
  if(p.dep){
   out.dep={...p.dep};for(const k of ['length','radius'])if(Number.isFinite(out.dep[k]))out.dep[k]*=v.scale;
   const d=out.dep;
   if(d.kind==='distance')d.angle=turn(d.angle,v);
   if(d.kind==='angle')d.angle*=handedness(v);
   if(d.kind==='curveAngle'&&objects.get(d.edge.split(':')[0])?.type==='circle')d.t=turn(d.t,v);
   if(points&&d.kind==='ratio'&&handedness(v)<0){
    const c=rawCurve(d.edge,points,objects);
    if(c?.a)d.t=G.project(out,c.a,c.b).t;
   }
   if(!v.legacy&&points&&d.kind==='intersection'){
    const a=rawCurve(d.a,points,objects),b=rawCurve(d.b,points,objects);
    if(a&&b){
     const hits=G.intersections(a,b),i=hits.reduce((best,q,k)=>best<0||G.dist(q,out)<G.dist(hits[best],out)?k:best,-1);
     if(i>=0&&G.dist(hits[i],out)<.02)d.branch=i;
    }
   }
  }
  return out;
 };
 const newObject=(o,v)=>{
  if(!v||o.sketch||o.sketchAuto)return o;
  const out={...o};
  for(const k of ['fixedLength','circleSketchLength','worksheetRayLimit','radius','length'])if(Number.isFinite(out[k]))out[k]*=v.scale;
  if(out.type==='arc'&&Number.isFinite(out.start)){out.start=turn(out.start,v);out.sweep*=handedness(v);}
  if(out.type==='angle'&&Number.isFinite(out.angle))out.angle*=handedness(v);
  if((out.type==='segment'||out.type==='polygon'||/^[vto]_[abcd]/.test(out.label))&&out.label)out.label=/^[A-Z]/.test(out.label)?label(out.label,v):side(out.label,v);
  if(out.circleSketchLabel)out.circleSketchLabel=/^[A-Z]/.test(out.circleSketchLabel)?label(out.circleSketchLabel,v):side(out.circleSketchLabel,v);
  if(out.sideLabels)out.sideLabels=out.sideLabels.map(n=>side(n,v));
  for(const k of ['worksheetReason','semantic'])if(out[k])out[k]=text(out[k],v);
  if(out.measureLabels)out.measureLabels=Object.fromEntries(Object.entries(out.measureLabels).map(([k,a])=>[k,{...a,...(typeof a.text==='string'?{text:text(a.text,v)}:{})}]));
  return out;
 };
 const index=(ps,os,v)=>({points:new Map(ps.map(p=>[p.id,p.sketch||p.sketchAuto?p:{...p,...transform(p.x,p.y,v)}])),objects:new Map(os.map(o=>[o.id,newObject(o,v)]))});
 const scene=(s,v,lookup=v?index(s.points,s.objects,v):null)=>!v?s:{...s,points:s.points.map(p=>newPoint(p,v,lookup.objects,lookup.points)),objects:s.objects.map(o=>newObject(o,v))};
 function baked(b,v){
  if(!v)return b;
  const lookup=index([...b.construction.base.points,...b.construction.steps.flatMap(s=>s.patch.p),...b.scene.points],[...b.construction.base.objects,...b.construction.steps.flatMap(s=>s.patch.o),...b.scene.objects],v);
  return {...b,scene:scene(b.scene,v,lookup),construction:{...b.construction,base:scene(b.construction.base,v,lookup),steps:b.construction.steps.map(s=>({...s,text:text(s.text,v),...(s.microtexts?{microtexts:s.microtexts.map(t=>text(t,v))}:{}),...(s.transformGroup?{transformGroup:{...s.transformGroup,text:text(s.transformGroup.text,v)}}:{}),patch:{...s.patch,p:s.patch.p.map(p=>newPoint(p,v,lookup.objects,lookup.points)),o:s.patch.o.map(o=>newObject(o,v))}}))}};
 }
 function sketch(s,v){
  if(!v)return s;
  const pts=s.points.map(p=>{const q=transform(p[1],p[2],{...v,scale:1});return [p[0],q.x,q.y,label(p[3],v),...p.slice(4)];});
  const norm=Math.max(1,...pts.flatMap(p=>[Math.abs(p[1]),Math.abs(p[2])]));
  return {...s,points:pts.map(p=>[p[0],p[1]/norm,p[2]/norm,...p.slice(3)]),
   ...(s.arcs?{arcs:s.arcs.map(([a,b,sweep,...rest])=>[a,b,sweep*handedness(v),...rest])}:{}),
   edges:s.edges.map(e=>{const out=e.slice();if(out[4])out[4]=/^[A-Z]/.test(out[4])?label(out[4],v):side(out[4],v);if(Number.isFinite(out[5]))out[5]*=v.scale;return out;}),
   ...(s.pointBindings?{pointBindings:s.pointBindings.map(p=>({...p,label:label(p.label,v)}))}:{}),
   ...(s.unmatchedWitnesses?{unmatchedWitnesses:s.unmatchedWitnesses.map(p=>({...p,label:label(p.label,v)}))}:{})};
 }
 const framing=(frames,v)=>!v||!frames?frames:frames.map(f=>{
  const xy=(x,y)=>{const a=transform(x,y,v);return [a.x,a.y];},pts=f.points.map(([x,y,...rest])=>[...xy(x,y),...rest]);
  // Two-point framing rectangles describe bounds rather than a diagonal
  // geometric segment. Include all four rotated corners.
  if(f.points.length===2&&f.edges.length===0&&f.circles.length===0){
   const [[a,b],[c,d]]=f.points;pts.push(xy(a,d),xy(c,b));
  }
  return {...f,points:pts,edges:f.edges.map(([a,b,c,d,...rest])=>[...xy(a,b),...xy(c,d),...rest]),circles:f.circles.map(([x,y,r,...rest])=>[...xy(x,y),r*v.scale,...rest]),arcs:(f.arcs||[]).map(([x,y,r,start,sweep,...rest])=>[...xy(x,y),r*v.scale,turn(start,v),sweep*handedness(v),...rest])};
 });
 return {seedOf,nextSeed,spec,label,side,text,sourceProblem,prepare,scene,baked,sketch,framing,transform};
});
