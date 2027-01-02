// Vereinsgedächtnis (annals.js, PM-02) und schlanke Spielstände (slim.js, PM-03).
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { ANNALS, brief, digest, fade, KINDS, nameOf, recall, seasonLine, weightOf } from '../src/career/annals.js';
import { createCareer, finishRound, humanClub, migrateCareer, nextSeason, seasonOver } from '../src/career/career.js';
import { museum } from '../src/career/museum.js';
import { annal, chronicle, chronicleOnce } from '../src/career/sagas.js';
import { slim, SLIM } from '../src/career/slim.js';
import { clubScreens } from '../src/ui/clubhouse/club.js';

const playSeason = (c) => {
  while (!seasonOver(c)) {
    for (const f of c.fixtures[c.round]) f.result ??= { home: 1, away: 1 };
    finishRound(c);
  }
};
const was = [ANNALS.on, SLIM.on];
afterEach(() => ([ANNALS.on, SLIM.on] = was));

describe('Vereinsgedächtnis', () => {
  it('aus: Die Chronik bleibt reiner Text', () => {
    ANNALS.on = false;
    const c = createCareer({ seed: 3 });
    chronicle(c, 'Etwas passiert.', 'bau', { p1: 'Test Mensch' });
    annal(c, 'Nur fürs Gedächtnis.', 'legende');
    expect(c.saga.chronicle).toEqual([{ season: 1, text: 'Etwas passiert.' }]);
  });

  it('an: Art und Personen stehen dabei, einmalige Zeilen bleiben einmalig', () => {
    ANNALS.on = true;
    const c = createCareer({ seed: 3 });
    chronicleOnce(c, 'Der Platz gehört uns.', 'grundstueck');
    chronicleOnce(c, 'Der Platz gehört uns.', 'grundstueck');
    chronicle(c, 'Test Mensch kommt.', 'spieler_neu', { p7: 'Test Mensch' });
    expect(c.saga.chronicle).toEqual([
      { season: 1, text: 'Der Platz gehört uns.', k: 'grundstueck' },
      { season: 1, text: 'Test Mensch kommt.', k: 'spieler_neu', p: { p7: 'Test Mensch' } },
    ]);
  });

  it('Alltag verblasst, Meilensteine und alte Zeilen bleiben', () => {
    const list = [
      { season: 1, text: 'Alte Zeile ohne Art.' },
      { season: 1, text: 'Titel', k: 'meister' },
      { season: 1, text: 'Abgang', k: 'spieler_weg', p: { p3: 'Test Mensch' } },
      { season: 1, text: 'Spieler des Monats', k: 'spieler_monat' },
    ];
    const left = (season) => fade(list, season).map((e) => e.text);
    expect(left(1 + ANNALS.keep[1] - 1)).toHaveLength(4);
    expect(left(1 + ANNALS.keep[1])).toEqual(['Alte Zeile ohne Art.', 'Titel', 'Abgang']);
    expect(left(1 + ANNALS.keep[2])).toEqual(['Alte Zeile ohne Art.', 'Titel']);
    expect(left(200)).toEqual(['Alte Zeile ohne Art.', 'Titel']);
    expect(brief([...list, { season: 1, text: 'Saisonziel erreicht', k: 'saisonziel' }]).map((e) => e.text)).toEqual(['Alte Zeile ohne Art.', 'Titel', 'Abgang']);
  });

  it('findet einen Menschen nach über 20 Saisons wieder, auch über einen Vereinswechsel hinweg', () => {
    ANNALS.on = true;
    const c = createCareer({ seed: 5 });
    chronicle(c, 'Test Mensch wird Trainer.', 'trainer_neu', { h4: 'Test Mensch' });
    chronicle(c, 'Jemand anderes wird Profi.', 'profi', { p9: 'Jemand Anderes' });
    c.pastClubs = [{ id: 'weg', name: 'Alter Verein', from: 1, to: 2, chronicle: brief(c.saga.chronicle) }];
    c.saga.chronicle = [];
    c.season = 24;
    chronicle(c, 'Test Mensch kommt zu Besuch.', 'geschichte', { h4: 'Test Mensch' });
    expect(recall(c, { p: 'h4' }).map((e) => [e.season, e.clubName])).toEqual([[24, humanClub(c).name], [1, 'Alter Verein']]);
    expect(recall(c, { p: 'h4', age: 20 }).map((e) => e.k)).toEqual(['trainer_neu']);
    expect(recall(c, { k: ['profi', 'meister'] })).toHaveLength(1);
    expect(recall(c, { w: 3 }).map((e) => e.k)).toEqual(['profi', 'trainer_neu']);
    expect(nameOf(c, 'h4')).toBe('Test Mensch');
    expect(nameOf(c, 'h99')).not.toBe('');
  });

  it('dieselbe Spielernummer nach Jahren neu vergeben: Zwei Menschen werden nicht vermischt', () => {
    ANNALS.on = true;
    const c = createCareer({ seed: 5 });
    chronicle(c, 'Alter Spieler hört auf.', 'karriereende', { p7: 'Alter Spieler' });
    c.season = 20;
    chronicle(c, 'Neuer Spieler kommt.', 'spieler_neu', { p7: 'Neuer Spieler' });
    expect(recall(c, { p: 'p7' }).map((e) => e.text)).toEqual(['Neuer Spieler kommt.']);
  });

  it('Saisonende: Meister, Aufstieg und Abstieg stehen in der Chronik, sonst nichts', () => {
    expect(seasonLine({ league: '3. Liga', pos: 1, promoted: true }).k).toBe('meister');
    expect(seasonLine({ league: '3. Liga', pos: 2, promoted: true }).k).toBe('aufstieg');
    expect(seasonLine({ league: '3. Liga', pos: 18, relegated: true }).k).toBe('abstieg');
    expect(seasonLine({ league: '3. Liga', pos: 9 })).toBe(null);
  });

  it('alte Zeilen ohne Art bleiben lesbar: Ständiges unter „Alles“, der Rest unter „Wichtig“', () => {
    expect(weightOf({ text: 'Kevin hat uns jetzt drei Tore eingeschenkt. Ein echter Angstgegner.' })).toBe(1);
    expect(weightOf({ text: 'Platz gekauft.' })).toBe(3);
    expect(Object.values(KINDS).every((w) => [1, 2, 3].includes(w))).toBe(true);
  });
});

