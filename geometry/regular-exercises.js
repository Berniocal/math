/* Circle division built from the editor's native construction objects and steps. */
((root,factory)=>{
 const api=factory(typeof module==='object'&&module.exports?require('./core.js'):root.Geometry);
 if(typeof module==='object'&&module.exports)module.exports=api;else root.GeometryRegularExercises=api;
})(globalThis,G=>{
 'use strict';
 const R=4,letters='ABCDEFGHIJ',origin={x:0,y:0};
 const titles=['Rovnostranný trojúhelník','Čtverec','Pravidelný pětiúhelník','Pravidelný šestiúhelník','Pravidelný sedmiúhelník','Pravidelný osmiúhelník','Pravidelný devítiúhelník','Pravidelný desetiúhelník'];
 const counts=['tři','čtyři','pět','šest','sedm','osm','devět','deset'];
 const fmt=n=>n.toLocaleString('cs-CZ',{maximumFractionDigits:2});
 const withProtractor=n=>n===7||n===9;
 const pointStyle={color:'#000000',width:1.55,dash:'solid'};
 const ink={color:'#000000',width:1.05,dash:'solid',fill:false};
 const clockwise=(p,q)=>G.mod(Math.atan2(p.y,p.x)-Math.atan2(q.y,q.x),G.TAU);
 const catalogue=titles.map((title,i)=>{
  const n=i+3,approx=n===7,labels=letters.slice(0,n),count=counts[i];
  const prompt='Je dána kružnice se středem S a poloměrem 4 cm. '+
   (withProtractor(n)?'Pomocí úhloměru ji rozdělte na '+count+' '+(approx?'přibližně stejných':'stejných')+' oblouků.':
     'Pravítkem a kružítkem ji rozdělte na '+count+' stejných oblouků.')+
   ' Sousední dělicí body spojte v '+(approx?'přibližně pravidelný mnohoúhelník':'pravidelný mnohoúhelník')+'.';
  const note=approx?'Přesně jen pravítkem a kružítkem to nejde. Středový úhel 360° ÷ 7 ≈ 51,43°; v řešení zaokrouhlujeme každý úhel od stejného ramene zvlášť.':
   n===9?'Středový úhel je přesně 40°. Úhloměrem je to jednoduché, samotným pravítkem a kružítkem to přesně nejde.':
   n===10?'Délku strany desetiúhelníku získáš ze stejné pomocné konstrukce jako u pětiúhelníku.':'';
  return {id:'reg-'+n,n,title:title+' · '+count+' dílů',cat:'Dělení kružnice',prompt,note,
   method:approx?'Úhloměr · přibližně':n===9?'Úhloměr · 40°':'Pravítko a kružítko · přesně',labels,
   // The sketch only supplies the circle and radius, never the division points.
   sketch:{points:[['S',0,0,'S'],['A',.46,0,'A']],edges:[['S','A',true,false,'r',R]],circles:[['S','A']],angles:[]}};
 });
 function framing(){return [{points:[[-1.42*R,-1.42*R],[1.42*R,1.42*R]],edges:[],circles:[[0,0,R]],arcs:[]}];}
 function build(problem,base,nextId){
  const n=problem.n;
  if(!Number.isInteger(n)||n<3||n>10||problem.id!=='reg-'+n)throw Error('Neplatná konstrukce mnohoúhelníku.');
  const scene={points:base.points.slice(),objects:base.objects.slice()},steps=[];
  const id=prefix=>prefix+(nextId++);
  const step=(text,p=[],o=[])=>{scene.points.push(...p);scene.objects.push(...o);steps.push({text,patch:{p,o,r:[]}});};
  const makePoint=(q,label='',dep=null,visible=true)=>({id:id('p'),x:q.x,y:q.y,label,helper:!visible,labelOverride:visible,labelVisible:visible,style:{...pointStyle},...(dep?{dep}:{})});
  const free=(q,label,text)=>{const a=makePoint(q,label);step(text||label+'; bod',[a]);return a;};
  const makeObject=(type,label,fields)=>({id:id('o'),type,label,labelOverride:!!label,...ink,...fields});
  let numArc=0;
  const S=free(origin,'S'),A=free({x:R,y:0},'A','A; |SA| = 4 cm');
  const k=makeObject('circle','k',{center:S.id,through:A.id,width:1.7});
  step('k; (S; |SA|)',[],[k]);
  const circle={type:'circle',c:S,r:R,key:k.id,name:'k'};
  const vertices=[A];vertices.length=n;
  function straight(a,b,name){
   if(G.dist(a,b)<G.EPS)throw Error('Přímka vyžaduje dva různé body.');
   const o=makeObject('line',name,{a:a.id,b:b.id});
   step(name+'; '+name+' = ↔'+a.label+b.label,[],[o]);
   return {type:'line',a,b,key:o.id,name};
  }
  function perpendicular(base,at,name){
   const o=makeObject('perp',name,{base:base.key,through:at.id});
   step(name+'; '+name+' ⟂ '+base.name+'; '+at.label+' ∈ '+name,[],[o]);
   const d=G.sub(base.b,base.a);
   return {type:'line',a:at,b:G.add(at,{x:-d.y,y:d.x}),key:o.id,name};
  }
  function meet(a,b,label,test){
   const hits=G.intersections(a,b),branch=hits.findIndex(test);
   if(branch<0||hits.filter(test).length!==1)throw Error('Průsečík nebyl určen jednoznačně: '+label);
   const p=makePoint(hits[branch],label,{kind:'intersection',a:a.key,b:b.key,branch});
   step(label+'; '+label+' ∈ '+a.name+' ∩ '+b.name,[p]);
   return p;
  }
  function compass(c,r,aim,reference){
   const heading=Math.atan2(aim.y-c.y,aim.x-c.x),span=.28,start=heading-span;
   const helper=makePoint(G.radial(c,r,start),'',null,false),name='l_'+(++numArc);
   const o=makeObject('arc',name,{center:c.id,through:helper.id,start,sweep:2*span,startFromThrough:true});
   step(name+'; ('+c.label+'; |'+reference+'|)',[helper],[o]);
   return {type:'arc',c,r,start,sweep:2*span,key:o.id,name};
  }
  function walk(start,count,chord,ref,labels){
   let p=start;
   for(let i=0;i<count;i++){
    // The full circle finds both possible transfers; the forward arc marks
    // only the first one reached in the chosen direction.
    const options=G.intersections(circle,{type:'circle',c:p,r:chord});
    if(options.length!==2)throw Error('Přenášená tětiva nemá dva průsečíky.');
    const aim=options.sort((u,v)=>clockwise(p,u)-clockwise(p,v))[0],arc=compass(p,chord,aim,ref);
    p=meet(circle,arc,labels[i],()=>true);
    if(letters.slice(0,n).includes(labels[i]))vertices[letters.indexOf(labels[i])]=p;
   }
  }
  if(n===3||n===6){
   walk(A,n===3?4:5,R,'SA',n===3?['U','B','V','C']:[...'BCDEF']);
  }else if(n===4||n===8){
   const axis=straight(S,A,'p'),q=perpendicular(axis,S,'q');
   const B=meet(circle,q,n===4?'B':'C',u=>u.y<0);
   const C=meet(circle,axis,n===4?'C':'E',u=>u.x<0);
   const D=meet(circle,q,n===4?'D':'G',u=>u.y>0);
   if(n===4)[vertices[1],vertices[2],vertices[3]]=[B,C,D];
   else{
    [vertices[2],vertices[4],vertices[6]]=[B,C,D];
    const bisect=(p,q,name,line)=>{
     // The circles of radius R meet at S and beyond the side. The
     // second meeting point and S determine its perpendicular bisector.
     const x=G.add(p,q),a=compass(p,R,x,'SA'),b=compass(q,R,x,'SA');
     return straight(S,meet(a,b,name,()=>true),line);
    };
    const r=bisect(A,B,'U','r'),s=bisect(B,C,'V','s');
    vertices[1]=meet(circle,r,'B',u=>u.x>0);
    vertices[3]=meet(circle,s,'D',u=>u.x<0);
    vertices[5]=meet(circle,r,'F',u=>u.x<0);
    vertices[7]=meet(circle,s,'H',u=>u.x>0);
   }
  }else if(n===5||n===10){
   const axis=straight(S,A,'p'),q=perpendicular(axis,S,'q'),Q=meet(circle,q,'Q',u=>u.y<0);
   // Exact midpoint M of SA via equal-radius intersections on each side.
   const cross=G.intersections({type:'circle',c:S,r:R},{type:'circle',c:A,r:R});
   const midpointMark=(aim,label)=>meet(compass(S,R,aim,'SA'),compass(A,R,aim,'SA'),label,()=>true);
   const U=midpointMark(cross.find(u=>u.y<0),'U'),V=midpointMark(cross.find(u=>u.y>0),'V');
   const M=meet(axis,straight(U,V,'r'),'M',()=>true),d=G.dist(M,Q);
   const target=G.intersections(axis,{type:'circle',c:M,r:d}).find(u=>u.x<0);
   const T=meet(axis,compass(M,d,target,'MQ'),'T',()=>true);
   walk(A,n-1,n===5?G.dist(Q,T):G.dist(S,T),n===5?'QT':'ST',[...letters.slice(1,n)]);
  }else{
   // Measure each direction from SA; no drift from repeatedly adding a
   // rounded angle. Angle markers and rays are the same as the editor's.
   for(let i=1;i<n;i++){
    const signed=i<=n/2?-i:n-i,deg=Math.round(36000*Math.abs(signed)/n)/100;
    const theta=Math.sign(signed)*deg*Math.PI/180,label='X_'+i;
    const helper=makePoint(G.radial(S,R*.62,theta),label,{kind:'angle',vertex:S.id,arm:A.id,angle:theta,radius:R*.62});
    const o=makeObject('angle','',{vertex:S.id,arm:A.id,end:helper.id,angle:theta,showAngles:false,worksheetRayLimit:R});
    step('∡AS'+label+'; |∡AS'+label+'| = '+fmt(deg)+'°',[helper],[o]);
    vertices[i]=meet(circle,{type:'ray',a:S,b:helper,key:o.id,name:'↦S'+label},letters[i],()=>true);
   }
  }
  if(vertices.filter(Boolean).length!==n)throw Error('Konstrukce nemá všechny vrcholy.');
  const shape=makeObject('polygon','',{vertices:vertices.map(p=>p.id),sideLabels:vertices.map(()=>''),kind:n===7?'polygon':'regular',width:2.45});
  step((n===3?'△':n===4?'Čtverec ':n===7?'Přibližný sedmiúhelník ':'Pravidelný '+n+'-úhelník ')+letters.slice(0,n),[],[shape]);
  return {scene,construction:{base,steps},nextId};
 }
 return {catalogue,framing,build};
});
