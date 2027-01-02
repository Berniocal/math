/* Source exercises from the same Bernio repository. Original snapshots are
   reconstructed as vector objects, preserving the GGB output and text.
   This explicitly is 2-D construction playback, not a fabricated 3-D model. */
window.createStereoArchiveViewer=function(ctx){
  'use strict';
  const {root,task,mode,catalog,url,openExercises,formatMath,loadMathJax}=ctx;
  let index=mode==='sam'?0:0, playing=null, generation=0, annotation=[], pending=null, tool='line', lastFrame=null, zoom=1, pan=[0,0], move=null;
  const panel=document.createElement('section'); panel.id='stereoArchiveViewer'; panel.setAttribute('aria-label','Řešení původní úlohy ze stereometrie');
  panel.innerHTML=`
    <header class="stereo-header"><div class="stereo-title"><strong>Prostorové rýsování</strong><small>Volné rovnoběžné promítání</small></div><div class="stereo-actions"><button data-a="catalog">Řešené úlohy</button><a data-a="new" href="#">Nový výkres</a><button data-a="copy">Sdílet odkaz</button><button data-a="export">Uložit výkres SVG</button></div></header>
    <div class="stereo-task"><div class="stereo-task-title"></div><p class="stereo-statement"></p><span class="stereo-source"></span><div class="stereo-givens"></div></div>
    <div class="stereo-controls"><button data-a="prevTask" aria-label="Předchozí úloha"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M16 5 8 12l8 7z M5 5v14"/></svg></button><button data-a="prev" aria-label="Předchozí krok"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M16 5 8 12l8 7z"/></svg></button><output class="stereo-counter" aria-live="polite"></output><button data-a="next" aria-label="Další krok"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M8 5l8 7-8 7z"/></svg></button><button data-a="nextTask" aria-label="Další úloha"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M8 5l8 7-8 7z M19 5v14"/></svg></button><button data-a="play">Přehrát postup</button><button data-a="showSolution" hidden>Podívat se na řešení</button><button data-a="reset">↺ Výchozí pohled</button></div>
    <div class="stereo-work"><div class="stereo-paper"><div class="stereo-canvas"><svg xmlns="http://www.w3.org/2000/svg" aria-label="Výkres původní konstrukce" tabindex="0"><g data-scene></g><g data-ink></g><g data-instruments></g></svg></div><div class="stereo-paper-footer"><div class="stereo-practice-tools" hidden><button data-tool="line" aria-pressed="true">Úsečka</button><button data-tool="point" aria-pressed="false">Bod</button><button data-a="undo">↶ Zpět</button><button data-a="clear">Smazat vlastní nákres</button></div><a data-a="ggb" target="_blank" rel="noopener">Stáhnout editovatelný GGB</a><a data-a="png" target="_blank" rel="noopener" hidden>Původní obrázek</a></div></div><aside class="stereo-sidebar"><h3>Postup konstrukce</h3><div class="stereo-step-list"></div><section class="stereo-details" aria-live="polite"><div class="stereo-current-title"></div><div class="stereo-current-protocol"></div><div class="stereo-current-notes"></div></section><p class="stereo-help">Převedený původní výkres v rovině. Zachovává konstrukci i pomocné výpočty; není to otočný prostorový model.</p></aside></div>
  `;
  root.append(panel);
  const $=s=>panel.querySelector(s), S=$('.stereo-canvas svg'), drawing=$('[data-scene]'), ink=$('[data-ink]'), instruments=$('[data-instruments]');
  const NS='http://www.w3.org/2000/svg', node=(tag,a={})=>{const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(a))if(v!=null)e.setAttribute(k,String(v));return e};
  const action=(a,fn)=>panel.querySelector('[data-a='+a+']').addEventListener('click',fn);
  const newURL=new URL(location.href);newURL.search='';newURL.hash='';$('[data-a=new]').href=newURL.href;
  $('.stereo-task-title').textContent=task.number+'. '+task.title;
  formatMath($('.stereo-statement'),task.statement);
  $('.stereo-source').textContent='Stereometrie · '+task.source+' · '+task.level;
  const sourceBase=location.protocol==='file:'?new URL('https://bernio.cz/math/stereometrie/files/'):new URL('../stereometrie/files/',location.href);
  const fileURL=p=>new URL(p.split('/').map(encodeURIComponent).join('/'),sourceBase).href;
  const dash={10:'9 5',15:'5 4',20:'2 4',30:'9 4 2 4'};
  const suffix=v=>String(v).replace(/'/g,'′');
  function label(name,x,y,color,size=14){
    const t=node('text',{x,y,fill:color,'font-size':size,'font-family':'system-ui,sans-serif','paint-order':'stroke',stroke:'white','stroke-width':2,'stroke-linejoin':'round'});
    const n=suffix(name), parts=n.split('_');t.textContent=parts[0];
    if(parts.length>1){const sub=node('tspan',{'baseline-shift':'sub','font-size':size*.70});sub.textContent=parts.slice(1).join('_').replace(/[{}]/g,'');t.append(sub)}
    return t;
  }
  function plainFormula(s){return s.replace(/\\(?:left|right|displaystyle|mathrm|text|operatorname)\b/g,'').replace(/\\(?:;|,|!|quad|qquad)/g,' ').replace(/\\vert|\\mid/g,'|').replace(/\\alpha/g,'α').replace(/\\beta/g,'β').replace(/\\gamma/g,'γ').replace(/\\sigma/g,'σ').replace(/\\rho/g,'ρ').replace(/\\varphi|\\phi/g,'φ').replace(/\\sqrt\{([^{}]*)\}/g,'√($1)').replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g,'($1)/($2)').replace(/\\cdot/g,'·').replace(/\\doteq|\\approx/g,'≐').replace(/\\circ/g,'°').replace(/[{}]/g,'').trim();}
  function formatArchiveSymbol(target,value){
    const text=suffix(value);target.replaceChildren();let at=0;
    for(const m of text.matchAll(/([A-Za-zα-ωΑ-Ω](?:′)?)(?:_([0-9]+|[A-Z]{1,3}))/g)){
      const part=document.createElement('span');formatMath(part,text.slice(at,m.index)+m[1]);target.append(...part.childNodes);
      const sub=document.createElement('sub');sub.textContent=m[2];target.append(sub);at=m.index+m[0].length;
    }
    const part=document.createElement('span');formatMath(part,text.slice(at));target.append(...part.childNodes);
  }
  function makeMath(target,txt){
    const [s,isTex,color]=txt;if(!isTex){formatArchiveSymbol(target,s);return}
    const m=txt[4];if(m&&m.startsWith('<math')){target.innerHTML=m;const x=target.firstElementChild;if(x)x.setAttribute('aria-label',plainFormula(s));}
    else target.textContent=plainFormula(s);
    // Keep an immediate offline MathML rendering; use actual MathJax when online.
    if(location.protocol!=='file:'&&navigator.onLine!==false){
      const token=++target._formulaToken||1;target._formulaToken=token;
      loadMathJax().then(j=>j.tex2svgPromise(s,{display:false})).then(x=>{if(target.isConnected&&target._formulaToken===token)target.replaceChildren(x)}).catch(()=>{});
    }
  }
  const shortLabel=n=>!n[1]&&/^[A-Za-zαβγρσφ′][A-Za-z0-9_′']?$/.test(n[0].trim())||n[1]&&/^\\(?:alpha|beta|gamma|rho|sigma|phi|varphi)$/.test(n[0].trim());
  const diagramFormula=n=>n[1]&&!shortLabel(n)&&n[0].trim().length<34&&!/[=≈]|\\(?:approx|doteq|begin|Longrightarrow|rightarrow|quad)/.test(n[0])&&!!n[4];
  function appendNotes(target,notes){target.replaceChildren();for(const n of notes){if(shortLabel(n)||diagramFormula(n))continue;const a=document.createElement(n[1]?'div':'p');a.className=n[1]?'stereo-math':'stereo-prose';a.style.color=n[2]==='#ff0000'?'#9d2028':n[2]==='#00ff00'?'#146534':'#24354c';makeMath(a,n);target.append(a)}}
  // Initial source expressions include the full given dimensions and ratios.
  appendNotes($('.stereo-givens'),task.frames[0].text.filter(t=>t[1]&&!shortLabel(t)));
  const frameSignature=f=>JSON.stringify([f.view,f.objects]);
  function sourceProtocol(f){return suffix(f.protocol||'')}
  function viewBounds(f){
    const [w,h]=f.view,points=[];
    const put=(x,y)=>{if(Number.isFinite(x)&&Number.isFinite(y)&&x>=0&&x<=w&&y>=0&&y<=h)points.push([x,y])};
    for(const o of f.objects){const q=o[5];if(o[0]==='p')put(q[0],q[1]);else if(o[0]==='l'&&o[9]==='segment'){put(q[0],q[1]);put(q[2],q[3])}else if(o[0]==='a')for(let j=0;j<q.length;j+=2)put(q[j],q[j+1]);else if(o[0]==='c'){put(q[0]-q[2],q[1]-q[3]);put(q[0]+q[2],q[1]+q[3])}}
    if(!points.length)return [0,0,w,h];
    let x=Math.max(0,Math.min(...points.map(p=>p[0]))-38),y=Math.max(0,Math.min(...points.map(p=>p[1]))-38),r=Math.min(w,Math.max(...points.map(p=>p[0]))+38),d=Math.min(h,Math.max(...points.map(p=>p[1]))+38);
    if(r-x<100){x=Math.max(0,x-45);r=Math.min(w,r+45)}if(d-y<100){y=Math.max(0,y-45);d=Math.min(h,d+45)}
    return [x,y,r-x,d-y]
  }
  function setView(f){const [x,y,w,h]=viewBounds(f);S.setAttribute('viewBox',[x+w*(1-1/zoom)/2+pan[0],y+h*(1-1/zoom)/2+pan[1],w/zoom,h/zoom].join(' '))}
  function addDiagramFormula(n){const [raw,tex,color,[x,y],math]=n;if(!diagramFormula(n))return;const el=node('foreignObject',{x,y:y-3,width:190,height:52,'pointer-events':'none'}),d=document.createElement('div');d.setAttribute('xmlns','http://www.w3.org/1999/xhtml');d.style.cssText='font-size:14px;white-space:nowrap;color:'+color+';display:inline-block';d.innerHTML=math;el.append(d);drawing.append(el)}
  function addShape(q,group){
    const [kind,name,color,th,type,xy,show]=q;let el=null;
    const common={stroke:color,fill:'none','stroke-width':Math.max(1.05,th*.8),'stroke-dasharray':dash[type]||null,'stroke-linecap':'round','stroke-linejoin':'round'};
    if(kind==='l'){
      el=node('line',{...common,x1:xy[0],y1:xy[1],x2:xy[2],y2:xy[3]});
      if(show)group.append(label(name,(xy[0]+xy[2])/2+7,(xy[1]+xy[3])/2-7,color,13));
    }else if(kind==='p'){
      const [x,y]=xy;
      el=type===3?node('path',{d:`M${x-th} ${y-th}l${2*th} ${2*th}m0 ${-2*th}l${-2*th} ${2*th}`,stroke:color,'stroke-width':1.4,fill:'none'}):node('circle',{cx:x,cy:y,r:Math.max(1.5,th*.7),fill:color});
      if(show){const [dx,dy]=q[7]||[8,-8];group.append(label(name,x+dx,y+dy,color))}
    }else if(kind==='a'){
      el=node('polyline',{...common,points:xy.reduce((a,v,i)=>a+(i%2?','+v:(i?' ':'')+v),'')});
      if(q[6])group.append(node('circle',{cx:q[6][0],cy:q[6][1],r:1.9,fill:color,'data-right-angle-dot':'true'}));
      if(q[7]&&xy.length>4){const k=2*Math.floor(xy.length/4);group.append(label(name,xy[k]+7,xy[k+1]-7,color,13));}
    }else if(kind==='c')el=node('ellipse',{...common,cx:xy[0],cy:xy[1],rx:xy[2],ry:xy[3]});
    else if(kind==='t')el=label(q[4]?plainFormula(q[3]):q[3],q[5][0],q[5][1],color,14);
    if(el){el.dataset.sourceObject=name;group.prepend(el)}
    return el;
  }
  const isSameGeometry=(a,b)=>a&&a[0]===b[0]&&JSON.stringify(a[5])===JSON.stringify(b[5]);
  // Use original projected coordinates only. The set square is allowed when
  // its source guide is horizontal/vertical; a slant is always drawn straight.
  const unit=(p,q)=>{const d=Math.hypot(q[0]-p[0],q[1]-p[1]);return d>1e-5?[(q[0]-p[0])/d,(q[1]-p[1])/d]:null};
  function ruler(a,b,progress,object){
    instruments.replaceChildren();const u=unit(a,b);if(!u)return;
    const len=Math.hypot(b[0]-a[0],b[1]-a[1]),angle=Math.atan2(u[1],u[0])*180/Math.PI;
    const loc=node('g',{transform:`translate(${a[0]} ${a[1]}) rotate(${angle})`});
    const addRuler=(g,x,y,l,height=31)=>{g.append(node('rect',{x,y,width:l,height,rx:3,fill:'#b5deec','fill-opacity':.6,stroke:'#66a5be','stroke-width':1}));let p='';for(let i=0;i<l;i+=8)p+=`M${x+i} ${y}v${i%40===0?13:5}`;g.append(node('path',{d:p,fill:'none',stroke:'#477587','stroke-width':.8}))};
    const guide=object[8],kind=object[7],gu=guide&&unit(guide.slice(0,2),guide.slice(2)),normal=[-u[1],u[0]];
    const isParallel=kind==='parallel'&&gu&&Math.abs(u[0]*gu[0]+u[1]*gu[1])>.999;
    const isPerp=kind==='perpendicular'&&gu&&Math.min(Math.abs(gu[0]),Math.abs(gu[1]))<.008&&Math.abs(u[0]*gu[0]+u[1]*gu[1])<.008;
    if(isParallel){
      const off=(guide[0]-a[0])*normal[0]+(guide[1]-a[1])*normal[1], at=(guide[0]-a[0])*u[0]+(guide[1]-a[1])*u[1];const pivot=Math.max(0,Math.min(len-55,at));
      const slides=node('g',{transform:`translate(${pivot} ${off*(1-Math.min(1,progress/.25))})`});
      loc.append(node('rect',{x:pivot-11,y:Math.min(0,off)-12,width:20,height:Math.abs(off)+112,rx:3,fill:'#b5deec','fill-opacity':.65,stroke:'#66a5be','data-ruler':'guide'}));
      // One leg lies along the target; the adjacent leg remains against a stationary guide.
      slides.append(node('path',{d:'M0 0 H110 L0 110 Z',fill:'#b5deec','fill-opacity':.6,stroke:'#66a5be','data-ruler':'parallel'}));loc.append(slides)
    }else if(isPerp){
      // Ryska kolmá k přeponě, vodicí hrana je zdrojová osová přímka.
      const along=(guide[0]-a[0])*u[0]+(guide[1]-a[1])*u[1],d=Math.min(75,Math.max(30,len*.4));loc.append(node('path',{d:`M${along-d} 0H${along+d}L${along} ${d}Z`,fill:'#b5deec','fill-opacity':.6,stroke:'#66a5be','data-ruler':'perpendicular'}));loc.append(node('line',{x1:along,y1:0,x2:along,y2:d,stroke:'#de5555','stroke-dasharray':'4 3'}))
    }else addRuler(loc,-8,0,Math.max(35,len+16));
    const x=len*Math.max(0,Math.min(1,(progress-.25)/.72));loc.append(node('path',{d:`M${x} 0l-3 -7 0 -49 6 0 0 49z`,fill:'#f1d66b',stroke:'#765421','stroke-width':1,'data-pencil':'true'}));
    instruments.append(loc)
  }
  function animateNew(old,f,els){
    instruments.replaceChildren();const run=++generation;
    if(!old||matchMedia('(prefers-reduced-motion: reduce)').matches||mode==='sam')return;
    const prior=new Map(old.objects.map(o=>[o[1],o])), newLines=f.objects.filter(o=>o[0]==='l'&&!isSameGeometry(prior.get(o[1]),o)&&els.get(o[1]));
    if(!newLines.length)return;
    // At most eight sequential strokes per original source frame; if many
    // are revealed simultaneously, preserve the original frame and animate
    // remaining lines together, never make up a different construction.
    const strokes=newLines.slice(0,8), duration=Math.min(500,Math.max(200,1450/strokes.length));
    for(const o of strokes)els.get(o[1]).setAttribute('visibility','hidden');
    const newPoints=f.objects.filter(o=>o[0]==='p'&&!prior.has(o[1])).map(o=>els.get(o[1])).filter(Boolean);for(const n of newPoints)n.setAttribute('visibility','hidden');
    const start=performance.now();
    function draw(now){
      if(run!==generation||!panel.isConnected)return;
      const elapsed=Math.max(0,now-start),i=Math.min(strokes.length-1,Math.floor(elapsed/duration)),progress=Math.min(1,(elapsed-i*duration)/duration);
      for(let j=0;j<=i;j++){
        const o=strokes[j],e=els.get(o[1]),[x1,y1,x2,y2]=o[5],ratio=j<i?1:Math.max(0,Math.min(1,(progress-.25)/.72));e.removeAttribute('visibility');e.setAttribute('x2',x1+(x2-x1)*ratio);e.setAttribute('y2',y1+(y2-y1)*ratio);
      }
      ruler(strokes[i][5].slice(0,2),strokes[i][5].slice(2),progress,strokes[i]);
      if(elapsed<duration*strokes.length)requestAnimationFrame(draw);else{instruments.replaceChildren();for(const n of newPoints)n.removeAttribute('visibility')}
    }
    requestAnimationFrame(draw)
  }
  function drawAnnotations(){ink.replaceChildren();for(const a of annotation){if(a[0]==='line')ink.append(node('line',{x1:a[1][0],y1:a[1][1],x2:a[2][0],y2:a[2][1],stroke:'#2563eb','stroke-width':2,'stroke-linecap':'round'}));else{ink.append(node('path',{d:`M${a[1][0]-4} ${a[1][1]-4}l8 8m0 -8 -8 8`,stroke:'#2563eb',fill:'none','stroke-width':2}));ink.append(label(a[2],a[1][0]+8,a[1][1]-8,'#2563eb'))}}if(pending)ink.append(node('circle',{cx:pending[0],cy:pending[1],r:5,stroke:'#2563eb',fill:'none','stroke-width':2}))}
  function render(i,animate=true){
    const old=lastFrame, f=task.frames[i];if(!f)return;
    generation++;index=i;lastFrame=f;drawing.replaceChildren();instruments.replaceChildren();
    setView(f);
    const els=new Map();
    for(const o of f.objects){const el=addShape(o,drawing);if(el)els.set(o[1],el);}
    for(const n of f.text)addDiagramFormula(n);
    drawAnnotations();
    $('.stereo-counter').textContent=(i+1)+' / '+task.frames.length;
    $('[data-a=prev]').disabled=i===0||mode==='sam';$('[data-a=next]').disabled=i===task.frames.length-1||mode==='sam';
    $('.stereo-current-title').textContent=i===0?(task.frames.length===1?'Předloha':'Zadání'):(f.name.includes('vypočet')||f.name.includes('výpočet')?'Výpočet':i===task.frames.length-1?'Výsledek':f.name.replace(/^krok\s*/i,'Krok '));
    formatArchiveSymbol($('.stereo-current-protocol'),i===0?'':sourceProtocol(f));
    // The source has whole sentences as teaching notes; keep them separate
    // from the symbolic step protocol. Do not duplicate the given statement.
    appendNotes($('.stereo-current-notes'),i===0?f.text.filter(t=>!t[1]&&t[0].length<=12):f.text);
    $('[data-a=ggb]').href=fileURL(f.file);
    $('[data-a=png]').hidden=!f.image;if(f.image)$('[data-a=png]').href=fileURL(f.image);
    for(const b of panel.querySelectorAll('[data-step]')){b.classList.toggle('selected',+b.dataset.step===i);b.setAttribute('aria-current',+b.dataset.step===i?'step':'false')}
    if(animate&&old&&i>0)animateNew(old,f,els);
    if(index>=task.frames.length-1)stop();
  }
  function stop(){if(playing){clearInterval(playing);playing=null}$('[data-a=play]').textContent='Přehrát postup'}
  function navigate(delta){const list=catalog.tasks.filter(t=>t.cat===task.cat).sort((a,b)=>a.number-b.number);const next=list[list.findIndex(t=>t.id===task.id)+delta];if(next){if(mode==='sam'&&annotation.length&&!confirm('Výkres obsahuje vlastní doplnění. Opravdu přejít na další úlohu?'))return;location.href=url(next,mode)}}
  action('catalog',()=>{stop();openExercises()});action('prevTask',()=>navigate(-1));action('nextTask',()=>navigate(1));
  action('prev',()=>{stop();render(Math.max(0,index-1),false)});action('next',()=>{stop();render(Math.min(task.frames.length-1,index+1))});
  action('play',()=>{if(playing){stop();return}if(index>=task.frames.length-1)render(0,false);$('[data-a=play]').textContent='Zastavit';playing=setInterval(()=>{if(index>=task.frames.length-1){stop();return}render(index+1)},1850)});
  action('copy',async()=>{try{await navigator.clipboard.writeText(url(task,mode));$('[data-a=copy]').textContent='Odkaz zkopírován';setTimeout(()=>$('[data-a=copy]').textContent='Sdílet odkaz',1500)}catch(_){prompt('Odkaz na tuto úlohu:',url(task,mode))}});
  action('reset',()=>{zoom=1;pan=[0,0];setView(lastFrame)});
  action('export',()=>{const clone=S.cloneNode(true);clone.querySelector('[data-instruments]').replaceChildren();clone.setAttribute('xmlns',NS);const a=document.createElement('a');a.download=task.id+'-krok-'+index+'.svg';a.href=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)],{type:'image/svg+xml'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)});
  action('showSolution',()=>window.open(url(task,'reseni'),'_blank','noopener'));
  action('undo',()=>{pending=null;annotation.pop();drawAnnotations()});action('clear',()=>{annotation=[];pending=null;drawAnnotations()});
  const list=$('.stereo-step-list');for(const [i,f] of task.frames.entries()){
    if(mode==='sam'&&i>0)break;
    const b=document.createElement('button');b.type='button';b.dataset.step=i;let labelText=i===0?(task.frames.length===1?'Předloha':'Zadání'):i+'. '+(f.protocol?suffix(f.protocol).split('; ').slice(0,5).join('; ')+(suffix(f.protocol).split('; ').length>5?'…':''):f.name.replace(/^krok\s*/i,'Krok '));formatArchiveSymbol(b,labelText);b.addEventListener('click',()=>{stop();render(i,i>index)});list.append(b)
  }
  $('[data-a=prevTask]').disabled=task.number===1;$('[data-a=nextTask]').disabled=task.number===catalog.tasks.filter(t=>t.cat===task.cat).length;
  $('[data-a=play]').hidden=mode==='sam'||task.frames.length<2;$('[data-a=showSolution]').hidden=mode!=='sam';$('.stereo-practice-tools').hidden=mode!=='sam';
  for(const b of panel.querySelectorAll('.stereo-practice-tools [data-tool]'))b.addEventListener('click',()=>{tool=b.dataset.tool;pending=null;for(const x of panel.querySelectorAll('.stereo-practice-tools [data-tool]'))x.setAttribute('aria-pressed',String(x===b));drawAnnotations()});
  function position(e){const matrix=S.getScreenCTM();if(!matrix)return [0,0];const pt=S.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const p=pt.matrixTransform(matrix.inverse());return [p.x,p.y]}
  S.addEventListener('click',e=>{if(mode!=='sam'||move?.moved)return;const q=position(e);if(tool==='point'){annotation.push(['point',q,'P_'+(annotation.length+1)]);drawAnnotations()}else if(pending){annotation.push(['line',pending,q]);pending=null;drawAnnotations()}else{pending=q;drawAnnotations()}});
  S.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(1,Math.min(4,zoom*(e.deltaY<0?1.12:1/1.12)));if(zoom===1)pan=[0,0];setView(lastFrame)},{passive:false});
  S.addEventListener('pointerdown',e=>{if(mode==='sam'&&e.button===0&&!e.shiftKey)return;move={x:e.clientX,y:e.clientY,pan:pan.slice(),moved:false};S.setPointerCapture?.(e.pointerId)});
  S.addEventListener('pointermove',e=>{if(!move)return;const dx=e.clientX-move.x,dy=e.clientY-move.y;if(Math.hypot(dx,dy)>5)move.moved=true;if(zoom>1){const box=viewBounds(lastFrame);const scale=Math.min(S.clientWidth/box[2],S.clientHeight/box[3])*zoom;pan=[move.pan[0]-dx/scale,move.pan[1]-dy/scale];setView(lastFrame)}});
  S.addEventListener('pointerup',()=>{setTimeout(()=>move=null,0)});S.addEventListener('pointercancel',()=>move=null);
  S.addEventListener('keydown',e=>{if(mode==='sam')return;if(e.key==='ArrowRight'){e.preventDefault();stop();render(Math.min(task.frames.length-1,index+1))}else if(e.key==='ArrowLeft'){e.preventDefault();stop();render(Math.max(0,index-1),false)}});
  render(0,false);return panel
};
