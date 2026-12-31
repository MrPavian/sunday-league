import json,glob,sys
A=[]
for f in sorted(glob.glob(sys.argv[1]+'/*.json')):
    try: M=json.load(open(f))
    except Exception as e: print(f,'nicht lesbar');continue
    t=[(m['home_score'],m['away_score']) for m in M];A+=t if len(t)>200 else []
    s=[a+b for a,b in t];n=len(s);print(f.split('/')[-1],n,'Tore %.2f, 0-1 %.1f %%, 5+ %.1f %%, unentsch. %.1f %%'%(sum(s)/n,100*sum(x<2 for x in s)/n,100*sum(x>4 for x in s)/n,100*sum(a==b for a,b in t)/n))
s=[a+b for a,b in A];n=len(s);print('zusammen',n,'Tore %.2f, 0-1 %.1f %%, 5+ %.1f %%, unentsch. %.1f %%'%(sum(s)/n,100*sum(x<2 for x in s)/n,100*sum(x>4 for x in s)/n,100*sum(a==b for a,b in A)/n))
