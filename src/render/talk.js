// Gesten im laufenden Spiel (Roadmap 74 g; Schalter MOTION.talk): Ball fordern, einweisen, bestätigen, beruhigen, aufrücken lassen,
// klatschen, sich ärgern, sich entschuldigen. Nur Darstellung: liest den Spielstand und verändert ihn nicht, nichts wird gewürfelt.
//
// Wie oft: 143 Spieler, 33 Spiele der WM 2022, 18 031 Gesten (PMC12865708). Je Spieler und Minute 2,03 taktisch, 0,45 negativ, 0,23 positiv;
// Innenverteidiger 3,05 taktisch, Flügel 1,69, Stürmer 1,79, daraus Mittelfeld 2,35; Kapitäne 2,42 statt 2,00 und positiv 0,29 statt 0,20 (dort nicht gesichert);
// zweite Halbzeit taktisch 13 % weniger. Streuung zwischen Spielern (CV) aus den Tabellen 4 und 5, um den Zählfehler bereinigt.
// Torwart und Außenverteidiger (dort nicht ausgewertet), Einfluss der Eigenschaften, Anlässe, Dauern und Abstände: Spielwerte.
//
// Jeder hat je Art eine Uhr. Ist sie abgelaufen, zeigt er beim nächsten passenden Anlass eine Geste, danach beginnt sie neu.
import { hasTrait } from '../data/traits.js';
import { attackDir } from '../sim/players.js';
import { normal } from './player/style.js';
import { SIM_STEP, variation } from './reactions.js';

// Uhren je Spieler und Minute, an der Spielansicht eingemessen: tactic niedriger, weil Bestätigen, Ecke, Einwurf und Reklamieren
// (reactions.js) dazukommen, bad und good höher, weil sie auf einen Anlass warten.
export const RATE = { tactic: 1.6, bad: 0.7, good: 0.3, sorry: 0.06 };
const SD = { tactic: 0.42, bad: 0.55, good: 0.63 }, LATE = 0.87;
export const LAST = { deuten: 1.3, call: 1.2, ruhig: 1.6, raus: 1.4, daumen: 0.9, eckeArm: 1, klatschen: 1.6, frust: 1.2, abwinken: 0.9, sorry: 1.1 }; // s
const FREE = 4, ASK = 30, LEAD = 40, NEAR = 18, MATES = 25, BALL = 2.2, RUN = 6.5, ANSWER = 0.35, EVERY = 6;
const SAY = { man: 'deuten', time: 'ruhig', here: 'call', corner: 'deuten', out: 'raus', goOn: 'klatschen' }; // Zurufe (calls.js)

