// Videoassistent (sim/var.js, Audit P2-12d): wann er eingreift, was danach gilt und wie es zu sehen und zu hören ist.
import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { officialsFor } from '../src/career/referees.js';
import { crowdMood } from '../src/render/mood.js';
import { animatePlayer, createPlayerModel } from '../src/render/PlayerModel.js';
import { refereePose, warmupSpot } from '../src/render/reactions.js';
import { createCommentator } from '../src/sim/commentary.js';
import { createDirector, HIGHLIGHTS } from '../src/sim/highlights.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { assistantSpot } from '../src/sim/officials.js';
import { PITCHES } from '../src/sim/pitch.js';
import { attackDir } from '../src/sim/players.js';
import { VAR, screenSpot, varOn } from '../src/sim/var.js';
import { aufgestellt } from './aufgestellt.js';

const DT = 1 / 60, before = VAR.on, min = HIGHLIGHTS.replay.min;
afterEach(() => ((VAR.on = before), (HIGHLIGHTS.replay.min = min)));

// Großfeldspiel nach dem Anstoß mit Videoassistent; p: Stürmer von Mannschaft 0, o: Gegenspieler im Strafraum daneben.
function game(on = true) {
  VAR.on = on;
  const m = createMatch({ seed: 5, pitch: PITCHES.grossfeld, human: false });
  m.officials = { assistants: true, fourth: true, var: true };
  while (m.phase !== 'play' || m.time < 3) stepMatch(m, undefined, DT);
  m.events.length = 0;
  const s = attackDir(m, 0), hl = m.pitch.halfLength;
  const p = m.players.find((q) => q.team === 0 && q.role === 'fwd'), o = m.players.find((q) => q.team === 1 && q.role !== 'gk'), gk = m.players.find((q) => q.team === 1 && q.role === 'gk');
  Object.assign(p.pos, { x: s * (hl - 12), z: 4 });
  Object.assign(o.pos, { x: s * (hl - 10.5), z: 5 });
  gk.pos.z = -3.5;
  return { m, s, hl, p, o };
}
// Der Ball fliegt von p ins Tor.
function shoot({ m, s, hl, p }) {
  Object.assign(m.ball, { holder: null, lastTouch: p.id });
  m.lastTouchTeam = 0;
  Object.assign(m.ball.pos, { x: s * (hl - 0.5), y: 1, z: 2 });
  Object.assign(m.ball.vel, { x: s * 16, y: 0, z: 0 });
}
// Läuft, bis die Prüfung vorbei ist (oder n Schritte), und sammelt Ereignisse und Abschnitte.
function run(m, n = 60 * 30) {
  const events = [], stages = [], t0 = m.time;
  let steps = 0, checked = false;
  while (steps++ < n) {
    stepMatch(m, undefined, DT);
    events.push(...m.events);
    m.events.length = 0;
    if (m.var && stages.at(-1) !== m.var.stage) stages.push(m.var.stage);
    checked ||= m.phase === 'var';
    if (checked && m.phase !== 'var') break;
  }
  return { events, stages, types: events.map((e) => e.type), clock: m.time - t0, secs: steps * DT };
}

describe('Videoassistent: Tor', () => {
  it('nur ab der 2. Liga, sonst nirgends', () => {
    expect([1, 4, 9, 10, 11, 12].map((l) => officialsFor(l).var)).toEqual([false, false, false, false, true, true]);
    expect(varOn(createMatch({ seed: 1, pitch: PITCHES.grossfeld, human: false }))).toBe(false);
  });
  it('übersehenes Abseits: Das Tor zählt nicht, Freistoß für die Abwehr, die Uhr steht', () => {
    const g = game(), { m, s, hl, p } = g;
    m.varOff = { team: 0, id: p.id, x: s * (hl - 14), z: 3, at: m.time };
    shoot(g);
    const r = run(m);
    expect(r.types).toContain('var_check');
    expect(r.events.find((e) => e.type === 'var_over')).toMatchObject({ what: 'goal', ok: false, team: 0, playerId: p.id });
    expect(r.types).not.toContain('goal');
    expect(m.score).toEqual([0, 0]);
    expect(m.phase).toBe('setpiece');
    expect(m.setPiece).toMatchObject({ type: 'freekick', team: 1 });
    expect(r.clock).toBeLessThan(0.2);
    expect(r.secs).toBeGreaterThan(VAR.secs);
    expect(m.players.every((q) => !q.mood)).toBe(true);
  });
  it('gleiche Höhe: geprüft und bestätigt, Tor und Torschütze wie sonst', () => {
    const g = game(), { m, p } = g;
    const kicker = m.players.find((q) => q.team === 0 && q.role === 'mid').id;
    m.varTight = { kicker, at: m.time, ids: [p.id] };
    m.lastPass = { ...m.lastPass, playerId: kicker };
    shoot(g);
    const r = run(m);
    expect(r.stages).toEqual(['ohr']);
    expect(r.events.find((e) => e.type === 'var_over').ok).toBe(true);
    expect(r.events.find((e) => e.type === 'goal')).toMatchObject({ team: 0, scorerId: p.id });
    expect(m.score).toEqual([1, 0]);
  });
  it('kein Anlass oder Schalter aus: sofort Tor', () => {
    for (const on of [true, false]) {
      const g = game(on);
      if (!on) g.m.varOff = { team: 0, id: g.p.id, x: 0, z: 0, at: g.m.time };
      shoot(g);
      for (let i = 0; i < 20 && g.m.phase === 'play'; i++) stepMatch(g.m, undefined, DT);
      expect(g.m.phase, `Schalter ${on}`).toBe('goal');
    }
  });
  it('ein Standard dazwischen beendet den Angriff: Das alte Abseits zählt nicht mehr', () => {
    const { m, p } = game();
    m.varOff = { team: 0, id: p.id, x: 0, z: 0, at: m.time };
    m.varTight = { kicker: 'x', at: m.time, ids: [p.id] };
    m.phase = 'setpiece';
    m.phaseTimer = 1;
    stepMatch(m, undefined, DT);
    expect([m.varOff, m.varTight]).toEqual([null, null]);
  });
});

