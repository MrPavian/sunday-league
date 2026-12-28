# Vergleichsbogen aus annahmefilm.mjs: je Szene zwei Zeilen (a = bisher, b = neu). python3 bogen.py <Ordner> <Bild.png> <Bildnummern,…>
from PIL import Image
import os, sys
d, out, F = sys.argv[1] + '/', sys.argv[2], [int(x) for x in sys.argv[3].split(',')]
n = min(4, len([f for f in os.listdir(d) if f[0] == 'a']) // 52); w = 1600 // len(F); s = Image.new('RGB', (len(F) * w, 2 * n * w))
for h in range(n):
    for i, f in enumerate(F):
        for j, c in enumerate('ab'): s.paste(Image.open(f'{d}{c}{h*52+f:04d}.jpg').resize((w, w)), (i * w, (h * 2 + j) * w))
s.save(out); print(n, s.size)
