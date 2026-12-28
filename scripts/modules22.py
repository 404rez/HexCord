"""Package local, individually installable tools with an offline JSON payload."""
from compile22 import *
def modules():
 community=read("catalog/community22.json")
 recipes=read(LOGIC/'recipes22.json')
 used={(r['op'],r['value']) for r in recipes.values()}
 entries=[]
 labels=dict((k,l) for k,_,l in subjects)
 verbs=dict((k,l) for k,_,l in actions)
 verbs['search']='Search all terms and exact phrases in'
 verbs['highlight']='Highlight matching terms in'
 groups={
 'search note download save': 'reply mention ping quote emoji sticker reaction poll gif image video audio note media attachment file upload link embed invite github twitter tiktok youtube spotify tenor steam twitch music domain code markdown spoiler timestamp keyword long edited pin bot webhook tag command thread message chat author name alias account avatar profile activity game friend mutual server channel category room member joined role staff boost icon banner dm draft expression folder plugin',
 'count group stats': 'reply mention ping emoji sticker reaction gif image video audio attachment file upload link embed invite domain word edited bot webhook tag command message chat author name activity game status role joined time day streak',
 'watch diff': 'reply mention ping reaction poll attachment link edited pin thread message author name avatar status activity game friend server channel voice camera stream mute deafen room member role boost notification',
 'manage draft copy': 'quote emoji sticker gif image video audio attachment link invite github youtube spotify code timestamp command message avatar server channel icon expression',
 'history timer': 'reply mention ping poll edited pin thread message status friend voice room notification',
 'summary read split': 'quote long message chat draft text noteText',
 'filter highlight': 'reply mention quote word keyword bot webhook message chat author name server channel member draft text',
 'sort first last': 'reaction file upload timestamp edited pin message chat account joined time day',
 'random folder': 'quote emoji sticker gif image link youtube spotify code message friend server channel room expression',
 'detail browse': 'reply reaction poll attachment file upload embed timestamp edited thread author profile activity server channel voice room member role dm plugin'
 }
 for modes,fields in groups.items():
    for op in modes.split():
        for topic in fields.split():
            if (op,topic) in used:continue
            used.add((op,topic))
            name='Local'+topic[0].upper()+topic[1:]+op.title()
            rule=dict(op=op,value=topic,label=verbs[op]+' '+labels[topic])
            source=json.dumps(rule,separators=(',',':'),ensure_ascii=False)
            recipes[name]=rule
            entries.append(dict(name=name,description=rule['label']+'. Message menu · local cache only.',kind='Local tool',license='HexCord · GPL-3.0-or-later',path='local/'+name,sha=hashlib.sha256(source.encode()).hexdigest(),generation=22))
 save(LOGIC/'recipes22.json',recipes)
 save(LOGIC/'packages.json',packs+[dict(p,generation=22) for p in community]+entries)
 print(len(entries),len(community),len(entries)+len(community)+sum(p['kind'] not in ('Interface','Style','Palette') for p in packs))
if __name__=='__main__':modules()
