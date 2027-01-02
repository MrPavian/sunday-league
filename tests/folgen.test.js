// Folgen über Jahre (PM-09, due.js und deskchains.js), ROADMAP 90 b.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ANNALS } from '../src/career/annals.js';
import { assembly, candidates } from '../src/career/assembly.js';
import { currentFixtures, createCareer, finishRound, humanClub, migrateCareer, nextSeason, playerOf, seasonOver } from '../src/career/career.js';
import { moveTo } from '../src/career/clubchange.js';
import { clubLife } from '../src/career/clublife.js';
import { again, DESK, desk, openTales, optionsOf, settle, startWeek } from '../src/career/desk.js';
import { MATTERS } from '../src/career/deskmatters.js';
import { after, CHAINS, nextChain, openChains } from '../src/career/due.js';
import { election, grievances } from '../src/career/election.js';
import { advise, appointExpert, EXPERTS } from '../src/career/experts.js';
import { createRng } from '../src/core/rng.js';
import { appointCoach, coachApplicants, fireCoach } from '../src/career/president.js';
import { ensureLeagues } from '../src/career/pyramid.js';
import { initSagas } from '../src/career/sagas.js';
import { inheritance } from '../src/career/succession.js';
import { Clubhouse } from '../src/ui/Clubhouse.js';
import { CoachHire } from '../src/ui/CoachHire.js';

