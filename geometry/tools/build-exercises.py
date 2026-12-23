"""Turn 3A8 assignments and numeric geometry into Czech wording and native sketch primitives."""
import json,re,sys,math,itertools
from pathlib import Path
raw,dest,revision,tri_revision=sys.argv[1:];dest=Path(dest);dest.mkdir(exist_ok=True,parents=True)
data=json.loads(Path(raw).read_text())
assert len(data['tri'])==31 and len(data['quad'])==40
def format_text(x):
 x=re.sub(r'(?<=středem )O\b','S',str(x))
 return re.sub(r'→(?=[A-Z]{2}\b)','↦',re.sub(r'(\d),\s+(?=\d+(?:\s*(?:cm|mm|dm)\b|\s*°))',r'\1,',str(x)))
def stem(s):
 return re.sub(r'^(Sestroj|Urči|Najdi)\b',lambda m:{'Sestroj':'Sestrojte','Urči':'Určete','Najdi':'Najděte'}[m[0]],format_text(s))
def compact(items):
 return ', '.join(items[:-1])+' a '+items[-1] if len(items)>1 else items[0] if items else ''
def cap(s):return s[0].upper()+s[1:]+'.'
def d(p,q):return math.dist(p,q)
def mid(p,q):return [(x+y)/2 for x,y in zip(p,q)]
def foot(p,a,b):
 v=[y-x for x,y in zip(a,b)];t=sum((x-y)*z for x,y,z in zip(p,a,v))/sum(z*z for z in v)
 return [x+t*y for x,y in zip(a,v)]
def cross(p,q):return p[0]*q[1]-p[1]*q[0]
def sub(p,q):return [x-y for x,y in zip(p,q)]
def add(p,q):return [x+y for x,y in zip(p,q)]
def times(p,k):return [x*k for x in p]
def inter(a,b,c,e):
 u=sub(b,a);v=sub(e,c);den=cross(u,v)
 return add(a,times(u,cross(sub(c,a),v)/den)) if abs(den)>1e-8 else mid(a,b)
def circum(a,b,c):
 ab=sub(b,a);ac=sub(c,a);midab=mid(a,b);midac=mid(a,c)
 return inter(midab,add(midab,[-ab[1],ab[0]]),midac,add(midac,[-ac[1],ac[0]]))
def incenter(a,b,c):
 lens=[d(b,c),d(a,c),d(a,b)]
 return [sum(k*p[i] for k,p in zip(lens,(a,b,c)))/sum(lens) for i in (0,1)]
