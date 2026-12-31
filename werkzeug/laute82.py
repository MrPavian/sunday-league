# Wie das deutsche Modell Namen und Vereine liest: Lautschrift und nicht darstellbare Laute. python -I laute82.py <tiny-voca-de> < Zeilen
import os, sys
os.environ['TINY_VOCA_FRONTEND'] = 'de'; os.environ['TINY_VOCA_DE_REVISION'] = '3'; sys.path.insert(0, sys.argv[1] + '/src')
from tiny_voca.text import phonemize, SYMBOLS
for line in sys.stdin.read().split('\n'):
    if line:
        ids = phonemize(line).ids; print(line, '→', ''.join(SYMBOLS[i] for i in ids if SYMBOLS[i] not in ('<bos>', '<eos>')).replace('<sp>', ' '), '  !!' if any(SYMBOLS[i] == '<unk>' for i in ids) else '')
