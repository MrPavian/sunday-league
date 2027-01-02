# Größe eines Spielstands nach Blöcken: python3 -I blockmass.py <Stand.json> …
import json,sys
S=lambda v: len(json.dumps(v,ensure_ascii=False,separators=(',',':')))
for f in sys.argv[1:]:
    c=json.load(open(f)); print(f.split('/')[-1],'Saison',c['season'],'Liga',c.get('level'),'gesamt',round(S(c)/1024),'KB')
    print('  ',', '.join(f'{k} {S(v)/1024:.0f}' for k,v in sorted(c.items(),key=lambda x:-S(x[1]))[:16]))