def parse(r,kind):
 given=r['given'].replace('<sub>','_').replace('</sub>','').replace('ₐ','_a').replace('ᵦ','_b').replace('ᶜ','_c')
 tri=kind=='tri'
 order='ABC' if tri else {'quad-mnop':'MNOP','quad-rightv':'TUVX','rtrap-efehfh':'EFGH'}.get(r['id'],'ABCD')
 a,b,c,*q=order;dd=q[0] if q else None
 lengthmap={'a':b+c,'b':a+c,'c':a+b} if tri else {'a':a+b,'b':b+c,'c':c+dd,'d':dd+a,'e':a+c,'f':b+dd}
 right=not tri and ('pravý úhel při' in given)
 groups={'length':[],'other':[]}; specs=[]
 for v in re.split(r',\s+|;\s*',given):
  if v.endswith('∥ GH'):groups['other'].append('základny EF a GH jsou rovnoběžné');continue
  if v.startswith('pravý úhel při '):
   vertex=v.split()[-1];i=order.index(vertex);refs=order[i-1]+vertex+order[(i+1)%len(order)]
   groups['other'].append('u vrcholu '+vertex+' je pravý úhel');specs.append(('angle',refs,90));continue
  begin, *_, end = map(str.strip,v.split('='))
  assert re.fullmatch(r'\d+(?:,\d+)?(?: cm|°)',end), (r['id'],v)
  n=float(re.match(r'[\d,]+',end)[0].replace(',','.'))
  if begin in lengthmap or re.fullmatch(r'\|[A-Z]{2}\|',begin):
   refs=lengthmap.get(begin,begin.strip('|')); typ='úhlopříčka' if not tri and set(refs) in ({a,c},{b,dd}) else 'základna' if not tri and 'lichoběžník' in r['cat'].lower() and set(refs) in ({a,b},{c,dd}) else 'strana'
   shown=f'<i>{begin}</i>' if begin in 'abcd' and len(begin)==1 else refs;groups['length'].append(f'{typ} {shown} měří {end}');specs.append(('length',refs,n))
  elif begin in ('R','r'):
   groups['other'].append(f"poloměr kružnice {'opsané' if begin=='R' else 'vepsané'} je {end}");specs.append(('circle',begin,n))
  elif begin in ('v','v_a'):
   if tri:groups['other'].append(f'výška na stranu <i>a</i> je {end}');specs.append(('alt','ABC',n))
   else:groups['other'].append(f'výška {"na stranu <i>a</i>" if begin=="v_a" or "Kosočtverec"==r["cat"] else "mezi základnami"} je {end}');specs.append(('alt',dd+a+b,n))
  elif re.fullmatch('t_[abc]',begin):
   i='abc'.index(begin[-1]);groups['other'].append(f'těžnice z vrcholu {order[i]} měří {end}');specs.append(('median',order[i]+order[(i+1)%3]+order[(i+2)%3],n))
  elif begin=='ω':
   groups['other'].append(f'úhlopříčky svírají úhel {end}');specs.append(('diagAngle',order,n))
  elif begin in 'αβγδ' or re.fullmatch(r'∠[A-Z]{3}',begin):
   if begin.startswith('∠'):refs=begin[1:]
   else:
    i='αβγδ'.index(begin);refs=('BAC','ABC','BCA')[i] if tri else order[i-1]+order[i]+order[(i+1)%len(order)]
   groups['other'].append(f'úhel {refs} má velikost {end}');specs.append(('angle',refs,n))
  else:raise ValueError((r['id'],begin,end))
 lengths=groups['length']; other=groups['other']
 def length_sentence(ls):
  parsed=[re.fullmatch(r'(strana|základna|úhlopříčka) ([A-Z]{2}|<i>[a-d]</i>) měří (.+)',q) for q in ls]
  if all(parsed) and len(ls)>1 and len({m[1] for m in parsed})==1:
   if len(ls)==2:return cap(f'{ls[0]} a {parsed[1][2]} {parsed[1][3]}')
   plural={'strana':'strany','základna':'základny','úhlopříčka':'úhlopříčky'}[parsed[0][1]]
   return cap(f'{plural} {compact([m[2] for m in parsed])} měří postupně {compact([m[3] for m in parsed])}')
  return cap(compact(ls))
 if lengths and other:
  parts=[length_sentence(lengths),cap(compact(other))]
 elif lengths:
  parts=[length_sentence(lengths)]
 else:
  parts=[cap(compact(other))]
 question=stem(r['find'])
 question=re.sub(r' s \|AC\| = e\.$','.',question)
 question=re.sub(r', AB ∥ CD\.$',' se základnami AB a CD.',question)
 return order, specs, ' '.join(parts+[question])
