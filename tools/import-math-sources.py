#!/usr/bin/env python3
"""One-time, exact, non-destructive import of publicly available Bernio math apps."""
import argparse, hashlib, json, pathlib, subprocess, tarfile, tempfile, shutil
P=pathlib.Path
SOURCES = [
 ("zlomky","8388abff82ca9496ce532a01e69ba8864b5d0192",".","zlomky"),
 ("mocniny","cd11320ed0b5d08365ff1b7bba8d2cd222e4f3fd",".","mocniny"),
 ("funkce","3b714606b16cda85dd90885c9f6f3b5adca98552","index.html","funkce/index.html"),
 ("funkce","3b714606b16cda85dd90885c9f6f3b5adca98552","linearni","funkce/linearni"),
 ("kvadrfce","470c2d658a399199ce101b92953e3538c874f460",".","funkce/kvadraticka"),
 ("fceabs","425713227307c198948bed4bc46502fbaa4b4fb5",".","funkce/absolutni"),
 ("rezy","e00325256f944d507de71332cfcde44e2f45f7e5",".","rezy"),
 ("stereometrie","3fd7636b947159159b2b987a58bac5bcec7bd901",".","stereometrie"),
 ("valec","2705908c1f435be49fde5571b02ec685f854b3a6",".","valec"),
 ("3A8","176e6c5c527dd2fba545ea9f93170a39413a167f",".","3A8"),
 ("6A8","fe72bfdfb19501b715e0c5471a13bced1236cbac",".","6A8"),
 ("pocitadla","77e8ac329fe5b2c5a8ee83bfde4458aede55ff12","soustavy","soustavy"),
 ("Berniocal.github.io","bf73c30484f4a6761a0d6a54a4168cbefd96bec6","matematika/vektory","vektory"),
 ("Berniocal.github.io","bf73c30484f4a6761a0d6a54a4168cbefd96bec6","matematika/zvuk-funkce","zvuk-funkce")
]
def git(cwd,*args):
 return subprocess.check_output(["git","-C",str(cwd),*args])
def sha(b): return hashlib.sha256(b).hexdigest()
def main():
 ap=argparse.ArgumentParser()
 ap.add_argument("--root",type=P,default=P.cwd())
 ap.add_argument("--local-sources",type=P)
 a=ap.parse_args(); root=a.root.resolve()
 if git(root,"status","--porcelain").strip(): raise SystemExit("Working tree must be clean")
 copied=[]; used={}
 with tempfile.TemporaryDirectory() as td:
  for repo,ref,path,dest in SOURCES:
   if repo not in used:
    if a.local_sources:
     checkout=(a.local_sources/repo).resolve()
    else:
     checkout=P(td)/repo; checkout.mkdir()
     git(checkout,"init","-q")
     git(checkout,"fetch","--depth=1","--no-tags","https://github.com/Berniocal/"+repo+".git",ref)
     git(checkout,"checkout","--detach","FETCH_HEAD")
    if git(checkout,"rev-parse","HEAD").decode().strip()!=ref: raise RuntimeError(f"Unexpected revision: {repo}")
    used[repo]=checkout
   checkout=used[repo]
   listing=git(checkout,"ls-tree","-r","-z",ref,*([] if path=="." else ["--",path]))
   for entry in listing.split(b"\0"):
    if not entry: continue
    info,name=entry.split(b"\t",1); mode,kind,blob=info.decode().split(); name=name.decode("utf-8")
    if mode!="100644" or kind!="blob": raise RuntimeError(f"Unexpected file mode: {repo}/{name}")
    if name.startswith("."): continue
    relative=name if path=="." else (name[len(path)+1:] if name.startswith(path+"/") else "")
    target=P(dest)/relative if relative else P(dest)
    out=root/target
    if out.exists() or out.resolve().is_relative_to(root)==False: raise RuntimeError(f"Would overwrite/escape: {target}")
    data=git(checkout,"cat-file","blob",blob)
    if hashlib.sha1(f"blob {len(data)}\0".encode()+data).hexdigest()!=blob: raise RuntimeError("Blob mismatch")
    out.parent.mkdir(parents=True,exist_ok=True); out.write_bytes(data)
    copied.append(dict(repo=repo,commit=ref,source=name,target=target.as_posix(),sha256=sha(data),size=len(data)))
 (root/"migration").mkdir(exist_ok=True)
 (root/"migration"/"math-sources.json").write_text(json.dumps({"version":1,"files":copied},ensure_ascii=False,indent=2)+"\n")
 print(f"Imported {len(copied)} exact files, {sum(x['size'] for x in copied):,} bytes.")
if __name__=="__main__": main()
