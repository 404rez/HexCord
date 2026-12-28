"""Scan public repository archives as inert data. Never unpack paths or run build scripts."""
import argparse
import concurrent.futures
import hashlib
import io
import json
from pathlib import Path
import re
import time
import urllib.request
import zipfile

LIMIT = 64 * 1024 * 1024
ENTRY = re.compile(r"(?:^|/)(?:index\.[jt]sx?|[^/]+\.plugin\.js|[^/]+\.theme\.css|(?:powercord_)?manifest.json|main\.[jt]sx?)$", re.I)
IGNORE = re.compile(r"(^|/)(node_modules|vendor|\.git|\.yarn|coverage|__tests__|\.pnpm)/", re.I)
HOSTS = {
    "Vencord": r"definePlugin\(|@webpack/common",
    "BetterDiscord": r"BdApi|ZeresPluginLibrary|@name\s",
    "Powercord": r"powercord/|powercord\.",
    "Replugged": r"from [\"']replugged|replugged\.",
    "Mobile": r"@vendetta/|enmity/|@bunny/",
}
FEATURES = {
    "menu": r"MenuItem|ContextMenu",
    "command": r"registerCommand|commands\s*:",
    "style": r"injectCSS|addStyle|loadCSS|style\.textContent",
    "lifecycle": r"\b(?:start|onLoad|startPlugin)\s*\(",
    "settings": r"definePluginSettings|SettingsPanel|settings\.store",
    "patch": r"patches\s*:|Patcher\.|\.inject\(",
}

def scan(repo, cache, refresh):
    dst = cache / (hashlib.sha256(repo.encode()).hexdigest()+".json")
    if dst.exists() and not refresh:
        data=json.loads(dst.read_bytes())
        if data["repo"]==repo and (not data["report"].get("limited") or data["report"].get("method")=="tree"):
            return data["report"]
    report={"repo":repo,"status":"pending","count":0}
    for attempt in range(2):
        try:
            url="https://codeload.github.com/"+repo+"/zip/HEAD"
            with urllib.request.urlopen(url,timeout=16) as response:
                raw=response.read(LIMIT+1)
            if len(raw)>LIMIT:
                report["status"]="archive limit"
                break
            files={}
            hosts=set()
            features=set()
            with zipfile.ZipFile(io.BytesIO(raw)) as archive:
                revision=archive.comment.decode("ascii")
                if not re.fullmatch("[a-f0-9]{40}(?:[a-f0-9]{24})?",revision):
                    raise ValueError("missing revision")
                report["revision"]=revision
                size=0
                for item in sorted(archive.infolist(),key=lambda f:not ENTRY.search(f.filename)):
                    path=item.filename.partition("/")[2]
                    if not path or IGNORE.search(path) or item.file_size>300000 or ".." in path.split("/"):
                        continue
                    if not re.search(r"\.(?:[tj]sx?|css|json|kt|scss)$",path,re.I):
                        continue
                    if size+item.file_size>16000000 or len(files)>=1800:
                        report["limited"]=True
                        break
                    body=archive.read(item)
                    try:
                        source=body.decode("utf8")
                    except UnicodeError:
                        continue
                    size+=len(body)
                    files[path]=source
                    if ENTRY.search(path) or "definePlugin(" in source:
                        report["count"]+=1
                        for key,rx in HOSTS.items():
                            if key not in hosts and re.search(rx,source):hosts.add(key)
                        for key,rx in FEATURES.items():
                            if key not in features and re.search(rx,source):features.add(key)
            report.update(status="scanned" if files else "no supported source",hosts=sorted(hosts),features=sorted(features))
            tmp=dst.with_suffix(".tmp")
            tmp.write_text(json.dumps(dict(repo=repo,report=report,files=files),ensure_ascii=False),"utf8")
            tmp.replace(dst)
            break
        except (OSError,ValueError,zipfile.BadZipFile,RuntimeError,NotImplementedError) as exc:
            report["status"]=str(exc)[:90]
            if getattr(exc,"code",0) in (404,403,451):break
            time.sleep(1)
    return report

if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("cache",type=Path)
    parser.add_argument("--refresh",action="store_true")
    args=parser.parse_args()
    args.cache.mkdir(exist_ok=True,parents=True)
    leads=json.loads(Path("catalog/leads21.json").read_text())
    assert len(leads)==len({r.lower() for r,_ in leads})==2999
    assert all(re.fullmatch(r"[\w-]+/[\w.-]+",r) for r,_ in leads)
    with concurrent.futures.ThreadPoolExecutor(5) as pool:
        jobs=[pool.submit(scan,r,args.cache,args.refresh) for r,_ in leads]
        rows=[]
        for job in concurrent.futures.as_completed(jobs):
            rows.append(job.result())
            if len(rows)%100==0:print(len(rows),flush=True)
    Path("catalog/scan21.json").write_text(json.dumps(sorted(rows,key=lambda r:r["repo"]),indent=2)+"\n",newline="\n")