def sketch(world,order,specs):
 pts={name:[float(world[k][x]) for x in 'xy'] for name,k in zip(order,'ABCD')}
 labelset=list(order)
 side_names={tuple(sorted((order[i-1],order[i]))):chr(97+((i+1)%3 if len(order)==3 else (i-1)%len(order))) for i in range(len(order))}
 lengths={}
 special_names={}
 labels={k:k for k in order}
 seg={}; arcs=[];circ=[]
 def line(a,b,known=False,helper=False):
  key=tuple(sorted((a,b)))
  if key not in seg or known:seg[key]=[a,b,known,helper]
 def helper(q, label=None):
  i='h'+str(len(pts))
  pts[i]=q
  if label:labels[i]=label
  return i
 for i in range(len(order)):line(order[i-1],order[i])
 for typ,refs,n in specs:
  if typ=='length':
   line(*refs,True);lengths[tuple(sorted(refs))]=n
  elif typ in ('alt','median'):
   a,b,c=refs;q=mid(pts[b],pts[c]) if typ=='median' else foot(pts[a],pts[b],pts[c]);h=helper(q,a+'_0' if typ=='alt' else 'S_{'+''.join(sorted((b,c)))+'}')
   key=tuple(sorted((a,h)));lengths[key]=n
   side=side_names[tuple(sorted((b,c)))]
   special_names[key]=('t_' if typ=='median' else 'v_')+side
   line(a,h,True,True)
   if typ=='alt':
    tip=min((z for z in (b,c) if d(pts[z],q)>1e-6),key=lambda z:d(pts[z],q),default=b)
    arcs.append([tip,h,a,None]);norm=sum((y-x)*(u-x) for x,y,u in zip(pts[b],pts[c],q))/max(d(pts[b],pts[c])**2,1e-10)
    if norm<0 or norm>1:line(h,b if norm<0 else c,False,True)
  elif typ=='angle':arcs.append([*refs,n])
  elif typ=='diagAngle':
   a,b,c,e=refs;line(a,c,False,True);line(b,e,False,True);h=helper(inter(pts[a],pts[c],pts[b],pts[e]))
   candidates=[(x,z) for x,z in itertools.product((a,c),(b,e))]
   def adiff(pair):
    P=pts[h];u=sub(pts[pair[0]],P);v=sub(pts[pair[1]],P)
    return abs(abs(math.degrees(math.atan2(cross(u,v),sum(x*y for x,y in zip(u,v)))))-n)
   x,z=min(candidates,key=adiff);arcs.append([x,h,z,n])
  elif typ=='circle':
   a,b,c=order[:3];p=circum(*(pts[x] for x in (a,b,c))) if refs=='R' else incenter(*(pts[x] for x in (a,b,c)))
   q=pts[a] if refs=='R' else foot(p,pts[a],pts[b]);u=helper(p,'S' if refs=='R' else 'S_{V}');v=helper(q);circ.append([u,v]);line(u,v,True,True)
 bounds=list(pts.values())
 for a,b in circ:
  p,q=pts[a],pts[b];R=d(p,q);bounds.extend([[p[0]-R,p[1]-R],[p[0]+R,p[1]+R]])
 cx=[(min(q[i] for q in bounds)+max(q[i] for q in bounds))/2 for i in (0,1)]
 scale=max(max(q[i] for q in bounds)-min(q[i] for q in bounds) for i in (0,1))
 assert math.isfinite(scale) and scale>0.01
 return {'points':[[k,round((p[0]-cx[0])/scale,5),round(-(p[1]-cx[1])/scale,5),labels.get(k,'')] for k,p in pts.items()],'edges':[[*row,special_names.get(key,side_names.get(key,'')),lengths.get(key)] for key,row in seg.items()],'angles':arcs,'circles':circ}
def write(path,o):path.write_text(json.dumps(o,ensure_ascii=False,separators=(',',':'))+'\n')
for kind,rows in data.items():
 out=[]
 for r in rows:
  ident=re.sub(r'^R-','circum-',r['id']).lower();assert re.fullmatch('[a-z0-9][a-z0-9-]+',ident)
  order,specs,prose=parse(r,kind)
  assert len(re.findall(r'[.!?](?= |$)',prose)) in (2,3),(r['id'],prose)
  out.append({'id':kind+'-'+ident,'title':r['title'],'cat':r['cat'],'prompt':prose,'sketch':sketch(r['world'],order,specs),'steps':[[format_text(a),format_text(b)] for a,b in r['steps']],'notation':list(map(format_text,r['construction'])),'discussion':format_text(r['existence'])})
 assert len({r['id'] for r in out})==len(out)
 write(dest/(kind+'.json'),{'version':2,'source':{'repository':'Berniocal/3A8','revision':revision,'pinnedTriangleAtlas':tri_revision if kind=='tri' else None},'exercises':out})
