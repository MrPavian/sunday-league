// Höhepunkte in 3D und Tor-Wiederholung (sim/highlights.js, ROADMAP 64/65): Szenenwahl, keine Spoiler, nichts doppelt, kein Einfluss
// aufs Spiel.
import { describe, expect, it } from 'vitest';
import { enableManager } from '../src/sim/coach.js';
import { createCommentator } from '../src/sim/commentary.js';
import { createDirector, HIGHLIGHTS, sceneOf } from '../src/sim/highlights.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { orderOf } from '../src/sim/plan.js';
import { STEP } from '../src/sim/replay.js';

const seconds = (s) => Math.round(s / STEP);
const game = (pitch, seed) => enableManager(createMatch({ seed, pitch: PITCHES[pitch], incidents: true }));
const result = (m) => JSON.stringify({ score: m.score, stats: m.stats, time: m.time, rng: m.rng.state(), subs: m.subsUsed, cards: m.sentOff.map((p) => p.id), log: m.log });

// Schaut ein Spiel mit der Regie an, wie es die Spielschleife in main.js tut. each(d, s): nach jedem gezeigten Schritt.
function watch(m, opts, each = () => {}) {
  const d = createDirector(m, { ...opts, now: () => 0 });
  const seen = { events: [], steps: 0, replays: 0, scenes: 0 };
  for (let end = false; !end; ) {
    if (d.state === 'ahead') {
      d.ahead(1);
      seen.scenes++;
      d.open();
    } else if (d.state === 'replay') {
      const r = d.nextReplay();
      if (r) r.events.length = 0;
      else seen.replays++;
    } else {
      const s = d.next();
      seen.steps++;
      for (const e of s.events) seen.events.push({ type: e.type, live: s === m, score: [...s.score] });
      each(d, s);
      end = s === m && m.phase === 'ended';
      s.events.length = 0;
    }
  }
  return seen;
}

// Schaut, bis done() stimmt. Ohne Abbruch am Spielende liefe ein Test endlos, wenn im gewählten Spiel nichts passiert.
function until(m, done, step) {
  while (!done()) {
    if (m.phase === 'ended') throw new Error('Spiel zu Ende, ohne dass die gesuchte Szene kam – anderen Seed wählen');
    step();
  }
}

const count = (list, type) => list.filter((e) => (e.type ?? e) === type).length;

describe('Szenenwahl', () => {
  const m = (events, more = {}) => ({ events, phase: 'play', manager: true, coachTeam: 0, humanTeam: 0, ...more });
  const modes = (events, big, more) => ['tore', 'hoehepunkte', 'wichtig'].filter((mode) => sceneOf(mode, m(events, more), big));
  it('je Ansicht die richtigen Ereignisse', () => {
    const { lead, tail } = HIGHLIGHTS;
    expect(sceneOf('tore', m([{ type: 'goal', team: 1 }]))).toEqual({ lead, tail });
    expect(modes([{ type: 'goal' }])).toEqual(['tore', 'hoehepunkte', 'wichtig']);
    expect(modes([{ type: 'shot' }], true)).toEqual(['hoehepunkte', 'wichtig']); // große Chance
    expect(modes([{ type: 'setpiece', kind: 'penalty' }], false, { phase: 'setpiece', setPiece: { type: 'penalty' } })).toEqual(['hoehepunkte', 'wichtig']);
    for (const e of [{ type: 'shot' }, { type: 'header', onGoal: true }, { type: 'foul' }, { type: 'card' }]) expect(modes([e])).toEqual(['wichtig']);
    for (const e of [{ type: 'pass' }, { type: 'header' }, { type: 'out' }, { type: 'setpiece', kind: 'corner' }]) expect(modes([e])).toEqual([]);
  });
  it('Entscheidungen und Pausen nie überspringen', () => {
    const all = ['tore', 'hoehepunkte', 'wichtig'];
    for (const phase of ['halftime', 'incident', 'shootout', 'ended']) expect(modes([], false, { phase })).toEqual(all);
    expect(modes([], false, { coachCard: {} })).toEqual(all);
    expect(modes([{ type: 'injury', team: 0 }])).toEqual(all); // eigener Verletzter: wechseln können
    expect(modes([{ type: 'injury', team: 1 }])).toEqual([]);
  });
});

