"""Map audited operation definitions to compatible plugin declarations and validate pinned downloads."""
from collections import Counter,defaultdict
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
from index21 import Path,json,read,hashlib,key,re
from urllib.request import urlopen
import sys,time

LOGIC=Path("overlay/logic")
def save(path,rows):
    Path(path).write_text(json.dumps(rows,indent=2,ensure_ascii=True)+"\n",newline="\n")
def load_rules():
    for line in Path("catalog/tools21.txt").read_text("utf8").splitlines():
        if not line or line.startswith("#"):continue
        target,op,value,caption=line.split(" ",3)
        yield target.lower(),dict(op=op,value=value,label=caption)
    for line in Path("catalog/styles21.txt").read_text("utf8").splitlines():
        if not line or line.startswith("#"):continue
        target,caption,value=line.split("|",2)
        if re.search(r"@(?:import|font-face)|url\s*\(|\\",value,re.I):raise ValueError(target)
        yield target.lower(),dict(op="css",value=value,label=caption)
def check(row):
    dest=downloads/row["name"]
    if dest.exists() and hashlib.sha256(dest.read_bytes()).hexdigest()==row["sha"]:return True
    for n in range(3):
        try:
            with urlopen("https://raw.githubusercontent.com/"+row["path"],timeout=15) as response:
                raw=response.read(300001)
            if len(raw)>300000 or hashlib.sha256(raw).hexdigest()!=row["sha"]:return False
            dest.write_bytes(raw)
            return True
        except OSError:
            time.sleep(1)
    return False

def compile_packages(cache):
    old=read(LOGIC/"packages.json")[:219]
    used={key(x["name"]) for x in old}
    digests={x["sha"] for x in old}
    preferred={key(p["name"]):p["path"] for p in read("catalog/community21.json")} if Path("catalog/community21.json").exists() else {}
    choices=defaultdict(list)
    for line in (cache/"entries.jsonl").read_text().splitlines():
        item=json.loads(line)
        if item["host"]=="Theme":continue
        choices[key(item["name"])].append(item)
    @lru_cache(16)
    def files(repo):
        return read(cache/(hashlib.sha256(repo.encode()).hexdigest()+".json"))["files"]
    new=[]
    recipes={}
    audit=[]
    seen=set()
    for target,rule in load_rules():
        if target in used or (rule["op"],rule["value"]) in seen:continue
        def score(item):
            return (preferred.get(target)!=item["path"],key(item["repo"].split("/")[1])!=target,item["host"]=="Other",len(item["file"]),item["repo"])
        for item in sorted(choices[target],key=score):
            raw=files(item["repo"])[item["file"]]
            if item["sha"] in digests or len(raw.strip())<120 or not re.fullmatch(r"[\w./ -]+",item["file"],re.ASCII):continue
            if re.search(r"getToken\s*\(|/api/webhooks/|child_process|eval\s*\(|new Function\(",raw):continue
            if not re.search(r"definePlugin\s*\(|@name\s|\bstartPlugin\b|\bonLoad\b|\bstart\s*\(|registerPlugin\(",raw):continue
            name=re.sub("[^a-zA-Z0-9]","",item["name"])
            if key(name)!=target:continue
            name=name[0].upper()+name[1:]
            if not re.fullmatch("[A-Za-z][A-Za-z0-9]{1,52}",name):continue
            desc=re.search(r"(?:@description\s+|\bdescription\s*:\s*[\"'`])([^\n\r\"'`]{3,170})",raw)
            audit.append((name,item["host"],item["repo"],desc[1].strip() if desc else ""))
            kind="Interface" if rule["op"]=="css" else "Collection" if rule["op"]=="collection" else "Lookup" if rule["op"] in ("search","track") else "Action"
            extra={"collection":" · Last 50 items, cleared when disabled.","timer":" · Session only.","preview":" · Local preview.","mark":" · Loaded row only."}.get(rule["op"],"")
            new.append(dict(name=name,kind=kind,description=rule["label"]+extra,sha=item["sha"],path=item["path"],license=item["host"]+" · Local adaptation, upstream source terms apply"))
            recipes[name]=rule
            digests.add(item["sha"])
            seen.add((rule["op"],rule["value"]))
            used.add(target)
            break
    (cache/"audit.tsv").write_text("\n".join("\t".join(fields) for fields in audit),encoding="utf8")
    print("Selected",len(new),flush=True)
    with ThreadPoolExecutor(10) as pool:
        results=list(pool.map(check,old+new))
    if not all(results[:219]):
        raise RuntimeError("Existing pinned files unavailable. Manifest left unchanged.")
    if not set(preferred).issubset({key(row["name"]) for row in new}):
        raise RuntimeError("A prior source is unavailable. Inspect the cache before rebuilding.")
    passed=[p for p,valid in zip(new,results[219:]) if valid]
    if not set(preferred).issubset({key(row["name"]) for row in passed}):
        raise RuntimeError("Prior download missing or changed. Manifest left unchanged.")
    promoted={"/".join(p["path"].split("/")[:2]) for p in passed}
    save("catalog/community21.json",passed)
    save(LOGIC/"recipes21.json",{p["name"]:recipes[p["name"]] for p in passed})
    save(LOGIC/"packages.json",old+[dict(p,generation=21) for p in passed])
    remaining=[r for r in read("catalog/leads21.json") if r[0] not in promoted]
    (LOGIC/"directory.json").write_text("[\n"+",\n".join(map(json.dumps,remaining))+"\n]\n",newline="\n")
    members={k:v for k,v in read("catalog/members20.json").items() if k not in promoted}
    save(LOGIC/"members17.json",members)
    named=defaultdict(set)
    for variants in choices.values():
        for item in variants:
            name=item["name"]
            if re.fullmatch(r"[\w .+-]{2,50}",name) and key(name) not in {"plugin","example","index","name","template"}:
                named[item["repo"]].add(name)
    stats=Counter("/".join(p["path"].split("/")[:2]) for p in passed)
    status={r["repo"]:r for r in read("catalog/scan21.json")}
    summary=[]
    for repo,query in read("catalog/leads21.json"):
        row=status[repo]
        phase=row["status"]+(" (partial)" if row.get("limited") else "")
        hosts=" / ".join(row.get("hosts",[])) or query
        summary.append([repo,hosts,phase,str(stats[repo]),*sorted(named[repo])])
    save(LOGIC/"discovery21.json",summary)
    print(len(passed),Counter(x["kind"] for x in passed),len(promoted),len(remaining))
    print("Failed downloads",[x["name"] for x in new if x not in passed])

if __name__=="__main__":
    downloads=Path(sys.argv[2])
    downloads.mkdir(exist_ok=True,parents=True)
    compile_packages(Path(sys.argv[1]))
