"""Read only pinned archives. Never extract or import upstream modules."""
from collections import defaultdict, Counter
import hashlib
import json
from pathlib import Path
import re
import sys
import zipfile

ROOT = Path(__file__).resolve().parents[1]
cache = Path(sys.argv[1]) if len(sys.argv)>1 else ROOT.parent / "cord-review"
pins = json.loads((ROOT / "catalog/pins.json").read_text(encoding="utf-8-sig"))
groups = defaultdict(list)
fingerprints = {}
stats = []
risks = {
    "network": r"\b(?:fetch|WebSocket|XMLHttpRequest|sendBeacon|axios|openExternal)\b",
    "native": r"\b(?:child_process|execFile|spawn|execSync|nativeBridge|VencordNative|EquicordNative)\b",
    "dynamic": r"\beval\s*\(|new Function\s*\(",
    "sensitive": r"\b(?:getToken|getCurrentToken|password|authorization|webhooks|clipboard)\b",
    "storage": r"\b(?:localStorage|indexedDB|DataStore|writeFile|readFile)\b"
}
entry = re.compile(r"^(src/[^/]*plugins/)([^/]+?)(?:/index)?(?:\.(?:web|desktop|dev|discordDesktop))?\.tsx?$", re.I)
def key(s):
    return re.sub("[^a-z0-9]", "", s.casefold())

for repo, sha in pins:
    name = repo.split("/")[1]
    path = cache / (name+".zip")
    with path.open("rb") as stream:
        digest = hashlib.file_digest(stream, "sha256").hexdigest()
    with zipfile.ZipFile(path) as z:
        prefix = z.namelist()[0].split("/")[0]+"/"
        if sha not in prefix and name != "nightcord":
            raise ValueError(prefix)
        lic = z.read(prefix+"LICENSE")
        assert b"GNU GENERAL PUBLIC LICENSE" in lic and b"Version 3" in lic
        if name == "Vencord":
            (ROOT/"LICENSE").write_bytes(lic)
        files = {}
        for info in z.infolist():
            p = info.filename.removeprefix(prefix)
            if re.match(r"src/[^/]*plugins/",p,re.I) and p.endswith((".ts",".tsx",".css",".js",".jsx")) and info.file_size < 3000000:
                files[p]=z.read(info).decode("utf8","replace")
        counts=Counter()
        skipped=[]
        folders=defaultdict(list)
        for p,body in files.items():
            folders["/".join(p.split("/")[:3])].append((p,body))
        for p,body in files.items():
            m=entry.fullmatch(p)
            if not m or m[2].startswith("_") or p.endswith(".d.ts"):
                continue
            plugin=re.search(r"\bdefinePlugin\s*\(\s*\{",body)
            if not plugin:
                skipped.append(p)
                continue
            title=re.search(r"""\bname\s*:\s*["'` ]([^"'`\n]+)["'`]""",body[plugin.end():][:1200])
            label=title[1].strip() if title else m[2]
            if not key(label) or "${" in label: label=m[2]
            sources=sorted(folders["/".join(p.split("/")[:3])])
            full="\n".join(b for _,b in sources)
            sig=hashlib.sha256(full.encode()).hexdigest()
            identity=fingerprints.setdefault(sig,key(label))
            tags=[tag for tag,rx in risks.items() if re.search(rx,full,re.I)]
            counts.update(tags+["total"])
            groups[identity].append(dict(name=label,repo=name,path=p,hash=sig,flags=tags))
        stats.append(dict(repo=repo,sha=sha,archive=digest,counts=counts,unclassified=skipped))
out={"sources":stats,"plugins":dict(sorted(groups.items()))}
(ROOT/"catalog/inventory.json").write_text(json.dumps(out,ensure_ascii=True,separators=(",",":")),encoding="utf8")
print([(s["repo"],s["counts"]["total"],len(s["unclassified"])) for s in stats])
print("entries, groups, fingerprints",sum(map(len,groups.values())),len(groups),len(fingerprints))
