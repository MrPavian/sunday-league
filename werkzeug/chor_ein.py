def edit(p, pairs):
    s=open(p).read()
    for a,b in pairs:
        assert s.count(a)==1,(p,a,s.count(a)); s=s.replace(a,b)
    open(p,'w').write(s)
edit('src/audio/speakertext.js',[
("vor/nach Namen sachlich, ruf gerufener Vorname; verein ganze Vereine;\n// form","vor/nach Namen sachlich, ruf gerufener Vorname, chor von den Leuten\n// gerufener Nachname; verein ganze Vereine; form"),
("danke: 'Danke!', bitte: 'Bitte!',","danke: 'Danke!',"),
("    satz: [...new Set(","    chor: all(T.chor),\n    satz: [...new Set("),
("if (has('ruf', a) && has('nach', b)) add('ruf', a, PAUSE.call), add('nach', b, PAUSE.end, 1);","if (has('ruf', a) && has('chor', b)) add('ruf', a, PAUSE.call), add('chor', b, PAUSE.end, 1);"),
("    if (has('ruf', a) && has('nach', b)) {","    if (has('ruf', a) && has('chor', b)) {"),
("add('ruf', a, PAUSE.call), add('nach', b, PAUSE.end, loud);","add('ruf', a, PAUSE.call), add('chor', b, PAUSE.end, loud);"),
("joy('danke', PAUSE.call), joy('bitte', PAUSE.end, 1.3);","joy('danke', PAUSE.call), add('chor', T.chor.bitte, PAUSE.end, 1.3);"),
("  const joy = (key, gap = PAUSE.end, fans = 0) => add('jubel', pick([T.jubel[key]].flat()), gap, fans);","  const joy = (key, gap = PAUSE.end) => add('jubel', pick([T.jubel[key]].flat()), gap);"),
])
s=open('src/audio/speakertext.js').read(); i=s.index("    satz: {"); s=s[:i]+"    chor: { bitte: 'Bitte!' },\n"+s[i:]; i=s.index("    satz: {", s.index("  en: {")); s=s[:i]+"    chor: {},\n"+s[i:]; open('src/audio/speakertext.js','w').write(s)
edit('scripts/stimmen/sprechertexte.mjs',[("ruf: list(first, '!'), verein","ruf: list(first, '!'), chor: [...list(fixedClips(lang).chor), ...list(last, '!')], verein")])
edit('scripts/stimmen/sprecher.py',[
("# Ein Sprecher, vier Tonlagen:","# Ein Sprecher, vier Tonlagen, dazu die Leute, die den Nachnamen zurückrufen (chor, im Spiel vielstimmig):"),
("'ruf': (0.72, 0.32, 1.45, 'excited')}","'ruf': (0.72, 0.32, 1.45, 'excited'), 'chor': (0.68, 0.15, 1.0, 'excited')}"),
("LEVEL, PEAK, SILENT, REST = {'jubel': 0.2, 'ruf': 0.2}","CROWD = 'highpass=f=150,lowpass=f=3900,acompressor=threshold=-20dB:ratio=4:attack=5:release=100:makeup=4'  # ohne Lautsprecher\nLEVEL, PEAK, SILENT, REST = {'jubel': 0.2, 'ruf': 0.2, 'chor': 0.2}"),
("    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{work}/{lang}_roh.wav', '-af', PA, '-ar', str(SR), f'{work}/{lang}_pa.wav'], check=True)\n    pa = sf.read(f'{work}/{lang}_pa.wav', dtype='float32')[0]; clips = []\n",
"""    def through(name, chain):
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{work}/{lang}_roh.wav', '-af', chain, '-ar', str(SR), f'{work}/{lang}_{name}.wav'], check=True)
        return sf.read(f'{work}/{lang}_{name}.wav', dtype='float32')[0]
    pa, crowd, clips = through('pa', PA), through('leute', CROWD), []
"""),
("        c = pa[a:b + 1200];","        c = (crowd if g == 'chor' else pa)[a:b + 1200];"),
])
edit('tests/stadionsprecher.test.js',[("!has('nach', b.join(' '))) unknown","!has('nach', b.join(' ')) || !has('chor', b.join(' '))) unknown"),("expect(['jubel', 'ruf'])","expect(['jubel', 'ruf', 'chor'])")])