describe('Videoassistent: Foul', () => {
  const foul = (g, { penalty = true, dogso = false } = {}) => {
    const spot = { x: g.p.pos.x, z: g.p.pos.z };
    g.m.varFoul = { offId: g.o.id, vicId: g.p.id, team: 0, at: g.m.time - VAR.wait[1], spot, o: { kind: 'trip', sev: 0.4, attempt: false, noAdvantage: true, review: { spot, penalty, dogso } } };
    return spot;
  };
  it('ungesehenes Bein im Strafraum: Der Schiri geht zum Bildschirm und gibt Elfmeter', () => {
    const g = game(), { m, o, p } = g;
    foul(g);
    const spot = screenSpot(m.pitch);
    let near = Infinity;
    const r = { stages: [], events: [] };
    for (let i = 0; i < 60 * 30 && (i < 5 || m.phase === 'var'); i++) {
      stepMatch(m, undefined, DT);
      r.events.push(...m.events);
      m.events.length = 0;
      if (m.var && r.stages.at(-1) !== m.var.stage) r.stages.push(m.var.stage);
      near = Math.min(near, Math.hypot(m.referee.pos.x - spot.x, m.referee.pos.z - spot.z));
    }
    expect(r.stages).toEqual(['ohr', 'zeichen', 'hin', 'schirm', 'zurueck', 'ergebnis']);
    expect(near).toBeLessThan(1.8);
    expect(r.events.find((e) => e.type === 'foul')).toMatchObject({ playerId: o.id, victimId: p.id, penalty: true });
    expect(m.setPiece).toMatchObject({ type: 'penalty', team: 0 });
  });
  it('Notbremse außerhalb: Rot und Freistoß am Ort des Fouls', () => {
    const g = game(), { m, o } = g;
    g.p.pos.x = g.s * (g.hl - 25);
    const spot = foul(g, { penalty: false, dogso: true });
    const { events } = run(m);
    expect(events.find((e) => e.type === 'card')).toMatchObject({ playerId: o.id, color: 'red' });
    expect(m.setPiece).toMatchObject({ type: 'freekick', team: 0 });
    aufgestellt(m);
    expect(Math.hypot(m.ball.pos.x - spot.x, m.ball.pos.z - spot.z)).toBeLessThan(1);
  });
  it('fiel danach schon das Tor, wird nichts mehr geprüft', () => {
    const g = game(), { m } = g;
    foul(g);
    m.phase = 'setpiece';
    m.phaseTimer = 1;
    m.setPiece = { ...m.setPiece, type: 'kickoff' };
    stepMatch(m, undefined, DT);
    expect([m.phase, m.varFoul]).toEqual(['setpiece', null]);
  });
});

