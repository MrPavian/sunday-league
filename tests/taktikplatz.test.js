// Spielweisen je Platz (sim/tactics.js STYLE_SITES, ROADMAP 75 c): Im Hinterhof und in der Halle gibt es kein Flügelspiel, sonst überall alles.
import { afterEach, describe, expect, it } from 'vitest';
import { createCareer, humanClub, startWeek } from '../src/career/career.js';
import { scoutReport } from '../src/career/opponentscout.js';
import { createMatch } from '../src/sim/match.js';
import { NEW_STYLES } from '../src/sim/newstyles.js';
import { PITCHES } from '../src/sim/pitch.js';
import { setStyle } from '../src/sim/plan.js';
import { STYLE_IDS, STYLES, STYLE_SITES, styleOn, stylesFor } from '../src/sim/tactics.js';
import { Clubhouse } from '../src/ui/Clubhouse.js';

const was = STYLE_SITES.on, wasNew = NEW_STYLES.on;
afterEach(() => ((STYLE_SITES.on = was), (NEW_STYLES.on = wasNew)));
const CLOSED = ['hinterhof', 'halle'];

describe('Spielweisen je Platz', () => {
  it('Flügelspiel fehlt nur im Hinterhof und in der Halle; aus: überall alles', () => {
    NEW_STYLES.on = false; // hier nur die sieben alten; die drei neuen prüft neuespielweisen.test.js
    STYLE_SITES.on = true;
    for (const [id, pitch] of Object.entries(PITCHES)) expect(stylesFor(pitch), id).toEqual(STYLE_IDS.filter((s) => s !== 'fluegel' || !CLOSED.includes(pitch.base ?? pitch.id)));
    expect([styleOn('fluegel', PITCHES.halle), styleOn('konter', PITCHES.halle), styleOn('fluegel', undefined)]).toEqual(['ausgewogen', 'konter', 'fluegel']);
    STYLE_SITES.on = false;
    for (const pitch of Object.values(PITCHES)) expect(stylesFor(pitch)).toEqual(STYLE_IDS);
  });

  it('im Spiel: Wer Flügelspiel eingestellt hat, spielt dort Ausgewogen, auch nach einem Wechsel', () => {
    STYLE_SITES.on = true;
    for (const [id, style] of [['hinterhof', 'ausgewogen'], ['halle', 'ausgewogen'], ['parkplatz', 'fluegel'], ['grossfeld', 'fluegel']]) {
      const m = createMatch({ seed: 3, pitch: PITCHES[id], human: false });
      setStyle(m, 0, 'pressing');
      setStyle(m, 0, 'fluegel');
      expect(m.plan[0].style, id).toBe(style);
    }
  });

  it('Taktiktafel im Verein: gesperrt und erklärt, die eigene Einstellung bleibt', () => {
    STYLE_SITES.on = true;
    const c = createCareer({ seed: 5 });
    startWeek(c);
    const board = (venue) => {
      for (const club of c.clubs) club.venue = venue;
      humanClub(c).tactic = { style: 'fluegel', systems: {} };
      const h = new Clubhouse({ addEventListener() {} }, { onChange() {} });
      h.career = c;
      const html = h.tab_tactic();
      return { locked: /data-value="fluegel"[^>]* disabled/.test(html), told: html.includes('gibt es keine Flügel') && html.includes('spielt ihr Ausgewogen') };
    };
    expect(board('hinterhof')).toEqual({ locked: true, told: true });
    expect(board('park')).toEqual({ locked: false, told: false });
    expect(humanClub(c).tactic.style).toBe('fluegel');
  });

  it('Gegnerbericht nennt die Spielweise, die auf dem Platz möglich ist', () => {
    STYLE_SITES.on = true;
    const c = createCareer({ seed: 5 });
    const opp = { ...c.clubs.find((x) => !x.human), tactic: { style: 'fluegel' } };
    expect(['hinterhof', 'halle', 'park'].map((id) => scoutReport(c, opp, 5, PITCHES[id]).style)).toEqual(['ausgewogen', 'ausgewogen', 'fluegel'].map((id) => STYLES[id].label));
  });
});
