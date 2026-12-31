# Grundton je Stimme und Lage, Pegel, Übersteuerung; dazu Hörproben. python -I rufton.py <Arbeitsordner> <Ausgabe>
import sys, numpy as np, soundfile as sf
w, o = sys.argv[1:]; V = ['tief', 'kraeftig', 'normal', 'jung', 'hektisch', 'meckernd', 'ruhig']
def f0(a, sr):
    out = []
    for i in range(0, len(a) - 1200, 600):
        x = a[i:i + 1200] * np.hanning(1200)
        if np.abs(x).max() < .08: continue
        c = np.correlate(x, x, 'full')[1199:]; lo, hi = sr // 450, sr // 80; k = lo + int(np.argmax(c[lo:hi]))
        if c[k] > .45 * c[0]: out.append(sr / k)
    return np.median(out) if out else float('nan')
for l in ('de', 'en'):
    A = []; t = 0
    for k in (0, 1):
        al = []
        for n, v in enumerate(V):
            p = []; peak = 0
            for i in range(18):
                a, sr = sf.read(f'{w}/{l}_{k}_{v}_{i}_f.wav'); b, _ = sf.read(f'{w}/{l}_{k}_{v}_{i}_f_in.wav'); p.append(f0(b, sr)); peak = max(peak, np.abs(a).max())
            al += p; start = t
            for i in (0, 3 + n % 3, 6 + (n + 1) % 3, 9 + (n + 2) % 3)[k:k + 3]:
                a, sr = sf.read(f'{w}/{l}_{k}_{v}_{i}_f.wav', dtype='float32'); A += [a, np.zeros(int(sr * .3), np.float32)]; t += len(a) / sr + .3
            A.append(np.zeros(int(sr * .5), np.float32)); t += .5
            print(l, 'tiefer' if k == 0 else 'höher ', v.ljust(9), f'{np.nanmedian(p):.0f} Hz', f'Spitze {peak:.2f}', f'Probe {int(start // 60)}:{int(start % 60):02d}')
        print(l, 'Lage', k, 'Mitte aller Rufe', round(float(np.nanmedian(al))), 'Hz')
    sf.write(f'{o}/hoerprobe14_{l}.wav', np.concatenate(A), sr)
