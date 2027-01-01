import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { MEDIA, paperOf } from '../src/data/media.js';
import * as TALK from '../src/data/tvtalk.js';
import { ABOUT_RESULT, BY_TONE } from '../src/data/interviews.js';
import { clubById, createCareer, humanClub, humanFixture } from '../src/career/career.js';
import { moveTo } from '../src/career/clubchange.js';
import { previewFacts } from '../src/career/preview.js';
import { ensureLeagues } from '../src/career/pyramid.js';
import { conversation, createInterview, mediumFor, pickGuest } from '../src/render/interview.js';
import { createTable, previewLines, reviewLines, tableSpot, tableToday, verdict } from '../src/render/tvtable.js';
import { disposeTable, tvTable } from '../src/render/tvset.js';

// Medien je Liga und die Runde am Moderatorentisch (ROADMAP 80, Nutzerwunsch 2027-01-01). Nur Darstellung.
const match = (seed = 1, venue = 'grossfeld') => createMatch({ seed, pitch: PITCHES[venue], human: false, aiCoach: false, duration: 20 });
const keeper = (m, team) => m.players.find((p) => p.team === team && p.role === 'gk');
const LEVELS = Array.from({ length: 12 }, (_, i) => i + 1);
const asked = (level, opts) => new Set(Array.from({ length: 300 }, (_, s) => mediumFor({ seed: s + 1 }, level, opts).id));
const facts = (more) => ({ anlass: 'derby', me: 'A', opp: 'B', pm: 3, po: 5, lagen: [], star: null, ...more });

afterEach(() => vi.unstubAllGlobals());

describe('Medien je Liga', () => {
  it('unten fragt das Kreisblatt, oben kommen Fernsehen und bundesweite Presse dazu', () => {
    expect([...asked(1)]).toEqual(['blatt']);
    expect(asked(9).has('blatt')).toBe(false);
    for (const level of LEVELS) for (const id of asked(level)) {
      const o = MEDIA.find((x) => x.id === id);
      expect(level >= o.from && level <= o.to, `${id} in Liga ${level}`).toBe(true);
    }
    for (const id of ['tribuene', 'bundesfunk', 'abstauber', 'schlagzeile', 'weitsicht']) expect(asked(12).has(id), id).toBe(true);
    expect([...asked(12, { tv: true })].sort()).toEqual(['bundesfunk', 'tribuene']);
    const cup = Array.from({ length: 300 }, (_, s) => mediumFor({ seed: s + 1 }, 12, { cup: true }).id);
    expect(cup.filter((id) => id === 'bundesfunk').length).toBeGreaterThan(120);
  });

  it('jede Person hat einen eigenen Namen, jeder Sender Moderator und zwei Experten', () => {
    const all = MEDIA.flatMap((o) => [...o.people, ...(o.hosts ?? []), ...(o.experts ?? [])]);
    expect(new Set(all.map((p) => p.name)).size).toBe(all.length);
    expect(all.length).toBeGreaterThan(20);
    for (const o of MEDIA.filter((x) => x.tv)) expect([o.hosts.length >= 1, o.experts.length >= 2]).toEqual([true, true]);
  });

  it('die Zeitung wechselt mit der Liga', () => {
    expect([1, 7, 8, 9, 10, 12].map((l) => paperOf(l).name)).toEqual(['Kreisblatt', 'Kreisblatt', 'Hügelland-Kurier', 'Hügelland-Kurier', 'Der Abstauber', 'Der Abstauber']);
  });

  it('der Reporter steht mit Namen und Medium da und fragt auch auf die Art seines Mediums', () => {
    const own = (tone) => Object.values(BY_TONE[tone] ?? {}).flat().map((t) => t[0]), seen = new Set();
    for (let seed = 1; seed <= 12; seed++) {
      const m = match(seed);
      m.score = [1, 1];
      const t = createInterview(m, { team: 0, level: 12 }), tone = MEDIA.find((o) => t.now.who.endsWith(o.name)).tone;
      expect(t.now.who).toBe(`${t.reporter.name} · ${MEDIA.find((o) => o.tone === tone && t.now.who.endsWith(o.name)).name}`);
      const q = conversation(m, pickGuest(m, 0), tone)[0].text.replace('1:1', '{e}');
      seen.add(own(tone).includes(q) ? 'eigen' : 'allgemein');
      expect([...own(tone), ...ABOUT_RESULT.remis.map((r) => r[0])]).toContain(q);
    }
    expect([...seen].sort()).toEqual(['allgemein', 'eigen']);
  });
});

