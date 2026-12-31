# Grundton und Länge je Gruppe des Stadionsprechers. python -I sprecherton.py <Repo> <de|en> <Arbeitsordner mit wav>
import json, sys, os
import numpy as np, soundfile as sf
repo, lang, work = sys.argv[1:4]; idx = json.load(open(f'{repo}/src/audio/stimmen/sprecher-{lang}.json')); i = 0
def f0(a, sr):
    out = []
    for k in range(0, len(a) - 1200, 480):
        w = a[k:k + 1200] * np.hanning(1200)
        if np.abs(w).max() < 0.1: continue
        c = np.correlate(w, w, 'full')[1199:]; lo, hi = sr // 420, sr // 70; j = lo + int(np.argmax(c[lo:hi]))
        if c[j] > 0.45 * c[0]: out.append(sr / j)
    return out
for g, items in idx.items():
    F, L, P = [], [], []; step = max(1, len(items) // 40)
    for k, (t, size) in enumerate(items):
        if k % step == 0:
            a, sr = sf.read(f'{work}/{lang}_{i + k}.wav', dtype='float32'); F += f0(a, sr); L.append(len(a) / sr); P.append(np.abs(a).max())
    i += len(items); print(f'{g:8} {len(items):5}  Grundton {np.median(F):4.0f} Hz ({np.percentile(F, 10):.0f}–{np.percentile(F, 90):.0f}), Länge {np.mean(L):.2f} s (kürzeste {min(L):.2f}), Spitze {max(P):.2f}, {sum(s for _, s in items) / 1024:.0f} KB')
