// Ball annehmen statt sofort weiterleiten, abbremsen vor dem Rückpass (docs/TAKTIK-KERN-16-BALLANNAHME.md). Schalter TAKE, an seit
// 2026-12-26 (Nutzerentscheid). Nur Großfeld. Vergleich: Metrica Sample Data, 2 echte Spiele mit allen Laufwegen, 1.250 Pässe nach einer Annahme.
//   Annehmen: Der Empfänger spielt nur so oft direkt weiter (binnen 0,3 s) wie echte Spieler beim gleichen Abstand des nächsten Gegners;
//             sonst nimmt er den Ball mit und entscheidet nach think s. Echt 21 % direkt, vorher im Spiel 60 %.
//     at     – Abstand des nächsten Gegners (m), Mitte der ausgezählten Klassen unter 3 / 3–5 / 5–8 / über 8 m
//     direct – Anteil Direktspiel je Klasse (gemessen, echt)
//     think  – Zeit bis zur Entscheidung (s), Spielwert: etwa die Hälfte der echten Zeit am Ball; ± spread. Mit Gegner im Anmarsch
//              entscheidet er früher (decide.js pressComing).
//   Abbremsen (turn): Liegt das Ziel mehr als angle Grad neben der Laufrichtung, wird erst auf v m/s abgebremst, dann gespielt; der Auftrag
//             gilt wait s. Pässe im Lauf nach hinten (über 100°) echt 5,6 % aller Pässe, vorher 13,3 %. Spielwerte.

export const TAKE = { on: true, at: [2.5, 4, 6.5, 10], direct: [0.59, 0.36, 0.19, 0.05], think: [0.45, 0.45, 0.55, 0.8], spread: 0.5, turn: { on: true, angle: 110, v: 1, wait: 1 } };

const big = (m) => (m.pitch.base ?? m.pitch.id) === 'grossfeld';

// Wert zur Entfernung d, zwischen den Klassenmitten linear.
function at(d, Y) {
  const X = TAKE.at;
  if (d <= X[0]) return Y[0];
  for (let i = 1; i < X.length; i++) if (d < X[i]) return Y[i - 1] + ((Y[i] - Y[i - 1]) * (d - X[i - 1])) / (X[i] - X[i - 1]);
  return Y[Y.length - 1];
}

// Einmal je angenommenem Pass eines Mitspielers: 0 = direkt weiterspielen, sonst Sekunden bis zur Entscheidung.
export function takeTime(m, p) {
  if (!TAKE.on || !big(m)) return 0;
  const lp = m.lastPass;
  if (!lp || lp.team !== p.team || lp.playerId === p.id || p.tookPass === lp) return 0;
  p.tookPass = lp;
  let near = Infinity;
  for (const o of m.players) if (o.team !== p.team && o.role !== 'gk' && o.state === 'normal') near = Math.min(near, Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z));
  if (m.rng.chance(at(near, TAKE.direct))) return 0;
  return at(near, TAKE.think) * (1 + TAKE.spread * (2 * m.rng.next() - 1));
}

// Muss p vor einem Pass zu t erst abbremsen? Nicht beim Torwart, beim Standard oder aus der Hand.
export function mustTurn(m, p, t) {
  const T = TAKE.turn;
  if (!TAKE.on || !T.on || !big(m) || p.id === m.controlledId || p.role === 'gk' || m.setPiece?.takerId === p.id || m.ball.holder === p.id) return false;
  const v = Math.hypot(p.vel.x, p.vel.z);
  if (v < T.v) return false;
  const dx = t.pos.x - p.pos.x, dz = t.pos.z - p.pos.z;
  return dx * p.vel.x + dz * p.vel.z < Math.cos((T.angle * Math.PI) / 180) * v * Math.hypot(dx, dz);
}
