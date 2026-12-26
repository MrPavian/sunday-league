import json,collections,sys
Z=collections.Counter()
for k in range(4): Z.update(json.load(open(f'urs_{k}.json')))
print('rennt: nah %.1f %%, fern %.1f %%'%tuple(100*Z['renn|'+f]/Z['alle|'+f] for f in('nah','fern')));R=Z['renn|nah']+Z['renn|fern']
print('Anteil am Rennen je Auftrag|Rolle|Ort (und wie oft dabei gerannt wird)')
for k,v in sorted(((k,v) for k,v in Z.items() if k.startswith('r|')),key=lambda x:-x[1])[:16]: print(f'  {k[2:]:28} {100*v/R:5.1f} %  rennt {100*v/Z["n"+k[1:]]:.0f} % der Zeit')
D=collections.Counter();DN=collections.Counter()
for k,v in Z.items():
    if k.startswith('dr|') and k.split('|')[2] in('zone','support','mark','cover'): D[k.split('|')[2]+' '+k.split('|')[1]]+=v
    if k.startswith('dn|') and k.split('|')[2] in('zone','support','mark','cover'): DN[k.split('|')[2]+' '+k.split('|')[1]]+=v
print('Weg zum Ziel:');[print(f'  {k:16} Anteil Zeit {100*DN[k]/sum(DN.values()):5.1f} %  rennt {100*D[k]/DN[k]:.0f} %') for k in sorted(DN)]
print('Phase:',{k[4:]:f"{100*v/sum(x for q,x in Z.items() if q.startswith('phn|')):.0f} % der Zeit, rennt {100*Z['ph|'+k[4:]]/v:.0f} %" for k,v in Z.items() if k.startswith('phn|')})
print('Kehrtwenden',Z['k']);[print(f'  {k[2:]:24} {100*v/Z["k"]:.1f} %') for k,v in sorted(((k,v) for k,v in Z.items() if k.startswith('k|')),key=lambda x:-x[1])[:14]];[print('  ',k[3:],f'{100*v/Z["k"]:.1f} %') for k,v in sorted(((k,v) for k,v in Z.items() if k.startswith('ks|')),key=lambda x:-x[1])[:12]]
