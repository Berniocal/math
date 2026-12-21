/* Circle division built from the editor's native construction objects and steps. */
((root,factory)=>{
 const api=factory(typeof module==='object'&&module.exports?require('./core.js'):root.Geometry);
 if(typeof module==='object'&&module.exports)module.exports=api;else root.GeometryRegularExercises=api;
})(globalThis,G=>{
 'use strict';
 const R=4,letters='ABCDEFGHIJ',origin={x:0,y:0};
 const entries=[
  [3,'Rovnostranný trojúhelník','tři'],
  [4,'Čtverec','čtyři'],
  [5,'Pravidelný pětiúhelník','pět'],
  [6,'Pravidelný šestiúhelník','šest'],
  [8,'Pravidelný osmiúhelník','osm'],
  [10,'Pravidelný desetiúhelník','deset'],
 ];
 const supported=new Set(entries.map(([n])=>n));
 const pointStyle={color:'#000000',width:1.55,dash:'solid'};
 const ink={color:'#000000',width:1.05,dash:'solid',fill:false};
 const clockwise=(p,q)=>G.mod(Math.atan2(p.y,p.x)-Math.atan2(q.y,q.x),G.TAU);
 const catalogue=entries.map(([n,title,count])=>{
  const labels=letters.slice(0,n);
  const prompt='Je dána kružnice se středem S a poloměrem 4 cm. '+
   'Pravítkem a kružítkem ji rozdělte na '+count+' stejných oblouků. Sousední dělicí body spojte v pravidelný mnohoúhelník.';
  const note=n===10?'Délku strany desetiúhelníku získáš ze stejné pomocné konstrukce jako u pětiúhelníku. Při přenášení tětivy začni ze dvou protilehlých bodů.':
   n===6?'Přenášej vzdálenost ze dvou protilehlých bodů, z každého na obě strany.':
   n===5?'Přenášej tětivu od prvního vrcholu na obě strany.':'';
  return {id:'reg-'+n,n,title:title+' · '+count+' dílů',cat:'Dělení kružnice',prompt,note,
   method:'Pravítko a kružítko · přesně',positioned:true,labels,
   sketch:{points:[['S',0,0,'S',true],...[...labels].map((label,i)=>{
    const p=G.radial(origin,.66,-G.TAU*i/n);return [label,p.x,p.y,label];
   })],edges:[['S','A',true,false,'r',R],...[...labels].map((label,i)=>[label,labels[(i+1)%n],false,false])],
   circles:[['S','A']],angles:[]}};
 });
 function framing(){return [{points:[[-1.42*R,-1.42*R],[1.42*R,1.42*R]],edges:[],circles:[[0,0,R]],arcs:[]}];}
 function build(problem,base,nextId){
  const n=problem.n;
  if(!supported.has(n)||problem.id!=='reg-'+n)throw Error('Neplatná konstrukce mnohoúhelníku.');
  const scene={points:base.points.slice(),objects:base.objects.slice()},steps=[];
  const id=prefix=>prefix+(nextId++);
  const step=(text,p=[],o=[])=>{scene.points.push(...p);scene.objects.push(...o);steps.push({text,patch:{p,o,r:[]}});};
  const makePoint=(q,label='',dep=null,visible=true)=>({id:id('p'),x:q.x,y:q.y,label,helper:!visible,labelOverride:visible,labelVisible:visible,style:{...pointStyle},...(dep?{dep}:{})});
  const makeObject=(type,label,fields)=>({id:id('o'),type,label,labelOverride:!!label,...ink,...fields});
  let numArc=0;
  const S=makePoint(origin,'S'),radiusPoint=makePoint({x:R,y:0},'',null,false);
  const k=makeObject('circle','k',{center:S.id,through:radiusPoint.id,width:1.7});
  step('k; (S; 4 cm)',[S,radiusPoint],[k]);
  const circle={type:'circle',c:S,r:R,key:k.id,name:'k'};
  const A=makePoint(radiusPoint,'A',{kind:'curveAngle',edge:k.id,t:0});
  step('A; A ∈ k',[A]);
  const vertices=[A];vertices.length=n;
  function straight(a,b,name,visual={}){
   if(G.dist(a,b)<G.EPS)throw Error('Přímka vyžaduje dva různé body.');
   const o=makeObject('line',name,{a:a.id,b:b.id,...visual});
   step(name+'; '+name+' = ↔'+a.label+b.label,[],[o]);
   return {type:'line',a,b,key:o.id,name};
  }
  function perpendicular(base,at,name){
   const o=makeObject('perp',name,{base:base.key,through:at.id});
   step(name+'; '+name+' ⟂ '+base.name+'; '+at.label+' ∈ '+name,[],[o]);
   const d=G.sub(base.b,base.a);
   return {type:'line',a:at,b:G.add(at,{x:-d.y,y:d.x}),key:o.id,name};
  }
  function meet(a,b,label,test,role){
   const hits=G.intersections(a,b),branch=hits.findIndex(test);
   if(branch<0||hits.filter(test).length!==1)throw Error('Průsečík nebyl určen jednoznačně: '+label);
   const p=makePoint(hits[branch],label,{kind:'intersection',a:a.key,b:b.key,branch});
   step(label+'; '+label+' ∈ '+a.name+' ∩ '+b.name+(role?'; '+role:''),[p]);
   return p;
  }
  function compass(c,r,aim,reference){
   const heading=Math.atan2(aim.y-c.y,aim.x-c.x),span=.28,start=heading-span;
   const helper=makePoint(G.radial(c,r,start),'',null,false),name='l_'+(++numArc);
   const o=makeObject('arc',name,{center:c.id,through:helper.id,start,sweep:2*span,startFromThrough:true});
   step(name+'; ('+c.label+'; |'+reference+'|)',[helper],[o]);
   return {type:'arc',c,r,start,sweep:2*span,key:o.id,name};
  }
  function walk(start,chord,ref,labels,direction=1){
   let p=start;
   for(const label of labels){
    // Use the nearest intersection in the chosen direction. Starting several
    // short runs reduces cumulative compass error on paper, not the exact angle.
    const options=G.intersections(circle,{type:'circle',c:p,r:chord});
    if(options.length!==2)throw Error('Přenášená tětiva nemá dva průsečíky.');
    const bearing=q=>direction>0?clockwise(p,q):clockwise(q,p);
    const aim=options.sort((u,v)=>bearing(u)-bearing(v))[0],arc=compass(p,chord,aim,ref);
    p=meet(circle,arc,label,()=>true);
    if(letters.slice(0,n).includes(label))vertices[letters.indexOf(label)]=p;
   }
  }
  if(n===3){
   walk(A,R,'SA','UB');
   walk(A,R,'SA','VC',-1);
  }else if(n===6){
   const axis=straight(S,A,'p'),D=meet(circle,axis,'D',u=>u.x<0);
   vertices[3]=D;
   walk(A,R,'SA','B');walk(D,R,'SA','C',-1);
   walk(A,R,'SA','F',-1);walk(D,R,'SA','E');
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
     const cross=meet(a,b,name,()=>true);
     return straight(S,cross,line,{dash:'dashdot',setSquareBisector:{ends:[p.id,q.id],crossing:cross.id}});
    };
    const r=bisect(A,B,'U','r'),s=bisect(B,C,'V','s');
    vertices[1]=meet(circle,r,'B',u=>u.x>0);
    vertices[3]=meet(circle,s,'D',u=>u.x<0);
    vertices[5]=meet(circle,r,'F',u=>u.x<0);
    vertices[7]=meet(circle,s,'H',u=>u.x>0);
   }
  }else if(n===5||n===10){
   const axis=straight(S,A,'p'),q=perpendicular(axis,S,'q'),Q=meet(circle,q,'Q',u=>u.y<0);
   // The midpoint of the already determined segment is an elementary action.
   const mid=G.mul(G.add(S,A),.5),M=makePoint(mid,'S_{SA}',{kind:'ratio',edge:axis.key,t:.5});
   step(M.label+'; střed úsečky SA',[M]);
   const d=G.dist(M,Q);
   const target=G.intersections(axis,{type:'circle',c:M,r:d}).find(u=>u.x<0);
   const T=meet(axis,compass(M,d,target,M.label+Q.label),'T',()=>true);
   if(n===5){
    const chord=G.dist(Q,T);walk(A,chord,'QT','BC');walk(A,chord,'QT','ED',-1);
   }else{
    const F=meet(circle,axis,'F',u=>u.x<0),chord=G.dist(S,T);
    vertices[5]=F;
    walk(A,chord,'ST','BC');walk(F,chord,'ST','ED',-1);
    walk(A,chord,'ST','JI',-1);walk(F,chord,'ST','GH');
   }
  }
  if(vertices.filter(Boolean).length!==n)throw Error('Konstrukce nemá všechny vrcholy.');
  const shape=makeObject('polygon','',{vertices:vertices.map(p=>p.id),sideLabels:vertices.map(()=>''),kind:'regular',width:2.45});
  step((n===3?'△':n===4?'Čtverec ':'Pravidelný '+n+'-úhelník ')+letters.slice(0,n),[],[shape]);
  return {scene,construction:{base,steps},nextId};
 }
 return {catalogue,framing,build};
});
