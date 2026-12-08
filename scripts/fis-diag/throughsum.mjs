const S = {}; for (const l of (await import('node:fs')).readFileSync(0, 'utf8').trim().split('\n')) for (const [k, v] of Object.entries(JSON.parse(l))) S[k] = (S[k] ?? 0) + v;
const g = S.games, pc = (a, b) => (b ? (100 * a / b).toFixed(1) + ' %' : '–');
console.log(`Spiele ${g}  Schüsse je Spiel ${(S.allShots / g).toFixed(1)}, aus dem Strafraum ${pc(S.allShotsIn, S.allShots)}`);
console.log(`Steilpässe je Spiel ${(S.thr / g).toFixed(1)}  gelupft ${pc(S.lofted, S.thr)}  von Stürmer/Mittelfeld/Abwehr ${pc(S.fromFwd, S.thr)} / ${pc(S.fromMid, S.thr)} / ${pc(S.fromDef, S.thr)}`);
console.log(`  Abstand zum Tor: Passgeber ${(S.dFrom / S.thr).toFixed(1)} m, letzte Linie ${(S.dLine / S.thr).toFixed(1)} m`);
console.log(`  angekommen ${pc(S.ok, S.thr)}  abgefangen Feld ${pc(S.int_field, S.thr)}  TW ${pc(S.int_gk, S.thr)}  Abseits ${pc(S.offside, S.thr)}  Aus ${pc(S.out, S.thr)}  sonst ${pc(S.other, S.thr)}`);
console.log(`  angekommen: Abstand zum Tor bei Annahme ${(S.recvD / Math.max(1, S.okN)).toFixed(1)} m, Annahme im Strafraum ${pc(S.toBoxPt, S.ok)}`);
console.log(`  danach (≤ 6 s): Strafraum mit Ball ${pc(S.box, S.ok)}  Schuss ${pc(S.shot, S.ok)} (im Strafraum ${pc(S.shotIn, S.shot)})  Tor ${pc(S.goal, S.ok)}  je Spiel Tore ${(S.goal / g).toFixed(2)}`);