describe('Jahresüberblick: Wiederholungen werden zu einer Zeile', () => {
  const texts = (...rows) => digest(rows.map(([season, text, p]) => ({ season, text, ...(p && { p }) }))).map((e) => e.text);

  it('derselbe Mensch wird gezählt, je Saison, Einzelnes bleibt wörtlich', () => {
    expect(texts([1, 'Uli Stein ist Trainer des Monats.'], [1, 'Platz gerettet!'], [1, 'Uli Stein ist Trainer des Monats.'], [1, 'Uli Stein ist Trainer des Monats.'], [2, 'Uli Stein ist Trainer des Monats.'])).toEqual([
      'Uli Stein wurde dreimal Trainer des Monats.',
      'Platz gerettet!',
      'Uli Stein ist Trainer des Monats.',
    ]);
    expect(texts([1, 'Jo Lang ist Spieler des Monats (Spieltag 4).'], [1, 'Jo Lang ist Spieler des Monats (Spieltag 8).'], [1, 'Al Kurz ist Spieler des Monats (Spieltag 12).'])).toEqual([
      'Jo Lang wurde zweimal Spieler des Monats.',
      'Al Kurz ist Spieler des Monats (Spieltag 12).',
    ]);
    expect(texts([1, 'Jo Lang is Manager of the Month.'], [1, 'Jo Lang is Manager of the Month.'])).toEqual(['Jo Lang was Manager of the Month twice.']);
  });

  it('verschiedene Namen werden aufgezählt, die Menschen bleiben antippbar', () => {
    const nem = (x) => `${x} hat uns jetzt drei Tore eingeschenkt. Ein echter Angstgegner.`;
    expect(texts([3, nem('A (SV X)')], [3, nem('B (FC Y)')], [3, nem('C (TSV Z)')])).toEqual(['Angstgegner mit jetzt je drei Toren gegen uns: A (SV X), B (FC Y) und C (TSV Z).']);
    expect(texts(...['A', 'B', 'C', 'D', 'E', 'F'].map((x) => [3, nem(x)]))).toEqual(['Angstgegner mit jetzt je drei Toren gegen uns: A, B, C und 3 weitere.']);
    expect(texts([3, 'Jugendhaus fertig.'], [3, 'Regeneration (Sauna, Eisbecken) fertig.'])).toEqual(['Fertig gebaut: Jugendhaus, Regeneration (Sauna, Eisbecken).']);
    const [e] = digest([{ season: 1, k: 'star', text: 'A ist ein Star der Liga.', p: { p1: 'A' } }, { season: 1, k: 'star', text: 'B ist ein Star der Liga.', p: { p2: 'B' } }]);
    expect(e).toEqual({ season: 1, k: 'star', text: 'A und B sind Stars der Liga.', p: { p1: 'A', p2: 'B' } });
  });

  it('andere gleiche Sätze bekommen eine Zahl; die gespeicherten Zeilen bleiben unberührt', () => {
    const rows = [1, 2].map(() => ({ season: 1, text: 'Punktabzug: 1 Punkt (leere Kasse).' }));
    const before = JSON.stringify(rows);
    expect(digest(rows).map((e) => e.text)).toEqual(['Punktabzug: 1 Punkt (leere Kasse) – zweimal.']);
    expect(JSON.stringify(rows)).toBe(before);
  });

  // Ändert jemand einen Satz im Spiel, fällt es hier auf und nicht erst in der Chronik.
  it('die Muster passen zu den Sätzen im Spiel', () => {
    const src = (f) => readFileSync(new URL(`../src/career/${f}.js`, import.meta.url), 'utf8');
    const own = src('annals').replace(/\\/g, '');
    for (const [f, ...parts] of [
      ['coachawards', ' ist Trainer des Monats.', ' is Manager of the Month.'],
      ['awards', ' ist Spieler des Monats (', ' is Player of the Month ('],
      ['goalofmonth', ' schießt das Tor des Monats im Kreisblatt.', " scores the District Gazette's Goal of the Month."],
      ['memory', ' hat uns jetzt drei Tore eingeschenkt. Ein echter Angstgegner.', ' has now put three past us. A proper bogeyman.', ': Der Ex trifft gegen seinen alten Verein.', ': the old boy scores against his former club.'],
      ['bonuses', ' ist ein Star der Liga.', ' is a star of the league.'],
      ['contracts', ' geht nach Vertragsende ablösefrei.', ' leaves on a free at the end of his contract.'],
      ['facilities', ' fertig$', ' finished$'],
      ['academy', ' wird Kreismeister!', ' become district champions!'],
    ]) for (const part of parts) expect([part, src(f).includes(part), own.includes(part.replace(/\$$/, '.$'))]).toEqual([part, true, true]);
  });
});

