// gesund.mjs <repo> <erster Startwert> <Karrieren> <Saisons> [de|en]: Wie oft kommt was (ROADMAP 79 c, d, e)? Spiele ausgewürfelt, Entscheidungen zufällig.
import { pathToFileURL } from 'node:url';
const [repo, s0, n, seasons, lang = 'de'] = process.argv.slice(2);
const at = (p) => import(pathToFileURL(`${repo}/src/${p}`).href);
const { createCareer, finishRound, humanClub, nextSeason, seasonOver, startWeek } = await at('career/career.js');
const { resolveEvent } = await at('career/events.js'); const { LIFEPATHS } = await at('career/farewell.js'); const { HEALTH_EVENTS } = await at('career/health.js');
const { rollInjuries } = await at('career/injuries.js'); const { createRng } = await at('core/rng.js'); (await at('core/i18n.js')).setLang(lang);
LIFEPATHS.on = true;
const count = {}, texts = new Map(), err = {}; let S = 0, flu = 0, weeks = 0, knees = 0, again = 0, small = 0, out = 0;
for (let k = 0; k < +n; k++) {
  const c = createCareer({ seed: +s0 + k * 101 }); const rng = createRng(+s0 + k);
  try {
    for (let y = 0; y < +seasons; y++) {
      while (!seasonOver(c)) {
        const e = c.week?.event;
        if (e && HEALTH_EVENTS[e.id] && !e.seen) { e.seen = 1; count[e.id] = (count[e.id] ?? 0) + 1; }
        if (e && e.choice === null) { const r = resolveEvent(c, rng.int(0, e.options.length - 1)); if (HEALTH_EVENTS[e.id]) texts.set(`${e.id}: ${r}`, 1); }
        weeks++; flu += humanClub(c).squad.filter((i) => /Grippe|Flu/.test(c.players[i]?.awayReason ?? '') && c.players[i].awayWeeks > 0).length;
        for (const f of c.fixtures[c.round] ?? []) f.result ??= { home: rng.int(0, 4), away: rng.int(0, 4) };
        const m = { players: humanClub(c).squad.slice(0, 11).map((i, id) => ({ id, poolIndex: i, attrs: {}, traits: [] })), bench: [[], []], stats: { players: Object.fromEntries(humanClub(c).squad.slice(0, 11).map((i, id) => [id, { seconds: 600 }])) }, pitch: { surface: {} } };
        if (!c.week?.breakWeek) for (const x of rollInjuries(c, { match: m })) { if (x.type === 'kreuzband') { knees++; if (x.again) again++; } }
        const h = humanClub(c).squad.filter((i) => !(c.players[i]?.injuryWeeks > 0) && !(c.players[i]?.awayWeeks > 0)).length; if (h < 5) small++;
        finishRound(c); if (c.week?.breakWeek) startWeek(c);
      }
      S++; nextSeason(c); if (c.week == null) startWeek(c);
    }
    out += (c.alumni ?? []).filter((a) => ['Jugendtrainer', 'Schiedsrichter'].includes(a.role)).length;
  } catch (e) { const t = e.stack.split('\n').slice(0, 3).join(' | '); err[t] = (err[t] ?? 0) + 1; }
}
console.log(JSON.stringify({ S, weeks, flu, knees, again, small, out, count, fehler: err, texte: texts.size }));
if (process.env.TEXTE) for (const t of texts.keys()) console.log(t);
