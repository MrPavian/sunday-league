// Niemand steht im anderen (nur Darstellung, bitgleich; tests/spacing.test.js). Im Spiel hält die Simulation 0,55 m Abstand
// (actions.js separatePlayers), bei Standards, beim Torjubel und zum Schiri nicht: Bei Ecken auf kleinen Plätzen standen zwei Verteidiger
// auf demselben Fleck (gemessen 2026-12-27). Hier rücken die Figuren weich auseinander, höchstens um GAP.
import { clampPlayer } from '../sim/actions.js';

export const GAP = 0.52; // Mindestabstand der Körpermitten (m), knapp unter dem Abstand im Spiel: Dort verschiebt sich nichts
const RATE = 10; // Angleichen (1/s), Spielwert
const PASSES = 6;
const JUMP = 0.1; // ab so viel in einem Bild (m) ist es ein Ruck, kein Lauf
const REST = { x: 0, z: 0, tx: 0, tz: 0 };
const tmp = { pos: { x: 0, z: 0 }, vel: { x: 0, z: 0 } };

export class Spacing {
  constructor() {
    this.off = new Map(); // Figur → { x, z, tx, tz }: gezeigte und gewünschte Verschiebung (m)
  }

  of(id) {
    return this.off.get(id) ?? REST;
  }

  // dt: Zeit des Bilds, sdt: gerechnete Spielzeit darin (0 bei Pause).
  update(match, dt, sdt) {
    const { players, referee, ball, setPiece } = match, guests = match.visitors ?? [];
    const n = players.length + (referee ? 1 : 0), all = n + guests.length; // Gäste (Hundehalter, Polizei …) bleiben stehen, die anderen weichen
    const at = (i) => players[i] ?? (i < n ? referee : guests[i - n]);
    for (let i = 0; i < n; i++) {
      const id = at(i).id ?? 'schiri';
      const o = this.off.get(id);
      if (o) o.tx = o.tz = 0;
      else this.off.set(id, { x: 0, z: 0, tx: 0, tz: 0, px: at(i).pos.x, pz: at(i).pos.z });
    }
    const taker = setPiece && !setPiece.taken ? setPiece.takerId : null;
    const fixed = (p) => p.id === ball.holder || p.id === taker || p.role === 'gk';
    // Mehrere Durchgänge: Wer dem einen ausweicht, steht vielleicht im Nächsten.
    for (let pass = 0, hit = true; hit && pass < PASSES; pass++) {
      hit = false;
      for (let i = 0; i < n; i++) for (let j = i + 1; j < all; j++) {
        const a = at(i), b = at(j), rx = b.pos.x - a.pos.x, rz = b.pos.z - a.pos.z;
        if (rx * rx + rz * rz > 4 * GAP * GAP) continue;
        const guest = j >= n, oa = this.off.get(a.id ?? 'schiri'), ob = guest ? REST : this.off.get(b.id ?? 'schiri');
        const dx = rx + ob.tx - oa.tx, dz = rz + ob.tz - oa.tz, d = Math.hypot(dx, dz);
        if (d >= GAP - 0.005) continue;
        hit = true;
        // Der Schiri weicht jedem Spieler, sonst beide je zur Hälfte; Schütze, Ballhalter und Torwart bleiben stehen.
        const wb = guest || fixed(b) ? 0 : b === referee || fixed(a) ? 1 : 0.5, wa = guest ? 1 : fixed(a) ? 0 : 1 - wb;
        const nx = d > 0.01 ? dx / d : 0, nz = d > 0.01 ? dz / d : 1, push = GAP - d;
        oa.tx -= nx * push * wa;
        oa.tz -= nz * push * wa;
        if (guest) continue;
        ob.tx += nx * push * wb;
        ob.tz += nz * push * wb;
      }
    }
    const k = 1 - Math.exp(-RATE * dt);
    for (let i = 0; i < n; i++) {
      const p = at(i), o = this.off.get(p.id ?? 'schiri');
      // Schiebt die Simulation beim Anpfiff selbst auseinander (ein Ruck in einem Bild), gleitet die Figur an die neue Stelle.
      const jx = p.pos.x - o.px - p.vel.x * sdt, jz = p.pos.z - o.pz - p.vel.z * sdt, jump = Math.hypot(jx, jz);
      if (jump > JUMP && jump < GAP) (o.x -= jx), (o.z -= jz);
      else if (jump >= GAP) o.snap = true; // neu aufgestellt (Standard): gleich mit Abstand
      o.px = p.pos.x;
      o.pz = p.pos.z;
      if (o.tx || o.tz) {
        clampPlayer(match.pitch, tmp, p.pos.x + o.tx, p.pos.z + o.tz); // nicht in die Wand
        o.tx = tmp.pos.x - p.pos.x;
        o.tz = tmp.pos.z - p.pos.z;
      }
      const e = o.snap ? 1 : k;
      o.snap = false;
      o.x += (o.tx - o.x) * e;
      o.z += (o.tz - o.z) * e;
      if (Math.abs(o.x) + Math.abs(o.z) < 1e-4) o.x = o.z = 0;
    }
  }
}
