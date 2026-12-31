// Eingespielte Spielidee (sim/drilled.js, career/playidea.js, ROADMAP 66): Was geübt ist, sitzt; ein Wechsel der Spielweise bringt erst einmal Fehler.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createCareer, currentFixtures, finishRound, humanClub, migrateCareer, prepareMatch, setClubTactic, startWeek } from '../src/career/career.js';
import { drillForMatch, IDEA, ideasOf, ideaText, known, nextSeason, toggleIdea, weekGain, weeksLeft } from '../src/career/playidea.js';
import { focusList, plan, setPlan, trainingGrowth } from '../src/career/teamtraining.js';
import { DRILL } from '../src/sim/drilled.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { setStyle, styleOf } from '../src/sim/plan.js';
import { STYLES } from '../src/sim/tactics.js';

const was = DRILL.on;
beforeEach(() => (DRILL.on = true));
afterEach(() => (DRILL.on = was));
const week = (c) => {
  for (const f of currentFixtures(c)) f.result = { home: 1, away: 1 };
  finishRound(c);
};
const start = (seed = 21) => {
  const c = createCareer({ seed });
  startWeek(c);
  return c;
};

describe('Karriere: Eine Spielweise muss erst sitzen', () => {
  it('Was eingestellt ist, sitzt; die neue Spielweise wächst Woche für Woche, die alte verblasst langsam', () => {
    const c = start();
    expect([known(c, 'ausgewogen'), known(c, 'pressing')]).toEqual([1, IDEA.start]);
    setClubTactic(c, 5, { style: 'pressing' });
    const steps = [known(c, 'pressing')];
    for (let i = 0; i < 3; i++) (week(c), steps.push(known(c, 'pressing')));
    for (let i = 1; i < 4; i++) expect(steps[i] - steps[i - 1]).toBeCloseTo((1 - IDEA.start) / IDEA.weeks, 5);
    expect(known(c, 'ausgewogen')).toBeCloseTo(1 - 3 * IDEA.fade, 5);
    for (let i = 0; i < 40; i++) nextSeason(c);
    expect([known(c, 'pressing'), known(c, 'ausgewogen')]).toEqual([1, IDEA.book]);
  });

  it('Mehr Training und der Schwerpunkt „Spielidee“ gehen schneller, kosten aber Entwicklung', () => {
    const c = start(), base = weekGain(c), growth = trainingGrowth(c);
    setPlan(c, { focus: 'spielidee' });
    expect(weekGain(c)).toBeCloseTo(base * IDEA.focus, 5);
    expect(trainingGrowth(c)).toBeLessThan(growth);
    setPlan(c, { days: 3, focus: 'ausgewogen' });
    expect(weekGain(c)).toBeGreaterThan(base * 2);
    setClubTactic(c, 5, { style: 'konter' });
    expect(weeksLeft(c, 'konter')).toBeLessThan(IDEA.weeks);
    expect(ideaText(c, 'konter')).toContain('30 %');
  });

  it('Wenn sie sitzt, steht es einmal in der Gruppe', () => {
    const c = start();
    setClubTactic(c, 5, { style: 'mauern' });
    let told = 0;
    for (let i = 0; i < 10 && c.week; i++) (week(c), startWeek(c), (told += (c.week?.chat ?? []).filter((m) => /Mauern.* sitzt jetzt/.test(m.text)).length));
    expect(told).toBe(1);
  });

  it('Ausgeschaltet: kein Schwerpunkt, kein Stand, nichts im Spielstand', () => {
    DRILL.on = false;
    const c = start();
    setPlan(c, { focus: 'spielidee' });
    expect(plan(c).focus).toBe('ausgewogen');
    expect(focusList().map(([id]) => id)).not.toContain('spielidee');
    week(c);
    nextSeason(c);
    expect([humanClub(c).drill, drillForMatch(c)]).toEqual([undefined, null]);
  });

  it('Alter Spielstand: Die eingestellte Spielweise sitzt', () => {
    const c = start();
    setClubTactic(c, 5, { style: 'kurzpass' });
    delete humanClub(c).drill;
    const old = migrateCareer(JSON.parse(JSON.stringify(c))) ?? c;
    expect(known(old, 'kurzpass')).toBe(1);
  });
});

