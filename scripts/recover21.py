"""Fallback for repositories with an oversized archive or no archive commit ID."""
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import quote
from urllib.request import urlopen
from pathlib import Path
import hashlib
import json
import re
import sys
from scan21 import ENTRY, IGNORE, FEATURES, HOSTS

def fetch(url,limit):
    with urlopen(url,timeout=12) as response:
        raw=response.read(limit+1)
    if len(raw)>limit:raise ValueError("Response too large")
    return raw

def recover(report,cache,pool):
    repo=report["repo"]
    api="https://api.github.com/repos/"+repo
    sha=json.loads(fetch(api+"/commits/HEAD",8_000_000))["sha"]
    if not re.fullmatch("[0-9a-f]{40}(?:[0-9a-f]{24})?",sha):raise ValueError("Unpinned commit")
    tree=json.loads(fetch(api+"/git/trees/"+sha+"?recursive=1",16_000_000))
    paths=[f["path"] for f in tree["tree"] if f["type"]=="blob" and f.get("size",300001)<=300000 and
           ENTRY.search(f["path"]) and not IGNORE.search(f["path"]) and ".." not in f["path"].split("/")]
    paths.sort(key=lambda p:(not p.endswith(".plugin.js"),not re.search("plugins?/",p,re.I),len(p)))
    def get(path):
        try:return fetch("https://raw.githubusercontent.com/"+repo+"/"+sha+"/"+quote(path),300000).decode()
        except (OSError,ValueError):return None
    selected=paths[:180]
    files={p:s for p,s in zip(selected,pool.map(get,selected)) if s}
    if not files:
        report.update(status="no supported source" if not selected else "entrypoint download failed",revision=sha)
        return
    fields=lambda patterns:sorted(k for k,rx in patterns.items() if any(re.search(rx,s) for s in files.values()))
    report.update(status="scanned",revision=sha,count=len(files),limited=True,method="tree",
                  hosts=fields(HOSTS),features=fields(FEATURES),entrypoints=len(paths))
    (cache/(hashlib.sha256(repo.encode()).hexdigest()+".json")).write_text(json.dumps(
        dict(repo=repo,report=report,files=files)),encoding="utf8")

if __name__=="__main__":
    path=Path("catalog/scan21.json")
    rows=json.loads(path.read_bytes())
    with ThreadPoolExecutor(8) as pool:
        for row in rows:
            if row["status"] not in ("archive limit","missing revision"):continue
            try:recover(row,Path(sys.argv[1]),pool)
            except (OSError,ValueError,KeyError) as exc:print(row["repo"],str(exc))
            print(row["repo"],row["count"],row["status"],flush=True)
    path.write_text(json.dumps(rows,indent=2)+"\n",newline="\n")
