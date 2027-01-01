import sys,re
want=['S','L','Platz','Kasse1','KasseWL','min','Rückhalt','Stimmung','Kader','Gegner','Alter','Zuschauer','neue Trainer','abgewählt','Versamml.','bekannt','Bauten','Büro','Amtsalter','Ära','KB','ms']
for f in sys.argv[1:]:
    t=open(f).read()
    if 'Rechenzeit' not in t: print(f,'noch nicht fertig'); continue
    print('=====',f.split('/')[-1]); lines=t.split('\n')
    cols=[x.strip() for x in [l for l in lines if '(index)' in l][0].strip('│').split('│')]
    idx=[cols.index(w) for w in want]
    print(' '.join(w[:5].rjust(5) for w in want))
    for l in lines:
        if 'groesste' in l: break
        if re.match(r"│ \d+ +│ \d+ +│ \d+ +│ '",l):
            c=[x.strip().strip("'") for x in l.strip('│').split('│')]
            print(' '.join(c[i].rjust(5) for i in idx))
    s=[k for k,l in enumerate(lines) if 'groesste' in l]
    if s: print('\n'.join(re.sub(' +',' ',l)[:330] for l in lines[s[0]:s[0]+7]))
    i=[k for k,l in enumerate(lines) if l.startswith('Ären')][0]
    print('\n'.join(x[:int(700)] for x in lines[i:])); print()
