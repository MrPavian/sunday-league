# Anliegen der langen Läufe: python3 anliegen90.py <Ordner>. Zählt nur die Amtszeit als Präsident.
import re,glob,json,sys
for f in sorted(glob.glob(sys.argv[1]+'/*.txt')):
    t=open(f).read(); m=re.search(r'Anliegen (\d+) verschiedene (\d+) häufigste (.*)',t)
    if not m: continue
    nn={int(k):v for k,v in json.loads(re.search(r'Neue Anliegen je Saison (\{.*?\})',t)[1]).items()}
    rows=[re.split(r'\s*│\s*',l.strip('│ ')) for l in t.split('\n') if l.startswith('│')]
    hd=next(r for r in rows if 'Kasse0' in r); R=[dict(zip(hd,r)) for r in rows if len(r)==len(hd) and r[1].isdigit()]
    pres=[int(r['S']) for r in R if r['Büro'].strip("'")=='P']; n=len(pres)
    bek=[(int(r['S']),r['bekannt'].strip("'")) for r in R if r['Büro'].strip("'")=='P']
    ta=re.search(r'Geschichten (.*)',t)[1]; tc=[len(x.split(': ')[1].split('/')) for x in ta.split(' | ') if ': ' in x]
    print(f.split('/')[-1][:-4],'| Präsident in',n,'Saisons | Anliegen',m[1],'=',round(int(m[1])/n),'je Saison | verschiedene',m[2],'| häufigste',', '.join(m[3].split(', ')[:3]),'| neu S1-3',sum(v for k,v in nn.items() if k<=3),'S4-10',sum(v for k,v in nn.items() if 4<=k<=10),'ab S11',sum(v for k,v in nn.items() if k>10),'| bekannt S2/5/10/15/20',[dict(bek).get(s) for s in (2,5,10,15,20)],'| Geschichten',len(tc),'je',min(tc),'-',max(tc),'mal')
    L=[r['L'] for r in R]; K=[int(r['Kasse1']) for r in R]; kb=[int(r['KB']) for r in R]
    print('    Liga S1/5/10/20/30',L[0],L[4],L[9],L[19],L[29],'| Kasse',K[0],K[4],K[9],K[19],K[29],'| KB',kb[0],kb[4],kb[9],kb[19],kb[29],'max',max(kb),'| abgewählt/entlassen',len(re.findall(r'"from"',re.search(r'Abwahl/Entlassung (.*)',t)[1])),'| Trainer',re.search(r'^Trainer (\d+)',t,re.M)[1],'| Platz eins',sum(r['Platz'].strip("'").startswith('1/') for r in R),'| niedrigste Kasse',min(int(r['min']) for r in R))
