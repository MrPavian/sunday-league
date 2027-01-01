// Lebenswege, Teil Abschied (ROADMAP 79 a, b, g): amtliche Sterberaten, Sperren, Nachruf – und Verstorbene tauchen nirgends mehr auf.
import { beforeEach, describe, expect, it } from 'vitest';
import { createCareer, finishRound, humanClub, humanFixture, nextSeason, playerOf, prepareMatch, seasonOver, startWeek, takenIndices } from '../src/career/career.js';
import { chronicleData } from '../src/career/sagas.js';
import { deathRate } from '../src/data/mortality.js';
import { draw, elders, farewell, FAREWELL, farewellWeek, LIFEPATHS, lost, memorialCup, people } from '../src/career/farewell.js';
import { eventView, resolveEvent } from '../src/career/events.js';
import { found } from '../src/career/oldboys.js';
import { holderOf, releaseStaff } from '../src/career/staff.js';
import { museum } from '../src/career/museum.js';
import { setHeavy } from '../src/career/privat.js';
import { setLang } from '../src/core/i18n.js';
import { silencePose } from '../src/render/silence.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { attackDir } from '../src/sim/players.js';

beforeEach(() => {
  LIFEPATHS.on = false;
  setLang('de');
});

// Saison ohne Spiele durchlaufen lassen: überall 1:0 für das Heimteam.
function playOut(c, rounds = Infinity) {
  for (let n = 0; n < rounds && !seasonOver(c); n++) {
    for (const f of c.fixtures[c.round]) f.result ??= { home: 1, away: 0 };
    finishRound(c);
    if (c.week?.breakWeek || c.week?.winter) startWeek(c);
  }
}
const alum = (c, k, more = {}) => {
  // Ein Mitspieler hört auf: aus dem Kader zu den Ehemaligen.
  const idx = humanClub(c).squad.filter((i) => i !== c.coach?.idx)[k];
  humanClub(c).squad = humanClub(c).squad.filter((i) => i !== idx);
  c.alumni.push({ idx, name: playerOf(c, idx).name, age: playerOf(c, idx).age, apps: 120, goals: 30, season: 1, role: 'Ehrenmitglied', number: null, ...more });
  return idx;
};

describe('Sterberaten', () => {
  it('stehen genau wie in der amtlichen Tafel, unter 18 nie', () => {
    expect(deathRate(30)).toBe(0.00053);
    expect(deathRate(45)).toBe(0.00194);
    expect(deathRate(80)).toBe(0.05811);
    expect(deathRate(80, true)).toBe(0.03774);
    expect(deathRate(100)).toBe(0.42042);
    expect(deathRate(100, true)).toBe(0.37226);
    expect(deathRate(17)).toBe(0);
    for (const f of [false, true]) for (let a = 40; a < 100; a++) expect(deathRate(a + 1, f)).toBeGreaterThanOrEqual(deathRate(a, f));
  });
});

