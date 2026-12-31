// Testspiele vor der Saison (ROADMAP 67, career/friendlies.js).
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createCareer, currentFixtures, finishRound, humanClub, prepareMatch, recordResult, simulateSync, startWeek, takenIndices } from '../src/career/career.js';
import { FRIENDLY, friendlyClub, friendlyDue, friendlyGames, prepareFriendly, recordFriendly } from '../src/career/friendlies.js';
import { known, weekGain } from '../src/career/playidea.js';
import { moveTo } from '../src/career/clubchange.js';
import { ensureLeagues } from '../src/career/pyramid.js';
import { toggleTrainUp } from '../src/career/bridge.js';
import { DRILL } from '../src/sim/drilled.js';
import { Clubhouse } from '../src/ui/Clubhouse.js';

const newCareer = ({ level = 1, seed }) => {
  const c = createCareer({ seed });
  if (level > 1) moveTo(c, ensureLeagues(c)[level][3].id, level);
  startWeek(c);
  return c;
};
const play = (prepared) => (simulateSync(prepared), prepared);
const page = (c) => {
  const h = new Clubhouse({ addEventListener() {} }, { onChange() {} });
  h.career = c;
  return h.friendlyCard();
};

describe('Testspiele vor der Saison', () => {
  beforeEach(() => void (FRIENDLY.on = true));
  afterEach(() => void (FRIENDLY.on = DRILL.on = false));

  it('ausgeschaltet: keine Karte, nichts im Spielstand', () => {
    FRIENDLY.on = false;
    const c = newCareer({ seed: 5 });
    expect(friendlyDue(c)).toBe(false);
    expect(page(c)).toBe('');
    expect(c.friendlies).toBeUndefined();
  });

  it('drei Gegner: Liga darunter, eigene, darüber – fest je Spielstand und Saison, ohne doppelte Spieler, auch bis in die 1. Liga', () => {
    const c = newCareer({ seed: 5, level: 3 });
    expect(friendlyGames(c).map((g) => g.level)).toEqual([2, 3, 4]);
    expect(friendlyGames(newCareer({ seed: 5 })).map((g) => g.level)).toEqual([1, 2]); // Freizeitliga: darunter gibt es nichts
    const twin = newCareer({ seed: 5, level: 3 });
    expect(JSON.stringify(twin.friendlies)).toBe(JSON.stringify(c.friendlies));
    const guests = c.friendlies.guests.flatMap((g) => g.squad);
    expect(new Set(guests).size).toBe(guests.length);
    expect(guests.some((idx) => c.clubs.some((x) => x.squad.includes(idx)))).toBe(false);
    expect(guests.every((idx) => takenIndices(c).has(idx))).toBe(true);
    const top = newCareer({ seed: 5, level: 12 });
    expect(friendlyGames(top).map((g) => g.level)).toEqual([11, 12]);
    expect(prepareFriendly(top, 0, { duration: 60 }).match.players).toHaveLength(22);
  });

  it('zählt nirgends, übt aber die Spielweise und bringt der mittrainierenden A-Jugend Reife und eine Note', () => {
    DRILL.on = true;
    const c = newCareer({ seed: 5 });
    const [kid] = c.youth.prospects;
    toggleTrainUp(c, kid);
    humanClub(c).tactic = { ...humanClub(c).tactic, style: 'konter' };
    const before = { cash: c.cash, round: c.round, apps: humanClub(c).squad.map((i) => c.players[i].apps), idea: known(c, 'konter'), reife: c.players[kid].reife ?? 0 };
    const prepared = prepareFriendly(c, 0, { duration: 60 });
    expect(prepared.match.players.some((p) => p.team === 0 && p.poolIndex === kid)).toBe(true);
    recordFriendly(c, play(prepared));
    expect(c.friendlies.games[0].result).toEqual({ home: prepared.match.score[0], away: prepared.match.score[1] });
    expect(c.friendlies.games[0].young.map((y) => y.idx)).toEqual([kid]);
    expect({ cash: c.cash, round: c.round, apps: humanClub(c).squad.map((i) => c.players[i].apps) }).toEqual({ cash: before.cash, round: before.round, apps: before.apps });
    expect(c.players[kid].reife).toBeCloseTo(before.reife + FRIENDLY.young / 8, 6);
    expect(known(c, 'konter')).toBeCloseTo(before.idea + weekGain(c), 6);
    expect(c.week.chat.at(-1).text).toContain('Testspiel gegen');
    const again = JSON.stringify(c.friendlies);
    recordFriendly(c, prepared); // zweimal werten ändert nichts
    expect(JSON.stringify(c.friendlies)).toBe(again);
  });

  it('nach dem ersten Spieltag ist Schluss, die Gäste verschwinden aus dem Spielstand', () => {
    const c = newCareer({ seed: 5 });
    friendlyGames(c);
    const guests = c.friendlies.guests.flatMap((g) => g.squad);
    expect(guests.length).toBeGreaterThan(0);
    for (const f of currentFixtures(c)) recordResult(c, f, play(prepareMatch(c, f, { duration: 60 })));
    expect(friendlyDue(c)).toBe(false);
    finishRound(c);
    expect(c.friendlies.guests).toEqual([]);
    const free = guests.filter((idx) => !takenIndices(c).has(idx));
    expect(free.filter((idx) => c.players[idx])).toEqual([]);
  });

  it('Karte: drei Gegner mit Knöpfen, danach das Ergebnis', () => {
    const c = newCareer({ seed: 5, level: 3 });
    const n = friendlyGames(c).length;
    expect(page(c).match(/data-action="onFriendly"/g)).toHaveLength(n);
    recordFriendly(c, play(prepareFriendly(c, 0, { duration: 60 })));
    expect(page(c).match(/data-action="onFriendly"/g)).toHaveLength(n - 1);
    expect(page(c)).toContain(`${c.friendlies.games[0].result.home}:${c.friendlies.games[0].result.away}`);
  });
});

