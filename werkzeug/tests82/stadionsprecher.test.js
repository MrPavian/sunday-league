// Aufgenommener Stadionsprecher (audio/speaker.js, speakertext.js, ROADMAP 82 c): Zu allem, was er sagen kann, gibt es eine Aufnahme, er kennt Spieler
// und Vereine des Spiels, und unbekannte Namen ersetzt er durch die Rückennummer.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cutClip, readIndex } from '../src/audio/speaker.js';
import { fixedClips, speech, TEXT } from '../src/audio/speakertext.js';
import { getPool, setNameEdition } from '../src/career/career.js';
import { outsideClubs, realClubs } from '../src/career/realleagues.js';
import { regionalName, VERBAND_IDS } from '../src/career/verband.js';
import { createAnnouncer } from '../src/sim/announcer.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';

const file = (f) => readFileSync(new URL(`../src/audio/stimmen/${f}`, import.meta.url));
const indexes = Object.fromEntries(['de', 'en'].map((l) => [l, JSON.parse(file(`sprecher-${l}.json`))]));
const books = Object.fromEntries(['de', 'en'].map((l) => [l, readIndex(indexes[l])]));
const knows = (l) => (g, t) => books[l].has(`${g}|${t}`);
const NAMES = ['Meine Elf', 'SV Kaimauer'], P = (name, shirtNo) => ({ name, shirtNo });
const said = (line, l = 'de') => speech({ names: NAMES, score: [2, 1], ...line }, l, knows(l)).map((s) => (s.fans ? `«${s.t}»` : s.t));

describe('Aufnahmen des Stadionsprechers', () => {
  for (const lang of ['de', 'en'])
    it(`${lang}: jeder feste Satz hat eine lesbare, gekennzeichnete Aufnahme, und die Datei enthält nichts sonst`, () => {
      const data = file(`sprecher-${lang}.bin`), book = books[lang];
      const missing = Object.entries(fixedClips(lang)).flatMap(([g, texts]) => texts.filter((t) => !book.has(`${g}|${t}`)));
      expect(missing).toEqual([]);
      let end = indexes[lang].head;
      const broken = [];
      for (const [key, [a, b]] of book) {
        const clip = Buffer.from(cutClip(data.buffer.slice(data.byteOffset, data.byteOffset + data.length), indexes[lang], [a, b]));
        const whole = clip.subarray(0, 4).toString() === 'OggS' && clip.includes('OpusHead') && clip.includes('AI-generated voice');
        if (a !== end || !whole || data.subarray(a, a + 4).toString() !== 'OggS') broken.push(key);
        end = b;
      }
      expect(broken).toEqual([]);
      expect(end).toBe(data.length);
    });

  for (const lang of ['de', 'en'])
    it(`${lang}: jeden Vornamen gibt es sachlich und gerufen, jeden Nachnamen sachlich und von den Leuten gerufen`, () => {
      const group = (g) => [...books[lang].keys()].filter((k) => k.startsWith(`${g}|`)).map((k) => k.slice(g.length + 1));
      expect(group('vor').length).toBeGreaterThan(300);
      expect(new Set(group('ruf'))).toEqual(new Set(group('vor')));
      expect(new Set(group('chor'))).toEqual(new Set([...group('nach'), ...fixedClips(lang).chor]));
    });

  it('er kennt alle Spieler einer neuen Karriere und alle Vereine, auch die regionalen', () => {
    const has = knows('de'), unknown = new Set();
    setNameEdition(11);
    for (const { name } of getPool().everyone()) {
      const [a, ...b] = name.split(' ');
      if (!has('vor', a) || !has('ruf', a) || !has('nach', b.join(' ')) || !has('chor', b.join(' '))) unknown.add(name);
    }
    const goal = (club) => said({ kind: 'goal', team: 1, p: P('Kevin Krause', 9), names: ['Meine Elf', club] });
    for (let l = 1; l <= 12; l++)
      for (const c of [...realClubs(l), ...(l <= 9 ? outsideClubs(l) : [])]) {
        if (!has('verein', c.name)) unknown.add(c.name);
        for (const verband of VERBAND_IDS) {
          const r = regionalName({ verband, leagueSize: 18 }, c);
          if (r && goal(r.name).includes(TEXT.de.satz.away)) unknown.add(r.name);
        }
      }
    expect([...unknown]).toEqual([]);
  });
});

