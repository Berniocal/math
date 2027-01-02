"""Generate faithful 2-D construction frames from the revision-pinned GeoGebra archive."""
import json, math, zipfile, io, pathlib, xml.etree.ElementTree as ET, sys, re, collections
root=pathlib.Path(__file__).resolve().parents[1]
z=zipfile.ZipFile(sys.argv[1] if len(sys.argv)>1 else root/'source.zip')
base=z.namelist()[0].split('/')[0]+'/'
src=json.loads(z.read(base+'stereometrie/data.js').decode().split(' = ',1)[1].rstrip(';\n'))['examples']
titles=['Krychle – levý nadhled','Krychle – větší','Trojboký hranol – levý nadhled','Trojboký hranol','Trojúhelníková podstava','Čtyřboký jehlan','Šestiboký hranol','Odchylka rovin ABC′ a BCA′','Odchylka přímky XY a roviny ABC','Odchylka přímky CE a roviny BDM','Odchylka BG a BCE v kvádru','Odchylka BV a CP v jehlanu','Odchylka SV a BP v jehlanu','Odchylka AC a BS v kvádru','Odchylka BA′ a BC′ v hranolu','Odchylka A′B′ a BC v hranolu','Odchylka AB′ a BC v hranolu','Odchylka A′C a BC′ v hranolu','Konstrukce pravidelného pětiúhelníku','Vzdálenost bodu od přímky – princip','Vzdálenost G od HM','Vzdálenost G od DN','Vzdálenost R od DP','Vzdálenost S, V, P, N, M od BC','Vzdálenost bodu od roviny – princip','Vzdálenost D od ABC v čtyřstěnu','Vzdálenost M od ABG','Vzdálenost C od ANP','Vzdálenost E od HKL','Vzdálenost MN od DEG','Vzdálenost rovnoběžky s AD od BCV','Vzdálenost EH od MNF a poměr vzdáleností','Vzdálenost EM od NCF','Vzdálenost AD a E′F′ v šestibokém hranolu','Vzdálenost AS a BC′ v šestibokém hranolu','Vzdálenost AB a CD v čtyřstěnu','Vzdálenost AB a A′C v hranolu','Vzdálenost mimoběžek AH a BE','Vzdálenost rovin ABM a GHX','Vzdálenost rovin KLM a XYZ','Vzdálenost AQR a rovnoběžné roviny β','Vzdálenost rovin AHW a BGQ','Řez jehlanu rovinou XYZ mimo hrany','Řez trojbokého hranolu MNP','Řez čtyřbokého hranolu MNP','Řez čtyřstěnu MNP','Řez jehlanu rovinou určenou p a M','Průnik přímky p s kvádrem','Průnik MN s jehlanem v krychli','Průnik PQ s jehlanem v krychli','Řez krychle – obvod a obsah','Řez jehlanu rovnoběžný s VB – obvod a obsah','Průsečík přímky PQ s rovinou KLM']
assert len(titles)==len(src)==53
def num(x):return round(float(x),2)
def ptadd(a,b):return (a[0]+b[0],a[1]+b[1])
def sub(a,b):return (a[0]-b[0],a[1]-b[1])
def mul(a,x):return (a[0]*x,a[1]*x)
def cross(a,b):return a[0]*b[1]-a[1]*b[0]
def circ(a,b,c):
 ab=sub(b,a);ac=sub(c,a);d=2*cross(ab,ac)
 if abs(d)<1e-10:return
 m,n=sum(v*v for v in ab),sum(v*v for v in ac)
 return ptadd(a,((m*ac[1]-n*ab[1])/d,(ab[0]*n-ac[0]*m)/d))
def arc(p,a,b,ccw=True,r=None):
 r=r or math.dist(p,a);u=math.atan2(a[1]-p[1],a[0]-p[0]);v=math.atan2(b[1]-p[1],b[0]-p[0]);d=(v-u)%(2*math.pi) if ccw else -((u-v)%(2*math.pi))
 if abs(d)<1e-10:return []
 return [(p[0]+r*math.cos(u+d*k/32),p[1]+r*math.sin(u+d*k/32)) for k in range(33)]
