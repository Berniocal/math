#!/usr/bin/env python3
import hashlib, json, pathlib, sys
root=pathlib.Path(__file__).resolve().parents[1]
manifest=json.loads((root/"migration/math-sources.json").read_text())
rows=manifest["files"]; names=set()
for row in rows:
 p=root/row["target"]; assert p.is_file(),p
 assert row["target"] not in names,row
 names.add(row["target"])
 data=p.read_bytes()
 assert hashlib.sha256(data).hexdigest()==row["sha256"] and len(data)==row["size"],p
# All app entry points present. Existing geometry/editor paths never move.
for f in ["index.html","geometry/index.html","grafy/index.html","zlomky/index.html","mocniny/druha.html","mocniny/druha-odmocnina.html","funkce/index.html","funkce/linearni/index.html","funkce/kvadraticka/index.html","funkce/absolutni/index.html","rezy/index.html","stereometrie/index.html","valec/index.html","3A8/index.html","6A8/index.html","soustavy/index.html","vektory/index.html","zvuk-funkce/index.html"]:
 assert (root/f).is_file(),f
print(f"Verified {len(rows)} exact source blobs and every entry point.")