describe('Mehrere Spielideen einstudieren', () => {
  const settle = (c, ...ideas) => {
    for (const s of ideas) toggleIdea(c, s);
    for (let i = 0; i < 40; i++) nextSeason(c);
    return ideasOf(c).map((s) => known(c, s));
  };
  it('Je mehr Spielideen, desto weniger sitzt jede einzelne', () => {
    expect(settle(start())).toEqual([1]);
    expect(settle(start(), 'konter')).toEqual([IDEA.top[1], IDEA.top[1]]);
    expect(settle(start(), 'konter', 'pressing')).toEqual([IDEA.top[2], IDEA.top[2], IDEA.top[2]]);
    expect(IDEA.top[0]).toBeGreaterThan(IDEA.top[1]);
    expect(IDEA.top[1]).toBeGreaterThan(IDEA.top[2]);
    expect(IDEA.top[2]).toBeGreaterThan(IDEA.book);
  });

  it('Mehrere wachsen gleichzeitig, aber langsamer; was schon saß, sinkt nach und nach auf die Grenze', () => {
    const c = start(), alone = weekGain(c);
    toggleIdea(c, 'konter');
    expect(weekGain(c)).toBeLessThan(alone);
    week(c);
    expect(known(c, 'konter')).toBeCloseTo(IDEA.start + alone * IDEA.pace[1], 5);
    expect(known(c, 'ausgewogen')).toBeCloseTo(1 - IDEA.fade, 5);
  });

  it('Wechseln zwischen einstudierten Spielideen: beide werden weiter geübt, keine verblasst', () => {
    const c = start();
    settle(c, 'konter');
    setClubTactic(c, 5, { style: 'konter' });
    week(c);
    expect(ideasOf(c)).toEqual(['konter', 'ausgewogen']);
    expect([known(c, 'konter'), known(c, 'ausgewogen')]).toEqual([IDEA.top[1], IDEA.top[1]]);
  });

  it('Höchstens drei, die eingestellte gehört immer dazu; wieder allein geht es auf 100 %', () => {
    const c = start();
    for (const s of ['konter', 'pressing', 'mauern', 'ausgewogen', 'gibtsnicht']) toggleIdea(c, s);
    expect(ideasOf(c)).toEqual(['ausgewogen', 'konter', 'pressing']);
    setClubTactic(c, 5, { style: 'mauern' });
    expect(ideasOf(c)).toHaveLength(3);
    expect(ideasOf(c)[0]).toBe('mauern');
    for (const s of ideasOf(c).slice(1)) toggleIdea(c, s);
    expect([ideasOf(c), humanClub(c).ideas]).toEqual([['mauern'], undefined]);
    expect(settle(c)).toEqual([1]);
  });

  it('Taktiktafel und Trainingsseite zeigen den Stand; ausgeschaltet gibt es die Auswahl nicht', async () => {
    const { Clubhouse } = await import('../src/ui/Clubhouse.js');
    const c = start(), h = new Clubhouse({ addEventListener() {} }, { onChange() {} });
    h.career = c;
    settle(c, 'konter');
    expect(ideaText(c, 'ausgewogen')).toContain('höchstens zu 85 %');
    const html = h.tab_training();
    expect(html).toContain('data-testid="ideas"');
    expect(html).toMatch(/data-value="konter" aria-pressed="true"/);
    expect(html).toMatch(/data-value="ausgewogen" aria-pressed="true" disabled/);
    DRILL.on = false;
    expect(h.tab_training()).not.toContain('data-testid="ideas"');
  });
});

describe('Spiel: ungewohnt heißt weniger klar und mehr Fehlpässe', () => {
  const match = (drill, style = 'pressing') => {
    const m = createMatch({ seed: 4, pitch: PITCHES.park, human: false });
    if (drill) m.teams[0].drill = drill;
    setStyle(m, 0, 'ausgewogen');
    setStyle(m, 0, style);
    return m;
  };
  it('Die Werte liegen zwischen Ausgewogen und der Spielweise; wer sie kann, spielt wie bisher', () => {
    const [full, none, raw] = [match({ pressing: 1 }), match(null), match({ pressing: 0 })].map((m) => styleOf(m, 0));
    expect(full).toEqual(none);
    expect(raw.slip).toBe(1);
    const k = Object.keys(STYLES.pressing).find((x) => typeof STYLES.pressing[x] === 'number' && STYLES.pressing[x] !== STYLES.ausgewogen[x]);
    expect(raw[k]).toBeCloseTo((full[k] + STYLES.ausgewogen[k]) / 2, 5);
  });

  it('Die Karriere gibt den Stand nur dem eigenen Verein mit', () => {
    const c = start();
    const f = currentFixtures(c).find((x) => [x.home, x.away].includes(humanClub(c).id));
    const { match: m } = prepareMatch(c, f);
    const teams = m.teams ?? [];
    expect(teams.filter((t) => t.drill).length).toBe(1);
    expect(Object.keys(teams.find((t) => t.drill).drill).sort()).toEqual(Object.keys(STYLES).sort());
  });

  it('Ausgeschaltet läuft das Spiel genau wie ohne Angabe', () => {
    DRILL.on = false;
    const run = (drill) => {
      const m = match(drill);
      for (let i = 0; i < 60 * 30; i++) stepMatch(m, undefined, 1 / 60);
      return [m.score, m.ball.pos, m.players.map((p) => p.pos)];
    };
    expect(run({ pressing: 0 })).toEqual(run(null));
  });
});
