// Reaktionen der Figuren (nur Darstellung): Nach einem vergebenen Schuss greift sich der Schütze an den Kopf
// oder winkt ab, der Torwart ballt nach der Parade die Faust; beim Tor bilden die Mitspieler eine Traube.
import { describe, expect, it } from 'vitest';
import { advantageGesture, BOOK_FOR, CARD_AT, CARD_HOLD, cardGesture, catchKind, consolers, crowdCues, dribbleCarry, DUEL_FAR, duelPairs, FALL, FALL_TOTAL, foeBearing, foulFrame, foulLayout, foulPlace, foulPlan, isAerial, isChance, isFumble, kickFoot, mateCelebration, moveClocks, penaltyGoal, poseTime, punchStyle, refCrowd, refereeSignal, shotReactions, SIM_STEP, SUB_FIVE, SUB_WALK, subScene, THROW_RUN, throwInRun, TIRED_SPEED, TIRED_STAMINA, tiredFace, variation, WALK_MAX, walkOffStart, walkOffStep, WARMUP_AWAY, WARMUP_CYCLE, WARMUP_FROM, WARMUP_HOME, WARMUP_LANE, WARMUP_PLAN, warmupPicks, warmupSpot, warmupStep, warmupTime, whistleTimes, wideStance } from '../src/render/reactions.js';
import { minute90 } from '../src/sim/minute.js';
import { LIMITED_SUBS } from '../src/sim/squad.js';
import { attackDir } from '../src/sim/players.js';
import { createMatch, matchDuration, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';

describe('Reaktionen nach Schüssen und Toren', () => {
  it('Schütze und Torwart reagieren, Mitspieler laufen zum Torschützen und umarmen ihn', () => {
    const seen = new Map();
    const add = (k) => seen.set(k, (seen.get(k) ?? 0) + 1);
    let goals = 0;
    for (const seed of [5, 6, 7]) {
      const m = createMatch({ seed, pitch: PITCHES.rasenplatz, human: false, duration: 240, aiCoach: false });
      const state = {};
      while (m.phase !== 'ended') {
        stepMatch(m, undefined, 1 / 60);
        for (const r of shotReactions(state, m)) {
          add(r.gesture);
          const p = m.players.find((q) => q.id === r.id);
          if (r.gesture === 'geballt') expect(p.role).toBe('gk');
          else expect(m.events.some((e) => e.type === 'goal')).toBe(false);
        }
        goals += m.events.filter((e) => e.type === 'goal').length;
        m.events.length = 0;
        for (const p of m.players) if (p.mood === 'celebrate') add(mateCelebration(m, p, 'eigen'));
      }
    }
    expect(seen.get('haende') ?? 0).toBeGreaterThan(0);
    expect(seen.get('abwinken') ?? 0).toBeGreaterThan(0);
    expect(seen.get('geballt') ?? 0).toBeGreaterThan(0);
    expect(goals).toBeGreaterThan(0);
    expect(seen.get('umarmen') ?? 0).toBeGreaterThan(0);
    expect(seen.get('hinterher') ?? 0).toBeGreaterThan(0);
  }, 120000);

  it('kein Ärger nach einem Tor: der letzte Schuss wird beim Tor vergessen', () => {
    const state = {};
    const match = { time: 10, players: [{ id: 'a', team: 0 }, { id: 'k', team: 1, role: 'gk' }], events: [{ type: 'shot', playerId: 'a' }, { type: 'goal', team: 0 }] };
    expect(shotReactions(state, match)).toEqual([]);
    match.events = [{ type: 'out', restart: 'goalkick', team: 1 }];
    expect(shotReactions(state, match)).toEqual([]);
  });

  it('Schiri zeigt an: Ecke zur Fahne, Abstoß und Elfmeter zum Punkt, Freistoß in Angriffsrichtung, Tor zur Mitte', () => {
    const kinds = new Map();
    for (const seed of [5, 6, 7, 8]) {
      const m = createMatch({ seed, pitch: PITCHES.rasenplatz, human: false, duration: matchDuration(PITCHES.rasenplatz), aiCoach: false });
      while (m.phase !== 'ended') {
        stepMatch(m, undefined, 1 / 60);
        const sig = refereeSignal(m, attackDir);
        const e = m.events.find((x) => x.type === 'goal' || (x.type === 'setpiece' && x.kind !== 'kickoff'));
        if (e) {
          expect(sig).not.toBeNull();
          const k = e.type === 'goal' ? 'goal' : e.kind;
          kinds.set(k, (kinds.get(k) ?? 0) + 1);
          if (k === 'goal') expect(sig).toMatchObject({ x: 0, z: 0 });
          else if (k === 'corner') expect(Math.abs(sig.x)).toBeGreaterThan(m.pitch.halfLength - 1);
          else if (k === 'freekick' || k === 'throwin') expect(Math.sign(sig.x - m.referee.pos.x)).toBe(attackDir(m, e.team));
        }
        m.events.length = 0;
      }
    }
    for (const k of ['goal', 'corner', 'goalkick', 'throwin']) expect(kinds.get(k) ?? 0, k).toBeGreaterThan(0);
  }, 120000);

  it('Wechsel: erst abklatschen am Neuen, dann über die Seitenlinie raus, danach weg', () => {
    const sub = { x: 0, z: 9.4, t: 0 };
    const first = subScene(sub, 0.1);
    expect(first.gesture).toBe('abklatschen');
    expect(Math.abs(first.x - sub.x)).toBeLessThan(1);
    let last = first;
    while (sub.t + 0.1 < SUB_FIVE + SUB_WALK - 0.05) last = subScene(sub, 0.1);
    expect(last.done).toBeUndefined();
    expect(last.z).toBeGreaterThan(9.4 + 2); // jenseits der Linie
    expect(subScene(sub, 0.2).done).toBe(true);
  });

  it('Torwart: Fangart nach Ballhöhe, Fausten beidhändig nur mittig, Breitmachen nur gegen den Ballführer, Abpraller', () => {
    expect([0.11, 0.7, 0.8, 1.2, 1.49, 1.5, 2.2].map(catchKind)).toEqual(['tief', 'tief', 'brust', 'brust', 'brust', 'kopf', 'kopf']);
    expect([0, 0.49, -0.49].map(punchStyle)).toEqual(['beide', 'beide', 'beide']);
    expect([0.5, 2].map(punchStyle)).toEqual(['rechts', 'rechts']);
    expect(punchStyle(-0.5)).toBe('links');
    const seen = {};
    const add = (k) => (seen[k] = (seen[k] ?? 0) + 1);
    // 6 statt 3 Spiele (Nutzer-OK 2026-12-26, Körperkontakt contact.js): In den Spielen 5–7 fängt der Torwart keinen Ball, in 30 Spielen 2,0 je Spiel.
    for (const seed of [5, 6, 7, 8, 9, 10]) {
      const m = createMatch({ seed, pitch: PITCHES.rasenplatz, human: false, duration: 240, aiCoach: false });
      const held = {};
      while (m.phase !== 'ended') {
        stepMatch(m, undefined, 1 / 60);
        for (const g of m.players.filter((p) => p.role === 'gk')) {
          const h = m.ball.holder === g.id;
          // Zugreifen: Die Ballhöhe im Schritt des Fangens bestimmt die Art; „hoch“ der Simulation ist Kopfhöhe.
          if (h && !held[g.id] && m.phase === 'play') {
            const ev = m.events.find((e) => e.type === 'catch' && e.playerId === g.id);
            if (ev) expect(catchKind(m.ball.pos.y) === 'kopf', 'hoch = Kopf').toBe(!!ev.high);
            add('catch');
          }
          held[g.id] = h;
          const w = wideStance(m, g);
          expect(w >= 0 && w <= 1).toBe(true);
          if (w > 0) {
            // nur mit einem Gegner am Ball, vor dem Torwart und höchstens 7 m entfernt
            const s = attackDir(m, g.team);
            const o = m.players.find((q) => q.team !== g.team && q.id === m.ball.lastTouch);
            expect(o, 'Ballführer').toBeTruthy();
            expect(Math.hypot(o.pos.x - g.pos.x, o.pos.z - g.pos.z)).toBeLessThanOrEqual(7);
            expect((o.pos.x - g.pos.x) * s).toBeGreaterThanOrEqual(-0.3);
            expect(m.ball.holder).toBeNull();
            add('breit');
          }
        }
        for (const e of m.events) {
          if (isFumble(e, m)) add('abpraller');
          if (e.type === 'save' && e.punch) {
            const g = m.players.find((p) => p.id === e.playerId);
            const lateral = m.ball.pos.z - g.pos.z;
            const st = punchStyle(lateral);
            expect(st === 'beide').toBe(Math.abs(lateral) < 0.5);
            add('faust');
          }
          if (e.type === 'save') {
            // Abpraller = nicht gefaustet und nach vorn weg; über die Latte/ums Tor gelenkt ist keiner.
            const g = m.players.find((p) => p.id === e.playerId);
            const forward = m.ball.vel.x * attackDir(m, g.team) > 0;
            expect(isFumble(e, m)).toBe(!e.punch && forward);
            if (!e.punch && !forward) add('gelenkt');
          }
          if (e.type === 'catch') expect(isFumble(e, m)).toBe(false);
        }
        m.events.length = 0;
      }
    }
    for (const k of ['catch', 'breit', 'abpraller', 'faust']) expect(seen[k] ?? 0, k).toBeGreaterThan(0);
  }, 120000);
});

describe('Erschöpfung im Gesicht', () => {
  it('Schwellen mit Hysterese, Sprint und Verletzte zeigen sie nicht', () => {
    const p = { stamina: 0.2, vel: { x: 0, z: 0 }, state: 'normal' };
    expect(tiredFace(p)).toBe(true);
    expect(tiredFace({ ...p, stamina: 0.5 })).toBe(false);
    expect(tiredFace({ ...p, vel: { x: 6, z: 0 } })).toBe(false);
    expect(tiredFace({ ...p, state: 'tackle' })).toBe(false);
    expect(tiredFace({ ...p, injury: { severity: 1 } })).toBe(false);
    const edge = { ...p, stamina: TIRED_STAMINA * 1.1 }; // zwischen Schwelle und Schwelle × 1,2
    expect(tiredFace(edge, false)).toBe(false);
    expect(tiredFace(edge, true)).toBe(true);
  });

  it('in echten Spielen werden Spieler müde, aber nicht alle, und nur im Stand oder Trab', () => {
    let tired = 0;
    let frames = 0;
    const ever = new Set();
    const all = new Set();
    for (const seed of [5]) {
      const m = createMatch({ seed, pitch: PITCHES.rasenplatz, human: false, duration: 240, aiCoach: false });
      const was = new Map();
      let n = 0;
      while (m.phase !== 'ended') {
        stepMatch(m, undefined, 1 / 60);
        if (++n % 20) continue; // alle 1/3 s genügt
        for (const p of m.players) {
          const t = tiredFace(p, was.get(p.id));
          was.set(p.id, t);
          frames++;
          all.add(seed + p.id);
          if (t) {
            tired++;
            ever.add(seed + p.id);
            expect(Math.hypot(p.vel.x, p.vel.z)).toBeLessThan(TIRED_SPEED * 1.2);
            expect(p.stamina).toBeLessThan(TIRED_STAMINA * 1.2);
          }
        }
      }
    }
    expect(tired).toBeGreaterThan(0);
    expect(tired).toBeLessThan(frames * 0.5);
    expect(ever.size).toBeLessThan(all.size);
  }, 180000);

  it('Spielfluss: Einwurf-Anlauf endet am Punkt, Zweikämpfe nur Gegner nah am Ball, Schussfuß nach Ballseite', () => {
    let runs = 0;
    let duels = 0;
    let feet = new Set();
    for (const seed of [5, 6, 7]) {
      const m = createMatch({ seed, pitch: PITCHES.rasenplatz, human: false, duration: 300, aiCoach: false });
      let prevU = 0;
      while (m.phase !== 'ended') {
        stepMatch(m, undefined, 1 / 60);
        m.events.length = 0;
        const r = throwInRun(m);
        if (r) {
          runs++;
          const p = m.players.find((q) => q.id === r.id);
          expect(m.ball.holder).toBe(r.id);
          expect(r.off).toBeGreaterThanOrEqual(0);
          expect(r.off).toBeLessThanOrEqual(2.4 + 1e-9);
          // hinter ihm bleibt es auf dem Platz, am Ende des Anlaufs steht er auf dem Punkt
          expect(Math.abs(p.pos.x - r.dir * r.off)).toBeLessThanOrEqual(m.pitch.halfLength - 0.3 + 1e-9);
          if (r.u >= 1) expect(r.off).toBe(0);
          expect(r.u).toBeGreaterThanOrEqual(prevU - 1e-9);
          prevU = r.u;
        } else prevU = 0;
        for (const d of duelPairs(m)) {
          duels++;
          const a = m.players.find((q) => q.id === d.id);
          const b = m.players.find((q) => q.id === d.foe);
          expect(a.team).not.toBe(b.team);
          expect(Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z)).toBeLessThan(DUEL_FAR);
          expect(d.k).toBeGreaterThan(0);
          expect(d.k).toBeLessThanOrEqual(1);
        }
        for (const p of m.players) if (p.kickAnim > 0.29) feet.add(kickFoot(p, m.ball, 1));
      }
    }
    expect(runs).toBeGreaterThan(30); // mehrere Einwürfe mit Anlauf
    expect(duels).toBeGreaterThan(0);
    expect(feet.size).toBe(2); // beide Füße kommen vor
  }, 120000);

  it('Richtungshelfer: Gegner rechts/links/vorn/hinten, Anlaufdauer', () => {
    expect(foeBearing(0, 1, 0)).toBeCloseTo(Math.PI / 2, 5); // Blick +z, Gegner bei +x: rechts
    expect(foeBearing(0, 0, 1)).toBeCloseTo(0, 5);
    expect(Math.abs(foeBearing(0, 0, -1))).toBeCloseTo(Math.PI, 5);
    expect(foeBearing(Math.PI / 2, 0, -1)).toBeCloseTo(Math.PI / 2, 5); // Blick +x, Gegner bei -z: rechts
    expect(THROW_RUN).toBeGreaterThan(1);
  });
});