describe('Runde am Moderatorentisch', () => {
  it('das Urteil kommt aus den Zahlen des Spiels', () => {
    const of = (change, score) => { const m = match(3); m.score = score; change(m); return verdict(m); };
    const xg = (a, b) => (m) => { m.an = { teams: [{ xg: a }, { xg: b }] }; };
    const goal = (m, share) => m.stats.goals.push({ team: 0, scorerId: m.players.find((p) => p.team === 0).id, ownGoal: false, time: m.duration * share });
    expect(of(() => {}, [0, 0])[0]).toBe('torlos');
    expect(of(() => {}, [1, 1])[0]).toBe('eng');
    expect(of((m) => (m.stats.teams[1].red = 1), [2, 0])).toEqual(['rot', expect.objectContaining({ t: match(3).teams[1].name, u: match(3).teams[0].name })]);
    expect(of((m) => goal(m, 0.97), [2, 1])[0]).toBe('spaet');
    expect(of((m) => (goal(m, 0.3), xg(0.4, 2.1)(m)), [1, 0])).toEqual(['glueck', expect.objectContaining({ x: '0,4', y: '2,1' })]);
    expect(of(xg(2, 0.5), [4, 0])[0]).toBe('klar');
    expect(of(xg(2, 0.5), [2, 0])[0]).toBe('verdient');
    expect(of((m) => ((m.stats.teams[0].possession = 70), (m.stats.teams[1].possession = 30)), [0, 1])).toEqual(['ballbesitz', expect.objectContaining({ n: 70 })]);
    expect(of((m) => ((m.stats.players[keeper(m, 1).id] ??= {}).saves = 7), [0, 1])).toEqual(['held', { p: keeper(match(3), 1).name, n: 7 }]);
    expect(of((m) => (m.shootout = { done: true, kicks: [[true], [false]] }), [1, 1])[0]).toBe('elfer');
  });

  it('kein Satz hat eine offene Lücke, jeder ist kurz genug für das Schild', () => {
    const texts = [...Object.values(TALK).flatMap((v) => (Array.isArray(v) ? v : Object.values(v).flat())), ...Object.values(BY_TONE).flatMap((t) => Object.values(t).flat(2))];
    expect(texts.length).toBeGreaterThan(90);
    for (const t of texts) expect(t.length, t).toBeLessThan(105);
    const zahlen = { t: 'FC Eins', u: 'FC Zwei', n: 4, s: '2:1', d: '3 Punkte trennen' };
    for (const anlass of Object.keys(TALK.WELCOME)) for (const lage of Object.keys(TALK.OUTLOOK)) for (let seed = 1; seed <= 4; seed++) {
      const lines = previewLines(match(seed), facts({ anlass, lagen: [[lage, zahlen], ['offen', {}]].slice(0, 1 + (seed % 2)), star: seed % 2 ? { p: 'Jonas', t: 'FC Eins', n: 7 } : null }));
      expect(lines.map((l) => l.by)).toEqual(seed % 2 ? [0, 1, 2, 0, 2, 0] : [0, 1, 0, 2, 0]);
      for (const l of lines) expect(l.text).not.toMatch(/[{}]|undefined|NaN|null/);
    }
    for (let seed = 1; seed <= 3; seed++) {
      const m = match(seed);
      while (m.phase !== 'ended') stepMatch(m, undefined, 1 / 60), (m.events.length = 0);
      const lines = reviewLines(m, pickGuest(m, 0));
      expect(lines.map((l) => l.by)).toEqual([0, 2, 0, 1, 2, 1, 0]);
      for (const l of lines) expect(l.text).not.toMatch(/[{}]|undefined|NaN|null/);
    }
  });

  it('vor dem Spiel Moderator und zwei Experten, danach der Gast in der Mitte; der Tisch steht hinter der Linie', () => {
    const m = match(5), before = createTable(m, { level: 12, facts: facts() }), after = createTable(m, { team: 0, level: 12 });
    expect([before.people.length, before.guest, after.people.length]).toEqual([3, null, 2]);
    expect(new Set(before.people.map((p) => p.name)).size).toBe(3);
    const g = after.of(after.guest), [host, expert] = after.people;
    expect(host.x < g.x && g.x < expert.x).toBe(true);
    for (const t of [before, after]) expect(t.table.z).toBeLessThan(-m.pitch.halfWidth);
    for (const p of [...before.people, g]) expect(p.z).toBeLessThan(after.table.z);
    // Wer spricht, redet; die anderen hören zu und drehen sich zu ihm.
    after.skip(false);
    for (let i = 0; i < 90; i++) after.stage(1 / 60);
    expect([host.gesture, g.gesture, expert.gesture]).toEqual(['tisch', 'tisch', 'reden']);
    expect(host.yaw).toBeGreaterThan(0.1);
    expect(g.yaw).toBeGreaterThan(0.1);
    after.skip(true);
    expect(after.over).toBe(true);
    expect(after.of('niemand')).toBe(null);
  });

  it('der Tisch weicht Bänken und Leuten aus; auf kleinen Plätzen und unterhalb der 3. Liga gibt es keinen', () => {
    const p = PITCHES.grossfeld, z = -p.halfWidth - 1.5, at = tableSpot(p, [{ x: 0, z }, { x: 2, z }]);
    expect(Math.min(Math.abs(at.x), Math.abs(at.x - 2))).toBeGreaterThanOrEqual(1.9);
    expect(tableSpot(p, Array.from({ length: 200 }, (_, i) => ({ x: i - 100, z })))).toBe(null);
    expect(tableSpot(PITCHES.sportplatz, [])).toBe(null);
    const shown = (level, special) => LEVELS.flatMap(() => Array.from({ length: 50 }, (_, s) => s + 1)).filter((seed) => tableToday({ seed }, level, special)).length / 600;
    expect([shown(9, facts()), shown(10, facts())]).toEqual([0, 1]);
    expect(shown(12, null)).toBeGreaterThan(0.15);
    expect(shown(12, null)).toBeLessThan(0.55);
  });

  it('der Tisch kostet zwei Draw Calls und keinen Schatten', () => {
    const ctx = { fillRect() {}, fillText() {}, measureText: () => ({ width: 60 }) };
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) });
    const g = tvTable({ x: 1, z: -30, name: 'Tribüne Eins', color: 0x2c3a63, sign: 0x1fa3c4, mics: [-0.8, 0, 0.8] }), meshes = [];
    g.traverse((o) => o.isMesh && meshes.push(o));
    expect(meshes.length).toBe(2);
    expect(meshes.some((o) => o.castShadow)).toBe(false);
    disposeTable(g);
  });
});

