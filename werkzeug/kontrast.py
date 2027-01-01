# Farbabstand (CIEDE2000) Trikot gegen Boden aus den Bildern von kontrast.mjs: python3 kontrast.py <Ordner> [Grenze]
import sys, glob, json, os, math
import numpy as np
from PIL import Image
d, lim = sys.argv[1], float(sys.argv[2]) if len(sys.argv) > 2 else 20
def lab(c):
    c = np.asarray(c, float) / 255; c = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
    x = c @ np.array([[.4124, .2126, .0193], [.3576, .7152, .1192], [.1805, .0722, .9505]]) / np.array([.9505, 1, 1.089])
    f = np.where(x > .008856, np.cbrt(x), 7.787 * x + 16 / 116); return np.array([116 * f[1] - 16, 500 * (f[0] - f[1]), 200 * (f[1] - f[2])])
def de(p, q):
    L1, a1, b1 = p; L2, a2, b2 = q; C = (math.hypot(a1, b1) + math.hypot(a2, b2)) / 2; G = .5 * (1 - math.sqrt(C**7 / (C**7 + 25**7)))
    a1 *= 1 + G; a2 *= 1 + G; C1, C2 = math.hypot(a1, b1), math.hypot(a2, b2); h1, h2 = (math.degrees(math.atan2(b, a)) % 360 for a, b in ((a1, b1), (a2, b2)))
    dL, dC = L2 - L1, C2 - C1; dh = 0 if C1 * C2 == 0 else (h2 - h1 + 180) % 360 - 180; dH = 2 * math.sqrt(C1 * C2) * math.sin(math.radians(dh) / 2)
    L, C = (L1 + L2) / 2, (C1 + C2) / 2; h = h1 + h2 if C1 * C2 == 0 else (h1 + dh / 2) % 360
    T = 1 - .17 * math.cos(math.radians(h - 30)) + .24 * math.cos(math.radians(2 * h)) + .32 * math.cos(math.radians(3 * h + 6)) - .2 * math.cos(math.radians(4 * h - 63))
    Sl, Sc, Sh = 1 + .015 * (L - 50)**2 / math.sqrt(20 + (L - 50)**2), 1 + .045 * C, 1 + .015 * C * T
    R = -2 * math.sqrt(C**7 / (C**7 + 25**7)) * math.sin(math.radians(60 * math.exp(-((h - 275) / 25)**2)))
    return math.sqrt((dL / Sl)**2 + (dC / Sc)**2 + (dH / Sh)**2 + R * dC / Sc * dH / Sh)
rows = []
for f in sorted(glob.glob(d + '/*.json')):
    k = json.load(open(f)); im = np.array(Image.open(f[:-4] + 'png').convert('RGB')); n = os.path.basename(f)[:-5]
    xs = [o['a'][0] for o in k]; ys = [o['a'][1] for o in k]; y0, y1 = int(min(ys)), int(max(ys)) + 20
    g = np.concatenate([im[y0:y1, max(0, int(min(xs)) - 90):max(1, int(min(xs)) - 30)].reshape(-1, 3), im[y0:y1, int(max(xs)) + 60:int(max(xs)) + 130].reshape(-1, 3)]) # Boden links und rechts neben den Tafeln
    lum = g @ [.3, .6, .1]; o = np.argsort(lum); gs = [lab(np.median(g[o[int(a * len(o)):int(b * len(o))]], 0)) for a, b in ((.1, .4), (.35, .65), (.6, .9))]
    for q in k:
        x, yy = (int(v) for v in q['a']); c = np.median(im[yy - 3:yy + 4, x - 3:x + 4].reshape(-1, 3), 0); rows.append((min(de(lab(c), t) for t in gs), n, '%06x' % q['col']))
by = {}
for e, n, c in rows: by.setdefault(c, []).append((e, n))
print('Farbe  | kleinster Abstand | unter', lim, 'in')
for c, v in sorted(by.items(), key=lambda t: min(t[1])[0])[:28]: print(c, '%5.1f' % min(v)[0], min(v)[1], '|', sum(e < lim for e, _ in v), 'von', len(v), ':', ' '.join(f'{n}({e:.0f})' for e, n in sorted(v) if e < lim)[:170])