describe('Chronik im Verein', () => {
  const screen = (c, rest) => clubScreens.chronicleBlock.call({ ...clubScreens, career: c, showChronicle: true, erasBlock: () => '', ...rest });
  const filled = () => {
    const c = createCareer({ seed: 5 });
    chronicle(c, 'Test Mensch <b> wird Profi.', 'profi', { p7: 'Test Mensch' });
    chronicle(c, 'Test Mensch trifft dreimal.', 'spieler_monat', { p7: 'Test Mensch' });
    chronicle(c, 'Nur Einmal geht.', 'profi', { p8: 'Nur Einmal' });
    return c;
  };

  it('aus: alle Zeilen in einer Liste, kein Umschalter', () => {
    ANNALS.on = false;
    const html = screen(filled());
    expect(html).toContain('Test Mensch trifft dreimal.');
    expect(html).not.toContain('data-testid="annals"');
  });

  it('an: „Wichtig“ ist voreingestellt, „Alles“ zeigt den Rest, ein Name führt zu allen Zeilen des Menschen', () => {
    ANNALS.on = true;
    const c = filled();
    const key = screen(c);
    expect(key).toContain('wird Profi.');
    expect(key).not.toContain('trifft dreimal');
    expect(key).toContain('data-value="p7"'); // kommt zweimal vor: antippbar
    expect(key).not.toContain('data-value="p8"'); // nur eine Zeile: nichts Neues dahinter
    expect(key).toContain('&lt;b&gt;'); // Text bleibt Text
    expect(screen(c, { chronicleAll: true })).toContain('trifft dreimal');
    const one = screen(c, { chroniclePerson: 'p7' });
    expect(one).toContain('trifft dreimal');
    expect(one).not.toContain('Nur Einmal');
  });
});