// Der Text beim Vorauslaufen kommt vom Kommentator des Livetickers. Eine leere Stelle in seinen Satzlisten ließ ihn werfen – im
// Ticker wie in der Spielschleife blieb das Spiel dann stehen (gefunden 2026-12-22: 6 von 60 Kommentatoren in diesem Spiel).
it('der Kommentator wirft nie', () => {
  const m = game('park', 7);
  const all = Array.from({ length: 60 }, (_, i) => createCommentator(m, i + 1));
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, STEP);
    for (const c of all) c.feed(m.events);
    m.events.length = 0;
  }
  for (const c of all) expect(c.lines.every((l) => l.text)).toBe(true);
}, 60000);

describe('Regie', () => {
  // Park Startwert 7 statt 4 (Nutzer-OK 2026-12-26, Körperkontakt contact.js): 4 endet jetzt 0:0, der Test braucht zwei Tore.
  // 1 statt 7 (Aufstellen lineup.js): 7 endet 0:1, 1 endet 3:2.
  for (const [pitch, seed] of [['parkplatz', 9], ['park', 1]]) {
    it(`${pitch}: Ergebnis und Statistik gleich, egal wie man schaut`, () => {
      const plain = game(pitch, seed);
      const events = [];
      while (plain.phase !== 'ended') {
        stepMatch(plain, undefined, STEP);
        events.push(...plain.events.map((e) => e.type));
        plain.events.length = 0;
      }
      const goals = plain.score[0] + plain.score[1];
      expect(goals).toBeGreaterThan(1);
      let steps = Infinity;
      for (const opts of [{ replays: true }, { mode: 'wichtig' }, { mode: 'hoehepunkte', replays: true }, { mode: 'tore' }]) {
        const m = game(pitch, seed);
        const seen = watch(m, opts);
        expect(result(m)).toBe(result(plain));
        // Nichts doppelt, nichts verloren: Jedes Tor, jede Lagekarte, Halbzeit und Abpfiff sind genau einmal zu sehen, und zwar live.
        for (const type of ['goal', 'coach_card', 'halftime', 'end']) {
          expect(count(seen.events, type)).toBe(count(events, type));
          expect(seen.events.filter((e) => e.type === type).every((e) => e.live)).toBe(true);
        }
        expect(count(seen.events, 'coach_card')).toBeGreaterThan(0);
        for (const type of new Set(events)) expect(count(seen.events, type)).toBeLessThanOrEqual(count(events, type));
        if (opts.mode === 'wichtig') for (const type of ['shot', 'foul', 'card']) expect(count(seen.events, type)).toBe(count(events, type));
        expect(seen.replays).toBe(opts.replays ? goals : 0);
        if (opts.mode && !opts.replays) {
          expect(seen.steps).toBeLessThan(steps); // je enger die Ansicht, desto kürzer
          steps = seen.steps;
        }
      }
    }, 120000);
  }

  // Großfeld: erstes Tor, nachdem alles davor übersprungen wurde.
  it('verrät das Tor nicht: Anzeige beim Vorauslaufen und Szene davor zeigen den alten Stand', () => {
    // Erstes Spiel, dessen erstes Tor beim Vorauslaufen fällt (kurz nach einer Lagekarte läuft es live und wäre gleich zu sehen).
    let m, d;
    const scored = () => m.events.some((e) => e.type === 'goal');
    for (let seed = 5; seed < 25 && !(m && scored()); seed++) {
      m = game('grossfeld', seed);
      d = createDirector(m, { mode: 'tore', now: () => 0 });
      while (m.score[0] + m.score[1] === 0 && m.phase !== 'ended') {
        if (d.state === 'ahead') d.ahead(1);
        else d.next().events.length = 0;
        if (d.found && !scored()) d.open();
      }
    }
    expect(scored()).toBe(true);
    expect(m.score[0] + m.score[1]).toBe(1);
    const b = d.board();
    expect([b.score, b.coachCard, b.phase]).toEqual([[0, 0], null, 'play']);
    expect(b.time).toBeCloseTo(m.time - HIGHLIGHTS.lead, 5);
    d.open();
    expect(d.state).toBe('scene');
    expect(d.shown.time).toBeGreaterThan(b.time - STEP / 2); // die Uhr springt nicht zurück (bis auf Rundung)
    let steps = 0;
    for (let s; (s = d.next()) !== m; steps++) {
      expect(s.score).toEqual([0, 0]);
      expect(s.events.some((e) => e.type === 'goal')).toBe(false);
      s.events.length = 0;
    }
    expect(steps).toBe(seconds(HIGHLIGHTS.lead) - 1); // der letzte Schritt ist das echte Spiel mit dem Tor
    expect(m.events.some((e) => e.type === 'goal')).toBe(true);
  }, 60000);

  // Zwei Ereignisse kurz nacheinander sind eine Szene: Das Spiel läuft live weiter, statt neu anzusetzen.
  it('fasst überlappende Szenen zusammen', () => {
    const m = game('parkplatz', 9);
    const cuts = [];
    let n = 0;
    let last = null;
    const seen = watch(m, { mode: 'wichtig' }, (d, s) => {
      n++;
      if (last === m && s !== m) cuts.push(n);
      last = s;
    });
    const triggers = seen.events.filter((e) => ['goal', 'shot', 'foul', 'card'].includes(e.type)).length;
    expect(triggers).toBeGreaterThan(10);
    expect(seen.scenes).toBeLessThan(triggers);
    expect(cuts.length).toBeLessThanOrEqual(seen.scenes);
  }, 60000);

  it('Vorfall, Verlängerung und Elfmeterschießen sind auch bei „Nur Tore“ ganz und live zu sehen', () => {
    const m = enableManager(createMatch({ seed: 4, pitch: PITCHES.parkplatz, duration: 30, incidents: true }));
    Object.assign(m, { knockout: true, extraTime: true, incidentPlan: { type: 'hund', at: 12 } });
    const phases = {};
    const seen = watch(m, { mode: 'tore' }, (d, s) => {
      const p = phases[s.phase] ?? (phases[s.phase] = { live: 0, copy: 0 });
      p[s === m ? 'live' : 'copy']++;
    });
    expect(m.shootout?.done).toBe(true);
    for (const phase of ['incident', 'halftime', 'shootout']) {
      expect(phases[phase].live).toBeGreaterThan(60);
      expect(phases[phase].copy).toBe(0);
    }
    expect(count(seen.events, 'pen_goal') + count(seen.events, 'pen_miss')).toBe(m.shootout.kicks[0].length + m.shootout.kicks[1].length);
  }, 60000);

  it('Zuruf während der Szene wirkt aufs echte Spiel, nicht auf die gezeigte Kopie', () => {
    const m = game('parkplatz', 9);
    const d = createDirector(m, { mode: 'hoehepunkte', now: () => 0 });
    until(m, () => d.state === 'ahead', () => (d.next().events.length = 0));
    d.ahead(1);
    expect(d.found).not.toBe(null);
    d.ahead(1, { shout: 1 }); // Szene gefunden, die Tafel steht noch: Der Zuruf geht nicht verloren
    d.open();
    expect(d.state).toBe('scene');
    const s = d.next();
    expect(s).not.toBe(m);
    expect(orderOf(m, 0, 'press')).toBe('hoch');
    expect(orderOf(s, 0, 'press')).toBe(null);
    s.events.length = 0;
    let shown = 0;
    while (d.state === 'scene') {
      const x = d.next();
      shown += x === m ? count(x.events, 'shout') : 0;
      x.events.length = 0;
    }
    expect(shown).toBe(1); // die Sprechblase kommt, sobald die Szene am echten Spiel angekommen ist
  }, 60000);

  it('Tor-Wiederholung: endet nach dem Tor, zeigt den Schuss in Zeitlupe und lässt sich abbrechen', () => {
    const R = HIGHLIGHTS.replay;
    for (const skip of [false, true]) {
      const m = game('parkplatz', 9);
      const d = createDirector(m, { replays: true });
      until(m, () => d.state === 'replay', () => (d.next().events.length = 0));
      const before = result(m);
      expect(m.phase).toBe('goal');
      expect(d.cut).toBe(true);
      expect(d.speed()).toBe(R.speed);
      let n = 0;
      let slow = 0;
      let goal = 0;
      for (let r; (r = d.nextReplay()); n++) {
        goal += count(r.events, 'goal');
        r.events.length = 0;
        if (d.speed() === R.slow) slow++;
        if (skip && n === 20) d.skip();
        if (d.state !== 'replay') break;
      }
      expect(goal).toBe(skip ? 0 : 1);
      if (!skip) expect(n).toBe(seconds(R.before + R.after)), expect(slow).toBeGreaterThan(seconds(R.slowLead));
      expect(d.state).toBe('live');
      expect(d.shown).toBe(m);
      expect(result(m)).toBe(before);
    }
  }, 60000);
});
