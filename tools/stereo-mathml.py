"""Generate offline MathML from all actual source TeX expressions."""
from pathlib import Path
import json,re,sys,xml.etree.ElementTree as ET
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'deps'))
from latex2mathml.converter import convert
p=Path(__file__).resolve().parents[1]/'rezy/stereometrie-data.js'
x=json.loads(p.read_text().split('=',1)[1].rstrip(';\n'));total=0;bad=set();cache={}
for task in x:
 for frame in task['frames']:
  for text in frame['text']:
   if not text[1]:continue
   tex=text[0];total+=1
   if tex not in cache:
    try:
     # Math-only GeoGebra text; do not allow foreign content or active tags.
     s=convert(tex)
     r=ET.fromstring(s)
     for e in r.iter():
      if not e.tag.startswith('{http://www.w3.org/1998/Math/MathML}'):raise ValueError('namespace')
      if any(k.lower().startswith('on') or k.lower().endswith('href') or k.lower()=='style' and 'url(' in str(v) for k,v in e.attrib.items()):raise ValueError('active attr')
     cache[tex]=s
    except Exception as e:bad.add((tex,str(e)));cache[tex]=None
   text.append(cache[tex])
p.write_text('window.STEREO_ARCHIVE='+json.dumps(x,ensure_ascii=False,separators=(',',':'))+';\n')
print(f'{total} source expressions; {len(cache)} unique; {len(bad)} parse failures')
for b in list(bad)[:15]:print(b)
