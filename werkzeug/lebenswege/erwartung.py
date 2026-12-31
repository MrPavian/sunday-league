import re,sys
q={}
for l in open(sys.argv[1]):
    m=re.match(r'\s*(\d+)\s+(0\.\d+)\s+(0\.\d+)\s',l)
    if m and int(m[1]) not in q: q[int(m[1])]=float(m[2])
S={'Saison 5':('33 34 35 35 35 36 36 36 38 39 39 39 40 42','35 37 39 41 42 43 44 45 46 47 47 48','42 46 47'),
'Saison 14':('34 35 36 36 36 36 36 39 40 40 40 42 44 44','36 36 36 37 38 39 39 41 41 42 42 43 43 43 44 45 45 46 46 46 46 46 46 47 47 47 47 48 48 49 49 50 50 50 50 51 51 52 52 52 52 52 53 53 53 54 54 55 55 56 56 57','51 55 56')}
for k,(ah,eh,am) in S.items():
    s=[sum(q[int(a)] for a in x.split()) for x in (ah,eh,am)]
    print(k,'Alte Herren %.4f Ehemalige %.4f Ämter %.4f'%tuple(s),'zusammen (Ämter in Ehemaligen enthalten?) %.3f je Saison → alle %.0f Saisons'%(s[0]+s[1],1/(s[0]+s[1])))