describe('Abschied', () => {
  it('ausgeschaltet bleibt der Spielstand, wie er ist', () => {
    const c = createCareer({ seed: 5 });
    playOut(c, 3);
    expect(c.farewell).toBeUndefined();
    expect(c.elders).toBeUndefined();
  });

  it('kennt Ämter, Ehemalige, Legenden, Alte Herren und drei Ältere – aber keine Kader, keine Jugend und nicht dich', () => {
    LIFEPATHS.on = true;
    const c = createCareer({ seed: 5 });
    const a = alum(c, 0);
    const list = people(c);
    expect(elders(c)).toHaveLength(FAREWELL.elders);
    expect(new Set(elders(c).map((e) => e.name)).size).toBe(3);
    expect(list.some((p) => p.idx === a && p.apps === 120)).toBe(true);
    expect(list.some((p) => p.role === 'jugendleiter')).toBe(true);
    const safe = new Set([...c.clubs.flatMap((x) => x.squad), ...c.youth.prospects, c.coach?.idx]);
    expect(list.filter((p) => p.idx != null && safe.has(p.idx))).toEqual([]);
    expect(list.every((p) => p.age >= 18)).toBe(true);
  });

  it('nichts in den ersten zwei Saisons, danach zwei ganze Saisons Abstand', () => {
    LIFEPATHS.on = true;
    let cases = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const c = createCareer({ seed });
      for (let s = 1; s <= 12; s++) {
        c.season = s;
        c.round = 0;
        if (c.farewell) c.farewell.drawn = null;
        const due = draw(c);
        if (!due) continue;
        cases++;
        expect(s).toBeGreaterThanOrEqual(3);
        expect(s - (c.farewell.last ?? -99)).toBeGreaterThanOrEqual(3);
        expect(due.round).toBeLessThan(c.fixtures.length - FAREWELL.calm);
        c.farewell.last = s;
      }
    }
    expect(cases).toBeGreaterThan(20);
  });

  it('wartet, solange eine andere Entscheidung ansteht oder gerade gefeiert wurde', () => {
    LIFEPATHS.on = true;
    const c = createCareer({ seed: 5 });
    c.season = 3;
    c.round = 2;
    const key = people(c).find((p) => p.elder).key;
    c.farewell = { dead: [], drawn: 3, due: { key, round: 1, club: humanClub(c).id } };
    c.week.event = { id: 'x', choice: null };
    expect(farewellWeek(c)).toBe(null);
    c.week.event = null;
    c.eventLog = [{ id: 'priv_hochzeit', season: 3, round: 1 }];
    expect(farewellWeek(c)).toBe(null);
    c.eventLog = [];
    expect(farewellWeek(c)?.id).toBe('abschied');
    expect(c.farewell.last).toBe(3);
  });

  it('Schalter „Schwere Ereignisse“ gilt für den ganzen Verein', () => {
    LIFEPATHS.on = true;
    const c = createCareer({ seed: 5, coach: { first: 'Uwe', last: 'Brandt', age: 50, relation: 'verheiratet', profession: 'Elektriker', style: 'libero', children: [] } });
    c.season = 3;
    c.farewell = { dead: [], drawn: 3, due: { key: people(c).find((p) => p.elder).key, round: 0, club: humanClub(c).id } };
    c.week.event = null;
    c.eventLog = [];
    setHeavy(c, false);
    expect(farewellWeek(c)).toBe(null);
    setHeavy(c, true);
    expect(farewellWeek(c)?.id).toBe('abschied');
  });

  it('Verstorbene tauchen nirgends mehr auf, bleiben aber im Museum und in der Festschrift', () => {
    LIFEPATHS.on = true;
    const c = createCareer({ seed: 11 });
    c.season = 4;
    const idx = alum(c, 0, { season: 1 });
    const name = playerOf(c, idx).name;
    c.staff.platzwart = { idx, name };
    c.legends = [{ idx, name, apps: 120, goals: 30, season: 1, honour: 'trikot', board: 2 }];
    c.formers = { [idx]: { season: 1, round: 0, apps: 120, goals: 30, club: null, name } };
    found(c, { free: true });
    if (!c.oldBoys.squad.includes(idx)) c.oldBoys.squad.push(idx);
    c.week.event = null;
    farewell(c, people(c).find((p) => p.idx === idx));
    // Nachruf und Entscheidung nennen ihn einmal …
    expect(c.week.event.text).toContain(name);
    expect(c.week.chat.filter((m) => m.text?.includes(name))).toHaveLength(1);
    resolveEvent(c, 2);
    // … danach steht er in keiner Liste mehr.
    expect(c.staff.platzwart).toBe(null);
    expect(c.alumni.some((a) => a.idx === idx)).toBe(false);
    expect(c.oldBoys.squad).not.toContain(idx);
    expect(c.formers[idx]).toBeUndefined();
    expect(people(c).some((p) => p.idx === idx)).toBe(false);
    expect(takenIndices(c).has(idx)).toBe(true); // kommt nie als Neuzugang wieder
    expect(museum(c).memory[0]).toMatchObject({ name, apps: 120 });
    expect(museum(c).honoured[0]).toMatchObject({ gone: true, board: null });
    expect(chronicleData(c).topApps.some((p) => p.name === name)).toBe(true);
    // Zwei Saisons weiter: kein Chat, kein Ereignis, kein Amt, kein Gerücht, keine Alten Herren mit ihm.
    const seen = [];
    for (let s = 0; s < 2; s++) {
      while (!seasonOver(c)) {
        playOut(c, 1);
        const w = c.week;
        if (!w) continue;
        seen.push(...(w.chat ?? []).filter((m) => m.from === idx || (m.text ?? '').includes(name)).map((m) => m.text));
        // Die Post der Familie nennt ihn noch einmal (afterwards.js), das ist gewollt.
        for (const e of [w.event, w.notice]) if (e && !e.id.startsWith('nachlass') && eventView(c, e).text.includes(name)) seen.push(e.id);
        if ((w.rumors ?? []).some((r) => r.idx === idx)) seen.push('Gerücht');
      }
      expect([...c.clubs.flatMap((x) => x.squad), ...c.youth.prospects, ...c.oldBoys.squad, ...c.alumni.map((a) => a.idx), ...Object.values(c.staff).map((h) => h?.idx)]).not.toContain(idx);
      nextSeason(c);
    }
    expect(seen).toEqual([]);
  });

  it('auch der Jugendleiter der ersten Stunde kommt nicht wieder, wenn das Amt später frei wird', () => {
    LIFEPATHS.on = true;
    const c = createCareer({ seed: 5 });
    const p = people(c).find((x) => x.role === 'jugendleiter');
    farewell(c, p);
    expect(holderOf(c, 'jugendleiter').name).not.toBe(p.name);
    releaseStaff(c, 'jugendleiter');
    expect(holderOf(c, 'jugendleiter').name).not.toBe(p.name);
  });

  it('bringt kein Geld, die Stimmung sinkt bei jeder Entscheidung gleich und erholt sich wieder; die Schweigeminute gilt genau für das nächste Heimspiel', () => {
    LIFEPATHS.on = true;
    for (const choice of [0, 1, 2]) {
      const c = createCareer({ seed: 9 });
      const before = [c.cash, c.mood, c.board?.trust];
      const p = people(c).find((x) => x.elder);
      farewell(c, p);
      resolveEvent(c, choice);
      expect([c.cash, c.board?.trust]).toEqual([before[0], before[2]]);
      expect(c.mood).toBeCloseTo(before[1] - FAREWELL.mood, 5);
      expect(c.week.event.effects ?? []).toEqual([]);
      expect(!!c.farewell.tribute).toBe(choice !== 1);
      if (choice === 0) expect(memorialCup(c)).toContain('Gedächtnisturnier');
      if (choice === 1) continue;
      let home = 0;
      for (let n = 0; n < 6 && home < 2; n++) {
        const f = humanFixture(c);
        const atHome = f.home === humanClub(c).id;
        const m = prepareMatch(c, f, { duration: 10 }).match;
        if (!atHome) expect(m.tribute).toBeUndefined();
        else if (home++ === 0) expect(m.tribute).toEqual({ name: p.name });
        else expect(m.tribute).toBeUndefined();
        playOut(c, 1);
      }
      expect(home).toBe(2);
      expect(c.farewell.mourn).toBe(null); // die Trauer ist vorbei (Rückgabe der Stimmung: danach.test.js)
    }
  });

  it('auf Englisch ohne deutsche Reste', () => {
    LIFEPATHS.on = true;
    const c = createCareer({ seed: 5 });
    const p = people(c).find((x) => x.elder === 'zaun');
    farewell(c, p);
    expect(lost(c)).toHaveLength(1);
    setLang('en');
    const view = eventView(c, c.week.event);
    expect(view.text).toMatch(/has died, aged/);
    expect(view.options).toHaveLength(3);
  });
});

describe('Schweigeminute in 3D', () => {
  it('auf jedem Platz stehen alle am Mittelkreis in der eigenen Hälfte, keiner im anderen', () => {
    for (const [id, pitch] of Object.entries(PITCHES)) {
      const m = createMatch({ seed: 3, pitch, human: false });
      const spots = m.players.map((p) => ({ team: p.team, ...silencePose(m, p) }));
      for (const [i, a] of spots.entries()) {
        expect(Math.sign(a.x), id).toBe(-attackDir(m, a.team));
        expect(Math.abs(a.z), id).toBeLessThan(pitch.halfWidth);
        for (const b of spots.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.z - b.z), id).toBeGreaterThan(1.2);
      }
    }
  });

  it('ändert am Spiel nichts', () => {
    const run = (tribute) => {
      const m = createMatch({ seed: 12, pitch: PITCHES.park, human: false });
      if (tribute) m.tribute = { name: 'Erwin Probst' };
      for (let i = 0; i < 60 * 40; i++) stepMatch(m, undefined, 1 / 60);
      return JSON.stringify([m.score, m.ball.pos, m.players.map((p) => p.pos)]);
    };
    expect(run(true)).toBe(run(false));
  });
});
