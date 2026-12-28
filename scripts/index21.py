"""Identify plugin entrypoints, collapse duplicates and retain pinned provenance."""
import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path, PurePosixPath
import re
from urllib.parse import quote

def read(path):
    return json.loads(Path(path).read_bytes())

def key(name):
    return re.sub('[^a-z0-9]', '', name.lower())

def entries(repo,files):
    for path,src in files.items():
        p=PurePosixPath(path)
        if not re.fullmatch(r'[\w./ -]+',path) or '..' in p.parts or not src.strip():continue
        if not re.search(r'\.(?:[jt]sx?|css)$',path):continue
        if re.search(r'(?:^|/)(?:tests?|fixtures|examples?|scripts|__mocks__|_core|_api|webpack|dependencies|lib|types)/',path,re.I):continue
        if p.suffix=='.css':
            if not p.name.lower().endswith('.theme.css'):continue
            host='Theme'
        elif re.search(r'\bdefinePlugin\s*\(',src):
            host='Vencord'
        elif p.name.lower().endswith('.plugin.js') or 'BdApi' in src and '@name' in src:
            host='BetterDiscord'
        elif re.fullmatch(r'(?:index|main|plugin|mod)\.[tj]sx?',p.name,re.I):
            if 'powercord/' in src:host='Powercord'
            elif 'replugged' in src:host='Replugged'
            elif re.search(r'@vendetta/|@bunny/|enmity/|registerPlugin\(',src):host='Mobile'
            elif 'goosemod' in src:host='GooseMod'
            elif re.search(r'\b(?:onLoad|onUnload|startPlugin|start)\s*\(',src):host='Other'
            else:continue
        else:continue
        name=None
        if host in ('Theme','BetterDiscord'):
            match=re.search(r'@name[ \t]+([^\r\n*]{2,75})',src[:6000])
            name=match[1].strip() if match else p.name.rsplit('.',2)[0]
        elif host=='Vencord':
            match=re.search(r'\bdefinePlugin\s*\(\s*\{[\s\S]{0,450}?\bname\s*:\s*["\x27`]([\w ._-]{2,65})',src)
            if match:name=match[1]
        if not name:
            for manifest in ('manifest.json','powercord_manifest.json','plugin.json'):
                try:
                    name=json.loads(files.get(str(p.parent/manifest),'{}')).get("name")
                    if isinstance(name,str) and name:break
                except (AttributeError,ValueError):pass
        if not isinstance(name,str) or not name:
            name=p.parent.name if p.parent.name not in ('','src','dist','build') else repo.partition('/')[2]
        if not 2<=len(key(name))<=54:continue
        yield name,host,path,src

def index(cache):
    allowed={r["repo"]:r.get("revision") for r in read("catalog/scan21.json") if r["status"]=="scanned"}
    seen=set()
    for file in sorted(cache.glob('*.json')):
        data=read(file)
        repo=data['repo']
        if repo not in allowed or data["report"].get("revision")!=allowed[repo]:continue
        for name,host,path,src in entries(repo,data['files']):
            digest=hashlib.sha256(src.encode()).hexdigest()
            if digest in seen:continue
            seen.add(digest)
            yield dict(name=name,host=host,repo=repo,file=path,sha=digest,
                path=repo+'/'+data['report']['revision']+'/'+quote(path))

def source(cache,item):
    return read(cache/(hashlib.sha256(item['repo'].encode()).hexdigest()+'.json'))['files'][item['file']]

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('cache',type=Path)
    args=parser.parse_args()
    rows=list(index(args.cache))
    (args.cache/'entries.jsonl').write_text('\n'.join(map(json.dumps,rows)),encoding='utf8')
    print(len(rows),len({key(x['name']) for x in rows}),Counter(x['host'] for x in rows))
