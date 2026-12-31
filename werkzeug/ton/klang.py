# klang.py <a.wav> ...: Lautstärke, Stereobreite (1 - Korrelation L/R) und Nachklang je Datei, je 0,25-s-Fenster
import sys, wave, array, math
for f in sys.argv[1:]:
    w = wave.open(f); a = array.array('h', w.readframes(w.getnframes())); L, R = a[0::2], a[1::2]; n = w.getframerate() // 4
    ll = sum(x*x for x in L); rr = sum(x*x for x in R); lr = sum(x*y for x, y in zip(L, R))
    db = lambda s, k: 10*math.log10(max(1e-9, s/k/32768**2))
    print(f, 'gesamt %.1f dB' % db(ll+rr, 2*len(L)), 'Korrelation L/R %.2f' % (lr/math.sqrt(ll*rr)), 'Spitze %.2f' % (max(map(abs, a))/32768), 'übersteuert', sum(abs(x) >= 32767 for x in a))
    print('  dB je 0,25 s:', ' '.join('%.0f' % db(sum(x*x for x in L[i:i+n])+sum(x*x for x in R[i:i+n]), 2*n) for i in range(0, len(L)-n+1, n)))
