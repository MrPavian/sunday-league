R='/home/user/sunday-league/src/'
def ed(f,subs):
    s=open(R+f).read()
    for a,b in subs:
        assert s.count(a)==1,(f,a[:80],s.count(a)); s=s.replace(a,b)
    open(R+f,'w').write(s)
ed('render/venues/stands.js',[
 ("sitting: seated, jitter: 0.3 })) {","sitting: seated, jitter: 0.3, ...(seated ? { depth: 1.2, rise: 0.5, skew: Math.SQRT2 } : null) })) {"),
 ("facing: 0 }); // zur Kamera wie im Pokalstadion: die schlanken Figuren sind flach, von der Seite unsichtbar","facing: seated ? (-s * Math.PI) / 4 : 0 }); // schräg zum Feld (skew): Die schlanken Figuren sind flach, von der Seite unsichtbar"),
 ("root.add(box(len, y0, 1.4, WALL, 0, y0 / 2, z0 + 0.6)); // Sockel mit Eingängen","root.add(box(len, y0 - 0.15, 1.4, WALL, 0, (y0 - 0.15) / 2, z0 + 0.6)); // Sockel mit Eingängen, oben Platz für die Füße der ersten Reihe"),
])
ed('render/venues/stadium.js',[
 ("y: 0.5 + r * 0.55, sitting: true }));","y: 0.5 + r * 0.55, sitting: true, facing: (-s * Math.PI) / 4, depth: 1.2, rise: r ? 0.55 : 0.5, skew: Math.SQRT2 })); // schräg zum Feld"),
])
ed('render/venues/lawn.js',[("z: bz - 0.2, facing: 0 });","z: bz - 0.36, facing: 0 });")])
ed('career/career.js',[("  if (match.referee) match.officials = officialsFor(career.level); // Gespann nach der Liga (referees.js)","  if (match.referee && pitch.offside) match.officials = officialsFor(career.level); // Gespann nach der Liga (referees.js), nicht in der Halle")])
ed('render/crowd.js',[
 ("// beim Aufspringen steht. Ohne beides sitzt man mitten auf der Fläche und steht dort auf.\n","// beim Aufspringen steht. Ohne beides sitzt man mitten auf der Fläche und steht dort auf. skew (≥ 1): Blick schräg zur Stufe, 1/cos des\n// Winkels – bis zur Kante ist es entsprechend weiter (Kurven).\n"),
 ("sitting = false, depth = 0, rise = 0 } = {}) {","sitting = false, depth = 0, rise = 0, skew = 1 } = {}) {"),
 ("fwd: depth ? depth / 2 - EDGE : 0, rise,","fwd: depth ? (depth / 2) * skew - EDGE : 0, out: STEP_OUT * skew, rise,"),
 ("jitter = 0.25, dz = 0, depth = 0, rise = 0 }) {","jitter = 0.25, dz = 0, depth = 0, rise = 0, skew = 1 }) {"),
 ("sitting, depth, rise }));","sitting, depth, rise, skew }));"),
 ("(!sit && s.rise ? STEP_OUT : 0);","(!sit && s.rise ? s.out : 0);"),
 ("      want = Math.max(-YAW_MAX, Math.min(YAW_MAX, Math.atan2(Math.sin(d), Math.cos(d))));\n","      want = Math.max(-YAW_MAX, Math.min(YAW_MAX, Math.atan2(Math.sin(d), Math.cos(d))));\n      if (this.lite && Math.abs(s.facing) < 1.2) want = Math.max(-EDGE_ON - s.facing, Math.min(EDGE_ON - s.facing, want));\n"),
 ("const YAW_EASE = 0.3;","const EDGE_ON = 1; // weiter dreht sich eine schlanke (flache) Figur nicht von der Kamera weg (rad), sonst sähe man nur ihre Kante\nconst YAW_EASE = 0.3;"),
])
