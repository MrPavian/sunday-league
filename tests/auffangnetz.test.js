// Auffangnetz (technische Prüfung, Phase 1): Ein Fehler hält weder das Spiel noch den Spieltag an (STB-01, STB-02), beschädigte
// Spielstände gehen nicht verloren (SAV-01), gescheitertes Speichern fällt auf (SAV-02), Namen werden nie zu HTML (SEC-01).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSafety } from '../src/app/safety.js';
import { runFixtures } from '../src/career/bgsim.js';
import { createCareer, currentFixtures, damagedRaw, deleteCareer, dropDamaged, exportCareer, finishRound, humanClub, importCareer, keepDamaged, loadCareer, nextSeason, restoreBackup, saveCareer, SAVING, seasonOver, slotSummaries, startWeek, updateClub } from '../src/career/career.js';
import { plain } from '../src/career/clean.js';
import { savePreset } from '../src/career/tacticpresets.js';

function storageOf(limit = Infinity) {
  const m = new Map();
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => {
      if ([...m].reduce((s, [key, x]) => s + (key === k ? 0 : x.length), 0) + v.length > limit) throw new Error('QuotaExceededError');
      m.set(k, String(v));
    },
    removeItem: (k) => m.delete(k),
    keys: () => [...m.keys()],
  };
}
const KEY = 'sunday-league:career';

describe('Auffangnetz der Bildschleife', () => {
  it('ein Fehler hält die übrigen Teile nicht auf und wird einmal gemeldet', () => {
    const show = vi.fn();
    const log = vi.fn();
    const s = createSafety({ show, log });
    const done = [];
    for (let i = 0; i < 5; i++) {
      s.attempt('Figuren', () => {
        throw new Error('Probe');
      });
      s.attempt('Zeichnen', () => done.push(i));
      s.frameDone();
    }
    expect(done).toEqual([0, 1, 2, 3, 4]);
    expect(show.mock.calls).toEqual([['slip']]);
    expect(log).toHaveBeenCalledTimes(1);
    expect(s.errors).toMatchObject([{ text: 'Probe', where: 'Figuren', count: 5 }]);
  });

  it('wiederholt sich der Fehler Bild für Bild, kommt „Neu laden“; ein gutes Bild dazwischen zählt neu', () => {
    const show = vi.fn();
    const s = createSafety({ show, log: () => {} });
    const bad = () => {
      s.attempt('Spiel', () => {
        throw new Error('fest');
      });
      s.frameDone();
    };
    for (let i = 0; i < 44; i++) bad();
    s.frameDone();
    for (let i = 0; i < 44; i++) bad();
    expect(show).not.toHaveBeenCalledWith('stuck');
    bad();
    expect(show).toHaveBeenCalledWith('stuck');
  });

  it('der Fehlerbericht lässt sich einlesen wie ein Spielstand und nennt Spiel und Fehler', () => {
    const career = createCareer({ seed: 11 });
    const s = createSafety({ state: () => ({ career, match: { seed: 4, time: 12.5, phase: 'play', score: [1, 0] }, mode: 'play', venue: 'park' }), log: () => {} });
    s.note(new Error('Probe'));
    const text = s.report();
    expect(JSON.parse(text).report).toMatchObject({ mode: 'play', venue: 'park', match: { seed: 4, time: 12.5, score: [1, 0] }, errors: [{ text: 'Probe' }] });
    expect(importCareer(text).seed).toBe(11);
  });
});

describe('Spieltag', () => {
  it('ein Spiel, das sich nicht rechnen lässt, zählt 0:0; der Spieltag wird fertig', async () => {
    const c = createCareer({ seed: 3 });
    const me = humanClub(c).id;
    const others = currentFixtures(c).filter((f) => f.home !== me && f.away !== me);
    c.clubs.find((x) => x.id === others[0].home).squad = null;
    const onFail = vi.fn();
    await runFixtures(c, others, { duration: 20, onFail });
    expect(onFail).toHaveBeenCalledTimes(1);
    expect(others[0].result).toEqual({ home: 0, away: 0 });
    expect(others.every((f) => f.result)).toBe(true);
  });

  it('ohne Auffangstelle bricht der Fehler durch (Tests sollen ihn sehen)', async () => {
    const c = createCareer({ seed: 3 });
    const me = humanClub(c).id;
    const f = currentFixtures(c).find((x) => x.home !== me && x.away !== me);
    c.clubs.find((x) => x.id === f.home).squad = null;
    await expect(runFixtures(c, [f], { duration: 20 })).rejects.toThrow();
  });
});

