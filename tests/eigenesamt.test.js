import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { assembly, candidates, holdAssembly, OFFICES } from '../src/career/assembly.js';
import { createCareer, humanClub, playerOf } from '../src/career/career.js';
import { DESK } from '../src/career/desk.js';
import { forget } from '../src/career/farewell.js';
import { familiar, KNOWN, pastOf } from '../src/career/known.js';
import { officeCandidates, SUCCESSION } from '../src/career/succession.js';

// Vom Kind ins Amt (PM-15, ROADMAP 90 b): erst kennen, dann erfinden.
function club({ level = 5, season = 12 } = {}) {
  const c = createCareer({ seed: 9, coach: { first: 'Erika', last: 'Test', age: 47, relation: 'single', profession: 'Koch', style: 'libero', children: [], mode: 'president' } });
  return Object.assign(c, { level, season, round: 1, alumni: [] });
}
// Ehemaliger: aus dem Kader genommen, mit Spielen; home: kam aus der eigenen Jugend
function retire(c, { apps, age = 36, ago = 4, home = false }) {
  const squad = humanClub(c).squad;
  const idx = squad.find((i) => i !== c.coach.idx);
  humanClub(c).squad = squad.filter((i) => i !== idx);
  c.players[idx] = { ...c.players[idx], fromYouth: home };
  c.alumni.push({ idx, name: playerOf(c, idx).name, age, apps, goals: 3, season: c.season - ago, role: 'Ehrenmitglied', number: null });
  return idx;
}

describe('Vom Kind ins Amt', () => {
  const was = { ...KNOWN }, desk = { ...DESK };
  beforeAll(() => (Object.assign(KNOWN, { on: true }), Object.assign(DESK, { on: true, cabinet: true, chains: false, election: false })));
  afterAll(() => (Object.assign(KNOWN, was), Object.assign(DESK, desk)));

  it('wer hier gespielt hat, tritt an: je Amt jemand anderes, eigene Kinder zuerst', () => {
    const c = club();
    const kid = retire(c, { apps: 30, home: true });
    retire(c, { apps: 90 });
    retire(c, { apps: 60 });
    expect(familiar(c, 'jugend').idx).toBe(kid);
    const names = Object.keys(OFFICES).map((id) => candidates(c, id).filter((k) => k.idx != null));
    expect(names.map((n) => n.length)).toEqual([1, 1, 1]);
    expect(new Set(names.flat().map((k) => k.idx)).size).toBe(3);
    const k = names.flat().find((x) => x.idx === kid);
    expect(pastOf(k)).toBe('hat hier als Kind angefangen, 30 Spiele für den Verein');
    expect(k.wants && k.manner && k.age).toBe(40);
  });

  it('gewählt wird, wer auf der Liste stand, auch wenn drei Ämter zugleich frei sind', () => {
    const c = club();
    for (const apps of [30, 50, 70, 90, 110]) retire(c, { apps, home: apps < 60 });
    const pick = Object.fromEntries(Object.keys(OFFICES).map((id) => [id, candidates(c, id).find((k) => k.idx != null)]));
    holdAssembly(c, { fee: 0, ...Object.fromEntries(Object.entries(pick).map(([id, k]) => [id, k.kind])) });
    for (const id of Object.keys(OFFICES)) expect(assembly(c).offices[id].idx, id).toBe(pick[id].idx);
  });

  it('zu kurz her, zu wenig Spiele, zu alt: dann wird erfunden', () => {
    const c = club();
    retire(c, { apps: 90, ago: 1 });
    retire(c, { apps: 5 });
    retire(c, { apps: 90, age: 64 });
    for (const id of Object.keys(OFFICES)) expect(candidates(c, id).every((k) => k.idx == null), id).toBe(true);
  });

  it('wer noch spielt, kann nur die Jugend leiten, und nur im Amateurfußball', () => {
    const c = club();
    const idx = humanClub(c).squad.find((i) => i !== c.coach.idx && playerOf(c, i).age >= 26);
    c.players[idx] = { ...c.players[idx], fromYouth: true, total: { apps: 60, goals: 4 } };
    expect(familiar(c, 'jugend')).toMatchObject({ idx, plays: true });
    expect([familiar(c, 'vize'), familiar(c, 'kasse')]).toEqual([null, null]);
    c.level = 9;
    expect(familiar(c, 'jugend')).toBeNull();
  });

  it('im Amt bleibt es dieselbe Person: Kennung, Nachfolge, Abschied', () => {
    const c = club();
    const idx = retire(c, { apps: 30, home: true });
    const k = candidates(c, 'jugend').find((x) => x.idx === idx);
    holdAssembly(c, { fee: 0, jugend: k.kind });
    expect(assembly(c).offices.jugend).toMatchObject({ idx, who: `p${idx}`, name: k.name });
    expect(assembly(c).offices.jugend.plays).toBeUndefined();
    expect(familiar(c, 'vize')).toBeNull(); // schon vergeben
    if (SUCCESSION.office) {
      const next = officeCandidates(c).filter((x) => x.idx === idx);
      expect(next).toHaveLength(1);
      expect(next[0]).toMatchObject({ type: 'jugend', age: 40 });
      expect(next[0].desc).toMatch(/Hat hier als Kind angefangen, 30 Spiele für den Verein\.$/);
    }
    forget(c, { idx, name: k.name });
    expect(assembly(c).offices.jugend).toBeUndefined();
  });

  it('Schalter aus: alle Kandidaturen wie bisher', () => {
    const c = club();
    const before = (KNOWN.on = false, candidates(c, 'jugend'));
    retire(c, { apps: 90, home: true });
    expect(candidates(c, 'jugend')).toEqual(before);
    KNOWN.on = true;
    expect(candidates(c, 'jugend').filter((k) => k.idx != null)).toHaveLength(1);
  });
});
