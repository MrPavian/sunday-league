// Vorfälle als kleine Szenen: Gewitter (alle rennen raus), Polizei (gestikuliert), Herrchen, Taube.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { CLIMB, coachSpot, incidentOnBall } from '../src/sim/incidents.js';
import { climbLift, incidentPose, refereePose } from '../src/render/reactions.js';
import { IncidentView } from '../src/render/IncidentView.js';
import { createPlayerModel } from '../src/render/PlayerModel.js';

const DT = 1 / 60;
const start = (type, venue, seed = 3) => {
  const m = createMatch({ seed, pitch: PITCHES[venue], human: false, duration: 80, incidents: true });
  m.incidentPlan = { type, at: 2 };
  for (let i = 0; i < 60 * 60 && m.incident?.type !== type; i++) stepMatch(m, undefined, DT);
  expect(m.incident?.type).toBe(type);
  return m;
};
const run = (m, s, each = () => {}) => {
  for (let i = 0; i < s * 60 && m.incident; i++) {
    stepMatch(m, undefined, DT);
    each(m);
  }
};

describe('Vorfälle als Szene', () => {
  it('Gewitter: alle sprinten vom Platz – nach 5 s steht keiner mehr drauf, der Schiri auch nicht', () => {
    const m = start('gewitter', 'rasenplatz');
    run(m, 5);
    const hw = m.pitch.halfWidth;
    for (const p of m.players) expect(p.pos.z, p.id).toBeLessThan(-hw);
    expect(m.referee.pos.z).toBeLessThan(-hw);
  });

  // Früher schafften es nur 2 von 12 Aufstellungen binnen 5 s (letzter Spieler bei -15,5 statt -17): Reaktionszeit bis 0,8 s
  // und 6,2 m/s reichen für 32 m nicht. Jetzt 7,2 m/s und 0,35-0,5 s Schrecksekunde – für jede Startaufstellung.
  // 6 statt 5 s (Nutzerentscheid 2026-12-14, Restverteidigung REST): bei Seed 2 stand ein Zusteller weiter weg und war nach 5 s
  // bei −15,9 m statt jenseits −17 m.
  it('Gewitter: nach 6 s ist auf dem Rasenplatz bei jeder Aufstellung (Seeds 1-12) keiner mehr auf der Fläche', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const m = start('gewitter', 'rasenplatz', seed);
      run(m, 6);
      const hw = m.pitch.halfWidth;
      for (const p of m.players) expect(p.pos.z, `${seed}/${p.id}`).toBeLessThan(-hw);
      expect(m.referee.pos.z, `${seed}/Schiri`).toBeLessThan(-hw);
    }
  }, 120000);

  it('Polizei: angekommen droht einer mit dem Finger, der andere verschränkt die Arme; alle schauen hin', () => {
    const m = start('polizei', 'hinterhof');
    run(m, 6);
    const g = m.visitors.map((v) => v.gesture).sort();
    expect(g).toEqual(['arme', 'finger', 'schulter']); // der Trainer zuckt mit den Schultern
    const cop = m.visitors.find((v) => v.gesture === 'finger');
    const p = m.players[3];
    const look = (cop.pos.x - p.pos.x) * p.facing.x + (cop.pos.z - p.pos.z) * p.facing.z;
    expect(look).toBeGreaterThan(0);
  });

  it('Hund: Herrchen rennt hinterher und geht danach mit ihm vom Platz', () => {
    const m = start('hund', 'park');
    const owner = () => m.visitors.find((v) => v.id === 'herrchen');
    expect(owner()?.gesture).toBe('call');
    let closest = Infinity;
    run(m, 20, () => m.dog && owner() && (closest = Math.min(closest, Math.hypot(owner().pos.x - m.dog.pos.x, owner().pos.z - m.dog.pos.z))));
    expect(closest).toBeLessThan(3);
    for (let i = 0; i < 60 * 15 && (m.dog || owner()); i++) stepMatch(m, undefined, DT);
    expect(m.dog).toBeNull();
    expect(owner()).toBeUndefined();
  });

  it('Taube: gleitet ein, landet, wird verscheucht und fliegt am Ende davon', () => {
    const m = start('taube', 'park');
    expect(m.pigeon.y).toBeGreaterThan(4);
    const seen = new Set();
    run(m, 10, () => m.pigeon && seen.add(m.pigeon.state));
    expect([...seen]).toEqual(expect.arrayContaining(['gleiten', 'picken']));
    expect(m.incidents[0].type).toBe('taube');
    expect(m.pigeon?.state).toBe('weg');
    for (let i = 0; i < 60 * 6 && m.pigeon; i++) stepMatch(m, undefined, DT);
    expect(m.pigeon).toBeNull();
    expect(m.phase).not.toBe('incident');
  });

  it('Krähe: stößt dreimal auf Köpfe herab, landet, wird von den Spielern vertrieben und fliegt davon', () => {
    for (const venue of ['park', 'rasenplatz', 'grossfeld', 'hinterhof']) {
      const m = start('kraehe', venue);
      expect(m.crow.y).toBeGreaterThan(4);
      const seen = new Set();
      const hits = [];
      let ducked = false;
      let shoo = false;
      let fell = 0;
      run(m, 40, (mm) => {
        if (mm.crow) seen.add(mm.crow.state);
        for (const e of mm.events) if (e.type === 'caw' && e.playerId != null) hits.push(e.playerId);
        mm.events.length = 0;
        for (const [i, p] of mm.players.entries()) {
          const pose = incidentPose(mm, p, i);
          if (pose.cover) ducked = true;
          if (pose.gesture === 'scheuchen') shoo = true;
          if (p.state === 'down') fell++;
        }
      });
      expect(m.incident, venue).toBeNull();
      expect([...seen], venue).toEqual(expect.arrayContaining(['kreisen', 'sturz', 'landen', 'hocken']));
      expect(hits.length, venue).toBe(3);
      expect(hits.every((id) => m.players.find((p) => p.id === id)?.role !== 'gk'), venue).toBe(true); // nie der Torwart
      expect(fell, venue).toBeGreaterThan(0); // der Erste setzt sich vor Schreck hin
      expect(ducked && shoo, venue).toBe(true);
      expect(m.incidents[0].type).toBe('kraehe');
      expect(m.crow?.state).toBe('weg');
      for (let i = 0; i < 60 * 6 && m.crow; i++) stepMatch(m, undefined, DT);
      expect(m.crow, venue).toBeNull();
    }
  });

  it('Gewitter: der Schiri ist als Erster unterm Vordach, einer rutscht aus und steht wieder auf', () => {
    for (const seed of [3, 4, 5]) {
      const m = start('gewitter', 'rasenplatz', seed);
      const roof = -m.pitch.halfWidth - 1;
      const under = new Map();
      const states = new Set();
      const slipper = m.incident.slip.id;
      run(m, 8, () => {
        for (const p of m.players) if (!under.has(p.id) && p.pos.z < roof) under.set(p.id, m.incident.t);
        if (!under.has('ref') && m.referee.pos.z < roof) under.set('ref', m.incident.t);
        states.add(m.players.find((p) => p.id === slipper).state);
      });
      const first = Math.min(...[...under].filter(([id]) => id !== 'ref').map(([, t]) => t));
      expect(under.get('ref'), `Seed ${seed}`).toBeLessThanOrEqual(first);
      expect([...states]).toEqual(expect.arrayContaining(['normal', 'down', 'recover']));
      expect(under.has(slipper)).toBe(true); // und rennt danach weiter
    }
  });

  it('Gewitter: Darstellung – Rennende halten die Hände über den Kopf, der Gestürzte liegt (state down)', () => {
    const m = start('gewitter', 'rasenplatz');
    let cover = 0;
    let down = 0;
    run(m, 4, () =>
      m.players.forEach((p, i) => {
        const pose = incidentPose(m, p, i);
        if (pose.cover) cover++;
        if (p.state === 'down') down++;
      }),
    );
    expect(cover).toBeGreaterThan(100);
    expect(down).toBeGreaterThan(20);
  });

  it('Polizei: die Beamten gehen zum Trainer am Rand und reden mit ihm', () => {
    const m = start('polizei', 'parkplatz');
    const spot = coachSpot(m);
    const trainer = m.visitors.find((v) => v.id === 'trainer');
    expect(trainer.pos).toEqual(spot);
    run(m, 8);
    const cops = m.visitors.filter((v) => v.id.startsWith('polizei'));
    for (const c of cops) {
      expect(Math.hypot(c.pos.x - spot.x, c.pos.z - spot.z), c.id).toBeLessThan(3.5);
      const look = (spot.x - c.pos.x) * c.facing.x + (spot.z - c.pos.z) * c.facing.z;
      expect(look, `${c.id} schaut zum Trainer`).toBeGreaterThan(0);
    }
    expect(trainer.gesture).toBe('schulter');
  });

  it('Polizei: die Beamten gehen nicht durch den Trainer hindurch, auch nicht auf dem Rückweg (Hinterhof und Parkplatz)', () => {
    for (const venue of ['hinterhof', 'parkplatz']) {
      const m = start('polizei', venue);
      let near = Infinity;
      for (let i = 0; i < 60 * 25 && m.visitors.length; i++) {
        const t = m.visitors.find((v) => v.id === 'trainer');
        for (const c of m.visitors) if (t && c !== t) near = Math.min(near, Math.hypot(c.pos.x - t.pos.x, c.pos.z - t.pos.z));
        stepMatch(m, undefined, DT);
      }
      expect(near, venue).toBeGreaterThan(1); // vorher im Hinterhof 0,3 m
      expect(m.visitors, venue).toHaveLength(0);
    }
  });

  it('Polizei: beim Trainer angekommen stehen die Beamten still und laufen nicht auf der Stelle', () => {
    const m = start('polizei', 'parkplatz');
    const view = { visitors: new Map(m.visitors.map((v) => [v.id, createPlayerModel(v.look, v.kit, { textured: false })])), root: new THREE.Group() };
    const legs = () => ['polizei0', 'polizei1'].map((id) => view.visitors.get(id).legs.map((b) => b.rotation.x));
    const swing = (s) => {
      const from = legs(), out = [0, 0];
      run(m, s, () => {
        IncidentView.prototype.syncVisitors.call(view, m.visitors, DT);
        legs().forEach((l, i) => l.forEach((x, k) => (out[i] = Math.max(out[i], Math.abs(x - from[i][k])))));
      });
      return out;
    };
    for (const x of swing(2)) expect(x).toBeGreaterThan(0.3); // unterwegs
    swing(4);
    expect(m.visitors.filter((v) => ['finger', 'arme'].includes(v.gesture))).toHaveLength(2);
    for (const x of swing(1.5)) expect(x).toBeLessThan(0.1); // im Gespräch (auf der Stelle laufend: 0,8)
  });

  it('Hund: Haken im Lauf, Spieler hechten nach dem Ball im Maul', () => {
    const m = start('hund', 'park');
    let lunges = 0;
    const was = new Set();
    let turns = 0;
    run(m, 12, () => {
      for (const p of m.players) {
        if (p.state === 'down' && !was.has(p.id)) lunges++;
        if (p.state === 'down') was.add(p.id);
        else was.delete(p.id);
      }
      if (m.dog?.hasBall && Math.abs(m.dog.turn) > 0.02) turns++;
    });
    expect(lunges).toBeGreaterThan(0);
    expect(turns).toBeGreaterThan(20);
  });

  it('Taube: sitzt auf der Latte, flattert beim Schuss auf und landet dann neben dem Ball', () => {
    // Seed 4 statt 3 (2026-12-07, mit Zustimmung des Nutzers): Mit POSSESS.exec und ROLE_PLAY fiel mit Seed 3 in 40 s kein Schuss auf
    // das Tor der Taube – sie flog nach Zeit auf, nicht durch den Schuss.
    // Seed 1 statt 4 (2026-12-13, mit Zustimmung des Nutzers): Mit OFFBALL.front flog die Taube bei Seed 4 auf, bevor sie auf der
    // Latte saß; Seeds 1–3, 8–14, 18–20 zeigen den vollen Ablauf.
    // Seed 2 statt 1 (2026-12-22, mit Zustimmung des Nutzers): Mit FIRST_TOUCH flog sie bei Seed 1 vor der Landung auf; 18 der Seeds
    // 1–20 zeigen den vollen Ablauf (vorher 19).
    const m = createMatch({ seed: 2, pitch: PITCHES.rasenplatz, human: false, duration: 200, incidents: true });
    m.incidentPlan = { type: 'taube', at: 2 };
    const seen = [];
    let shotWhilePerched = false;
    for (let i = 0; i < 60 * 120 && m.incident?.type !== 'taube'; i++) {
      stepMatch(m, undefined, DT);
      const st = m.pigeon?.state;
      if (st && seen.at(-1) !== st) seen.push(st);
      if (st === 'latte') {
        expect(m.pigeon.y).toBeCloseTo(m.pitch.goalHeight + 0.06, 5); // auf der Latte
        expect(Math.abs(m.pigeon.pos.x)).toBeCloseTo(m.pitch.halfLength, 5);
      }
      if (st === 'auf' && m.events.some((e) => e.type === 'shot')) shotWhilePerched = true;
      if (st === 'auf' && !shotWhilePerched) shotWhilePerched = m.shotTime === m.time || m.time - m.shotTime < 0.1;
    }
    expect(seen.slice(0, 4)).toEqual(['anflug', 'latte', 'auf', 'wartet']);
    expect(shotWhilePerched).toBe(true);
    expect(m.incident?.type).toBe('taube');
    expect(m.pigeon.state).toBe('gleiten');
  }, 60000);

  it('Zaun: einer klettert hoch, zwei stehen am Zaun, die Hände der anderen gehen an den Kopf', () => {
    let m = null;
    for (const seed of [11, 12, 13, 14, 15, 16]) {
      const t = createMatch({ seed, pitch: PITCHES.hinterhof, human: false, duration: 120, incidents: true });
      t.incidentPlan = { type: 'zaun', at: 2 };
      for (let i = 0; i < 60 * 100 && t.incident?.type !== 'zaun'; i++) stepMatch(t, undefined, DT);
      if (t.incident?.type === 'zaun') {
        m = t;
        break;
      }
    }
    expect(m, 'Zaun-Vorfall tritt auf').not.toBeNull();
    const { climber, helpers } = m.incident;
    let maxLift = 0;
    const gestures = new Set();
    run(m, 20, () =>
      m.players.forEach((p, i) => {
        const pose = incidentPose(m, p, i);
        if (p.id === climber.id) maxLift = Math.max(maxLift, pose.lift);
        if (pose.gesture) gestures.add(`${helpers.includes(p.id) ? 'helfer' : p.id === climber.id ? 'kletterer' : 'rest'}:${pose.gesture}`);
      }),
    );
    expect(maxLift).toBeCloseTo(CLIMB.height, 1);
    expect(gestures.has('kletterer:klettern')).toBe(true);
    expect(gestures.has('helfer:zaun')).toBe(true);
    expect(m.incident).toBeNull(); // er ist wieder unten, der Vorfall zu Ende
  }, 60000);

  it('climbLift: hoch, oben, runter', () => {
    expect(climbLift(-1)).toBe(0);
    expect(climbLift(CLIMB.up / 2)).toBeGreaterThan(0);
    expect(climbLift(CLIMB.up + 0.1)).toBe(CLIMB.height);
    expect(climbLift(CLIMB.up + CLIMB.top + CLIMB.down / 2)).toBeLessThan(CLIMB.height);
    expect(climbLift(CLIMB.up + CLIMB.top + CLIMB.down + 1)).toBe(0);
  });

  it('Sprenger: wer in den Strahl gerät, rennt zum Rand, die anderen schauen hin und zeigen oder schimpfen', () => {
    const m = start('sprenger', 'rasenplatz');
    const seen = new Set();
    run(m, 4, () =>
      m.players.forEach((p, i) => {
        const g = incidentPose(m, p, i);
        seen.add(g.cover ? 'cover' : g.gesture);
      }),
    );
    expect(m.incident?.fled.size).toBeGreaterThan(0);
    expect(m.incident.fled.size).toBeLessThan(m.players.length);
    expect(seen.has('cover')).toBe(true);
    expect(seen.has('zeigen') || seen.has('schimpfen')).toBe(true);
  });

  it('Autoalarm: alle zeigen zum Auto, der Schütze fasst sich an den Kopf', () => {
    let m = null;
    for (const seed of [15, 16, 17, 18, 19, 20]) {
      const t = createMatch({ seed, pitch: PITCHES.parkplatz, human: false, duration: 80, incidents: true });
      t.incidentPlan = { type: 'autoalarm', at: 2 };
      t.lastTouchTeam = 0;
      for (let i = 0; i < 60 * 70 && !t.incident; i++) {
        stepMatch(t, undefined, DT);
        if (t.time > 2 && !t.incident && t.phase === 'play') incidentOnBall(t, { type: 'car', x: t.ball.pos.x, z: t.pitch.halfWidth + 1 });
      }
      if (t.incident?.type === 'autoalarm') {
        m = t;
        break;
      }
    }
    expect(m).not.toBeNull();
    run(m, 2);
    const g = m.players.map((p, i) => incidentPose(m, p, i).gesture);
    expect(g.filter((x) => x === 'zeigen').length).toBeGreaterThan(m.players.length / 2);
    const shooter = m.players.findIndex((p) => p.id === m.ball.lastTouch);
    if (shooter >= 0) expect(g[shooter]).toBe('haende');
    const p = m.players[0];
    const toCar = (m.incident.info.x - p.pos.x) * p.facing.x + (m.incident.info.z - p.pos.z) * p.facing.z;
    expect(toCar).toBeGreaterThan(0);
  }, 60000);

  it('Ersatzschiri: der Schiri hält sich das Bein, zwei Spieler laufen zu ihm', () => {
    const m = start('ersatzschiri', 'rasenplatz');
    expect(refereePose(m)).toBe('wade');
    run(m, 4);
    const near = m.players.filter((p) => Math.hypot(p.pos.x - m.referee.pos.x, p.pos.z - m.referee.pos.z) < 2.5);
    expect(near.length).toBe(2);
    expect(near.every((p) => incidentPose(m, p, m.players.indexOf(p)).gesture === 'schulter')).toBe(true);
    for (let i = 0; i < 60 * 10 && m.incident; i++) stepMatch(m, undefined, DT);
    expect(refereePose(m)).toBeNull();
  });
});