describe('Beschädigte Spielstände', () => {
  const good = () => JSON.stringify(createCareer({ seed: 21 }));
  const broken = {
    'abgeschnittener Text': (raw) => raw.slice(0, raw.length / 2),
    'unbekannte Versionsnummer': (raw) => JSON.stringify({ ...JSON.parse(raw), version: 99 }),
    'keine Vereine': (raw) => JSON.stringify({ ...JSON.parse(raw), clubs: undefined }),
    'kein Spielplan': (raw) => JSON.stringify({ ...JSON.parse(raw), fixtures: undefined }),
    'kein Text des Spiels': () => 'Hallo',
  };
  for (const [name, hurt] of Object.entries(broken)) {
    it(`${name}: gilt als beschädigt statt leer und bleibt neben einer neuen Karriere erhalten`, () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const s = storageOf();
      const raw = hurt(good());
      s.setItem(KEY, raw);
      expect(slotSummaries(s)[0]).toMatchObject({ slot: 1, damaged: true });
      expect(slotSummaries(s)[0].empty).toBeUndefined();
      expect(loadCareer(s, 1)).toBe(null);
      expect(s.getItem(KEY)).toBe(raw);
      saveCareer(createCareer({ seed: 99 }), s, 1); // trotzdem neu angefangen
      expect(loadCareer(s, 1).seed).toBe(99);
      expect(damagedRaw(s, 1)).toBe(raw);
      expect(slotSummaries(s)[0]).toMatchObject({ kept: true, season: 1 });
      dropDamaged(s, 1);
      expect(slotSummaries(s)[0].kept).toBe(false);
      warn.mockRestore();
    });
  }

  it('die Sicherung bleibt neben dem beschädigten Stand und lässt sich zurückholen', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const s = storageOf();
    const c = createCareer({ seed: 5 });
    saveCareer(c, s, 1);
    while (!seasonOver(c)) {
      for (const f of c.fixtures[c.round]) f.result ??= { home: 1, away: 1 };
      finishRound(c);
    }
    saveCareer(c, s, 1);
    nextSeason(c);
    saveCareer(c, s, 1);
    s.setItem(KEY, s.getItem(KEY).slice(0, 5000));
    expect(loadCareer(s, 1)).toBe(null);
    expect(slotSummaries(s)[0]).toMatchObject({ damaged: true, backup: { season: 1 } });
    expect(restoreBackup(s, 1)).toBe(true);
    expect(loadCareer(s, 1).season).toBe(1);
    warn.mockRestore();
  });

  it('lässt sich der Stand nach einem Update wieder öffnen, verschwindet die Kopie; Löschen räumt auch sie weg', () => {
    const s = storageOf();
    s.setItem(KEY, good());
    keepDamaged(s, 1);
    expect(slotSummaries(s)[0].damaged).toBe(true);
    expect(loadCareer(s, 1).seed).toBe(21);
    expect(damagedRaw(s, 1)).toBe(null);
    keepDamaged(s, 1);
    deleteCareer(s, 1);
    expect(s.keys()).toEqual([]);
  });
});

describe('Gescheitertes Speichern', () => {
  afterEach(() => (SAVING.failed = null));
  it('wird gemeldet, gelungenes nicht', () => {
    SAVING.failed = vi.fn();
    const c = createCareer({ seed: 5 });
    expect(saveCareer(c, storageOf(), 1)).toBe(true);
    expect(SAVING.failed).not.toHaveBeenCalled();
    expect(saveCareer(c, storageOf(1000), 1)).toBe(false);
    expect(SAVING.failed).toHaveBeenCalledTimes(1);
  });
});

describe('Namen und Texte', () => {
  const evil = '<img src=x onerror=alert(1)>';
  it('Eingaben enthalten danach kein HTML mehr, gewöhnliche Namen bleiben', () => {
    expect(plain('Müller & Söhne')).toBe('Müller & Söhne');
    const c = createCareer({ seed: 5 });
    updateClub(c, { name: `SV ${evil}`, short: '<b>' }, { free: true });
    savePreset(c, evil);
    expect(`${humanClub(c).name}${humanClub(c).short}${c.tacticPresets[0].name}`).not.toMatch(/[<>"]/);
  });

  it('beim Einlesen wird jeder Text gefiltert, die Fettschrift im Gruppenchat bleibt', () => {
    const c = createCareer({ seed: 5 });
    startWeek(c);
    c.week.chat = [{ from: null, text: '<b>Tim</b>: "Na dann"' }, { from: null, text: `<b onclick="x()">${evil}` }];
    c.ledger = [{ text: evil }];
    c.coach = { ...c.coach, last: `" onmouseover="x()` };
    const back = importCareer(exportCareer(c));
    expect(back.week.chat[0].text).toBe('<b>Tim</b>: "Na dann"');
    expect(back.week.chat[1].text).not.toMatch(/<(?!\/?b>)|"/);
    expect(back.ledger[0].text).not.toContain('<');
    expect(back.coach.last).not.toContain('"');
  });

  it('ein gewöhnlicher Spielstand kommt Zeichen für Zeichen gleich zurück', () => {
    const c = importCareer(exportCareer(createCareer({ seed: 8 })));
    startWeek(c);
    const again = importCareer(exportCareer(c));
    expect(JSON.stringify(again)).toBe(JSON.stringify(c));
  });
});
