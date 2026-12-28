"""Infer local data tools from plugin declarations, score by evidence and validate pins."""
from base22 import *
import compile21 as old
from compile21 import save, LOGIC, ThreadPoolExecutor
import csv,sys
def rules(path):
 for line in Path(path).read_text('utf-8-sig').splitlines():
    if line and not line.startswith('#'):
        op,_,rest=line.partition('|')
        pat,_,caption=rest.rpartition('|')
        yield op,re.compile(pat),caption
subjects=list(rules('catalog/subjects22.txt'))
actions=list(rules('catalog/actions22.txt'))
def infer(i):
 n=re.sub(r'plugin(js)?$|^eq|^better|^discord','',i['name'])
 if re.search('bypass|hack|exploit|steal|grabber|token|spoo[f]|spam|nuke|raid|crash|fake|delete|hidden|unlock|the[m]e|wallpaper|background|nitro|logger|invisible|sniper|encrypt|nsfw|keylog|block|unlimit|quest|boostlevel|imperson|selfbot|troll|dox|template|example|(^|discord)plugins?$|^test|volume|stereo|quality|^fix|^disable|^no[A-Za-z]|^hide|^remove|^anti|^silent|^unhide|^free|^always|^auto(?!count)|^voicechanger|^streamermode',n):return
 desc=key(i['description'][:156])
 features=key(' '.join(i['features']))
 matches=[]
 for topic,pat,label in subjects:
    hit=pat.search(n)
    if not hit:continue
    score=2*len(hit[0])+int(pat.search(desc)!=None)*3+int(pat.search(features)!=None)*2
    matches.append((score,topic,label))
 if not matches:return
 score,topic,label=max(matches)
 hits=[]
 for op,pat,action in actions:
    match=pat.search(n)
    detail=pat.search(desc)
    if match or detail:
        hits.append(((10+len(match[0]) if match else 0)+(3 if detail else 0),op,action))
 if hits:
    plus,op,action=max(hits)
    score+=plus
 else:
    op='browse'
    action='Browse and filter'
 if topic=="keyword" and op=="highlight":action="Highlight matching terms in"
 if op=="search":action="Search all terms and exact phrases in"
 return score,dict(op=op,value=topic,label=action+' '+label)
def mapped():
 hashes={x['sha'] for x in packs}
 names=set(seen)
 used=set()
 pool=[]
 for i in candidates():
    if not re.fullmatch('[a-z][a-z0-9]+',i['name']) or i['name'] in {'con','nul','prn','aux'}:continue
    if not re.search(r'\.(?:tsx?|jsx?|json)$',i['path']):continue
    match=infer(i)
    if not match:continue
    score,r=match
    pool.append((score+int(i['name'] not in builtin)+int(i['host']!='Other'),i,r))
 for score,i,r in sorted(pool,key=lambda x:-x[0]):
    pair=r['op'],r['value']
    if i['name'] in names or i['sha'] in hashes or pair in used:continue
    name=re.sub('[^A-Za-z0-9]','',i['title'])
    if name.lower()!=i['name']:continue
    name=name[0].upper()+name[1:]
    names.add(i['name'])
    hashes.add(i['sha'])
    used.add(pair)
    yield dict(name=name,kind='Collection' if r['op'] in ['save','folder','note'] else 'Action',description=r['label']+'. Local message menu · cached data only.',sha=i['sha'],path=i['path'],license=i['host']+' · Local adaptation, upstream source terms apply'),r,i,score
def build():
 reviewed=set(Path("catalog/review22.txt").read_text("utf-8-sig").split())
 rows=[x for x in mapped() if x[0]['name'] in reviewed]
 print(len(rows),Counter(r['op'] for p,r,i,s in rows),flush=True)
 with open('../cord-review/mapping22.tsv','w',encoding='utf8',newline='') as f:
    out=csv.writer(f,delimiter='\t')
    for p,r,i,s in sorted(rows,key=lambda v:v[1]['value']):out.writerow([p['name'],r['label'],i['description'][:150],s])
 if 'apply' not in sys.argv:return
 old.downloads=cache.parent/'fresh22'
 old.downloads.mkdir(exist_ok=True)
 with ThreadPoolExecutor(10) as pool:
    valid=list(pool.map(old.check,packs+[x[0] for x in rows]))
 assert all(valid[:682])
 passed=[x for x,ok in zip(rows,valid[682:]) if ok]
 if len(passed)!=len(reviewed) or {p['name'] for p,r,i,s in passed}!=reviewed:
    raise RuntimeError("Reviewed set changed or a pin failed verification. Inspect mapping22.tsv before publishing.")
 new=[x[0] for x in passed]
 recipes={p['name']:r for p,r,i,s in passed}
 stats=Counter('/'.join(p['path'].split('/')[:2]) for p in new)
 remaining=[r for r in read('catalog/leads22.json') if r[0] not in stats]
 save('catalog/community22.json',new)
 save(LOGIC/'recipes22.json',recipes)
 save(LOGIC/'packages.json',packs+[dict(p,generation=22) for p in new])
 save(LOGIC/'directory.json',remaining)
 save(LOGIC/'members17.json',{k:v for k,v in read('catalog/members21.json').items() if k not in stats})
 discovery=read(LOGIC/'discovery21.json')
 scan={r['repo']:r for r in read('catalog/scan22.json')}
 for row in discovery:
    if row[0] in scan:
        info=scan[row[0]]
        row[2]=info['status']+(' (partial)' if info.get('limited') else '')
        row[3]=str(stats[row[0]])
 save(LOGIC/'discovery21.json',discovery)
 with open('catalog/mapping22.csv','w',encoding='utf8',newline='') as f:
    out=csv.writer(f)
    out.writerow(['name','operation','subject','scope','repo','file','score','features','domains'])
    for p,r,i,s in passed:out.writerow([p['name'],r['op'],r['value'],r['label'],i['repo'],i['file'],s,' '.join(i['features']),' '.join(i['domains'])])
 print(len(new),len(stats),len(remaining))
if __name__=='__main__':
 build()
 if 'apply' in sys.argv:
    from modules22 import modules
    from report22 import report
    modules()
    report()
