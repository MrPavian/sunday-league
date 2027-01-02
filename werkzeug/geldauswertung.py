# Geldteile aus PM-04 auswerten: python3 -I geldauswertung.py <Ordner aus geldlauf.sh>
import json, sys, glob, os, collections, statistics as st
d = sys.argv[1]; runs = {}
for f in glob.glob(d + '/*.json'):
    v, b, s, l = os.path.basename(f)[:-5].rsplit('-', 3); runs[(v, b, int(s), int(l))] = json.load(open(f))
V = ['aus', 'lohn', 'grenze', 'praemie', 'lohn,grenze,praemie']
def werte(d):
    J, R = d['jahre'], d['rows']; n = len(J)
    return dict(ein=sum(j['ein'] for j in J)/n, trainer=-sum(j['trainer'] for j in J)/n, praemie=sum(j['praemie'] for j in J)/n,
        zuschuss=sum(j['zuschuss'] for j in J)/n, zj=sum(j['zuschuss'] > 0 for j in J), abzug=sum(j['abzug'] for j in J)/n, minus=sum(r['min'] < 0 for r in R)/n*100,
        ende=R[-1]['Kasse1'], neu=sum(r['neue Trainer'] for r in R)/n, ab=sum(r['abgewählt'] for r in R), liga=sum(r['L'] for r in R)/n, fehler=len(d['fehler']))
W = {k: werte(x) for k, x in runs.items()}
kop = ['ein', 'trainer', 'praemie', 'zuschuss', 'zj', 'abzug', 'minus', 'neu', 'ab', 'liga', 'ende', 'fehler']
print('je Saison im Mittel; zj = Saisons mit Ausgleich, minus = % Saisons mit leerer Kasse, ab = Abwahlen gesamt')
for l in [0, 9, 10, 11, 12]:
    print('\nalle Startligen' if not l else f'\nStartliga {l}'); print(f"{'':22}{'n':>3}" + ''.join(f'{k:>11}' for k in kop))
    for v in V:
        x = [w for k, w in W.items() if k[0] == v and (not l or k[3] == l)]
        if x: print(f'{v:22}{len(x):>3}' + ''.join(f"{(sum if k in ('ab','fehler','zj') else st.mean)([w[k] for w in x]):>11,.1f}" if k in ('abzug','minus','neu','liga','zj') else f"{(sum if k in ('ab','fehler') else st.mean)([w[k] for w in x]):>11,.0f}" for k in kop))