const COACH = { first: 'Erika', last: 'Test', age: 47, relation: 'single', profession: 'Koch', style: 'libero', children: [], mode: 'president' };
function president(seed = 41, level = 1) {
  const c = createCareer({ seed, leagueSize: 20, coach: COACH });
  if (level > 1) moveTo(c, ensureLeagues(c)[level][3].id, level);
  c.cash = 1e8;
  if (!c.hired) expect(appointCoach(c, coachApplicants(c)[0]).ok).toBe(true);
  return c;
}
function playRound(c) {
  const me = humanClub(c).id;
  for (const f of currentFixtures(c)) f.result = f.home === me ? { home: 2, away: 0, goals: [] } : f.away === me ? { home: 0, away: 2, goals: [] } : { home: 1, away: 1, goals: [] };
  finishRound(c);
  if (!c.hired) appointCoach(c, coachApplicants(c)[0]);
}
const put = (c, id, ctx = { ...MATTERS[id].needs(c, createRng(3)), who: 'o1' }, past) => {
  desk(c).items = [{ id, ctx, choice: null, text: null, ...(past && { past }) }];
  desk(c).spent = 0;
};
const all = Object.entries(MATTERS).filter(([, m]) => m.part === 'chains');
const starts = all.filter(([, m]) => !m.step).map(([id]) => id);
const clean = (t, hint) => {
  expect(typeof t, hint).toBe('string');
  expect(t, hint).not.toMatch(/undefined|NaN|\[object|null/);
};
// Bis zur nächsten fälligen Station vorspulen: { id, ctx, past }, 'over' (Schlusssatz) oder null, wenn nichts mehr kommt.
function forward(c, rng) {
  const said = [];
  while (c.due?.length) {
    const [e] = c.due;
    Object.assign(c, { season: e.s, round: e.r });
    for (let weeks = 0; c.due.length && weeks < 400; weeks++) {
      const it = nextChain(c, { chance: () => false }, (t) => said.push(t));
      if (it) return it;
      const f = c.fixtures[c.round]?.find((x) => x.home === humanClub(c).id || x.away === humanClub(c).id);
      if (f) f.result ??= { home: rng.int(0, 3), away: rng.int(0, 3), goals: [] };
      if (++c.round >= c.fixtures.length) Object.assign(c, { season: c.season + 1, round: 0 });
    }
    expect(c.due, 'hängt fest').toEqual([]);
  }
  for (const t of said) clean(t, 'Schlusssatz');
  return said.length ? 'over' : null;
}

const was = { ...DESK };
beforeEach(() => { Object.assign(DESK, { on: true, chains: true, stories: true, leagues: true, fresh: true }); ANNALS.on = true; });
afterEach(() => { Object.assign(DESK, was); ANNALS.on = false; });

describe('Zehn Ketten', () => {
  it('zehn Ketten mit je mindestens fünf Stationen, in jeder Liga mindestens fünf', () => {
    expect(starts).toHaveLength(10);
    for (const id of starts) expect(all.filter(([, m]) => m.tale === MATTERS[id].tale).length, id).toBeGreaterThanOrEqual(5);
    for (let level = 1; level <= 12; level++) expect(starts.filter((id) => level >= (MATTERS[id].from ?? 1) && level <= (MATTERS[id].to ?? 12)).length, `Liga ${level}`).toBeGreaterThanOrEqual(5);
  });

  it('jede Kette geht auf jedem Weg in höchstens fünfzehn Saisons zu Ende und steht danach in der Chronik; jede Station kommt vor', () => {
    const met = new Set();
    for (const id of starts) {
      const bases = [MATTERS[id].from ?? 1, 5].map((level) => president(200 + level, level));
      for (let walk = 0; walk < 40; walk++) {
        const rng = createRng(walk * 71 + id.length);
        const c = structuredClone(bases[walk % 2]);
        c.seed += walk;
        if (id === 'liste' && walk % 4) clubLife(c).fee = 1; // der Grund bleibt bestehen
        // Was von außen passiert: jemand geht, ein Platz wird gebaut
        const prospects = [...(c.youth?.prospects ?? [])];
        let it = { id, ctx: { ...MATTERS[id].needs(c, rng), who: 'o1' } };
        const from = c.season;
        const rows = initSagas(c).chronicle.length;
        for (let k = 0; it && it !== 'over'; k++) {
          expect(k, `${id} endet nicht`).toBeLessThan(12);
          met.add(it.id);
          expect(MATTERS[it.id].tale).toBe(MATTERS[id].tale);
          clean(MATTERS[it.id].text(c, it.ctx), it.id);
          put(c, it.id, it.ctx, it.past);
          if (it.past) {
            expect(it.past[3]).toBeTruthy();
            expect(again(c, desk(c).items[0])).toContain(`Weißt du noch? „${MATTERS[it.past[3]].title}“`);
          }
          const open = optionsOf(c, desk(c).items[0]).filter((o) => !o.off);
          const pick = rng.int(0, open.length); // die letzte Möglichkeit: liegen lassen
          const before = c.due?.length ?? 0;
          if (pick < open.length) clean(settle(c, 0, open[pick].i), it.id);
          else clean(MATTERS[it.id].ignore(c, it.ctx), it.id);
          if (pick === open.length) for (const e of c.due ?? []) e.from = [c.season, -1, -1, it.id];
          expect((c.due?.length ?? 0) - before, it.id).toBeLessThanOrEqual(1);
          if (walk % 3 === 1 && k === 0) { // der Nachwuchs verlässt den Verein
            c.youth.prospects = c.youth.prospects.filter((i) => i !== prospects[0]);
            const ix = it.ctx.idx;
            if (id === 'kind') humanClub(c).squad = humanClub(c).squad.filter((i) => i !== ix);
          }
          it = forward(c, rng);
        }
        expect(c.season - from, `${id} ${walk}`).toBeLessThanOrEqual(15);
        if (it !== 'over') expect(initSagas(c).chronicle.length, `${id} ohne Chronik`).toBeGreaterThan(rows);
      }
    }
    expect(all.map(([id]) => id).filter((id) => !met.has(id))).toEqual([]);
  });
});

describe('Ablauf', () => {
  it('Schalter aus oder ohne Gedächtnis: keine Kette, kein Zustand, keine Spur beim Trainer', () => {
    for (const off of [() => (DESK.chains = false), () => (ANNALS.on = false)]) {
      Object.assign(DESK, { chains: true });
      ANNALS.on = true;
      off();
      const c = president(5);
      for (let k = 0; k < 12; k++) {
        expect(desk(c).items.every((i) => MATTERS[i.id].part !== 'chains')).toBe(true);
        playRound(c);
      }
      fireCoach(c);
      expect(c.due).toBeUndefined();
      expect(c.legacy.sacked).toBeUndefined();
      expect(openChains(c)).toEqual([]);
    }
  });

  it('eine Antwort kommt Saisons später zurück, mit demselben Menschen, und sagt, woher sie kommt', () => {
    const c = president(7, 6);
    put(c, 'pruefer');
    const { name } = desk(c).items[0].ctx;
    settle(c, 0, 0);
    expect(desk(c).items[0].effects.map((e) => e.text)).toContain('Das merkt sich jemand');
    expect(openChains(c)).toEqual(['Der stille Kassenprüfer']);
    expect(c.due).toMatchObject([{ id: 'pruefer_fehler', ctx: { name, open: true }, from: [c.season, 0, expect.any(Number), 'pruefer'] }]);
    Object.assign(c, { season: c.due[0].s, round: c.due[0].r - 1 });
    expect(nextChain(c, { chance: () => false })).toBeNull();
    c.round++;
    const { id, ctx, past } = nextChain(c, { chance: () => false });
    put(c, id, ctx, past);
    expect(again(c, desk(c).items[0])).toMatch(/^Weißt du noch\? „Der neue Kassenprüfer fragt nach Beleg 47“: (Letzte Saison|Vor \d Saisons) hast du dich dafür entschieden: „Ihm alle Ordner geben und einen Schlüssel dazu“\.$/);
    expect(MATTERS[id].text(c, ctx)).toContain(name);
  });

  it('die Wartezeit in Saisons: Anfang und Ende einer Saison bleiben frei', () => {
    const c = president(8);
    const n = c.fixtures.length;
    for (const [round, seasons, s, r] of [[4, 2, 2, 4], [4, 0.5, 0, 4 + Math.round(n / 2)], [0, 1, 1, 1], [n - 1, 1, 1, n - 3], [n, 0.01, 0, n - 3]]) {
      c.round = round;
      c.due = [];
      after(c, 'pruefer_fehler', seasons, {});
      expect(c.due[0]).toMatchObject({ s: c.season + s, r });
    }
  });

  it('über Jahre: höchstens eine Station oder Geschichte je Woche, höchstens fünf reifen, jede Kette ruht nach ihrem Ende', () => {
    const c = president(12, 5);
    const begun = {};
    const ended = {};
    for (let y = 0; y < 14; y++) {
      while (!seasonOver(c)) {
        const d = desk(c);
        expect(d.items.filter((i) => MATTERS[i.id].tale).length).toBeLessThanOrEqual(1);
        expect(d.items.length).toBeLessThanOrEqual(3);
        d.items.forEach((i, k) => {
          const m = MATTERS[i.id];
          if (m.part === 'chains' && !m.step) {
            if (ended[m.tale]) expect(c.season - ended[m.tale], m.tale).toBeGreaterThanOrEqual(CHAINS.rest);
            (begun[m.tale] ??= []).push(c.season);
          }
          const open = optionsOf(c, i).filter((o) => !o.off);
          settle(c, k, open[(c.round + k) % open.length].i);
          if (m.part === 'chains' && !openChains(c).includes(m.tale)) ended[m.tale] = c.season;
        });
        expect((c.due ?? []).length).toBeLessThanOrEqual(CHAINS.open);
        playRound(c);
      }
      nextSeason(c);
    }
    expect(Object.keys(begun).length).toBeGreaterThanOrEqual(6);
    expect(Object.keys(ended).length).toBeGreaterThanOrEqual(4);
  }, 120000);

  it('was liegen bleibt, geht auch weiter, und der Sommer schluckt keine Station', () => {
    const c = president(14);
    while (!seasonOver(c)) playRound(c);
    c.due = [];
    put(c, 'nachbar');
    nextSeason(c);
    expect(desk(c).last.join(' ')).toContain('Hut');
    expect(c.due).toMatchObject([{ id: 'nachbar_allein', from: [expect.any(Number), -1, -1, 'nachbar'] }]);
  });

  it('stirbt jemand aus einer Kette, endet sie mit einem Satz', () => {
    const c = president(15);
    after(c, 'wirt_pacht', 0, { name: 'Karl Kranz', s0: 1, age: 60 });
    c.round = c.due[0].r;
    (c.farewell ??= {}).dead = [{ name: 'Karl Kranz', age: 61 }];
    const said = [];
    expect(nextChain(c, { chance: () => false }, (t) => said.push(t))).toBeNull();
    expect(said).toEqual(['Karl Kranz ist nicht mehr da. „Der Wirt“ endet hier, und alle reden leiser.']);
    expect(c.due).toEqual([]);
  });
});

describe('Ursache vor Würfel', () => {
  const always = { chance: () => true, pick: (a) => a[0], int: (a) => a, next: () => 0, range: (a) => a };
  const offered = (c) => {
    const out = new Set();
    for (let k = 0; k < 10; k++) {
      const it = nextChain(c, { ...always, pick: (a) => a[k % a.length] });
      if (it) out.add(it.id);
    }
    return out;
  };
  it('Unterschriften sammelt nur jemand mit einem Grund, und fällt der weg, ist die Liste hinfällig', () => {
    const c = president(21, 6);
    expect(offered(c)).not.toContain('liste');
    clubLife(c).fee = 1;
    expect(offered(c)).toContain('liste');
    put(c, 'liste');
    expect(MATTERS.liste.text(c, desk(c).items[0].ctx)).toContain('gegen den höheren Beitrag');
    settle(c, 0, 0);
    clubLife(c).fee = 0;
    Object.assign(c, { season: c.due[0].s, round: c.due[0].r });
    const said = [];
    expect(nextChain(c, { chance: () => false }, (t) => said.push(t))).toBeNull();
    expect(said[0]).toContain('Der Beitrag ist wieder normal');
  });

  it('der zu früh Entlassene: wird Trainer bei einem Ligarivalen, steht am Spieltag an der Linie und bewirbt sich später wieder', () => {
    const c = president(22, 6);
    expect(offered(c)).not.toContain('entlassen');
    const { name, quality } = c.hired;
    c.round = 5;
    expect(fireCoach(c).ok).toBe(true);
    expect(offered(c)).toContain('entlassen');
    put(c, 'entlassen');
    expect(MATTERS.entlassen.text(c, desk(c).items[0].ctx)).toContain(`${name} war 5 Wochen Trainer`);
    const rng = createRng(1);
    settle(c, 0, 0);
    let it = forward(c, rng);
    expect(it.id).toBe('entlassen_neu');
    expect(c.cpuCoaches[it.ctx.club]).toBe(name);
    put(c, it.id, it.ctx);
    settle(c, 0, 0);
    it = forward(c, rng);
    expect(it.id).toBe('entlassen_duell');
    const f = c.fixtures[c.round].find((x) => [x.home, x.away].includes(humanClub(c).id));
    expect([f.home, f.away]).toContain(it.ctx.club);
    f.result = f.home === humanClub(c).id ? { home: 1, away: 3, goals: [] } : { home: 3, away: 1, goals: [] };
    put(c, it.id, it.ctx);
    settle(c, 0, 0);
    it = forward(c, rng);
    expect(it.id).toBe('entlassen_nach');
    expect(MATTERS.entlassen_nach.text(c, it.ctx)).toContain('hat euch mit 3:1 geschlagen');
    put(c, it.id, it.ctx);
    settle(c, 0, 0);
    it = forward(c, rng);
    expect(it.id).toBe('entlassen_zurueck');
    put(c, it.id, it.ctx);
    settle(c, 0, 0);
    expect(c.due).toEqual([]);
    c.hired = null;
    const list = coachApplicants(c);
    expect(list).toHaveLength(4);
    expect(list[0]).toMatchObject({ id: 'back', name });
    expect(list[0].quality).toBeCloseTo(Math.min(0.9, quality + 0.06), 2);
    const hire = new CoachHire({ addEventListener() {} });
    hire.show(c, { first: false });
    expect(hire.root.innerHTML).toContain('Vier Bewerber haben sich gemeldet');
    expect(appointCoach(c, list[0]).ok).toBe(true);
    expect(c.hired.name).toBe(name);
    c.hired = null;
    expect(coachApplicants(c)).toHaveLength(3);
  });

  it('das Versprechen an die Eltern misst sich am echten Platz', () => {
    const due = (built) => {
      const c = president(23, 5);
      c.due = [];
      const ctx = MATTERS.kinderplatz.needs(c, createRng(2));
      after(c, 'kinderplatz_mahnung', 1, ctx);
      if (built) (c.facilities ??= { built: {} }).built = { trainingsplatz: { season: 1 } };
      return forward(c, createRng(1)).id;
    };
    expect(due(false)).toBe('kinderplatz_mahnung');
    expect(due(true)).toBe('kinderplatz_fest');
  });

  it('wer dem Nachwuchs entwachsen und gegangen ist, kommt als Fremder zurück', () => {
    const c = president(24);
    put(c, 'kind');
    const { idx, name } = desk(c).items[0].ctx;
    expect(playerOf(c, idx).name).toBe(name);
    settle(c, 0, 0);
    c.youth.prospects = c.youth.prospects.filter((i) => i !== idx);
    expect(forward(c, createRng(1)).id).toBe('kind_drueben');
  });
});

describe('Anschluss an die anderen Teile', () => {
  beforeEach(() => Object.assign(DESK, { cabinet: true, standing: true, election: true }));
  const inOffice = (level = 6) => {
    const c = president(4, level);
    Object.assign(c, { season: 4, election: { next: 4 } });
    Object.assign(c.coach, { clubSince: 1, presidentSince: 1 });
    return c;
  };
  it('gebrochenes Wort, kalte Liste und der Kassenprüfer sind Anlässe bei der Wahl', () => {
    const c = inOffice();
    expect(grievances(c)).toEqual([]);
    put(c, 'kinderplatz_bruch');
    settle(c, 0, 2);
    put(c, 'liste_kalt');
    settle(c, 0, 2);
    put(c, 'pruefer_geht');
    settle(c, 0, 2);
    expect(grievances(c).map((g) => g.why)).toEqual(['amt', 'wort', 'liste']);
    for (const g of grievances(c)) expect(g.who()).toMatchObject({ name: expect.any(String), age: expect.any(Number), role: expect.any(String) });
  });
  it('wen du vorschlägst, der tritt für das nächste freie Amt an', () => {
    const c = inOffice();
    put(c, 'kind_amt');
    const { name } = desk(c).items[0].ctx;
    settle(c, 0, 0);
    expect(election(c).friend).toMatchObject({ name, wants: 'jugend' });
    assembly(c).offices = {};
    expect(candidates(c, 'jugend')).toContainEqual(expect.objectContaining({ name, ran: true, asked: true }));
  });
  it('ohne Wahlen bleibt davon nichts hängen', () => {
    Object.assign(DESK, { cabinet: false, standing: false, election: false });
    const c = president(4, 6);
    for (const [id, o] of [['kinderplatz_bruch', 2], ['liste_kalt', 2], ['pruefer_geht', 2], ['kind_amt', 0]]) { put(c, id); settle(c, 0, o); }
    expect(c.election).toBeUndefined();
    expect(assembly(c).gone).toBeUndefined();
  });
});

describe('Wechsel und Spielstand', () => {
  it('eine begonnene Kette ruht ab dem ersten Tag: nach einem Vereinswechsel beginnt sie nicht gleich wieder', () => {
    const c = president(30, 6);
    const rng = (k) => ({ chance: () => true, pick: (a) => a[k % a.length], int: (a) => a, next: () => 0, range: (a) => a });
    const { id } = nextChain(c, rng(0));
    moveTo(c, ensureLeagues(c)[6][4].id, 6);
    if (!c.hired) appointCoach(c, coachApplicants(c)[0]);
    c.season++;
    const pool = new Set(Array.from({ length: 12 }, (_, k) => nextChain(structuredClone(c), rng(k))?.id));
    expect(pool.size).toBeGreaterThan(4);
    expect(pool).not.toContain(id);
  });
  it('neuer Verein: Ketten des Vereins enden, der entlassene Trainer bleibt dir', () => {
    const c = president(31, 6);
    for (const id of ['pruefer', 'wirt', 'entlassen']) { put(c, id); settle(c, 0, 0); }
    expect(c.due).toHaveLength(3);
    moveTo(c, ensureLeagues(c)[5][2].id, 5);
    expect(c.due.map((e) => e.id)).toEqual(['entlassen_neu']);
    if (!c.hired) appointCoach(c, coachApplicants(c)[0]);
    const it = forward(c, createRng(1));
    clean(MATTERS[it.id].text(c, it.ctx), it.id);
  });
  it('Übergabe im Präsidium: Die Ketten laufen weiter, und die Erinnerung nennt, wer damals entschieden hat', () => {
    const c = president(32, 6);
    put(c, 'pruefer');
    settle(c, 0, 1);
    expect(inheritance(c)).toContain('die Sache „Der stille Kassenprüfer“');
    (c.legacy.eras ??= []).push({ name: 'Alma Alt', office: 'president', from: 1, to: c.season, age: 66 });
    const it = forward(c, createRng(1));
    put(c, it.id, it.ctx, it.past);
    expect(again(c, desk(c).items[0])).toContain('hat sich Alma Alt dafür entschieden: „Ein Kassenprogramm kaufen“');
  });
  it('alte Spielstände verlieren keine Fortsetzung, und ein Stand mit Ketten lädt unverändert', () => {
    const c = president(33, 5);
    desk(c).due = [{ id: 'talent_geld', in: 4, ctx: { kid: 'Emre' } }];
    c.later = [{ id: 'x', at: [9, 9] }];
    delete c.due;
    const old = migrateCareer(JSON.parse(JSON.stringify(c)));
    expect(old.desk.due).toEqual(c.desk.due);
    expect(old.later).toEqual(c.later);
    expect(openTales(old)).toEqual(['Das Talent']);
    let weeks = 0;
    while (!desk(old).items.some((i) => i.id === 'talent_geld') && weeks++ < 9) startWeek(old); // eine Station der Ketten schiebt die Geschichte höchstens etwas
    expect(desk(old).items[0]).toMatchObject({ id: 'talent_geld', ctx: { kid: 'Emre' } });
    put(c, 'bach');
    settle(c, 0, 1);
    const load = migrateCareer(JSON.parse(JSON.stringify(c)));
    expect(load.due).toEqual(c.due);
  });
  it('das Beraterteam nennt die Chancen, die zur Vorgeschichte passen', () => {
    const c = president(35, 6);
    const who = Object.keys(EXPERTS).find((k) => EXPERTS[k].area === 'jugend');
    appointExpert(c, who);
    const odds = (warm) => {
      put(c, 'kind_chance', { ...MATTERS.kind.needs(c, createRng(3)), who: 'o1', warm });
      return advise(c, 0)[1].map((x) => x.p);
    };
    expect(odds(true)).toEqual([8, 2]); // 6 zu 2
    expect(odds(false)).toEqual([5, 5]); // 6 zu 5
  });
  it('der Schreibtisch zeigt, was noch reift, und woran die Sache anknüpft', () => {
    const c = president(34, 6);
    put(c, 'pruefer');
    settle(c, 0, 0);
    const it = forward(c, createRng(1));
    after(c, 'wirt_pacht', 2, { name: 'Karl Kranz', s0: 1, age: 50 });
    put(c, it.id, it.ctx, it.past);
    const h = new Clubhouse({ addEventListener() {} }, { onChange() {} });
    h.career = c;
    const html = h.deskItems();
    expect(html).toContain('Darauf kommt noch jemand zurück: Der Wirt');
    expect(html).toContain('Weißt du noch?');
    expect(html).not.toContain('wie beim letzten Mal');
  });
});
