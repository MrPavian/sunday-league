import { afterEach, describe, expect, it } from 'vitest';
import { clubById, createCareer, currentFixtures, finishRound, humanClub, table } from '../src/career/career.js';
import { PAPER, mondayPaper, newsText, paperName, plainNews } from '../src/career/mondaypaper.js';
import { ADS, AROUND, LEAD, LETTERS, LETTERS_IF } from '../src/data/mondaypaper.js';
import { paperOf } from '../src/data/media.js';
import { paperHtml } from '../src/ui/clubhouse/mondaypaper.js';
import { isDerbyFixture } from '../src/career/derby.js';
import { reel } from '../src/render/interview.js';

const was = PAPER.on;
afterEach(() => (PAPER.on = was));

// Alle Ergebnisse des Spieltags setzen: me – eigenes [Tore, Gegentore], rest(f) – die anderen
function score(c, me, rest = () => [1, 1]) {
  while (c.week?.breakWeek) finishRound(c); // Winterpause: kein Spieltag
  const id = humanClub(c).id;
  for (const f of currentFixtures(c)) {
    const [home, away] = f.home === id ? me : f.away === id ? [me[1], me[0]] : rest(f);
    f.result = { home, away, goals: [] };
  }
}
const career = (seed = 5) => createCareer({ seed, leagueSize: 20 });
const derby = (c) => isDerbyFixture(c, currentFixtures(c).find((f) => [f.home, f.away].includes(humanClub(c).id)));

