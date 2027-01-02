// Mitglieder kommen und gehen (PM-12, ROADMAP 90 b): Einmal im Sommer rückt die Mitgliederzahl ein Stück auf das zu, was der Verein gerade
// bietet. Gute Jugend, günstiger Beitrag und Aufstiege ziehen an, Streit und ein hoher Beitrag vertreiben. Die Zahl selbst steht in etat.js
// (members), sie bestimmt Beiträge, Zuschüsse, Spenden und die Kosten der übrigen Mannschaften. Alle Werte sind Spielwerte.
//   c.pull      Anteil am üblichen Wert der Liga (0,7 bis 1,3)
//   c.pullNews  { s, n, by, why } für die Anzeige: Mitglieder im Sommer, so viele mehr oder weniger als im Jahr davor, die stärksten Gründe
import { tr } from '../core/i18n.js';
import { members, SWING } from './etat.js';
import { mood } from './events.js';
import { hasFacility } from './facilities.js';
import { board, weight } from './pressure.js';

const STEP = 0.5; // so viel vom Abstand zum Ziel holt ein Sommer auf
// [Wirkung, Grund]. Positiv zieht an, negativ vertreibt.
function reasons(c, summary) {
  const fee = c.clubLife?.fee ?? 0;
  const kids = ['trainingsplatz', 'jugendhaus', 'schulkoop', 'kunstrasen'].filter((id) => hasFacility(c, id)).length;
  const trust = weight(c) ? board(c).trust : 60;
  return [
    [summary?.promoted ? 0.16 : 0, tr('der Aufstieg', 'promotion')],
    [summary?.relegated ? -0.12 : 0, tr('der Abstieg', 'relegation')],
    [fee < 0 ? 0.14 : 0, tr('der günstige Beitrag', 'the low fee')],
    [fee > 0 ? -0.14 : 0, tr('der hohe Beitrag', 'the high fee')],
    [0.04 * kids, tr('Plätze und Angebote für Kinder', 'pitches and offers for children')],
    [c.women ? 0.04 : 0, tr('das Frauenteam', 'the women\'s team')],
    [c.oldBoys ? 0.02 : 0, tr('die Alten Herren', 'the old boys')],
    [0.02 * (c.clubLife?.neighbors ?? 0), (c.clubLife?.neighbors ?? 0) < 0 ? tr('Ärger mit den Nachbarn', 'trouble with the neighbours') : tr('gute Nachbarschaft', 'good neighbours')],
    [trust < 40 ? -0.12 : 0, tr('Streit um die Führung', 'rows about the leadership')],
    [Math.max(-0.1, Math.min(0.06, mood(c) * 0.1)), mood(c) < 0 ? tr('schlechte Stimmung', 'a bad mood') : tr('gute Stimmung', 'a good mood')],
  ].filter(([v]) => Math.abs(v) >= 0.01);
}

export function nextSeason(c, summary) {
  if (!SWING.on || c.coach?.clubSince === c.season) return; // neuer Verein: Er fängt beim üblichen Wert an
  const had = c.pull ?? 1;
  const list = reasons(c, summary);
  const goal = 1 + Math.max(-SWING.most, Math.min(SWING.most, list.reduce((s, [v]) => s + v, 0)));
  const before = c.pullNews?.n ?? members(c);
  c.pull = Math.round((had + (goal - had) * STEP) * 1000) / 1000;
  const n = members(c);
  const by = n - before;
  const why = list.filter(([v]) => v * by > 0).sort((a, b) => Math.abs(b[0]) - Math.abs(a[0])).slice(0, 2).map(([, t]) => t);
  c.pullNews = { s: c.season, n, by, why };
}

// Ein Satz für „Vereinsleben“: was sich im Sommer getan hat.
export function swingText(c) {
  const n = SWING.on && members(c) ? c.pullNews : null;
  if (n?.s !== c.season || !n.by) return '';
  const why = n.why.length ? tr(`, Gründe: ${n.why.join(' und ')}`, `, because of ${n.why.join(' and ')}`) : '';
  return n.by > 0 ? tr(`seit dem Sommer ${n.by} mehr${why}`, `${n.by} more since the summer${why}`) : tr(`seit dem Sommer ${-n.by} weniger${why}`, `${-n.by} fewer since the summer${why}`);
}