describe('Vorschau aus der Karriere', () => {
  const career = (level = 12) => { const c = createCareer({ seed: 7, leagueSize: 20, trainerName: 'Test' }); moveTo(c, ensureLeagues(c)[level][2].id, level); return c; };
  const at = (c, round, more) => { c.round = round; return previewFacts(c, { fixture: humanFixture(c), prepared: {}, ...more }); };
  const play = (c, until, result) => { for (const r of c.fixtures.slice(0, until)) for (const f of r) f.result = result(f); };

  it('nur besondere Spiele haben einen Anlass', () => {
    const c = career(), rounds = c.fixtures.length;
    expect(at(c, 0).anlass).toBe('auftakt');
    expect(at(c, rounds - 1).anlass).toMatch(/finale$/);
    const all = Array.from({ length: rounds }, (_, r) => at(c, r)?.anlass).filter(Boolean);
    expect(all.length).toBeLessThan(rounds / 3);
    c.round = 2;
    expect(previewFacts(c, { friendly: true, prepared: {} })).toBe(null);
    const cup = { home: humanClub(c), away: c.clubs.find((x) => !x.human) };
    expect([{ relegation: true, prepared: cup }, { pokal: true, prepared: { ...cup, bund: {} } }, { pokal: true, prepared: { ...cup, euro: true } }, { pokal: true, prepared: cup }].map((cm) => previewFacts(c, cm)?.anlass ?? null)).toEqual(['relegation', 'pokal', 'europa', null]);
  });

  it('Lauf, Hinspiel und Torjäger stimmen mit Ergebnissen und Toren überein; gelesen wird nur', () => {
    const c = career(), me = humanClub(c).id, last = c.fixtures.length - 1;
    play(c, last, (f) => (f.home === me ? { home: 2, away: 1 } : f.away === me ? { home: 0, away: 1 } : { home: 1, away: 1 }));
    const top = humanClub(c).squad[10];
    c.players[top].goals = 21;
    c.round = last;
    const before = JSON.stringify(c), x = at(c, last), text = new Map(x.lagen.map(([k, v]) => [k, v]));
    expect(JSON.stringify(c)).toBe(before);
    expect(text.get('lauf')).toEqual({ t: humanClub(c).name, n: 8 });
    expect(text.get('hinspiel').t).toBe(humanClub(c).name);
    expect(['2:1', '1:0']).toContain(text.get('hinspiel').s);
    expect(x.star).toMatchObject({ t: humanClub(c).name, n: 21 });
    expect(x.pm).toBe(1);
    const f = humanFixture(c);
    expect(x.opp).toBe(clubById(c, f.home === me ? f.away : f.home).name);
  });
});
