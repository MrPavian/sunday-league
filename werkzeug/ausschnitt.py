# Ausschnitte nebeneinander: python3 ausschnitt.py <Ziel> <Spalten> <bild:x:y> … (x, y als Anteil der Bildgröße; GR Breite des Ausschnitts)
import sys, os
from PIL import Image
out, cols, specs, g = sys.argv[1], int(sys.argv[2]), sys.argv[3:], int(os.environ.get('GR', 200))
h = g * 5 // 6; W = Image.new('RGB', (cols * 480, -(-len(specs) // cols) * 400))
for i, s in enumerate(specs):
    f, x, y = s.rsplit(':', 2); im = Image.open(f).convert('RGB'); w, H = im.size
    a = max(0, min(w - g, int(float(x) * w) - g // 2)); b = max(0, min(H - h, int(float(y) * H) - h // 2))
    W.paste(im.crop((a, b, a + g, b + h)).resize((480, 400), 0), ((i % cols) * 480, (i // cols) * 400))
W.save(out)
