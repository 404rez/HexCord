from index21 import *
import collections
cache=Path('../cord-review/scan21')
leads=dict(read('catalog/leads22.json'))
packs=read('overlay/logic/packages.json')[:682]
seen=set(key(i['name']) for i in packs)
builtin=set(read('catalog/inventory.json')['plugins'])
def candidates():return [json.loads(l) for l in (cache/'entries22.jsonl').read_text().splitlines()]