describe('Testspiele und Gerüchteküche', () => {
  it('Wer gerade Gesprächsthema ist, spielt nicht beim Gegner; nach dem Testspiel-Sommer bleibt kein Profi-Niveau zurück', async () => {
    const { FRIENDLY, friendlyGames, finishRound } = await import('../src/career/friendlies.js');
    const { createCareer, startWeek } = await import('../src/career/career.js');
    const was = FRIENDLY.on;
    FRIENDLY.on = true;
    try {
      const c = createCareer({ seed: 32 });
      c.level = 12;
      c.season = 9;
      startWeek(c);
      const guest = c.friendlies.guests[0].squad[0];
      c.friendlies.key = null; // neu ziehen, jetzt mit einem Gerücht über genau diesen Spieler
      c.week.rumors = [{ idx: guest, range: [1, 99], source: '', status: 'open' }];
      friendlyGames(c);
      const squads = c.friendlies.guests.flatMap((g) => g.squad);
      expect(squads.length).toBeGreaterThan(5);
      expect(squads).not.toContain(guest);
      const niv = squads.filter((i) => c.proNiv?.[i]);
      finishRound(c);
      expect(niv.length).toBeGreaterThan(0);
      expect(niv.filter((i) => c.proNiv[i])).toEqual([]);
    } finally {
      FRIENDLY.on = was;
    }
  });

  it('auch in der zweiten Saison stehen alle Gegner bereit, die Startseite lässt sich zeigen', async () => {
    const { FRIENDLY, friendlyClub, friendlyDue, friendlyGames } = await import('../src/career/friendlies.js');
    const { createCareer, nextSeason } = await import('../src/career/career.js');
    const { Clubhouse } = await import('../src/ui/Clubhouse.js');
    const was = FRIENDLY.on;
    FRIENDLY.on = true;
    try {
      for (const seed of [41, 42, 43]) {
        const c = createCareer({ seed });
        for (let s = 0; s < 2; s++) {
          c.round = c.fixtures.length;
          c.week = null;
          nextSeason(c);
          expect(friendlyDue(c)).toBe(true);
          const games = friendlyGames(c);
          expect(games.length).toBeGreaterThan(1);
          for (const g of games) expect(friendlyClub(c, g)?.squad.length, g.id).toBeGreaterThan(4);
          const h = new Clubhouse({ addEventListener() {} }, { onChange() {} });
          h.career = c;
          expect(h.nextMatch()).toContain('data-testid="friendlies"');
        }
      }
    } finally {
      FRIENDLY.on = was;
    }
  });
});
