// Die Spielerwelt erneuert sich (src/career/renewal.js, Master-Test K3) und die Gerüchteküche zeigt die echte Stärke (K1).
import { describe, expect, it } from 'vitest';
import { addRumor, createCareer, finishRound, getPool, humanClub, migrateCareer, nextSeason, niveauFits, playerOf, releasePlayer, seasonOver, startWeek, takenIndices } from '../src/career/career.js';
import { museum } from '../src/career/museum.js';
import { AGE_MAX } from '../src/career/oldboys.js';
import { setRelation } from '../src/career/relations.js';
import { generationOf, heldPeople } from '../src/career/renewal.js';
import { createRng } from '../src/core/rng.js';
import { TIERS } from '../src/data/tiers.js';

const playSeason = (c) => {
  while (!seasonOver(c)) {
    for (const f of c.fixtures[c.round]) f.result ??= { home: 1, away: 1 };
    finishRound(c);
  }
};
const seasons = (c, n) => {
  for (let i = 0; i < n; i++) {
    playSeason(c);
    nextSeason(c);
  }
};
const opponents = (c) => c.clubs.filter((x) => !x.human).flatMap((x) => x.squad);
const median = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
const person = (c, idx) => `${playerOf(c, idx).name} ${playerOf(c, idx).position}`;
const pool = () => getPool().everyone();

