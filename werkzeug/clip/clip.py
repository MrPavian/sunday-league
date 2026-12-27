import json,sys,re
for f in sys.argv[1:]:
    r=json.load(open(f)); n=r['samples']; print('=====',f,'Proben',n,r['figN'])
    for k,e in sorted(r['S'].items(),key=lambda x:(x[0].split('|')[0],-x[1]['n'])):
        if k.startswith('NAH'): print('  ',k,e['n']); continue
        print(f"  {k}  n={e['n']} ({100*e['n']/n:.1f} %) max {100*e['max']:.0f} cm  {e['ex']}")
    from collections import Counter
    c=Counter((z[0],z[1],z[2]) for z in r['Z']); print('  ZUSCHAUER',len(r['Z']))
    for k,v in c.most_common(12): print('    ',v,k,[z[3:] for z in r['Z'] if tuple(z[:3])==k][0])
    print('  BAUTEN',len(r['B']))