describe('Aufwärmen am Rand', () => {
  const mk = (seed = 5, pitch = PITCHES.rasenplatz) => createMatch({ seed, pitch, human: false, duration: 240, aiCoach: false });

  it('wählt nur Bankspieler: geplanter Einwechselspieler zuerst, dann Position des Müdesten, nie die Ausgewechselten', () => {
    const m = mk();
    for (const team of [0, 1]) {
      const picks = warmupPicks(m, team, 2);
      expect(picks.length).toBe(2);
      for (const b of picks) expect(m.bench[team]).toContain(b);
      expect(new Set(picks.map((b) => b.id)).size).toBe(2);
    }
    expect(warmupPicks(m, 0, 0)).toEqual([]);
    // Ein Wechsel ist angesagt: genau dieser Spieler wärmt sich zuerst auf, auch wenn er hinten auf der Bank sitzt.
    const last = m.bench[0].at(-1);
    m.subPlan = [{ outId: m.players.find((p) => p.team === 0 && p.role !== 'gk').id, inId: last.id }, null];
    expect(warmupPicks(m, 0, 2)[0]).toBe(last);
    // Der müdeste Feldspieler bestimmt die Position des zweiten Kandidaten.
    m.subPlan = null;
    const tired = m.players.filter((p) => p.team === 1 && p.role !== 'gk').sort((a, b) => a.stamina - b.stamina)[0];
    const sameRole = m.bench[1].find((b) => b.position === tired.role);
    if (sameRole) expect(warmupPicks(m, 1, 1)[0]).toBe(sameRole);
    // Ausgewechselte bleiben draußen; ist das Wechselkontingent leer, wärmt sich keiner auf.
    const first = warmupPicks(m, 0, 1)[0];
    expect(warmupPicks(m, 0, 1, new Set([first.id]))[0]).not.toBe(first);
    m.subRule = LIMITED_SUBS;
    m.subsUsed = [LIMITED_SUBS.limit, 0];
    expect(warmupPicks(m, 0, 2)).toEqual([]);
    expect(warmupPicks(m, 1, 2).length).toBe(2);
    expect(WARMUP_HOME + WARMUP_AWAY).toBeLessThanOrEqual(4);
  });

  it('beginnt erst ab Minute 25, vorher nur, wenn jemand angeschlagen ist', () => {
    const m = mk(5);
    m.time = 1;
    expect([0, 1].map((t) => warmupTime(m, t))).toEqual([false, false]);
    m.players.find((p) => p.team === 1).knock = { kind: 'wade', out: true, time: 1 };
    expect([0, 1].map((t) => warmupTime(m, t))).toEqual([false, true]);
    while (minute90(m) < WARMUP_FROM) (expect(warmupTime(m, 0)).toBe(false), (m.time += 1));
    expect(minute90(m)).toBe(25);
    expect(warmupTime(m, 0)).toBe(true);
    const [first, second] = warmupPicks(m, 0, 2);
    expect(warmupPicks(m, 0, 1, null, [second.id])[0]).toBe(second); // wer dabei ist, macht weiter
    expect(first).not.toBe(second);
  });

  it('verändert die Simulation nicht und liefert im ganzen Spiel nur Bankspieler (kein Feldspieler doppelt)', () => {
    const m = mk(6);
    const out = new Set();
    let subs = 0;
    const planned = new Set();
    while (m.phase !== 'ended') {
      stepMatch(m, undefined, 1 / 60);
      for (const e of m.events) if (e.type === 'sub') (subs++, out.add(e.outId));
      for (const team of [0, 1]) {
        const before = JSON.stringify([m.bench[team].map((b) => b.id), m.players.map((p) => p.id), m.subPlan]);
        for (const b of warmupPicks(m, team, 2, out)) {
          expect(m.players.some((p) => p.id === b.id)).toBe(false);
          expect(m.bench[team]).toContain(b);
          expect(out.has(b.id)).toBe(false);
          if (m.subPlan?.[team]?.inId === b.id) planned.add(b.id);
        }
        expect(JSON.stringify([m.bench[team].map((b) => b.id), m.players.map((p) => p.id), m.subPlan])).toBe(before);
      }
      m.events.length = 0;
    }
    expect(subs).toBeGreaterThan(0);
  }, 120000);

  it('Streifen: nur auf Spielorten mit Platz, hinter der Gegenseite, Heim links/Gast rechts, Bahnen im Abstand', () => {
    for (const id of ['rasenplatz', 'sportplatz', 'grossfeld', 'ascheplatz']) {
      const m = mk(5, PITCHES[id]);
      const a = warmupSpot(m, 0);
      const b = warmupSpot(m, 1);
      const c = warmupSpot(m, 0, 1);
      for (const sp of [a, b]) {
        expect(sp.z).toBeLessThan(-m.pitch.halfWidth - 0.3); // hinter der Linie
        expect(sp.z).toBeGreaterThan(-m.pitch.halfWidth - 1); // dicht dran, vor der Bank (Bank ab 1,5 m)
        expect(sp.x1 - sp.x0).toBeGreaterThan(4);
      }
      expect(a.x1).toBeLessThan(0);
      expect(b.x0).toBeGreaterThan(0);
      expect(Math.abs(Math.max(Math.abs(a.x0), Math.abs(b.x1)))).toBeLessThan(m.pitch.halfLength); // vor der Eckfahne
      expect(a.z - c.z).toBeCloseTo(WARMUP_LANE, 9);
    }
    for (const id of ['halle', 'hinterhof', 'parkplatz', 'park']) expect(warmupSpot(mk(5, PITCHES[id]), 0), id).toBeNull();
  });

  it('Ablauf: bleibt auf dem Streifen, läuft stetig, zeigt alle Übungen, Dehnen erst links, dann rechts', () => {
    const w = { x0: -16, x1: -8, z: -17.5, t: 0 };
    const out = {};
    const seen = new Set();
    let prev = null;
    const dt = 1 / 60;
    let turned = 0;
    let lastDir = null;
    for (let k = 0; k < 60 * WARMUP_CYCLE * 2; k++) {
      warmupStep(w, dt, out);
      seen.add(out.gesture);
      expect(out.x).toBeGreaterThanOrEqual(-16 - 1e-9);
      expect(out.x).toBeLessThanOrEqual(-8 + 1e-9);
      expect(out.z).toBe(-17.5);
      expect(Number.isFinite(out.angle)).toBe(true);
      if (prev) {
        expect(Math.abs(out.x - prev)).toBeLessThanOrEqual(out.speed * dt + 1e-9); // nie schneller als sein Tempo
        if (out.speed === 0) expect(out.x).toBe(prev); // Übungen im Stand
      }
      prev = out.x;
      if (out.speed > 0 && w.dir !== lastDir) (lastDir !== null && turned++, (lastDir = w.dir));
    }
    for (const g of [null, 'dehnenL', 'dehnenR', 'hopser', 'kreisen', 'armkreisen']) expect(seen.has(g), String(g)).toBe(true);
    expect(turned).toBeGreaterThan(2); // läuft hin und her
    // Reihenfolge im Plan: erst L, dann R innerhalb derselben Dehnübung
    const st = { x0: 0, x1: 8, z: 0, t: WARMUP_PLAN[0].dur };
    expect(warmupStep(st, 0.01, {}).gesture).toBe('dehnenL');
    st.t = WARMUP_PLAN[0].dur + WARMUP_PLAN[1].dur - 0.5;
    expect(warmupStep(st, 0.01, {}).gesture).toBe('dehnenR');
    // Das Ergebnisobjekt wird wiederverwendet (keine Allokation je Bild).
    expect(warmupStep(w, dt, out)).toBe(out);
  });
});