describe('Schlanke Spielstände', () => {
  const full = () => {
    const c = createCareer({ seed: 8 });
    c.season = 12;
    c.reviews = Array.from({ length: 11 }, (_, i) => ({ season: i + 1, title: `Heft ${i + 1}`, items: [], results: [{}], squad: [{}], table: [{}] }));
    c.meetings = {
      a: [{ season: 1, gf: 9, ga: 0 }, { season: 1, gf: 9, ga: 0 }, { season: 2, gf: 0, ga: 7 }, ...Array.from({ length: 30 }, (_, i) => ({ season: 3 + Math.floor(i / 4), gf: 1, ga: i % 3 }))],
      b: [{ season: 1, gf: 2, ga: 1 }],
    };
    c.pastClubs = [{ id: 'weg', name: 'Alter Verein', from: 1, to: 1, chronicle: [], history: [{ season: 1, league: 'Kreisliga', pos: 2, promoted: true, relegated: false, photo: {}, table: [{}], topScorer: {} }] }];
    return c;
  };

  it('aus: nichts ändert sich', () => {
    SLIM.on = false;
    const c = full();
    const before = JSON.stringify(c);
    slim(c);
    expect(JSON.stringify(c)).toBe(before);
  });

  it('an: Hefte, Begegnungen und frühere Vereine werden kürzer, das Museum zeigt dasselbe', () => {
    SLIM.on = true;
    const c = full();
    const records = museum(c).records;
    const last = c.meetings.a.at(-1);
    slim(c);
    expect(c.reviews.map((r) => !!r.table)).toEqual(Array.from({ length: 11 }, (_, i) => i + 1 > 12 - SLIM.reviews));
    expect(c.reviews[0]).toEqual({ season: 1, title: 'Heft 1', items: [] });
    expect(c.meetings.a).toHaveLength(SLIM.meetings + 2);
    expect(c.meetings.a.at(-1)).toEqual(last);
    expect(c.meetings.b).toHaveLength(1);
    expect(museum(c).records).toEqual(records);
    expect(c.pastClubs[0].history).toEqual([{ season: 1, league: 'Kreisliga', pos: 2, promoted: true, relegated: false }]);
    const once = JSON.stringify(c);
    slim(c);
    expect(JSON.stringify(c)).toBe(once); // ein zweites Mal ändert nichts mehr
  });

  it('an: Einzelnoten der alten Saison fallen nur im Sommer weg', () => {
    SLIM.on = true;
    const c = full();
    const rec = Object.values(c.players)[0];
    rec.recent = [{ round: 2, grade: 3 }];
    slim(c);
    expect(rec.recent).toHaveLength(1);
    slim(c, true);
    expect(rec.recent).toBeUndefined();
  });

  it('beide an: zwei Saisons spielen, laden und weiterspielen', () => {
    Object.assign(ANNALS, { on: true });
    Object.assign(SLIM, { on: true });
    const c = createCareer({ seed: 12 });
    for (let i = 0; i < 2; i++) (playSeason(c), nextSeason(c));
    expect(c.saga.chronicle.length).toBeGreaterThan(0);
    expect(c.saga.chronicle.every((e) => KINDS[e.k])).toBe(true); // jede Zeile hat eine bekannte Art
    const back = migrateCareer(JSON.parse(JSON.stringify(c)));
    expect(back.saga.chronicle).toEqual(c.saga.chronicle);
  });
});
