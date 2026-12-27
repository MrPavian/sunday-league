import json,sys,collections
S=collections.Counter()
L=0
for l in sys.stdin: d=json.loads(l);L=max(L,d.pop('lang'));S.update(d)
n=S['spiele'];print(f"{sys.argv[1]:4} {n} Spiele | Kraft am Ende {100*S['kraft']/S['kraftN']:.1f} % | je Spiel: Fouls {S['foul']/n:.1f}, Elfmeter {S['elf']/n:.2f}, Abseits {S['abseits']/n:.1f}, Ecken {S['ecke']/n:.1f}, Laufweg {S['km']/n:.1f} km | zwei Mitspieler näher als 0,6 m: {S['eigen']/n:.1f} s je Spiel (längste {L:.1f} s), zwei Gegner: {S['geg']/n:.1f} s")