describe('Videoassistent: Bild, Ton und Text', () => {
  it('Zeichen des Schiris: Finger am Ohr, dann der Bildschirm in der Luft', () => {
    expect(['ohr', 'zeichen', 'hin', 'schirm', 'zurueck', 'ergebnis'].map((stage) => refereePose({ var: { stage } }))).toEqual(['ohr', 'bildschirm', null, null, null, 'bildschirm']);
    const ref = createPlayerModel({ skin: 0xf1d0b5, hair: 0x2a1d14, height: 1 }, { shirt: 0x1c1c1c, shorts: 0x1c1c1c, socks: 0x1c1c1c }, { referee: true });
    const pose = (gesture, n) => {
      for (let i = 0; i < n; i++) animatePlayer(ref, { speed: 0, dt: DT, kickAnim: 0, headAnim: 0, holding: null, state: 'normal', gesture });
      ref.group.updateMatrixWorld(true);
      return ['L', 'R'].map((s) => ref.bones[`lowerArm${s}`].localToWorld(new THREE.Vector3(0, -0.25, 0.005)));
    };
    const [arm, hand] = pose('ohr', 5);
    const head = ref.bones.head.getWorldPosition(new THREE.Vector3());
    expect(hand.distanceTo(new THREE.Vector3(head.x + 0.23, head.y + 0.1, head.z + 0.02))).toBeLessThan(0.05);
    expect(arm.z).toBeGreaterThan(0.35); // der andere Arm ist ausgestreckt
    let min = [9, 9], max = [-9, -9];
    pose('bildschirm', 20); // die Arme gehen in 0,3 s vom Ohr nach vorn (joy.js JOY.blend)
    for (let i = 0; i < 60; i++) {
      const [l, r] = pose('bildschirm', 1);
      expect(Math.abs(l.x + r.x)).toBeLessThan(0.02); // beide Hände spiegelbildlich
      (min = [Math.min(min[0], r.x), Math.min(min[1], r.y)]), (max = [Math.max(max[0], r.x), Math.max(max[1], r.y)]);
    }
    expect(max[0] - min[0]).toBeGreaterThan(0.25);
    expect(max[1] - min[1]).toBeGreaterThan(0.35);
    pose(null, 20); // und in 0,3 s wieder herunter
    expect(ref.bones.upperArmR.rotation.y).toBe(0);
  });
  it('der Bildschirm steht frei: nicht beim Assistenten, bei den Aufwärmenden oder am vierten Offiziellen', () => {
    const { m } = game(), at = screenSpot(m.pitch);
    expect(-m.pitch.halfWidth - at.z).toBeGreaterThan(1.5);
    expect(Math.abs(at.x)).toBeGreaterThan(2);
    for (const i of [0, 1]) if (assistantSpot(m, i).z < 0) expect(Math.sign(assistantSpot(m, i).x || 1)).toBe(-Math.sign(at.x));
    for (const team of [0, 1]) {
      const w = warmupSpot(m, team);
      expect(at.x < w.x0 - 1 || at.x > w.x1 + 1).toBe(true);
    }
  });
  it('die Kamera zeigt den Schiri, beim Tor erst nach dem Jubel', () => {
    const { m } = game();
    m.var = { stage: 'ohr', t: 0.5, what: 'goal' };
    expect(crowdMood(m).focus).toBeNull();
    m.var.t = 2;
    expect(crowdMood(m).focus.x).toBe(m.referee.pos.x);
    m.var = { stage: 'hin', t: 0, what: 'foul' };
    expect(crowdMood(m).focus.x).toBe(m.referee.pos.x);
  });
  it('Kommentar: Ein aberkanntes Tor wird einmal erklärt, nicht zweimal', () => {
    const g = game(), { m, s, hl, p } = g, talk = createCommentator(m, 1);
    m.varOff = { team: 0, id: p.id, x: s * (hl - 14), z: 3, at: m.time };
    shoot(g);
    const n = talk.lines.length;
    const { events } = run(m);
    talk.feed(events);
    const text = talk.lines.slice(n).map((l) => l.text).join('\n');
    expect(text.match(/Kein Tor!/g)).toHaveLength(1);
    expect(text).not.toMatch(/Fahne|TOR!/);
  });
  it('Wiederholung: zeigt den Schuss, nicht die Prüfung', () => {
    const g = game(), { m, p } = g;
    HIGHLIGHTS.replay.min = 0.02; // der Schuss fällt gleich nach dem Eingriff
    const d = createDirector(m, { mode: 'ganz', replays: true });
    const kicker = m.players.find((q) => q.team === 0 && q.role === 'mid').id;
    m.varTight = { kicker, at: m.time, ids: [p.id] };
    m.lastPass = { ...m.lastPass, playerId: kicker };
    shoot(g);
    m.ball.pos.x -= g.s * 1.5;
    d.touch();
    let live = 0;
    while (d.state === 'live' && live++ < 60 * 12) (d.next(), (m.events.length = 0));
    expect(d.state).toBe('replay');
    expect(m.score).toEqual([1, 0]);
    let phases = 0;
    while (d.state === 'replay') if (d.nextReplay()?.phase === 'var') phases++;
    expect(phases * DT).toBeLessThan(1); // höchstens das kurze Stück nach dem Einschlag
  });
});
