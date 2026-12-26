import json,glob,math,sys
D=lambda a,b:math.hypot(a[0]-b[0],a[1]-b[1]);q=lambda v,p:sorted(v)[int(p*len(v))] if v else 0
def seg(o,a,b):
    dx,dz=b[0]-a[0],b[1]-a[1];L=dx*dx+dz*dz or 1;t=max(0,min(1,((o[0]-a[0])*dx+(o[1]-a[1])*dz)/L));return math.hypot(o[0]-a[0]-t*dx,o[1]-a[1]-t*dz)