describe('Spielerwelt erneuert sich', () => {
  it('auch nach zwölf Saisons: jeder in der Altersspanne seiner Klasse, Gegner so alt wie am Anfang, freie Talente da', () => {
    const c = createCareer({ seed: 11 });
    const start = median(pool().map((p) => p.age));
    seasons(c, 12);
    expect(c.season).toBe(13);
    const held = heldPeople(c);
    for (const p of pool()) {
      if (held.has(p.poolIndex)) continue;
      const [lo, hi] = TIERS.find((t) => t.id === p.tier).age;
      const age = playerOf(c, p.poolIndex).age;
      expect(age >= lo && age <= hi).toBe(true);
    }
    expect(Math.abs(median(pool().map((p) => playerOf(c, p.poolIndex).age)) - start)).toBeLessThanOrEqual(1);
    expect(Math.max(...opponents(c).filter((i) => !held.has(i)).map((i) => playerOf(c, i).age))).toBeLessThanOrEqual(44);
    const taken = takenIndices(c);
    expect(pool().some((p) => !taken.has(p.poolIndex) && niveauFits(c, p.poolIndex) && playerOf(c, p.poolIndex).age <= 18)).toBe(true);
  });

  it('Nachfolger: anderer Mensch, gleiche Position, Klasse und Stärke, passender Beruf; Zahlen fangen bei null an', () => {
    const c = createCareer({ seed: 11 });
    const idx = opponents(c).find((i) => playerOf(c, i).age === TIERS.find((t) => t.id === playerOf(c, i).tier).age[1]) ?? opponents(c)[0];
    const [lo, hi] = TIERS.find((t) => t.id === playerOf(c, idx).tier).age;
    const old = playerOf(c, idx);
    const years = hi - old.age + 1; // so viele Saisons bis zum Karriereende
    c.season = years; // direkt davor
    c.gens = {};
    c.players[idx].total = { apps: 90, goals: 30, assists: 5 };
    playSeason(c);
    const club = c.clubs.find((x) => x.squad.includes(idx)).id;
    nextSeason(c);
    const heir = playerOf(c, idx);
    expect(generationOf(c, getPool().get(idx))).toBe(1);
    expect(heir.age).toBe(lo);
    expect(heir.name).not.toBe(old.name);
    expect([heir.position, heir.tier, heir.rating]).toEqual([old.position, old.tier, old.rating]);
    if (lo <= 18) expect(heir.profession).toMatch(/Schüler|Azubi|FSJ/);
    if (c.clubs.some((x) => x.id === club && x.squad.includes(idx))) expect(c.players[idx].total ?? { apps: 0 }).toMatchObject({ apps: 0 });
  });

  it('wer zum Verein gehört oder gehörte, bleibt derselbe Mensch und wird jedes Jahr ein Jahr älter', () => {
    const c = createCareer({ seed: 12 });
    seasons(c, 3);
    const [a, b] = humanClub(c).squad;
    c.alumni.push({ idx: b, name: playerOf(c, b).name, age: playerOf(c, b).age, apps: 40, goals: 9, season: c.season, role: 'Ehrenmitglied' });
    expect(releasePlayer(c, a, { force: true })).toBe(true); // Ehemaliger, auch wenn der Kader gerade am Minimum ist
    for (let i = 0; i < 8; i++) {
      const known = [...heldPeople(c)].filter((i) => !c.custom?.[i]);
      const before = known.map((idx) => [idx, person(c, idx), playerOf(c, idx).age]);
      seasons(c, 1);
      const still = heldPeople(c);
      for (const [idx, who, age] of before) if (still.has(idx)) expect([idx, person(c, idx), playerOf(c, idx).age]).toEqual([idx, who, age + 1]);
    }
    expect(c.formers[a] || c.formersPast?.length).toBeTruthy();
  });

  it('ein Ehemaliger zählt im Museum weiter, auch wenn er zu alt ist und seine Nummer neu vergeben wird', () => {
    const c = createCareer({ seed: 13 });
    const idx = humanClub(c).squad.find((i) => i !== c.coach?.idx);
    const name = playerOf(c, idx).name;
    c.players[idx].total = { apps: 200, goals: 150, assists: 0 };
    const mate = humanClub(c).squad.find((i) => i !== idx);
    setRelation(c, idx, mate, 'feinde');
    releasePlayer(c, idx);
    c.nemesis = { [opponents(c)[0]]: 1 };
    for (let k = 0; k < 40 && c.formers[idx]; k++) seasons(c, 1);
    expect(c.formers[idx]).toBeUndefined();
    expect(c.season).toBeGreaterThan(AGE_MAX - 44);
    expect(museum(c).legends[0]).toMatchObject({ name, goals: 150 });
    expect(playerOf(c, idx).name).not.toBe(name);
    expect(Object.keys(c.relations).some((k) => k.split('-').includes(String(idx)))).toBe(false); // der Neue erbt keine Feindschaft
  });

  it('alter Spielstand: Laden ändert niemanden, der Wechsel kommt im Sommer mit Nachricht; Speichern und Laden bleibt gleich', () => {
    const c = createCareer({ seed: 14 });
    seasons(c, 1);
    delete c.gens; // Stand vor dieser Version …
    c.season = 14; // … in Saison 14
    startWeek(c);
    const loaded = migrateCareer(JSON.parse(JSON.stringify(c)));
    expect(loaded.gens).toBeUndefined();
    for (const i of opponents(c)) expect(playerOf(loaded, i).age).toBe(getPool().get(i).age + 13);
    seasons(loaded, 1);
    expect(loaded.week.chat.some((m) => /Generationswechsel/.test(m.text))).toBe(true);
    expect(median(opponents(loaded).map((i) => playerOf(loaded, i).age))).toBeLessThan(36);
    const again = migrateCareer(JSON.parse(JSON.stringify(loaded)));
    for (const x of loaded.clubs) for (const i of x.squad) expect(playerOf(again, i)).toEqual(playerOf(loaded, i));
    seasons(loaded, 1);
    expect(loaded.week.chat.some((m) => /Generationswechsel/.test(m.text))).toBe(false); // nur einmal
  });

  it('ein Relegationsgegner vom Vorjahr darf in der eigenen A-Jugend sein: Sein Datensatz bleibt, der Saisonwechsel läuft', () => {
    const c = createCareer({ seed: 16 });
    const lose = () => {
      const me = humanClub(c).id;
      while (!seasonOver(c)) {
        for (const f of c.fixtures[c.round]) f.result ??= { home: f.home === me ? 0 : 1, away: f.away === me ? 0 : 1 };
        finishRound(c);
      }
    };
    lose(); // Letzter in der untersten Liga: keine neue Relegation
    const idx = c.youth.prospects.find((i) => playerOf(c, i).age === 17);
    expect(idx).toBeDefined();
    c.relegation = { season: c.season - 1, kind: 'up', opponent: { squad: [idx] }, legs: [] };
    nextSeason(c);
    expect(c.youth.prospects).toContain(idx);
    expect(c.players[idx]).toBeDefined();
    lose();
    nextSeason(c); // brach hier ab
  });
});

describe('Gerüchteküche', () => {
  it('die geschätzte Spanne enthält in jeder Liga die echte Stärke, der Name im Text stimmt', () => {
    for (let level = 1; level <= 12; level++) {
      const c = createCareer({ seed: 20 + level });
      c.level = level;
      c.season = 9;
      c.gens = {};
      c.week.rumors = [];
      startWeek(c);
      for (let k = 0; k < 4; k++) addRumor(c, createRng(level * 10 + k), 'Der Wirt kennt {first}.');
      expect(c.week.rumors.length).toBeGreaterThan(3);
      for (const r of c.week.rumors) {
        const p = playerOf(c, r.idx);
        expect(p.rating).toBeGreaterThanOrEqual(r.range[0]);
        expect(p.rating).toBeLessThanOrEqual(r.range[1]);
        if (r.source.startsWith('Der Wirt kennt')) expect(r.source).toContain(p.name.split(' ')[0]);
      }
    }
  });
});
