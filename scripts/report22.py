"""Reconcile all input leads against the release manifest and record scope."""
from pathlib import Path
from collections import defaultdict
import csv
from index21 import read

def report():
    packages=read('overlay/logic/packages.json')
    scans=read('catalog/scan22.json')
    adapted=defaultdict(list)
    for row in packages[682:]:
        if row['kind']!='Local tool':
            adapted['/'.join(row['path'].split('/')[:2])].append(row['name'])
    assert len(scans)==len(set(row['repo'] for row in scans))==2720
    assert {r['repo'] for r in scans}=={r for r,_ in read('catalog/leads22.json')}
    assert set(adapted).isdisjoint({r for r,_ in read('overlay/logic/directory.json')})
    with Path('catalog/repositories22.csv').open('w',encoding='utf8',newline='') as f:
        out=csv.writer(f)
        out.writerow(['repository','status','limited','revision','candidates','adapters','names'])
        for row in scans:
            repo=row['repo']
            out.writerow([repo,row['status'],bool(row.get('limited')),row.get('revision',''),row['candidates'],len(adapted[repo]),' | '.join(adapted[repo])])
    content=['# HexCord 2.2 mappings','','These are limited local actions. The source links identify the upstream releases. Right-click a message and open HexCord text tools. Session data expires when disabled.','','| Adaptation | Available action | Source |','|---|---|---|']
    for p in sorted(read('catalog/community22.json'),key=lambda p:p['name'].lower()):
        user,repo,rest=p['path'].split('/',2)
        content.append(f"| {p['name']} | {p['description']} | [{user}/{repo}](https://github.com/{user}/{repo}/blob/{rest}) |")
    Path('docs/ports/community22.md').write_text('\n'.join(content)+'\n',encoding='utf8',newline='\n')
if __name__=='__main__':report()
