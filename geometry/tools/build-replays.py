"""Convert 3A8's construction steps to geometry primitives, never embed source graphics."""
import json,re,sys,math,statistics,xml.etree.ElementTree as ET
from pathlib import Path
src,dest=sys.argv[1:3]
data=json.loads(Path(src).read_text());dest=Path(dest);dest.mkdir(exist_ok=True,parents=True)
num=r'[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?'
labelrx=r'[A-Za-z][A-Za-z0-9₀-₉₍₎′]*'
labels_for=lambda r,k: 'ABC' if k=='tri' else {'quad-mnop':'MNOP','quad-rightv':'TUVX','rtrap-efehfh':'EFGH'}.get(r['id'],'ABCD')
def arr(*x):return [round(float(z),5) for z in x]
def normlabel(l):return l.replace('₍','').replace('₎','')
def names(root):
 result={}
 for a,b in zip(root,list(root)[1:]):
  if a.tag=='circle' and float(a.get('r','0'))<=10 and b.tag=='text' and re.fullmatch(labelrx,(b.text or '')):
   result[(float(a.attrib['cx']),float(a.attrib['cy']))]=normlabel(b.text)
 return result
def canon(h,r,kind):
 order=labels_for(r,kind); final={name:p for p,name in names(h).items()}
 world={name:(r['world'][k]['x'],r['world'][k]['y']) for name,k in zip(order,'ABCD')}
 factors=[]
 for i,a in enumerate(order):
  for b in order[i+1:]:
   if a in final and b in final:
    d=math.dist(world[a],world[b]);D=math.dist(final[a],final[b])
    if d>1e-8 and D>1e-8:factors.append(D/d)
 px=statistics.median(factors) if factors else 60
 assert 0<px<1000
 return lambda x,y:arr((x-400)/px,(y-300)/px)
def frame(svg,xy):
 root=ET.fromstring(svg);named=names(root);points=[];edges=[];circles=[];arcs=[]
 def cc(a,b):return float(a),float(b)
 def role(n):
  c=n.get('stroke','#172033')
  return 'helper' if c in ('#e99800','#f59e0b','#d97706') or n.get('stroke-dasharray') else 'result' if c in ('#137a43','#15803d') else 'given'
 def addarc(p,r,start,sweep,mode='helper',right=False):
  P=xy(*p);R=math.dist(P,xy(p[0]+r,p[1]))
  if R>1e-7 and abs(sweep)>1e-6:arcs.append([*P,round(R,5),round(start,7),round(sweep,7),mode,right])
 for el in root:
  if el.tag=='line':
   a=cc(el.attrib['x1'],el.attrib['y1']);b=cc(el.attrib['x2'],el.attrib['y2'])
   if math.dist(a,b)>1e-5:edges.append([*xy(*a),*xy(*b),role(el)])
  elif el.tag=='circle':
   x,y=cc(el.attrib['cx'],el.attrib['cy']);r=float(el.attrib['r'])
   if r<=10 and (x,y) in named:points.append([*xy(x,y),named[(x,y)]])
   elif el.get('fill','none')=='none' and r>.01:circles.append([*xy(x,y),round(math.dist(xy(x,y),xy(x+r,y)),5),role(el)])
  elif el.tag=='path':
   v=list(map(float,re.findall(num,el.get('d',''))))
   if len(v)!=9 or not re.fullmatch(r'\s*M[^A-Za-z]*A[^A-Za-z]*\s*',el.get('d','')):continue
   x,y,r,ry,rot,large,sweep,X,Y=v
   if r<=0 or abs(r-ry)>1e-5 or rot!=0:continue
   dx,dy=(X-x)/2,(Y-y)/2;dl=math.hypot(dx,dy)
   if dl<1e-8:continue
   dif=max(0,r*r-dl*dl)**.5/dl*(1 if large!=sweep else -1)
   cx,cy=(x+X)/2+dy*dif,(y+Y)/2-dx*dif
   start=math.atan2(y-cy,x-cx);end=math.atan2(Y-cy,X-cx)
   delta=(end-start)%(2*math.pi) if sweep else -((start-end)%(2*math.pi))
   addarc((cx,cy),r,start,delta,role(el),abs(abs(delta)-math.pi/2)<.005)
  elif el.tag=='polyline':
   a=list(map(float,re.findall(num,el.get('points',''))))
   if len(a)==6:
    P=(a[0],a[1]);Q=(a[4],a[5]);V=(a[0]+a[4]-a[2],a[1]+a[5]-a[3])
    start=math.atan2(P[1]-V[1],P[0]-V[0]); end=math.atan2(Q[1]-V[1],Q[0]-V[0]); delta=(end-start+math.pi)%(2*math.pi)-math.pi
    if abs(abs(delta)-math.pi/2)<.02:addarc(V,math.dist(P,V),start,delta,role(el),True)
 return dict(points=points,edges=edges,circles=circles,arcs=arcs)
