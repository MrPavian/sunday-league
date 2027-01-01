import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createCareer, currentFixtures, finishRound, humanClub, migrateCareer, nextSeason, seasonOver } from '../src/career/career.js';
import { createRng } from '../src/core/rng.js';
import { MEDIA } from '../src/data/media.js';
import { QUESTIONS, RECALL, WORDS } from '../src/data/pressquestions.js';
import { DESK, desk, eveningsLeft } from '../src/career/desk.js';
import { appointCoach, coachApplicants, fireCoach } from '../src/career/president.js';
import { answer, answersOf, decline, presse, pressNow, pressOpen, PRESSROOM, questionText, relOf, startWeek } from '../src/career/pressroom.js';
import { Clubhouse } from '../src/ui/Clubhouse.js';

// Presserunden des Präsidenten (ROADMAP 89 b).
function president(seed = 41, level = 1) {
  const c = createCareer({ seed, coach: { first: 'Erika', last: 'Test', age: 47, relation: 'single', profession: 'Koch', style: 'libero', children: [], mode: 'president' } });
  c.level = level;
  c.cash = 1e8;
  if (!c.hired) expect(appointCoach(c, coachApplicants(c)[0]).ok).toBe(true);
  return c;
}
function playRound(c, me = [2, 0]) {
  while (c.week?.breakWeek) finishRound(c); // Winterpause: kein Spieltag
  const id = humanClub(c).id;
  for (const f of currentFixtures(c)) f.result = f.home === id ? { home: me[0], away: me[1], goals: [] } : f.away === id ? { home: me[1], away: me[0], goals: [] } : { home: 1, away: 1, goals: [] };
  finishRound(c);
}
const toPress = (c) => {
  for (let k = 0; k < 20 && !pressOpen(c); k++) playRound(c);
  expect(pressOpen(c)).toBe(true);
};
const ask = (c, id, x = {}) => (presse(c).now = { season: c.season, round: c.round, medium: MEDIA[0].id, who: 0, qs: [{ id, x, pick: null, effects: [] }], head: null });
const clean = (t, hint) => {
  expect(typeof t, hint).toBe('string');
  expect(t, hint).not.toMatch(/undefined|NaN|\[object|null/);
};

describe('Presserunden des Präsidenten', () => {
  let was;
  beforeAll(() => {
    was = { ...DESK };
    Object.assign(DESK, { on: true, press: true });
  });
  afterAll(() => Object.assign(DESK, was));

  it('Schalter aus: keine Runde, kein Zustand', () => {
    DESK.press = false;
    const c = president(5);
    for (let k = 0; k < 9; k++) playRound(c);
    expect(c.presse).toBeUndefined();
    DESK.press = true;
  });

  it('ein Medium der Liga fragt; je Liga etwa so oft wie vorgesehen', () => {
    for (const level of [1, 6, 11]) {
      const c = president(7, level);
      const at = [];
      while (!seasonOver(c)) {
        const n = pressNow(c);
        if (n && at.at(-1) !== n.round) {
          at.push(n.round);
          const m = MEDIA.find((x) => x.id === n.medium);
          expect(level >= m.from && level <= m.to, m.id).toBe(true);
          expect(m.people[n.who]).toBeTruthy();
          expect(n.qs).toHaveLength(2);
          expect(n.qs[0].id).not.toBe(n.qs[1].id);
        }
        playRound(c);
        c.level = level;
      }
      at.slice(1).forEach((r, i) => expect(r - at[i]).toBeGreaterThanOrEqual(PRESSROOM.gap[level]));
      expect(at.length, `Liga ${level}`).toBeGreaterThanOrEqual(1);
    }
  });

  it('jede Frage stellt sich irgendwann, jede Antwort wirkt ohne Fehler und hat zwei Schlagzeilen', () => {
    for (const [id, q] of Object.entries({ ...QUESTIONS, recall: RECALL })) {
      const base = president(11, q.from ?? 3);
      const x = { name: 'Uwe Brandt', n: 3, p: 2, e: '0:5', s: humanClub(base).squad[0], say: 'Das wird.', broke: 'Es wurde nicht.' };
      const text = [];
      q.answers.forEach((a, k) => {
        const c = structuredClone(base);
        ask(c, id, x);
        clean(questionText(c, pressNow(c).qs[0]), id);
        const spent = desk(c).spent;
        expect(answer(c, 0, k), id).toBe(true);
        expect(desk(c).spent).toBe(spent + 1);
        expect(answer(c, 0, k), 'nur einmal').toBe(false);
        for (const t of [a.say, a.good, a.bad, pressNow(c).head.text]) clean(t, `${id} ${k}`);
        expect([a.good, a.bad]).toContain(pressNow(c).head.text);
        text.push(a.say, a.good, a.bad);
        if (a.word) expect(presse(c).words.at(-1)?.id).toBe(a.word);
      });
      expect(new Set(text).size, id).toBe(text.length);
    }
    for (const a of Object.values(QUESTIONS).flatMap((q) => q.answers)) if (a.word) expect(WORDS[a.word], a.word).toBeTruthy();
  });

  it('die Fragen passen zur Lage', () => {
    const rng = createRng(3);
    const c = president(13, 3);
    expect(QUESTIONS.trainer.needs(c, rng)).toBeNull();
    for (let k = 0; k < 4; k++) playRound(c, [0, 5]);
    expect(QUESTIONS.trainer.needs(c, rng)).toMatchObject({ name: c.hired.name });
    expect(QUESTIONS.klatsche.needs(c, rng)).toEqual({ e: '0:5' });
    expect(QUESTIONS.serie.needs(c, rng)).toBeNull();
    for (let k = 0; k < 3; k++) playRound(c, [3, 0]);
    expect(QUESTIONS.serie.needs(c, rng)).toEqual({ n: 3 });
    expect(QUESTIONS.klatsche.needs(c, rng)).toBeNull();
    fireCoach(c);
    expect(QUESTIONS.vakant.needs(c, rng)).toEqual({});
  });

  it('kein Kommentar: kein Abend, aber das Verhältnis leidet; ohne Zeit nimmt die Woche den Rest', () => {
    const c = president(17);
    toPress(c);
    const m = pressNow(c).medium;
    const left = eveningsLeft(c);
    const rel = relOf(c, m);
    expect(decline(c)).toBe(true);
    expect(eveningsLeft(c)).toBe(left);
    expect(relOf(c, m)).toBe(rel + PRESSROOM.rel.silent);
    expect(decline(c)).toBe(false);
    expect(answer(c, 0, 0)).toBe(false);

    const d = president(17);
    toPress(d);
    desk(d).spent = 99;
    expect(answer(d, 0, 0)).toBe(false);
    playRound(d);
    expect(pressOpen(d)).toBe(false);
    expect(presse(d).log).toHaveLength(1);
  });

  it('nur eine Frage beantwortet: Die wird gedruckt', () => {
    const c = president(19);
    toPress(c);
    const q = pressNow(c).qs[1];
    expect(answer(c, 1, 0)).toBe(true);
    playRound(c);
    const a = answersOf(q)[0];
    expect([a.good, a.bad]).toContain(presse(c).log[0].text);
  });

  it('Wort gehalten bringt Rückhalt, gebrochen kostet ihn, und die nächste Runde fragt nach', () => {
    const say = (c, id) => {
      const k = QUESTIONS[id].answers.findIndex((a) => a.word);
      ask(c, id, QUESTIONS[id].needs(c, createRng(1)) ?? { name: c.hired.name, n: 3 });
      expect(answer(c, 0, k)).toBe(true);
      presse(c).next = 99; // keine weitere Runde dazwischen
    };
    const broken = president(23, 3);
    say(broken, 'trainer');
    const m = presse(broken).words[0].medium;
    const rel = relOf(broken, m);
    fireCoach(broken);
    broken.board = { ...broken.board, trust: 60 };
    startWeek(broken);
    expect(presse(broken).words).toHaveLength(0);
    expect(relOf(broken, m)).toBe(rel + PRESSROOM.rel.broken);
    expect(broken.board.trust).toBe(60 + PRESSROOM.word.broken - 2);
    presse(broken).next = broken.round;
    startWeek(broken);
    expect(pressNow(broken).qs[0].id).toBe('recall');
    clean(questionText(broken, pressNow(broken).qs[0]));

    const kept = president(23, 3);
    say(kept, 'trainer');
    for (let k = 0; k < WORDS.vertrauen.weeks; k++) playRound(kept);
    expect(presse(kept).words).toHaveLength(0);
    expect(presse(kept).recall).toBeNull();
  });

  it('Versprechen bis zum Saisonende werden am letzten Spieltag geprüft', () => {
    for (const [score, ok] of [[[4, 0], true], [[0, 4], false]]) {
      const c = president(29, 3);
      playRound(c, [4, 0]);
      const k = QUESTIONS.oben.answers.findIndex((a) => a.word === 'aufstieg');
      ask(c, 'oben', { p: 1 });
      expect(answer(c, 0, k)).toBe(true);
      while (!seasonOver(c)) {
        playRound(c, score);
        presse(c).next = 99;
      }
      expect(presse(c).words.filter((w) => w.id === 'aufstieg')).toHaveLength(0);
      expect(!!presse(c).recall, String(ok)).toBe(!ok);
      nextSeason(c);
      expect(presse(c).now).toBeNull();
    }
  });

  it('Spielstand: Runde, Versprechen und Verhältnis überstehen Speichern und Laden; alte Spielstände laden', () => {
    const c = president(31, 3);
    toPress(c);
    const k = migrateCareer(JSON.parse(JSON.stringify(c)));
    expect(presse(k)).toEqual(presse(c));
    const old = JSON.parse(JSON.stringify(c));
    delete old.presse;
    const o = migrateCareer(old);
    playRound(o);
    expect(Array.isArray(presse(o).log)).toBe(true);
  });

  it('die Karte zeigt Fragen, Antworten und danach die Schlagzeile', () => {
    const c = president(37, 5);
    toPress(c);
    const ui = Object.assign(Object.create(Clubhouse.prototype), { career: c });
    expect(ui.pressCount()).toBe(1);
    const html = ui.pressCard();
    expect(html.match(/data-action="deskPress"/g)).toHaveLength(7);
    ui.deskAction('deskPress', '0:1');
    ui.deskAction('deskPress', '1:0');
    expect(ui.pressCard()).toContain('press-clip');
    expect(ui.pressCount()).toBe(0);
    clean(ui.pressCard());
  });
});
