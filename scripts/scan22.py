"""Read only pinned sources. Infer host, plugin identity, feature signals and data providers."""
from base22 import *
from concurrent.futures import ThreadPoolExecutor
from scan21 import scan
import sys

def identity(name,repo,file,files):
    path=PurePosixPath(file)
    if path.name.startswith('index.') and path.parent.name in ('src','dist','build'):
        root=path.parent.parent
        for manifest in ['manifest.json','powercord_manifest.json','plugin.json']:
            try:
                found=json.loads(files.get(str(root/manifest),'{}')).get("name")
                if isinstance(found,str) and 2<=len(key(found))<=52:return found
            except (ValueError,AttributeError):pass
        if root.name and key(name)==key(repo.split('/')[1]):return root.name.split('__')[-1]
    if key(name)==key(repo.split('/')[1]) and path.stem not in ('index','main','plugin','mod','bundle'):
        return path.stem
    return name

def extract(repo,cache):
    fp=cache/(hashlib.sha256(repo.encode()).hexdigest()+'.json')
    if not fp.exists():return []
    data=read(fp)
    if data['repo']!=repo:raise ValueError(repo)
    files=data['files']
    output=[]
    for name,host,path,src in entries(repo,files):
        if host=='Theme' or len(src)<100 or not re.fullmatch(r'[\w./ -]+',path,re.ASCII):continue
        name=identity(name,repo,path,files)
        n=key(name)
        if n in seen or not 2<=len(n)<=48:continue
        if not re.search(r'@name|definePlugin\s*\(|registerPlugin|onLoad|startPlugin|\bstart\s*\(|registerCommand|@vendetta|enmity/|@bunny/',src):continue
        if re.search(r'getToken\s*\(|/api/webhooks/|child_process|eval\s*\(|new Function\(',src):continue
        matches=re.findall(r'(?:@description\s+|\bdescription\s*:\s*["\x27`])([^\n\r"`]{4,160})',src)
        desc=' '.join(matches[:1]+matches[-1:])[:320] if matches else ''
        domains=sorted({d.lower() for d in re.findall(r'https://([\w.-]{3,90})/',src) if '.' in d})[:50]
        features=sorted(set(re.findall(r'\b(?:\w{1,24}Store|appId|[a-zA-Z]+URL|registerCommand|MenuItem|[a-zA-Z]+Message|[a-zA-Z]+Channel|copyText|copyWithToast|[a-zA-Z]+EventListener|[a-zA-Z]+Timestamp|[a-zA-Z]+Image|navigator|clipboard|Math|canvas|speechSynthesis|AudioContext|createObjectURL|setInterval|setTimeout|Blob|File|[a-zA-Z]+Activity|[a-zA-Z]+Presence|[a-zA-Z]+Status)\b',src)))[:80]
        output.append(dict(name=n,title=name,host=host,repo=repo,file=path,sha=hashlib.sha256(src.encode()).hexdigest(),path=repo+'/'+data['report']['revision']+'/'+quote(path),description=desc,features=features,domains=domains))
    return output

def main():
    previous={row["repo"]:row for row in read("catalog/scan21.json")}
    unresolved=[r for r in leads if previous[r]['status']!='scanned' or not (cache/(hashlib.sha256(r.encode()).hexdigest()+'.json')).exists()]
    with ThreadPoolExecutor(8) as pool:
        for row in pool.map(lambda r:scan(r,cache,True),unresolved):
            previous[row["repo"]]=row
    result=[]
    with (cache/'entries22.jsonl').open('w',encoding='utf8') as out:
        for repo in leads:
            report=previous[repo]
            entries22=extract(repo,cache) if report['status']=='scanned' else []
            for item in entries22:out.write(json.dumps(item)+'\n')
            result.append(dict(report,candidates=len(entries22)))
    Path('catalog/scan22.json').write_text(json.dumps(result,indent=2)+'\n',newline='\n')
    print(len(result),Counter(x['status'] for x in result),sum(x['candidates'] for x in result))
if __name__=='__main__':main()