describe('Zuschauer-Reaktionen auf Spielereignisse', () => {
  const m = createMatch({ seed: 5, pitch: PITCHES.rasenplatz, human: false, duration: 240, aiCoach: false });
  const field = (team) => m.players.find((p) => p.team === team && p.role !== 'gk');
  const kinds = (cues) => Object.fromEntries(cues.map((c) => [`${c.who}:${c.kind}`, c.share]));
  const place = (p, x, z) => ((p.pos.x = x), (p.pos.z = z));

  it('Chance (nah am Tor): Anhänger des Schützen stehen auf, die anderen halten still; Fernschuss nur Vorbeugen', () => {
    const s = field(0);
    const gx = attackDir(m, 0) * m.pitch.halfLength;
    place(s, gx - attackDir(m, 0) * 8, 1);
    expect(isChance(m, s)).toBe(true);
    const near = crowdCues({}, m, { type: 'shot', playerId: s.id });
    expect(near.find((c) => c.kind === 'rise')).toMatchObject({ who: 0 });
    expect(kinds(near)['1:lean']).toBeDefined();
    place(s, gx - attackDir(m, 0) * 30, 8);
    expect(isChance(m, s)).toBe(false);
    const far = crowdCues({}, m, { type: 'shot', playerId: s.id });
    expect(far.map((c) => c.kind)).toEqual(['lean']);
    expect(far[0].who).toBe('all');
    // Wer in Gegenrichtung angreift, hat sein Tor auf der anderen Seite.
    const g = field(1);
    place(g, attackDir(m, 1) * m.pitch.halfLength - attackDir(m, 1) * 5, 0);
    expect(crowdCues({}, m, { type: 'shot', playerId: g.id }).find((c) => c.kind === 'rise').who).toBe(1);
  });

  it('Parade, Pfosten, vorbei: der Schütze und seine Fans ärgern sich, die des Torwarts klatschen', () => {
    const s = field(0);
    const k = m.players.find((p) => p.team === 1 && p.role === 'gk');
    const state = {};
    m.time = 100;
    place(s, attackDir(m, 0) * m.pitch.halfLength - 5 * attackDir(m, 0), 0);
    crowdCues(state, m, { type: 'shot', playerId: s.id });
    m.time = 100.5;
    const save = kinds(crowdCues(state, m, { type: 'save', playerId: k.id }));
    expect(save['0:head']).toBe(0.5); // Fans des Schützen: Hände an den Kopf
    expect(save['1:clap']).toBeGreaterThan(0);
    const post = crowdCues(state, m, { type: 'post' });
    expect(post[0]).toMatchObject({ who: 0, kind: 'head' });
    expect(post[0].share).toBeGreaterThan(0.5);
    expect(crowdCues(state, m, { type: 'out', restart: 'goalkick', team: 1 })[0]).toMatchObject({ who: 0, kind: 'head' });
    expect(crowdCues(state, m, { type: 'out', restart: 'goalkick', team: 0 })).toEqual([]); // eigener Abstoß: kein Ärger
    // Der Schuss ist lange her: Pfosten und Parade lösen keinen gezielten Ärger aus.
    m.time = 120;
    expect(crowdCues(state, m, { type: 'post' })[0].who).toBe('all');
    expect(kinds(crowdCues(state, m, { type: 'save', playerId: k.id }))['0:head']).toBeLessThan(0.5);
  });

  it('Tor: Fans des Torschützen springen, bei Eigentor die der anderen Mannschaft; der Schuss wird vergessen', () => {
    const st = { lastShot: { team: 0, time: m.time } };
    const c = crowdCues(st, m, { type: 'goal', team: 0 });
    expect(c[0]).toMatchObject({ who: 0, kind: 'cheer' });
    expect(c.find((x) => x.who === 1)).toMatchObject({ kind: 'head' });
    expect(st.lastShot).toBeNull();
    expect(crowdCues({}, m, { type: 'goal', team: 0, ownGoal: true })[0].who).toBe(1);
    expect(crowdCues({}, m, { type: 'pass' })).toEqual([]);
  });
});

