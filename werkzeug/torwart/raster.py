import json
L=[]
for d in(6,11,16,22,28):
    for w in(0,30,60):
        for z in(-.9,-.5,0,.5,.9): L.append([d,w,z,.5,20,.6])
for d,w,z in((11,0,.5),(16,30,.9),(22,0,.9)):
    L+=[[d,w,z,h,20,.6] for h in(.15,1.2,1.8,2.2)]+[[d,w,z,.5,v,.6] for v in(12,16,24,28)]+[[d,w,z,.5,20,k] for k in(.3,.45,.75,.95)]
json.dump(L,open('raster.json','w'));print(len(L))
