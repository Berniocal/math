"""Pack the generated JSON using deterministic gzip and fflate MIT runtime.

Use npm install --prefix browser-npm fflate@0.8.2, then run this script
after import-stereometrie.py and stereo-mathml.py. The app unpacks the
corpus synchronously before building the catalogue; no server or fetch.
"""
from pathlib import Path
import base64,gzip,json,sys
root=Path(__file__).resolve().parents[1]
src=Path(sys.argv[1]) if len(sys.argv)>1 else root/'rezy/stereometrie-data.js'
raw=json.loads(src.read_text().split('window.STEREO_ARCHIVE=',1)[1].rstrip(';\n'))
data=json.dumps(raw,ensure_ascii=False,separators=(',',':')).encode()
encoded=base64.b64encode(gzip.compress(data,compresslevel=9,mtime=0)).decode()
assert gzip.decompress(base64.b64decode(encoded))==data
pkg=root/'browser-npm/node_modules/fflate'
license=(pkg/'LICENSE').read_text()
lib=(pkg/'umd/index.js').read_text()
output='/* fflate 0.8.2, MIT license.\n'+license+'\n*/\n'+lib+'\n/* Source GeoGebra frames, compressed losslessly. */\nwindow.STEREO_ARCHIVE=JSON.parse(new TextDecoder().decode(fflate.gunzipSync(Uint8Array.from(atob("'+encoded+'"),c=>c.charCodeAt(0)))));\n'
(root/'rezy/stereometrie-data.js').write_text(output)
print('Lossless raw bytes:',len(data),'packed base64 chars:',len(encoded),'bundle bytes:',len(output.encode()))
