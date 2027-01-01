// Pfosten/Latte/Torlinie: Treffer, die die Geometrie verlangt, gegen Treffer, die die Simulation meldet
const R = process.argv[2]; const { stepBall, createBall, BALL_RADIUS } = await import(R + '/src/sim/ball.js'); const { PITCHES } = await import(R + '/src/sim/pitch.js'); const P = PITCHES.grossfeld;
const hl = P.halfLength, gw = P.goalHalfWidth, gh = P.goalHeight, r = BALL_RADIUS + 0.06; let s = 7; const rnd = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
console.log('Großfeld: Torhälfte', gw, 'Höhe', gh, 'Linie', hl);
for (const v of [10, 15, 20, 25, 30]) {
  const o = { soll: 0, pfosten: 0, tor: 0, aus: 0 }, L = { soll: 0, latte: 0, tor: 0, aus: 0 }, G = { n: 0, falsch: 0, nein: 0 };
  for (let i = 0; i < 20000; i++) {
    // Pfosten: gerader Schuss auf Höhe 1 m, Ziel in der Linie gleichverteilt um den Pfosten ±0,15 m
    const ang = (rnd() - 0.5) * 1.0, off = (rnd() - 0.5) * 0.3, d0 = 4 + rnd(); const b = createBall(); b.hop = false; b.noBumps = true; b.noNet = true;
    const vx = v * Math.cos(ang), vz = v * Math.sin(ang); b.vel = { x: vx, y: 0, z: vz }; const t = d0 / vx; b.pos = { x: hl - d0, y: 1.2, z: gw + off - vz * t }; b.vel.y = 9.81 * t / 2; 
    // kleinster Abstand der geraden Bahn zur Pfostenachse
    const c = Math.abs(off * Math.cos(ang)); if (c < r * 0.95) { o.soll++; let ev = null; for (let k = 0; k < 60 && !ev; k++) ev = stepBall(b, P, 1 / 60); if (ev?.type === 'post') o.pfosten++; else if (ev?.type === 'goal') o.tor++; else o.aus++; }
    // Torlinie: schräg knapp neben den Pfosten (Ballmitte 0,18–0,5 m innen oder außen) – Ergebnis muss Tor bzw. Aus sein
    const w = 0.18 + rnd() * 0.32, inn = rnd() < 0.5; const e = createBall(); e.noBumps = true; e.noNet = true; e.vel = { x: vx, y: 9.81 * t / 2, z: vz }; e.pos = { x: hl - d0, y: 1.2, z: gw + (inn ? -w : w) - vz * t };
    if (w * Math.cos(ang) > r * 1.05) { G.n++; let ev = null; for (let k = 0; k < 60 && !ev; k++) ev = stepBall(e, P, 1 / 60); if (ev?.type === 'post') G.falsch++; else if ((ev?.type === 'goal') !== inn) G.nein++; }
    // Latte: waagerecht auf Höhe der Latte ±0,15
    const oy = (rnd() - 0.5) * 0.3; const l = createBall(); l.noNet = true; l.vel = { x: v, y: 0, z: 0 }; const tt = d0 / v; l.vel.y = 9.81 * tt / 2; l.pos = { x: hl - d0, y: gh + oy, z: 1 }; if (Math.abs(oy) < r * 0.9) { L.soll++; let ev = null; for (let k = 0; k < 60 && !ev; k++) ev = stepBall(l, P, 1 / 60); if (ev?.type === 'bar') L.latte++; else if (ev?.type === 'goal') L.tor++; else L.aus++; }
  }
  const p = (x, n) => (100 * x / n).toFixed(0) + ' %';
  console.log(v, 'm/s | Pfostentreffer erkannt', p(o.pfosten, o.soll), 'durch ins Tor', p(o.tor, o.soll), 'durch ins Aus', p(o.aus, o.soll), '| Latte erkannt', p(L.latte, L.soll), 'Tor', p(L.tor, L.soll), 'Aus', p(L.aus, L.soll), '| knapp daneben/drin: falscher Pfosten', p(G.falsch, G.n), 'Tor/Aus vertauscht', p(G.nein, G.n));
}