describe('Durchsagen', () => {
  it('Heimtor: Er ruft den Vornamen, die Leute zweimal den Nachnamen, dann Spielstand, „Danke!“ – „Bitte!“', () => {
    expect(said({ kind: 'goal', home: true, team: 0, p: P('Kevin Krause', 9) })).toEqual([TEXT.de.jubel.goal[0], 'Torschütze:', 'Kevin', '«Krause»', 'Kevin', '«Krause»', 'Neuer Spielstand:', '2 zu 1', 'Danke!', '«Bitte!»']);
  });

  it('Gegentor, Wechsel und Karte bleiben sachlich', () => {
    const lines = [{ kind: 'goal', team: 1, p: P('Kevin Krause', 9) }, { kind: 'sub', team: 1, p: P('Kevin Krause', 9), on: P('Jan Baum', 12) }, { kind: 'card', team: 1, color: 'red', p: P('Kevin Krause', 9) }];
    for (const line of lines) for (const s of speech({ names: NAMES, score: [0, 1], ...line }, 'de', knows('de'))) expect(['jubel', 'ruf', 'chor']).not.toContain(s.g);
    expect(said(lines[1])).toEqual(['Spielerwechsel bei', 'SV Kaimauer', 'Für', 'Kevin', 'Krause', 'kommt', 'Jan', 'Baum']);
  });

  it('unbekannte Namen: die Rückennummer, „unsere Mannschaft“ und „unsere Gäste“', () => {
    const own = P('Zorro Zettmann', 23);
    expect(said({ kind: 'goal', home: true, team: 0, p: own })).toContain('Unsere Nummer 23!');
    expect(said({ kind: 'sub', team: 0, p: own, on: P('Jan Baum', 12) })).toEqual([TEXT.de.satz.subHome, 'Für', 'die Nummer 23', 'kommt', 'Jan', 'Baum']);
    expect(said({ kind: 'welcome', names: ['Meine Elf', 'Deine Elf'] })).toEqual(expect.arrayContaining(['unsere Mannschaft', 'unsere Gäste']));
    expect(said({ kind: 'card', team: 0, color: 'yellow', p: P('Zorro Zettmann') })).toEqual([]); // ohne Nummer lieber nichts
  });

  it('Zahlen: Zuschauer aus Bausteinen, hohe Spielstände auch', () => {
    const number = (count, l) => said({ kind: 'crowd', count }, l).slice(1, -1).join(' ');
    expect([75, 300, 1105, 23450].map((n) => number(n, 'de'))).toEqual(['75', '300', 'eintausend 100 5', '23 tausend 400 50']);
    expect(number(23450, 'en')).toBe('23 thousand 4 hundred and 50');
    expect(said({ kind: 'half', score: [11, 0] }).slice(1, 4)).toEqual(['11', 'zu', '0']);
  });

  it('ein ganzes Spiel lang gibt es zu jeder Zeile eine vollständige Ansage, deutsch und englisch', () => {
    const m = createMatch({ seed: 7, pitch: PITCHES.grossfeld, human: false, duration: 120 });
    m.crowd = 300;
    const pa = createAnnouncer(m, 7), kinds = new Set();
    for (let k = 0; m.phase !== 'ended' && k < 60 * 400; k++) {
      stepMatch(m, {}, 1 / 60);
      for (const line of pa.feed(m.events)) {
        kinds.add(line.kind);
        for (const l of ['de', 'en']) {
          const steps = speech(line, l, knows(l));
          for (const s of steps) expect(knows(l)(s.g, s.t), `${l} ${s.g} ${s.t}`).toBe(true);
        }
      }
      m.events.length = 0;
    }
    expect([...kinds]).toEqual(expect.arrayContaining(['welcome', 'lineup', 'half', 'crowd', 'end']));
  });
});
