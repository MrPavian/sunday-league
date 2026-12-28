o={}
for k in range(3):
    for l in open('/tmp/claude-0/s/856900208832/scratchpad/regie/nb%d.txt'%k):
        x=l.split()
        if len(x)==4: t,w,d,v=map(int,x); o.setdefault(t,[]).append(((3*w+d)/(w+d+v),w+d+v))
for t,v in sorted(o.items()):
    p=sorted(x[0] for x in v if x[1]>=4); n=len(p); q=lambda f:p[int(f*(n-1))]
    print('Stufe',t,'Saisons',n,'Spiele %.1f'%(sum(x[1] for x in v)/len(v)),'10%% %.2f 20%% %.2f Mitte %.2f 80%% %.2f'%(q(.1),q(.2),q(.5),q(.8)),'| unter Mitte*0,5: %.0f%%'%(100*sum(x<q(.5)*.5 for x in p)/n))