describe('Montagsausgabe (ROADMAP 80)', () => {
  it('Texte: je Ausgang und Blatt etwas zu lesen, alle Platzhalter bekannt', () => {
    for (const [kind, tones] of Object.entries(LEAD)) for (const tone of ['lokal', 'klug', 'bund']) {
      expect(tones[tone]?.length, `${kind} ${tone}`).toBeGreaterThan(0);
      for (const pair of tones[tone]) {
        expect(pair.length).toBe(2);
        for (const s of pair) expect(s.replace(/\{[wgepn]\}/g, ''), s).not.toMatch(/[{}]|undefined/);
      }
    }
    for (const list of Object.values(AROUND)) for (const s of list) expect(s.replace(/\{[aben]\}/g, ''), s).not.toMatch(/[{}]/);
    for (const list of [ADS, LETTERS.map((l) => l.text), LETTERS_IF.map((l) => l.text)]) expect(new Set(list).size).toBe(list.length);
    for (const l of LETTERS_IF) expect(typeof l.if).toBe('function');
  });

  it('Schlagzeile passt zum Ergebnis, Name des Blatts zur Liga', () => {
    for (const [me, kind] of [[[2, 1], 'sieg'], [[1, 1], 'remis'], [[0, 1], 'niederlage'], [[5, 0], 'hoch'], [[0, 5], 'klatsche']]) {
      const c = career();
      score(c, me);
      const p = mondayPaper(c);
      expect(p.kind).toBe(derby(c) && me[0] !== me[1] ? (me[0] > me[1] ? 'derbysieg' : 'derbypleite') : kind);
      expect(p.title + p.text).not.toMatch(/[{}]|undefined|NaN/);
    }
    const c = career();
    score(c, [2, 1]);
    for (const level of [1, 8, 12]) expect(mondayPaper(Object.assign(c, { level })).name).toBe(paperOf(level).name);
  });

  it('Serie und Krise ab vier in Folge, neue Tabellenführung geht vor', () => {
    for (const [me, kind] of [[[1, 0], 'serie'], [[0, 1], 'krise']]) {
      const c = career(), seen = [];
      for (let k = 0; k < 4; k++) {
        score(c, me);
        seen.push([mondayPaper(c).kind, derby(c)]);
        if (k < 3) finishRound(c);
      }
      if (!seen[3][1]) expect(seen[3][0]).toBe(kind);
      expect(seen.slice(0, 3).some(([k]) => k === kind)).toBe(false);
    }
    const c = career();
    for (let k = 0; k < 3; k++) { // zwei Spieltage alle gleichauf, am dritten vorn
      score(c, k < 2 ? [0, 0] : [6, 0], () => [0, 0]);
      if (k < 2) finishRound(c);
    }
    expect(table(c)[0].club.id).toBe(humanClub(c).id);
    expect(mondayPaper(c).kind).toBe('gipfel');
  });

  it('Aus der Liga: Kantersieg und torloses Spiel der anderen, kein Spiel doppelt, das eigene nicht', () => {
    const c = career();
    let k = 0;
    score(c, [1, 0], () => [[5, 0], [0, 0], [4, 4], [1, 1]][k++ % 4]);
    const p = mondayPaper(c), id = humanClub(c).id, others = currentFixtures(c).filter((f) => f.home !== id && f.away !== id);
    expect(p.around.length).toBe(PAPER.around);
    expect(p.around[0]).toContain(clubById(c, others[0].home).name);
    for (const line of p.around) expect(line).not.toContain(humanClub(c).name);
    expect(new Set(p.around).size).toBe(p.around.length);
  });

  it('eine ganze Saison: liest nur, würfelt nicht, nie zweimal hintereinander derselbe Brief', () => {
    const c = career(9), rounds = c.fixtures.length;
    let last = null;
    for (let k = 0; k < rounds; k++) {
      score(c, [[2, 1], [0, 3], [1, 1]][k % 3], (f) => [f.home.length % 4, k % 3]);
      const before = JSON.stringify(c);
      const p = mondayPaper(c);
      expect(JSON.stringify(c)).toBe(before);
      expect(mondayPaper(c)).toEqual(p);
      expect(p.letter.text).not.toBe(last);
      expect(new Set(p.ads).size).toBe(PAPER.ads);
      last = p.letter.text;
      if (k === rounds - 1) expect(p.next).toEqual({ mine: undefined, top: undefined });
      else expect([p.next.mine.home, p.next.mine.away]).toContain(humanClub(c).name);
      if (k < rounds - 1) finishRound(c);
    }
  });

  it('Seiten: vorn Schlagzeile und Ergebnisse, hinten der Rest', () => {
    const c = career();
    score(c, [2, 1]);
    c.pendingNews = ['Kreisblatt: Vereinsrekord! Ein Test.'];
    const p = mondayPaper(c);
    const front = paperHtml(p, 'front', '<i id="sheet"></i>'), back = paperHtml(p, 'back', '<i id="sheet"></i>');
    expect(front).toContain('id="sheet"');
    expect(back).not.toContain('id="sheet"');
    expect(back).toContain('<li>Vereinsrekord! Ein Test.</li>');
    expect(back).not.toContain('paper-talk');
    c.presse = { log: [{ medium: 'kreis', text: 'Präsident redet', season: c.season, round: c.round }] };
    expect(mondayPaper(c).talk.text).toBe('Präsident redet');
    c.presse.log[0].round--;
    expect(mondayPaper(c).talk).toBeNull();
  });

  it('Meldungen tragen den Namen des Blatts der eigenen Liga, ausgeschaltet bleibt alles beim Alten', () => {
    const text = 'Kreisblatt: Spieler des Monats ist Test.';
    PAPER.on = true;
    expect(newsText({ level: 3 }, text)).toBe(text);
    expect(newsText({ level: 9 }, text)).toBe(`${paperOf(9).name}: Spieler des Monats ist Test.`);
    expect(newsText({ level: 12 }, 'Aushang: Kreisblatt: liegt aus')).toBe('Aushang: Kreisblatt: liegt aus');
    expect(paperName({ level: 9 })).toBe(paperOf(9).name);
    PAPER.on = false;
    expect(paperName({ level: 9 })).toBeNull();
    expect(newsText({ level: 9 }, text)).toBe(text);
    expect(plainNews(text)).toBe('Spieler des Monats ist Test.');
  });

  it('Interview: der letzte Satz des Gastes geht an die Zeitung', () => {
    const run = reel([{ by: 0, text: 'Frage' }, { by: 1, text: 'Erst' }, { by: 0, text: 'Noch eine' }, { by: 1, text: 'Zuletzt' }], ['Reporter', 'Gast']);
    expect(run.said).toEqual({ name: 'Gast', text: 'Zuletzt' });
  });
});