def read_frame(g):
 zz=zipfile.ZipFile(io.BytesIO(z.read(base+'stereometrie/files/'+g['safe'])))
 r=ET.fromstring(zz.read('geogebra.xml')); c=r.find('construction');v=r.find('euclidianView');cs=v.find('coordSystem');size=v.find('size')
 X,Y,S,T=(float(cs.get(k)) for k in ('xZero','yZero','scale','yscale'));w,h=(int(size.get(k)) for k in ('width','height'))
 E={e.get('label'):e for e in c.findall('element')}
 C={v:(x.get('name'),list(x.find('input').attrib.values())) for x in c.findall('command') for v in x.find('output').attrib.values()}
 text={x.get('label'):x.get('exp','') for x in c.findall('expression')}
 def show(e):return e.find('show') is not None and e.find('show').get('object')=='true'
 def p(n):
  e=E.get(n)
  if e is None or e.get('type')!='point':return
  t=e.find('coords')
  if t is None or abs(float(t.get('z','0')))<1e-12:return
  q=tuple(float(t.get(k))/float(t.get('z')) for k in 'xy')
  return q if all(math.isfinite(x) for x in q) else None
 def screen(q):return [num(X+S*q[0]),num(Y-T*q[1])]
 def eq(n):
  t=E[n].find('coords');return tuple(float(t.get(k)) for k in 'xyz')
 def clip(a,b,low=-math.inf,hi=math.inf):
  dx=b[0]-a[0];dy=b[1]-a[1]
  for x,d,bound in [(a[0],dx,w),(a[1],dy,h)]:
   if abs(d)<1e-10:
    if x<0 or x>bound:return
   else:
    t,u=sorted(((-x)/d,(bound-x)/d));low=max(low,t);hi=min(hi,u)
  if hi-low<1e-9:return
  return [num(a[0]+low*dx),num(a[1]+low*dy),num(a[0]+hi*dx),num(a[1]+hi*dy)]
 def line(n):
  e=E[n];typ=e.get('type');cmd,args=C.get(n,(None,[]))
  if typ in ('segment','ray'):
   a,b=map(p,args[:2])
   if a is None or b is None:return
   aa,bb=screen(a),screen(b)
   return [*aa,*bb] if typ=='segment' else clip(aa,bb,0)
  a,b,d=eq(n);den=a*a+b*b
  if den<1e-15:return
  q=(-a*d/den,-b*d/den);return clip(screen(q),screen(ptadd(q,(-b,a))))
 objects=[];notes=[];symbols={};skip=[]
 for n,e in E.items():
  if not show(e):continue
  t=e.get('type');col=e.find('objColor');color='#'+''.join(f'{int(col.get(k,0)):02x}' for k in 'rgb') if col is not None else '#000000';ls=e.find('lineStyle');th=int(ls.get('thickness','2')) if ls is not None else 2;dash=int(ls.get('type','0')) if ls is not None else 0
  named=e.find('show').get('label')=='true';cmd,args=C.get(n,(None,[]))
  if t in ('segment','ray','line'):
   l=line(n)
   if l is None:skip.append([n,t]);continue
   rel='parallel' if t=='line' and cmd=='Line' and len(args)==2 and args[1] in E and E[args[1]].get('type') in ('line','segment','ray') else 'perpendicular' if cmd=='OrthogonalLine' else 'straight'
   guide=line(args[1]) if rel!='straight' and show(E[args[1]]) else None
   if guide is None:rel='straight'
   objects.append(['l',n,color,th,dash,l,named or t in ('line','ray'),rel,guide,t])
   def refline(k):
    ck,ak=C.get(k,(None,[]))
    return '↔'+''.join(ak) if ck=='Segment' and len(ak)==2 else k
   if t=='segment':symbols[n]=''.join(args)
   elif t=='ray':symbols[n]=n+'; '+n+' = →'+''.join(args)
   elif cmd=='OrthogonalLine':symbols[n]=n+'; '+args[0]+' ∈ '+n+'; '+n+' ⟂ '+refline(args[1])
   elif cmd=='Line' and len(args)==2 and args[1] in E and E[args[1]].get('type') in ('line','ray','segment'):symbols[n]=n+'; '+args[0]+' ∈ '+n+'; '+n+' ∥ '+refline(args[1])
   else:symbols[n]=n+'; '+n+' = ↔'+''.join(args)
  elif t=='point':
   q=p(n)
   if q is None:skip.append([n,t]);continue
   off=e.find('labelOffset');dx=int(off.get('x','8')) if off is not None else 8;dy=int(off.get('y','-8')) if off is not None else -8
   sz=int(e.find('pointSize').get('val','3')) if e.find('pointSize') is not None else 3;mode=int(e.find('pointStyle').get('val','3')) if e.find('pointStyle') is not None else 3
   objects.append(['p',n,color,sz,mode,screen(q),named,[dx,dy]])
   if named:symbols[n]=n
  elif t=='text':
   exp=text.get(n,'');a=e.find('startPoint')
   if not exp or a is None:continue
   if exp.startswith('"') and exp.endswith('"'):exp=exp[1:-1]
   at=screen(tuple(float(a.get(k))/float(a.get('z','1')) for k in 'xy'));latex=e.find('isLaTeX') is not None and e.find('isLaTeX').get('val')=='true'
   notes.append([exp,latex,color,at])
   if (not latex and len(exp.strip())<=2 and '\n' not in exp or latex and re.fullmatch(r'\\(?:alpha|beta|gamma|rho|sigma|phi|varphi)|[A-Za-z]',exp.strip())):objects.append(['t',n,color,exp,latex,at])
  elif t=='angle':
   val=float(e.find('value').get('val'));rad=float(e.find('arcSize').get('val','30'))/max(S,T)
   if len(args)==3:
    a,q,b=map(p,args)
    if a is None or q is None or b is None:skip.append([n,t]);continue
   else:
    u,vv=eq(args[0]),eq(args[1]);den=u[0]*vv[1]-vv[0]*u[1]
    if abs(den)<1e-10:skip.append([n,t]);continue
    q=((u[1]*vv[2]-vv[1]*u[2])/den,(u[2]*vv[0]-vv[2]*u[0])/den)
    a0=(u[1],-u[0]);b0=(vv[1],-vv[0])
    def err(a,b):return abs(((math.atan2(b[1],b[0])-math.atan2(a[1],a[0]))%(2*math.pi))-val)
    a,b=min([(mul(a0,i),mul(b0,j)) for i in (-1,1) for j in (-1,1)],key=lambda ab:err(*ab));a=ptadd(q,a);b=ptadd(q,b)
   d=(math.atan2(b[1]-q[1],b[0]-q[0])-math.atan2(a[1]-q[1],a[0]-q[0]))%(2*math.pi);aa=arc(q,a,b,abs(d-val)<=abs(2*math.pi-d-val),rad)
   if not aa:skip.append([n,t]);continue
   dot=screen(ptadd(q,mul(sub(aa[len(aa)//2],q),.6))) if abs(val-math.pi/2)<1e-6 else None
   objects.append(['a',n,color,th,dash,[v for q in aa for v in screen(q)],dot,named]);symbols[n]='∡'+(''.join(args) if len(args)==3 else '('+', '.join(args)+')')
  elif t in ('conic','conicpart'):
   q=list(map(p,args))
   if any(v is None for v in q):skip.append([n,t]);continue
   if t=='conic':
    radius=math.dist(*q);objects.append(['c',n,color,th,dash,[*screen(q[0]),num(radius*S),num(radius*T)]]);symbols[n]=n
   elif cmd=='CircleArc':
    aa=arc(*q);objects.append(['a',n,color,th,dash,[v for p in aa for v in screen(p)],None,False]);symbols[n]=n
   else:
    a,m,b=q;ctr=circ(a,m,b)
    if ctr is None:skip.append([n,t]);continue
    u=math.atan2(a[1]-ctr[1],a[0]-ctr[0]);v=math.atan2(m[1]-ctr[1],m[0]-ctr[0]);s=math.atan2(b[1]-ctr[1],b[0]-ctr[0]);aa=arc(ctr,a,b,(v-u)%(2*math.pi)<=(s-u)%(2*math.pi));objects.append(['a',n,color,th,dash,[v for p in aa for v in screen(p)],None,False]);symbols[n]=n
  else:raise ValueError((n,t,g['safe']))
 return {'view':[w,h],'objects':objects,'text':notes,'file':g['safe'],'name':g['orig'].split('/')[-1][:-4],'skipped':skip},symbols
def getcategory(i):
 return 'projection' if i<=6 or i==18 else 'angles' if 7<=i<=17 else 'distances' if i<=41 else 'sections'
def getlevel(i):
 if i<=6 or i in [19,24,18]:return 'Základní'
 return 'Střední' if i in [8,12,13,14,15,16,20,21,25,26,29,33,35,38,39,45] else 'Pokročilá'
out=[];counts=collections.Counter()
for i,ex in enumerate(src):
 frames=[];prev=set()
 for k,g in enumerate(ex['ggbs']):
  f,s=read_frame(g)
  current={v[1] for v in f['objects']}
  f['protocol']='; '.join(dict.fromkeys(s[n] for n in s if n not in prev)) if k else ''
  prev=current
  target=g['safe'].split('/')[-1][:-4];f['image']=next((im['safe'] for im in ex['images'] if im['safe'].split('/')[-1][:-4]==target),None)
  counts['frames']+=1;counts['objects']+=len(f['objects']);counts['offscreen_or_undefined']+=len(f['skipped']);frames.append(f)
 if i==51:
  # The source final TeX omitted one closing radical brace. Preserve the expression.
  for f in frames:
   for n in f['text']:
    if n[0].startswith(r'o=\frac{\sqrt{2}}{2}a+b+') and r'\sqrt{2a^{2}+b^{2}  \right)' in n[0]:n[0]=n[0].replace(r'\sqrt{2a^{2}+b^{2}  \right)',r'\sqrt{2a^{2}+b^{2}}  \right)')
 if i==30:
  # Source coordinates show AK:KV=1:2, not midpoint; fix contradictory prose.
  frames[0]['text']=[[(n[0].replace('Bod K je středem hrany AV','Bod K leží na hraně AV') if not n[1] else n[0]),*n[1:]] for n in frames[0]['text']]
 if i==38:frames[0]['text']=[['Je dána krychle ABCDEFGH s hranou délky a. M a X jsou středy hran EH a BC. Určete vzdálenost rovin ABM a GHX.',False,'#000000',[25,20]]]
 if i==39:frames[0]['text']=[['Je dána krychle ABCDEFGH s hranou délky a. K, L, M, X, Y, Z jsou po řadě středy hran AB, EF, EH, BC, CD, FG. Určete vzdálenost rovin KLM a XYZ.',False,'#000000',[25,20]]]
 if i==18:
  statement='Sestrojte pravidelný pětiúhelník vepsaný do dané kružnice.'
 elif i<7:statement=titles[i]+'. Výchozí předloha.'
 else:
  statement=' '.join(re.sub(r'\s+',' ',t[0]).strip() for t in frames[0]['text'] if not t[1] and len(t[0])>12)
  statement=re.sub(r',\s*,\s*\.', '.',statement)
  statement=re.sub(r',\s*,', ',',statement)
  statement=re.sub(r'\s+([.,;])',r'\1',statement)
  # Explicit known source formulas in the assignment heading avoid dangling
  # whitespace where GeoGebra had separate graphical text objects.
  statements={
   7:"Vypočtěte odchylku rovin ABC′ a BCA′ pravidelného trojbokého hranolu ABCA′B′C′. Podstavná hrana je a = 5 cm, výška a) v = 4 cm, b) v = 7 cm.",
   8:"Je dána krychle ABCDEFGH. Určete odchylku přímky XY a roviny ABC, X je střed EH, Y ∈ BF, |BY| : |YF| = 1 : 3.",
   10:"Je dán kvádr ABCDEFGH, |AB| = 5 cm, |BC| = 3 cm, |AE| = 6 cm. Vypočtěte odchylku přímky BG a roviny BCE.",
   13:"V kvádru ABCDEFGH, |AB| = 6 cm, |BC| = 3 cm, |AE| = 8 cm, je S střed horní stěny. Vypočtěte odchylku AC a BS.",
   20:"Krychle ABCDEFGH má hranu a = 4 cm. M je střed AB. Určete vzdálenost G od HM početně i konstrukčně.",
   21:"Krychle ABCDEFGH má hranu a = 4 cm. N ∈ AB, |AN| : |NB| = 3 : 1. Určete vzdálenost G od DN početně i konstrukčně.",
   23:"Všechny hrany pravidelného čtyřbokého jehlanu ABCDV mají délku a. S je střed podstavy, M a N středy AV a CV; P ∈ VS, |VP| : |PS| = 2 : 1. Určete vzdálenost bodů S, V, P, N, M od BC.",
   25:"Pravidelný čtyřstěn ABCD má hranu a = 5 cm. Vypočtěte vzdálenost D od roviny ABC.",
   29:"V krychli ABCDEFGH s hranou a = 5 cm je M střed AE a N střed CG. Určete vzdálenost MN od roviny DEG početně i konstrukčně.",
   30:"Pravidelný čtyřboký jehlan ABCDV má podstavnou hranu a, boční stěny jsou rovnostranné trojúhelníky. K ∈ AV, |AK| : |KV| = 1 : 2. Určete vzdálenost přímky p, K ∈ p, p ∥ AD, od roviny BCV.",
   32:"Krychle ABCDEFGH má hranu a = 5 cm. M ∈ GH, N ∈ AB, |HM| : |MG| = 1 : 2, |AN| : |NB| = 2 : 1. Určete vzdálenost EM od roviny NCF.",
   35:"Pravidelný čtyřstěn ABCD má hranu a = 4 cm. Vypočtěte vzdálenost mimoběžek AB a CD.",
   40:"Krychle ABCDEFGH má hranu a = 5 cm. Q, R jsou středy EF a EH. β ∥ (AQR), B ∈ β. Určete vzdálenost rovin početně i konstrukčně.",
   41:"Krychle ABCDEFGH má hranu a = 5 cm. Q je střed EF, W střed CD. Určete vzdálenost rovin AHW a BGQ početně i konstrukčně.",
   42:"Sestrojte řez pravidelného čtyřbokého jehlanu ABCDV rovinou XYZ. X ∈ →BA, Y ∈ →DA, Z ∈ →VB; |BX| = 3/2 |AB|, |DY| = 2 |AD|, |VZ| = 1/2 |VB|.",
   47:"Sestrojte průnik přímky p s kvádrem ABCDEFGH a určete jeho skutečnou velikost. |AB| = 5 cm, |BC| = 3 cm, |AE| = 4 cm; p = ↔MN, M ∈ →GH, N ∈ →FB, |MG| = 4/3 |GH|, |NF| = 3/2 |BF|.",
   50:"M, N, P jsou středy AB, BC, CG v krychli ABCDEFGH, a = 5 cm. Sestrojte řez rovinou MNP a vypočtěte jeho obvod a obsah.",
   51:"M a N jsou středy AB a BC v pravidelném čtyřbokém jehlanu ABCDV, |AB| = a, |AV| = b. Sestrojte řez rovinou procházející MN a rovnoběžnou s VB a vypočtěte jeho obvod a obsah."
  }
  statement=statements.get(i,statement)
  if not statement:statement=titles[i]+'.'
 # Beside the full source statement, include all source formula snippets separately.
 out.append(dict(id=f'stereo-{i:02d}',cat=getcategory(i),level=getlevel(i),title=titles[i],statement=statement,source=ex['title'],sourceCategory=ex['category'],frames=frames))
assert len(out)==53 and counts['frames']==301
# Warn about undefined/offscreen elements instead of fabricating geometry.
print(dict(counts));print([(t['id'],f['name'],f['skipped']) for t in out for f in t['frames'] if f['skipped']][:25])
# All original source coordinates and note expressions are embedded; no external
# JS model or original website needed to play the vector frames.
(root/'rezy/stereometrie-data.js').write_text('window.STEREO_ARCHIVE='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')