def write(path,o):path.write_text(json.dumps(o,ensure_ascii=False,separators=(',',':'))+'\n')
over=json.loads(Path(__file__).with_name('exercise-replay-overrides.json').read_text())
def override(f):
 P={k:(x,y) for k,x,y,l in f['points']}
 out={'points':[[*P[k],l] for k,_,_,l in f['points'] if l],
      'edges':[[*P[a],*P[b],'helper' if helper else 'given' if known else 'result'] for a,b,known,helper in f['edges']],
      'circles':[[*P[a],math.dist(P[a],P[b]),'helper'] for a,b in f['circles']],'arcs':[]}
 for a,b,c in f['angles']:
  A,B,C=P[a],P[b],P[c]
  u=math.atan2(A[1]-B[1],A[0]-B[0]);v=math.atan2(C[1]-B[1],C[0]-B[0])
  sweep=(v-u+math.pi)%(2*math.pi)-math.pi
  out['arcs'].append([*B,min(.48,math.dist(A,B)/4,math.dist(B,C)/4),u,sweep,'helper',abs(abs(sweep)-math.pi/2)<.01])
 return out
def exact_common(r):
 # These atlas drafts reused a generic sketch whose visual stages did not
 # match their written instructions. Rebuild them from solved coordinates.
 if r['id'] not in ('rec-ae','par-abe','quad-4se'):return None
 q={k:arr(r['world'][k]['x'],-r['world'][k]['y']) for k in 'ABCD'}
 A,B,C,D=(q[k] for k in 'ABCD')
 def make(visible,segments,circs=(),lines=(),arcs=()):
  return {'points':[[*q[k],k] for k in visible],
   'edges':[[*q[a],*q[b],t] for a,b,t in segments]+[[*x,*y,'helper'] for x,y in lines],
   'circles':[[*q[a],round(math.dist(q[a],q[b]),5),'helper'] for a,b in circs],
   'arcs':list(arcs)}
 def extended(a,b):
  d=math.dist(a,b);u=[(y-x)/d for x,y in zip(a,b)]
  return (arr(*(x-1.6*v for x,v in zip(a,u))),arr(*(x+1.6*v for x,v in zip(b,u))))
 whole=[(a,b,'result') for a,b in ('AB','BC','CD','DA')]
 if r['id']=='rec-ae':
  assert abs(math.dist(A,B)-2.6)<.0001 and abs(math.dist(A,C)-7.8)<.0001
  base=[('A','B','given')];vertical=[extended(B,C)]
  angle=math.atan2(A[1]-B[1],A[0]-B[0])
  arc=([*B,.40,angle,math.pi/2,'helper',True],)
  return [make('AB',base),make('AB',base,lines=vertical,arcs=arc),
          make('AB',base,[('A','C')],vertical,arc),make('ABC',base,[('A','C')],vertical,arc),
          make('ABCD',whole,[('A','C')],vertical+[extended(A,D),extended(D,C)],arc)]
 ac=[('A','C','given')]
 if r['id']=='par-abe':
  assert abs(math.dist(A,B)-6)<.0001 and abs(math.dist(B,C)-2.5)<.0001
  arcs=[('A','B'),('C','B')]
  return [make('AC',ac),make('AC',ac,arcs[:1]),make('AC',ac,arcs),
          make('ABC',ac,arcs),make('ABCD',whole+ac,arcs,[extended(A,D),extended(C,D)])]
 arcs=[('A','B'),('C','B'),('A','D'),('C','D')]
 assert abs(math.dist(A,C)-7)<.0001 and abs(math.dist(A,D)-5.5)<.0001
 return [make('AC',ac),make('ABC',ac+[('A','B','result'),('B','C','result')],arcs[:2]),
         make('ABCD',ac+[('A','B','result'),('B','C','result')],arcs),
         make('ABCD',whole+ac,arcs)]
for kind,rows in data.items():
 out={}
 for r in rows:
  ident=re.sub(r'^R-','circum-',r['id']).lower()
  cw=canon(ET.fromstring(r['frames'][-1]),r,kind)
  frames=exact_common(r) or [frame(f,cw) for f in r['frames']]
  assert len(frames)==len(r['steps']) and all(any(x.values()) for x in frames),(kind,ident)
  assert len({json.dumps(x,sort_keys=True) for x in frames})>=3,ident
  key=kind+'-'+ident
  out[key]=frames if key not in over else {'frames':[override(step['frame']) for step in over[key]],'steps':[[step['title'],step['body']] for step in over[key]],'notation':[step['notation'] for step in over[key]]}
 write(dest/(kind+'.json'),{'version':1,'replays':out})
