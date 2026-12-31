// Vorgaben nur für kleine Plätze (sim/plan.js SMALL_ORDERS, ROADMAP 75 d): Über die Bande, Draufhalten, Mann gegen Mann, Torwart spielt mit.
import { afterEach, describe, expect, it } from 'vitest';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { ORDER_GROUPS, orderFits, setOrder, SMALL_ORDERS } from '../src/sim/plan.js';
import { attackDir } from '../src/sim/players.js';
import { GROUP_LABELS, ORDERS } from '../src/sim/commands.js';

const was = SMALL_ORDERS.on;
afterEach(() => (SMALL_ORDERS.on = was));
const fits = (id) => SMALL_ORDERS.only.filter((k) => orderFits(PITCHES[id].format, ...k.split(':'), PITCHES[id]));

// Ein Spiel mit einem Befehl für Mannschaft 0 über sec Sekunden; look(m) wird nach jedem Schritt gerufen.
function play(id, order, seed, sec, look) {
  const m = createMatch({ seed, pitch: PITCHES[id], human: false, duration: 240 });
  if (order) expect(setOrder(m, 0, ...order.split(':'))).toBe(true);
  for (let i = 0; i < sec * 60 && m.phase !== 'ended'; i++) {
    stepMatch(m, undefined, 1 / 60);
    look(m);
    m.events.length = 0;
  }
}

describe('Vorgaben für kleine Plätze', () => {
  it('gibt es nur bis 5 gegen 5, die Bande nur an Mauern (in der Halle spielen alle so); aus: gar nicht', () => {
    SMALL_ORDERS.on = true;
    for (const id of ['hinterhof', 'parkplatz']) expect(fits(id), id).toEqual(SMALL_ORDERS.only);
    for (const id of ['park', 'ascheplatz', 'halle']) expect(fits(id), id).toEqual(SMALL_ORDERS.only.filter((k) => k !== 'route:bande'));
    for (const id of ['rasenplatz', 'sportplatz', 'grossfeld']) expect(fits(id), id).toEqual([]);
    SMALL_ORDERS.on = false;
    for (const id of Object.keys(PITCHES)) expect(fits(id), id).toEqual([]);
    for (const k of SMALL_ORDERS.only) expect(ORDERS[k]?.label && GROUP_LABELS[k.split(':')[0]] && ORDER_GROUPS.includes(k.split(':')[0]), k).toBeTruthy();
  });

  it('Torwart spielt mit: rückt bei eigenem Ballbesitz bis zur Mitte auf, sonst bleibt er hinten', () => {
    SMALL_ORDERS.on = true;
    const farthest = (order) => {
      let far = 0;
      play('halle', order, 4, 60, (m) => { const g = m.players.find((p) => p.team === 0 && p.role === 'gk'); far = Math.max(far, m.pitch.halfLength + g.pos.x * attackDir(m, 0)); });
      return far;
    };
    expect(farthest(null)).toBeLessThan(9);
    expect(farthest('shape:torwart')).toBeGreaterThan(13);
  });

  it('Mann gegen Mann: Gegner ohne Ball sind enger gedeckt', () => {
    SMALL_ORDERS.on = true;
    const gap = (order) => {
      let sum = 0, n = 0;
      for (const seed of [1, 2]) play('park', order, seed, 60, (m) => {
        if (m.phase !== 'play' || m.players.find((p) => p.id === m.ball.lastTouch)?.team !== 1) return;
        for (const o of m.players) if (o.team === 1 && o.role !== 'gk' && o.id !== m.ball.lastTouch) { sum += Math.min(...m.players.filter((p) => p.team === 0 && p.role !== 'gk').map((p) => Math.hypot(p.pos.x - o.pos.x, p.pos.z - o.pos.z))); n++; }
      });
      return sum / n;
    };
    expect(gap('guard:mann')).toBeLessThan(gap(null) - 0.3);
  });

  it('Über die Bande: im Hinterhof spielt nur die Mannschaft mit dem Befehl Bandenpässe', () => {
    SMALL_ORDERS.on = true;
    const boards = (order) => {
      const by = [0, 0];
      play('hinterhof', order, 7, 90, (m) => { for (const e of m.events) if (e.type === 'bandenpass') by[m.players.find((p) => p.id === e.playerId).team]++; });
      return by;
    };
    expect(boards(null)).toEqual([0, 0]);
    const [ours, theirs] = boards('route:bande');
    expect(ours).toBeGreaterThan(1);
    expect(theirs).toBe(0);
  });
});