// Wie mitteilsam jemand ist (1 = Durchschnitt), fest aus Platz, Binde, Eigenschaften und Aussehen.
export function manner(p, hash, pitch) {
  const wide = Math.abs(p.home.z) > pitch.halfWidth * 0.45, has = (t) => hasTrait(p, t), own = (k, s) => Math.exp(s * normal(hash, k) - (s * s) / 2);
  const role = p.role === 'gk' ? 1.2 : p.role === 'def' ? (wide ? 1 : 1.5) : p.role === 'mid' ? 1.15 : wide ? 0.83 : 0.88;
  return {
    tactic: role * (p.captain ? 1.2 : 1) * (has('anfuehrer') ? 1.4 : 1) * own(30, SD.tactic),
    bad: (has('meckerer') ? 2.5 : 1) * (has('ballsicher') || has('teamchemie') ? 0.6 : 1) * own(31, SD.bad),
    good: (p.captain ? 1.45 : 1) * (has('anfuehrer') || has('teamchemie') ? 1.8 : 1) * (has('meckerer') ? 0.5 : 1) * own(32, SD.good),
    sorry: has('meckerer') ? 0.3 : 1,
  };
}

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export function createTalk() {
  let match = null, n = 0, pass = null, shot = null, men = new Map();
  // Nächste Geste dieser Art: Abstände wie zufällige Ereignisse (exponentiell verteilt), aber fest je Spieler und Nummer.
  const wind = (s, kind, half) => {
    const rate = (RATE[kind] * s.m[kind] * (kind === 'tactic' && half === 2 ? LATE : 1)) / 60;
    s.next[kind] = n + Math.max(1.5, -Math.log(1 - variation(kind, s.id, s.count++)) / rate) / SIM_STEP;
  };
  const busy = (m, p) =>
    p.state !== 'normal' || p.mood || p.kickAnim > 0 || p.headAnim > 0 || p.diveAnim > 0 || p.pending || p.shielding || p.holdingId != null || m.ball.holder === p.id || m.setPiece?.takerId === p.id ||
    dist(p.pos, m.ball.pos) < BALL || Math.hypot(p.vel.x, p.vel.z) > RUN;

  return {
    // Nach jedem Schritt der Simulation mit seinen Ereignissen.
    feed(m, hashOf) {
      if (match !== m) (match = m), (pass = shot = null), (men = new Map());
      n++;
      const man = (p) => {
        let s = men.get(p.id);
        if (!s) {
          men.set(p.id, (s = { id: p.id, m: manner(p, hashOf(p), m.pitch), next: {}, count: 0, now: null }));
          for (const k in RATE) wind(s, k, m.half);
        }
        return s;
      };
      const show = (p, g, at = null, delay = 0) => void (man(p).now = { g, at, from: n + delay / SIM_STEP, to: n + (delay + LAST[g]) / SIM_STEP });
      const due = (p, kind) => man(p).next[kind] <= n && !man(p).now && !busy(m, p);
      const act = (p, kind, g, at, delay) => (show(p, g, at, delay), wind(man(p), kind, m.half), true);
      const by = (id) => m.players.find((p) => p.id === id);
      const mates = (p) => m.players.filter((q) => q.team === p.team && q !== p), foes = (p) => m.players.filter((q) => q.team !== p.team);
      const nearest = (at, list) => list.reduce((b, q) => (!b || dist(q.pos, at) < dist(b.pos, at) ? q : b), null);
      const gap = (p) => foes(p).reduce((d, q) => Math.min(d, dist(p.pos, q.pos)), 99);
      const praise = (p, max = 2) => {
        for (const q of mates(p)) if (max > 0 && dist(p.pos, q.pos) < MATES && due(q, 'good')) max -= act(q, 'good', 'klatschen', null, 0.3 + 0.4 * variation(q.id, n));
      };
      // Wer frei stand und den Ball nicht bekam, wirft die Arme hoch.
      const sulk = (p, to) => {
        const s = attackDir(m, p.team);
        for (const q of mates(p)) if (q !== to && q.role !== 'gk' && due(q, 'bad') && dist(p.pos, q.pos) < ASK && gap(q) > FREE && (!to || s * q.pos.x > s * to.pos.x)) return act(q, 'bad', 'frust', p, 0.25);
      };

      for (const e of m.events) {
        const p = by(e.playerId);
        if (e.type === 'pass' && p) (pass = { p, to: by(e.targetId) }), sulk(p, pass.to);
        else if ((e.type === 'touch' || e.type === 'out') && pass && (e.type === 'out' || (p && p !== pass.p))) {
          // Fehlpass: Der Passgeber entschuldigt sich, der Mitspieler lobt die Idee oder ärgert sich.
          const { p: from, to } = pass;
          if (e.type === 'out' || p.team !== from.team) {
            if (due(from, 'sorry')) act(from, 'sorry', 'sorry', null, 0.3);
            else if (due(from, 'bad')) act(from, 'bad', 'abwinken', null, 0.3);
            if (to && due(to, 'good')) act(to, 'good', 'daumen', from, 0.5);
            else if (to && due(to, 'bad')) act(to, 'bad', 'frust', from, 0.3);
          }
          pass = null;
        }
        if (e.type === 'shot' && p) shot = { p, at: n };
        else if (e.type === 'goal') pass = shot = null;
        else if (shot && (e.type === 'save' || e.type === 'post' || e.type === 'bar' || e.type === 'block' || (e.type === 'out' && e.restart === 'goalkick'))) {
          if ((n - shot.at) * SIM_STEP < 2.5) praise(shot.p), sulk(shot.p, null);
          shot = null;
        }
        if (p && (e.type === 'tackle' || e.type === 'poke_won' || e.type === 'save' || e.type === 'catch' || e.type === 'block')) praise(p);
        else if (p && (e.type === 'miscontrol' || e.type === 'whiff') && man(p).next.bad <= n) act(p, 'bad', 'abwinken', null, 0.7);
        // Einwurf und Abseits: Arm hoch, damit es der Schiri sieht.
        if ((e.type === 'out' && e.restart === 'throwin') || e.type === 'offside') {
          const q = m.players.filter((x) => x.role !== 'gk' && dist(x.pos, m.ball.pos) < NEAR && man(x).next.tactic <= n && !man(x).now).sort((a, b) => dist(a.pos, m.ball.pos) - dist(b.pos, m.ball.pos))[0];
          if (q) act(q, 'tactic', 'eckeArm', null, 0.15);
        }
      }

      // Einweisen und Ball fordern: wer an der Reihe ist und dafür gerade einen Grund hat.
      const on = m.phase === 'play' || (m.phase === 'setpiece' && !m.setPiece?.taken);
      const last = by(m.phase === 'setpiece' ? m.setPiece?.takerId : m.ball.lastTouch);
      if (on && last && n % EVERY === 0)
        for (const p of m.players) {
          if (p === last || !due(p, 'tactic')) continue;
          const s = attackDir(m, p.team), d = dist(p.pos, m.ball.pos), ahead = s * (p.pos.x - m.ball.pos.x), leader = p.captain || hasTrait(p, 'anfuehrer') || hasTrait(p, 'ballsicher');
          if (p.team === last.team) {
            if (p.role !== 'gk' && ahead > -6 && d < ASK && gap(p) > FREE) {
              if (s * p.vel.x > 3) act(p, 'tactic', 'deuten', { pos: { x: p.pos.x + s * 12, z: p.pos.z * 0.8 } }); // dorthin will er ihn haben
              else act(p, 'tactic', 'call');
            } else if (ahead <= -6 && d < LEAD) {
              const r = variation('hinten', p.id, man(p).count);
              if (leader && r < 0.5) act(p, 'tactic', 'ruhig');
              else if (r > 0.75) act(p, 'tactic', 'raus');
              else {
                const to = nearest(m.ball.pos, mates(p).filter((q) => q !== last && q.role !== 'gk' && gap(q) > FREE));
                if (to) act(p, 'tactic', 'deuten', to);
              }
            } else if (d >= LEAD) act(p, 'tactic', 'raus');
          } else if (d >= LEAD) act(p, 'tactic', 'raus');
          else {
            // Gegner am Ball: auf den freien Mann zeigen; der nächste Mitspieler hebt den Daumen.
            const man2 = nearest(p.pos, foes(p).filter((q) => q !== last && q.role !== 'gk' && dist(q.pos, p.pos) < NEAR && !mates(p).some((x) => dist(x.pos, q.pos) < 3)));
            if (!man2) continue;
            act(p, 'tactic', 'deuten', man2);
            const mate = nearest(man2.pos, mates(p));
            if (mate && !man(mate).now && !busy(m, mate) && variation('daumen', p.id, man(p).count) < ANSWER) act(mate, 'tactic', 'daumen', p, 0.8);
          }
        }
      for (const s of men.values()) {
        if (!s.now) continue;
        const p = by(s.id);
        if (n >= s.now.to || !p || (n >= s.now.from && busy(m, p))) s.now = null;
      }
    },
    // Zuruf (calls.js): Die Geste dazu kommt sofort.
    say(call) {
      const s = men.get(call.player.id), g = SAY[call.kind];
      if (!s || busy(match, call.player)) return;
      const at = g === 'deuten' ? match.players.filter((q) => q.team !== call.player.team && q.role !== 'gk').reduce((b, q) => (!b || dist(q.pos, match.ball.pos) < dist(b.pos, match.ball.pos) ? q : b), null) : null;
      s.now = { g, at, from: n, to: n + LAST[g] / SIM_STEP };
      wind(s, g === 'klatschen' ? 'good' : 'tactic', match.half);
    },
    // Geste, die Spieler id gerade zeigt: { g, at: Ziel oder null } oder null.
    of(id) {
      const w = men.get(id)?.now;
      return w && n >= w.from ? w : null;
    },
  };
}
