// Wahrnehmung (FIS 2.0 Schritt 6, docs/FIS-2.0-01-ARCHITEKTUR.md Abschnitt 6.1; Kompendium 1.2, 16.1 „keine Allwissenheit“).
// Schalter PERCEPTION (aus = Passwahl sieht alle Spieler exakt, wie vorher, bitgleich).
//
// Was sieht der Ballführende, wenn er den Pass wählt (options.js choosePassTarget)? Nur für die KI (nicht der gesteuerte Spieler,
// nicht der Torwart), nur ohne festen Adressaten, ohne Zielzone (Ecke, weiter Einwurf) und ohne Befreiungsschlag.
//   Blickfeld: Wer innerhalb von fov/2 um die Blickrichtung (p.facing) und innerhalb der Reichweite steht, wird jetzt gesehen –
//              an seiner wirklichen Stelle.
//   Schulterblick: Was hinter ihm ist, kennt er nur vom letzten Schulterblick – an der Stelle von damals (höchstens memory s alt,
//              sonst gar nicht). Schulterblicke alle scanMin…scanMax s je nach Übersicht (vision), unter Druck seltener (scanPress).
//   Erkennen: Auch Gesehenes wird mit einer Chance übersehen – mehr bei Entfernung, wenig Übersicht, Druck und wenn ein anderer
//              Spieler in der Sichtlinie steht (Sichtbehinderung, Kompendium 1.2).
// Alle Werte sind Modellannahmen (Spielwerte), keine Messwerte. Zufall: eigener Hash aus Seed, Spielern und Zeitfenster
// (Nutzerentscheid E1) – der Zufallsstrom des Spiels bleibt unberührt.
import { dist2d, len } from '../core/math.js';
import { distToSegment } from './players.js';
import { pressureOn } from './profiles.js';

// Unterschalter (Schritt 6 Teil 2, je einzeln gemessen): decide – auch die Frage, ob gepasst wird (freier Mann, Steilpass in
// ai/decide.js), richtet sich nach der Wahrnehmung, nicht nur das Ziel; rush – Druck verkürzt die Bedenkzeit um rush · Druck
// (Kompendium 1.2: unter Druck weniger Zeit für die Verarbeitung). Spielwerte.
export const PERCEPTION = { on: false, fov: 200, range: [25, 55], scanMin: 0.4, scanMax: 1.2, scanPress: 0.5, memory: 2, miss: 0.25, block: 0.5, every: 0.1, decide: false, rush: 0 };

// Gleichverteilt 0…1 aus Seed und Kennungen (FNV-1a), ohne m.rng.
function hrand(m, ...keys) {
  const s = `${m.seed ?? 1}|${keys.join('|')}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
  return h / 4294967296;
}

// Positionen für Schulterblicke: alle every s ein Abbild, memory s lang (je Schritt aus ai/team.js, nur mit Schalter).
export function recordPositions(m) {
  if (!PERCEPTION.on) return;
  const h = (m.seenHist ??= []);
  if (h.length && m.time - h[h.length - 1].t < PERCEPTION.every - 1e-9) return;
  h.push({ t: m.time, pos: new Map(m.players.map((q) => [q.id, { x: q.pos.x, z: q.pos.z }])) });
  while (h.length && m.time - h[0].t > PERCEPTION.memory + 0.2) h.shift();
}

// Wahrnehmung für diesen Pass oder null (alles sichtbar).
export function perceptionFor(m, p, a, zone) {
  if (!PERCEPTION.on || p.id === m.controlledId || p.role === 'gk' || a.targetId || zone || a.clear) return null;
  return perceive(m, p);
}

// { mates, opps }: wahrgenommene Spieler; wer nur aus dem Gedächtnis bekannt ist, steht als Stellvertreter (gleiche Kennung,
// Stelle von damals, ohne Bewegung) in der Liste.
export function perceive(m, p) {
  const P = PERCEPTION;
  const v = Math.min(1, Math.max(0, p.attrs.vision ?? 0.5));
  const pr = pressureOn(m, p);
  const range = P.range[0] + (P.range[1] - P.range[0]) * v;
  const cosHalf = Math.cos((P.fov / 2) * (Math.PI / 180));
  const scan = (P.scanMax - (P.scanMax - P.scanMin) * v) * (1 + P.scanPress * pr);
  const off = hrand(m, p.id, 'scan') * scan;
  const since = (((m.time - off) % scan) + scan) % scan;
  const scanT = m.time - since;
  const hist = m.seenHist ?? [];
  let snap = null;
  for (let i = hist.length - 1; i >= 0; i--) if (hist[i].t <= scanT + 1e-9) { snap = hist[i]; break; }
  const bucket = Math.floor(m.time * 2);
  const mates = [], opps = [];
  for (const q of m.players) {
    if (q === p) { mates.push(q); continue; }
    const dx = q.pos.x - p.pos.x, dz = q.pos.z - p.pos.z;
    const d = len(dx, dz) || 1e-6;
    const inView = (dx * p.facing.x + dz * p.facing.z) / d >= cosHalf && d <= range;
    let seen = null;
    if (inView) {
      const blocked = m.players.some((o) => o !== q && o !== p && dist2d(o.pos, p.pos) < d && distToSegment(o.pos, p.pos, q.pos) < P.block);
      const miss = P.miss * (d / range) * (1.5 - v) * (1 + pr) * (blocked ? 2 : 1);
      if (hrand(m, p.id, q.id, bucket) >= miss) seen = q;
    } else if (snap && m.time - snap.t <= P.memory) {
      const at = snap.pos.get(q.id);
      if (at) {
        const ghost = Object.create(q);
        ghost.pos = { x: at.x, y: q.pos.y, z: at.z };
        ghost.vel = { x: 0, y: 0, z: 0 };
        seen = ghost;
      }
    }
    if (!seen) continue;
    (q.team === p.team ? mates : opps).push(seen);
  }
  return { mates, opps };
}

// Alle wahrgenommenen Spieler in einer Liste (Mitspieler, dann Gegner) – für ai/decide.js.
export function perceiveAll(m, p) {
  const v = perceive(m, p);
  return [...v.mates, ...v.opps];
}