// --- Fouls, Pfiff, Karten (nur Darstellung) ---
describe('Fouls sichtbar machen', () => {
  const ev = (kind, type = 'foul', extra = {}) => ({ type, kind, playerId: 'p1-3', victimId: 'p0-5', ...extra });

  it('Variation ist fest aus den Kennungen: gleich bei gleicher Eingabe, gestreut über 0…1, nie aus der Simulation', () => {
    expect(variation('a', 'b')).toBe(variation('a', 'b'));
    expect(variation('a', 'b')).not.toBe(variation('b', 'a'));
    const xs = Array.from({ length: 400 }, (_, i) => variation(`0-${i % 11}`, `1-${i}`, 'push'));
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...xs)).toBeLessThan(1);
    const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
    expect(mean).toBeGreaterThan(0.4);
    expect(mean).toBeLessThan(0.6);
  });

  it('jede Art hat ihre Szene: Trikot rücklings, Schubsen seitlich, Beinstellen nach vorn, Kopfballduell mit Sprung', () => {
    const fam = (kind, ctx = {}) => {
      const seen = new Set();
      for (let i = 0; i < 60; i++) seen.add(foulPlan({ ...ev(kind), playerId: `1-${i}` }, ctx).vicAct);
      return [...seen];
    };
    expect(fam('shirt').every((a) => /Rueck$/.test(a))).toBe(true);
    expect(fam('shirt')).toContain('sturzRueck');
    expect(fam('push').every((a) => /Seite$/.test(a))).toBe(true);
    expect(fam('trip').every((a) => /Vorn$/.test(a))).toBe(true);
    expect(fam('push', { air: true }).every((a) => /Luft$/.test(a))).toBe(true);
    expect(fam('hold').some((a) => a.startsWith('sturz'))).toBe(true);
    const sides = new Set(Array.from({ length: 30 }, (_, i) => foulPlan({ ...ev('push'), victimId: `0-${i}` }).s));
    expect([...sides].sort()).toEqual([-1, 1]); // fällt mal nach links, mal nach rechts
    expect(foulPlan(ev('shirt')).offAct).toBe('ziehen');
    expect(foulPlan(ev('push')).offAct).toBe('schubsen');
    expect(foulPlan(ev('push'), { air: true }).offAct).toBe('schubsenLuft');
    expect(foulPlan(ev('trip')).offAct).toBe('beinstellen');
    // ohne Pfiff (no_call, Vorteil): nur Taumeln, kein Sturz; Grätsche/Stochern: der Foulende zeigt keinen Griff
    for (const type of ['no_call', 'advantage']) for (const kind of ['shirt', 'push', 'trip', 'hold']) expect(foulPlan(ev(kind, type)).fall).toBe(false);
    expect(foulPlan(ev('tackle'), { slide: true }).offAct).toBeNull();
    expect(foulPlan(ev('tackle'), { slide: true }).vicAct).toBe('sturzSeite');
    expect(foulPlan(ev('tackle', 'no_call'), { slide: true }).vicAct).toBeNull(); // liegt laut Simulation (down)
    expect(foulPlan(ev('poke')).vicAct).toBe('sturzVorn');
    // liegt er laut Simulation weiter (verletzt): der Sturz endet im Liegen
    const hurt = foulPlan(ev('trip'), { hurtDown: true });
    expect(hurt.dur).toBeCloseTo(FALL.yank + FALL.down + FALL.lie, 5);
    expect(foulPlan(ev('tackle'), { poke: true, hurtDown: true }).dur).toBeCloseTo(hurt.dur, 5); // auch das Stochern endet im Liegen
  });

  it('Zeitverlauf: Sturz dauert FALL_TOTAL (Gefoulter steht vor dem Freistoß nach 1,3 s + Rest), Elfmeter liegt länger, danach keine Pose', () => {
    expect(FALL_TOTAL).toBeLessThan(1.6);
    const plan = foulPlan(ev('trip'));
    const out = {};
    foulFrame(plan, 0, out);
    expect(out.vW).toBe(0); // beginnt weich
    foulFrame(plan, 0.5, out);
    expect(out.vAct).toBe(plan.vicAct);
    expect(out.vW).toBe(1);
    foulFrame(plan, plan.dur + 0.01, out);
    expect(out.vAct).toBeNull();
    expect(out.oAct).toBeNull();
    const pen = foulPlan(ev('trip', 'foul', { penalty: true }));
    expect(pen.dur).toBeCloseTo(plan.dur + 0.5, 5);
    // die Pose hält die Liegephase an, danach läuft sie weiter und endet gleichzeitig mit dem Sturz
    const lieEnd = FALL.yank + FALL.down + FALL.lie;
    expect(poseTime(pen, lieEnd + 0.3)).toBeCloseTo(lieEnd, 3);
    expect(poseTime(pen, pen.dur)).toBeCloseTo(FALL_TOTAL, 5);
    expect(poseTime(plan, 0.77)).toBe(0.77);
    // Gesten danach: Foulender hebt die Hände schon vor dem Aufstehen des Gefoulten, der reklamiert erst, wenn er steht
    const w = whistleTimes(plan);
    expect(w.off[0]).toBeLessThan(w.vic[0]);
    expect(w.vic[0]).toBeGreaterThan(FALL.yank + FALL.down);
    expect(whistleTimes(plan, true).vic).toBeNull();
  });

  it('Wege und Aufstellung: alle Werte endlich, der Foulende steht im Griffabstand, Gefoulter wird weggezogen/gestoßen', () => {
    for (const kind of ['shirt', 'hold', 'push', 'trip', 'tackle', 'poke']) for (const air of [false, true]) for (const type of ['foul', 'no_call']) for (const s of [-1, 1]) {
      const plan = { ...foulPlan(ev(kind, type), { air }), s };
      for (let t = 0; t <= plan.dur + 0.2; t += 1 / 30) {
        const fr = foulFrame(plan, t, {});
        const pl = foulPlace({ x: 3, z: -2, yaw: 0.7 }, fr, {});
        for (const v of [fr.vx, fr.vz, fr.ox, fr.oz, fr.oyaw, fr.vT, fr.oT, fr.vW, fr.oW, pl.vx, pl.vz, pl.ox, pl.oz, pl.oyaw]) expect(Number.isFinite(v), `${kind} ${t}`).toBe(true);
        expect(Math.hypot(fr.vx, fr.vz)).toBeLessThan(1.6);
        expect(fr.vW).toBeGreaterThanOrEqual(0);
        expect(fr.vW).toBeLessThanOrEqual(1);
      }
      const lay = foulLayout(plan);
      if (plan.offAct) expect(Math.hypot(lay.x, lay.z)).toBeGreaterThan(0.45);
      else expect(lay).toBeNull();
    }
    // Trikot: Gefoulter nach vorn, Foulender hinter ihm; nach dem Zug liegt V hinter seiner Ausgangsstelle
    const sh = { ...foulPlan(ev('shirt')), fall: true, vicAct: 'sturzRueck' };
    const f0 = foulFrame(sh, 0.05, {});
    const f1 = foulFrame(sh, 0.5, {});
    expect(f0.oz).toBeLessThan(0);
    expect(f1.vz).toBeLessThan(-0.3);
  });

  it('Schiri: Karte erst kurz nach dem Pfiff, dann Notizbuch, Gelb-Rot zeigt erst Gelb dann Rot', () => {
    for (const color of ['yellow', 'red']) {
      expect(cardGesture(color, 0)).toBeNull();
      expect(cardGesture(color, CARD_AT + 0.2)).toBe(color === 'yellow' ? 'karteGelb' : 'karteRot');
      expect(cardGesture(color, CARD_AT + CARD_HOLD + 0.2)).toBe('notizbuch');
      expect(cardGesture(color, CARD_AT + CARD_HOLD + BOOK_FOR + 0.1)).toBeNull();
    }
    const yr = [0.5, 1.0, 1.6, 2.2].map((t) => cardGesture('yellowred', t));
    expect(yr[0]).toBe('karteGelb');
    expect(yr).toContain('karteRot');
    expect(yr.indexOf('karteRot')).toBeGreaterThan(yr.indexOf('karteGelb'));
    const state = { advHold: 0 };
    expect(advantageGesture(state, { advantage: null, time: 5 })).toBeNull();
    expect(advantageGesture(state, { advantage: { team: 0 }, time: 5 })).toBe('vorteil');
    state.advHold = 0.5;
    expect(advantageGesture(state, { advantage: null, time: 5.1 })).toBe('vorteil'); // mindestens kurz sichtbar
  });

  it('Ausgeschlossener: steht zuerst, geht dann langsam zur nächsten Seitenlinie und ist fertig, sobald er dahinter ist', () => {
    const pitch = PITCHES.rasenplatz;
    for (const z of [8, -9, 0]) {
      const w = walkOffStart(pitch, { x: 4, z });
      const out = {};
      walkOffStep(w, 0.5, out);
      expect(out.gesture).toBe('kopfschuetteln');
      expect(out.speed).toBe(0);
      let t = 0.5;
      let prev = out.z;
      while (!out.done && t < WALK_MAX + 1) {
        walkOffStep(w, 1 / 30, out);
        t += 1 / 30;
        expect(Math.abs(out.z - prev)).toBeLessThan(0.2); // höchstens Gehtempo, kein Sprung
        prev = out.z;
      }
      expect(out.done).toBe(true);
      expect(Math.abs(out.z)).toBeGreaterThan(pitch.halfWidth + 1.5);
      expect(out.gesture).toBe('abgang');
      expect(Math.sign(out.z)).toBe(z >= 0 ? 1 : -1);
      expect(out.x).toBe(4);
    }
  });

  it('Mitspieler am Schiri, Trösten, Jubel der Gegner, Elfmetertor, Kopfballduell, Ballführung (echtes Spiel)', () => {
    const m = createMatch({ seed: 11, pitch: PITCHES.rasenplatz, human: false, duration: 120, aiCoach: false });
    for (let i = 0; i < 600; i++) stepMatch(m, undefined, 1 / 60);
    m.events.length = 0;
    const off = m.players.find((p) => p.team === 1 && p.role !== 'gk');
    const vic = m.players.find((p) => p.team === 0 && p.role !== 'gk');
    const crowd = refCrowd(m, off.id, vic.id, m.referee, true);
    expect(crowd.length).toBeLessThanOrEqual(3);
    for (const c of crowd) {
      const p = m.players.find((q) => q.id === c.id);
      expect([off.id, vic.id]).not.toContain(c.id);
      expect(p.role).not.toBe('gk');
      expect(Math.hypot(c.x - p.pos.x, c.z - p.pos.z)).toBeLessThanOrEqual(6.01); // höchstens ein paar Schritte
      expect(Math.hypot(c.x - m.referee.pos.x, c.z - m.referee.pos.z)).toBeGreaterThan(1.9); // nicht in den Schiri hinein
    }
    expect(refCrowd(m, off.id, vic.id, null)).toEqual([]);
    const cons = consolers(m, off);
    expect(cons.filter((c) => c.kind === 'troesten').length).toBeLessThanOrEqual(1);
    for (const c of cons) {
      const p = m.players.find((q) => q.id === c.id);
      expect(p.role).not.toBe('gk');
      if (c.kind === 'jubel') expect(p.team).not.toBe(off.team);
      else expect(p.team).toBe(off.team);
    }
    // Elfmetertor: das Tor nach dem Pfiff der Mannschaft, nicht nach einer Parade
    const st = {};
    expect(penaltyGoal(st, { type: 'setpiece', kind: 'penalty', team: 0 })).toBe(false);
    expect(penaltyGoal(st, { type: 'goal', team: 0 })).toBe(true);
    expect(penaltyGoal(st, { type: 'goal', team: 0 })).toBe(false);
    penaltyGoal(st, { type: 'setpiece', kind: 'penalty', team: 0 });
    penaltyGoal(st, { type: 'save' });
    expect(penaltyGoal(st, { type: 'goal', team: 0 })).toBe(false);
    penaltyGoal(st, { type: 'setpiece', kind: 'penalty', team: 0 });
    expect(penaltyGoal(st, { type: 'goal', team: 1 })).toBe(false);
    // Kopfballduell nur mit Ball in Kopfhöhe in der Nähe
    expect(isAerial({ x: 0, y: 1.8, z: 0 }, { x: 1, z: 1 })).toBe(true);
    expect(isAerial({ x: 0, y: 0.3, z: 0 }, { x: 1, z: 1 })).toBe(false);
    expect(isAerial({ x: 9, y: 1.8, z: 0 }, { x: 1, z: 1 })).toBe(false);
    expect(isAerial(null, { x: 0, z: 0 })).toBe(false);
    // Ballführung: nur wer den Ball dribbelt, am Fuß, in Bewegung
    const p = m.players.find((q) => q.role !== 'gk');
    m.ball.holder = null;
    Object.assign(m.ball, { lastTouch: p.id, lastAction: 'dribble' });
    m.ball.pos.x = p.pos.x + 0.4;
    m.ball.pos.z = p.pos.z;
    m.ball.pos.y = 0.11;
    p.state = 'normal';
    p.vel.x = 3;
    expect(dribbleCarry(m, p)).toBe(1);
    p.vel.x = 0;
    p.vel.z = 0; // steht wirklich still (der Spieler kann nach den 600 Schritten seitlich laufen – hängt vom Spielverlauf ab)
    expect(dribbleCarry(m, p)).toBe(0);
    p.vel.x = 3;
    m.ball.lastAction = 'shoot';
    expect(dribbleCarry(m, p)).toBe(0);
  });

  it('echte Spiele: jedes Foul-, Vorteil- und Karten-Ereignis ergibt eine endliche Szene, die Simulation bleibt unberührt', () => {
    const kinds = new Set();
    const cards = new Set();
    let foulsSeen = 0;
    for (const seed of [21, 22, 23, 24, 25, 26]) {
      const run = (withView) => {
        const m = createMatch({ seed, pitch: PITCHES.rasenplatz, human: false, duration: 420, aiCoach: false });
        const state = {};
        while (m.phase !== 'ended') {
          stepMatch(m, undefined, 1 / 60);
          if (withView)
            for (const e of m.events) {
              if (e.type === 'foul' || e.type === 'no_call' || e.type === 'advantage') {
                const plan = foulPlan(e, { air: e.kind === 'push', hurtDown: false });
                kinds.add(`${e.type}:${e.kind}`);
                foulsSeen++;
                const fr = foulFrame(plan, 0.5, {});
                expect(Number.isFinite(fr.vx + fr.vz + fr.ox + fr.oz)).toBe(true);
              } else if (e.type === 'card') cards.add(`${e.color}:${e.reason}`);
              penaltyGoal(state, e);
              advantageGesture(state, m);
            }
          m.events.length = 0;
        }
        return `${m.score}|${m.time.toFixed(3)}|${m.stats.teams[0].shots}|${m.stats.teams[1].shots}|${m.rng.next()}`;
      };
      expect(run(true)).toBe(run(false)); // die Darstellung zieht keinen Zufall, ändert nichts
    }
    expect(foulsSeen).toBeGreaterThan(8);
    expect(kinds.size).toBeGreaterThanOrEqual(3);
  }, 60000); // alleine 26–32 s auf dem Testrechner, auch schon beim Stand vor dieser Lieferung

  it('Bewegungsuhren: Schuss, Kopfball und Hecht laufen auch bei Tor, Standard und Halbzeit zu Ende (echtes Spiel)', () => {
    let held = 0, stuck = 0;
    for (let seed = 1; seed <= 3; seed++) {
      const m = createMatch({ seed, pitch: PITCHES.bolzplatz, human: false }), seen = new Map();
      for (let i = 0; i < 480 * 60 && m.phase !== 'ended'; i++) {
        stepMatch(m, undefined, SIM_STEP);
        m.events.length = 0;
        for (const p of m.players) {
          const q = seen.get(p.id) ?? { sim: 0, n: 0, own: 0 }, c = moveClocks(q, p, SIM_STEP);
          const same = p.diveAnim + p.kickAnim > 0 && p.diveAnim + p.kickAnim === q.sim;
          q.n = same ? q.n + 1 : 0;
          if (q.n === 60) (held++, (stuck += c.diveAnim + c.kickAnim)); // in der Simulation seit 1 s unverändert
          if (!same) expect([c.diveAnim, c.kickAnim, c.headAnim]).toEqual([p.diveAnim, p.kickAnim, p.headAnim]);
          q.sim = p.diveAnim + p.kickAnim;
          seen.set(p.id, q);
        }
      }
    }
    expect(held).toBeGreaterThan(0);
    expect(stuck).toBe(0);
  });
});
