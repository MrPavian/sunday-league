// texte79.mjs <repo> <de|en>: Alle Texte der Lebenswege als JSON (für die Leseliste). Jede Antwort wird mit vielen Startwerten durchgespielt.
import { pathToFileURL } from 'node:url';
const [repo, lang] = process.argv.slice(2);
globalThis.localStorage = { getItem: (k) => (k === 'sunday-league:lang' ? lang : null), setItem() {}, removeItem() {} };
const at = (p) => import(pathToFileURL(`${repo}/src/${p}`).href);
const C = await at('career/career.js'), F = await at('career/farewell.js'), H = await at('career/health.js'), E = await at('career/events.js'), I = await at('career/injuries.js');
F.LIFEPATHS.on = true;
const base = C.createCareer({ seed: 5 }); base.season = 4; base.cash = 9000;
const s = C.humanClub(base).squad.filter((i) => i !== base.coach?.idx && C.playerOf(base, i).age >= 18)[0]; C.playerOf(base, s).name = 'Jonas Weber';
base.health = { drawn: 4, careRound: 99, slump: 4, fluTold: 4 }; base.flags.injuryNews = base.flags.invalid = null; base.farewell = { dead: [], drawn: 4 }; base.memorialCup = null;
const NAME = 'Horst Beispiel', W = 'Erika Beispiel';
const out = [], short = new Set();
const lab = (o, c, x) => (typeof o.label === 'function' ? o.label(c, x) : o.label);
function play(def, id, ctx, set = () => {}, title = id) {
  const c0 = structuredClone(base); set(c0);
  const ev = { id: title, text: def.text(c0, ctx), options: [] };
  def.options.forEach((o, k) => {
    const seen = new Set();
    for (let seed = 1; seed <= 150; seed++) {
      const c = structuredClone(base); set(c); c.seed = seed * 77; const n0 = c.week.chat.length;
      c.week.event = { id, ctx, members: [], text: '', options: def.options.map(() => ''), choice: null };
      E.resolveEvent(c, k); let r = c.week.event.result; const pur = o.effect; void pur;
      // Die zufällige Wendung (twists) gehört nicht dazu: ohne sie noch einmal direkt.
      const d = structuredClone(base); set(d); d.seed = c.seed; d.week.event = null;
      let q = seed * 48271 % 2147483647; const rng = { next: () => (q = (q * 48271) % 2147483647) / 2147483647, chance: (p) => rng.next() < p, pick: (l) => l[Math.floor(rng.next() * l.length)], int: (a, b) => a + Math.floor(rng.next() * (b - a + 1)), range: (a, b) => a + rng.next() * (b - a) };
      r = o.effect(d, ctx, rng); seen.add(r);
      const w = d.players[s]?.awayReason; if (w && d.players[s].awayWeeks > 0) short.add(w); void n0;
    }
    ev.options.push({ label: lab(o, c0, ctx), results: [...seen].slice(0, 6) });
  });
  out.push(ev);
}
const X = H.HEALTH_EVENTS, wart = (c) => (c.staff.platzwart = { idx: null, name: NAME, since: 1 });
play(X.grippe, 'grippe', { names: ['Ali', 'Ben', 'Cem'], s });
play(X.amt_krank, 'amt_krank', { name: NAME, role: 'platzwart' }, wart);
play(X.herz, 'herz', { name: NAME, role: 'platzwart', old: null }, wart); play(X.herz, 'herz', { name: NAME, role: null, old: 9999 }, () => {}, 'herz_ah');
play(X.vorsorge, 'vorsorge', {}); play(X.defi, 'defi', {}, (c) => (c.health.aid = 2));
play(X.zusammenbruch, 'zusammenbruch', {}); play(X.zusammenbruch, 'zusammenbruch', {}, (c) => (c.health.aid = 2), 'zusammenbruch_kurs'); play(X.zusammenbruch, 'zusammenbruch', {}, (c) => (c.health.aid = c.health.aed = 2), 'zusammenbruch_defi');
play(X.knie_angst, 'knie_angst', { s }); play(X.umschulung, 'umschulung', { name: NAME, old: 9999 }, (c) => c.alumni.push({ idx: 9999, name: NAME, age: 30, role: 'Ehrenmitglied' }));
play(X.formtief, 'formtief', { s }); play(X.tief, 'tief', { s }); play(X.tief_besuch, 'tief_besuch', { s }, (c) => (c.health.low = { idx: s, left: 4, season: 4 }));
const again = I.INJURY_EVENTS.diagnose.text(base, { idx: s, type: 'kreuzband', weeks: 22, again: true });
// Kurze Meldungen: Rückkehr aus dem Amt und aus der Depression
const back = [];
for (const sub of [null, { name: 'Jonas Weber', playing: true, sub: true, idx: s }, { name: 'Karl Neu', idx: null }]) { const c = structuredClone(base); c.week.event = null; c.staff.platzwart = sub; c.health.sick = { role: 'platzwart', rec: { name: NAME }, left: 1, season: 4 }; const n = c.week.chat.length; H.healthWeek(c); back.push(c.week.chat.at(-1).text); void n; }
{ const c = structuredClone(base); c.week.event = null; c.health.low = { idx: s, left: 1, season: 4, visit: true }; H.healthWeek(c); back.push(c.week.chat.at(-1).text); }
// Abschied
const G = (await at('career/afterwards.js')); const Z = G.AFTER_EVENTS; const age = 61;
play(Z.gerettet_dank, 'gerettet_dank', { name: NAME, age }); play(Z.gerettet_dank, 'gerettet_dank', { name: NAME, age }, (c) => (c.health.aed = 2), 'gerettet_dank_defi');
play(Z.nachlass_geld, 'nachlass_geld', { name: NAME, female: false, sum: 540 }); play(Z.nachlass_geld, 'nachlass_geld_gross', { name: NAME, female: false, sum: 250000 }, () => {}, 'nachlass_geld_gross'); play(Z.nachlass_stueck, 'nachlass_stueck', { name: NAME, female: false, elder: 'platzwart' }); play(Z.offenes_ohr, 'offenes_ohr', { s });
const stuecke = [...['gruender', 'urgestein', 'platzwart', 'zaun', 'kassierer', 'jugend', 'fahrer', 'gerettet'].map((elder) => ({ elder })), { role: 'platzwart' }, {}].map((x) => Z.nachlass_stueck.text(base, { name: x.elder === 'zaun' || x.elder === 'kassierer' ? W : NAME, ...x }));
const anteil = []; { const c = structuredClone(base); const f = C.humanClub(c).squad.filter((i) => i !== s && i !== c.coach?.idx)[0]; (await at('career/relations.js')).setRelation(c, s, f, 'schulfreunde'); const n = c.week.chat.length; X.tief.options[0].effect(c, { s }); anteil.push(c.week.chat.slice(n).map((m) => m.text).filter((x) => /Mittwoch|Wednesday/.test(x)).at(-1));
  const d = structuredClone(base); d.week.event = null; d.round = 4; const u = C.humanClub(d).squad.filter((i) => i !== s && i !== d.coach?.idx && C.playerOf(d, i).age >= 18)[0]; for (let k = 0; k < 200 && anteil.length < 2; k++) { const e = structuredClone(d); e.seed = k; e.health = { drawn: 4, careRound: 99, talk: s }; e.players[u].form = -0.9; H.healthWeek(e); if (e.week.event?.id === 'formtief') anteil.push(e.week.chat.at(-1).text.replaceAll(C.playerOf(e, e.week.event.ctx.s).name.split(' ')[0], 'Ali')); } }
const A = F.FAREWELL_EVENTS.abschied; const who = [
  { name: NAME, age: 71, elder: 'gerettet' },
  { name: NAME, age: 84, elder: 'gruender' }, { name: NAME, age: 78, elder: 'urgestein' }, { name: NAME, age: 81, elder: 'platzwart' }, { name: W, age: 86, elder: 'zaun', female: true }, { name: W, age: 79, elder: 'kassierer', female: true }, { name: NAME, age: 77, elder: 'jugend' }, { name: NAME, age: 82, elder: 'fahrer' },
  { name: NAME, age: 57, role: 'platzwart', kind: 'amt' }, { name: NAME, age: 66, role: 'cotrainer', kind: 'amt', apps: 120, goals: 14 }, { name: NAME, age: 61, kind: 'legende', apps: 240, goals: 88 }, { name: NAME, age: 48, kind: 'ah', apps: 90, goals: 21 }, { name: NAME, age: 44, kind: 'ehemalig', apps: 35, goals: 1 }];
const obits = who.map((x) => F.obituary(x)); const news = who.slice(0, 1).concat(who.slice(7, 8), who.slice(11)).map((x) => A.text(base, x));
play(A, 'abschied', { ...who[0] }, () => {}, 'abschied'); play(A, 'abschied', { ...who[0] }, (c) => (c.memorialCup = W), 'abschied_zweiter');
const lines = {}, info = {};
for (const kind of ['gruender', 'urgestein', 'platzwart', 'zaun', 'kassierer', 'jugend', 'fahrer', 'gerettet']) {
  info[kind] = F.elderInfo(kind); const set = new Set(); const c = structuredClone(base); c.elders = { list: [1, 2, 3].map((id) => ({ id, kind, name: info[kind].female ? W : NAME, age: 80, since: 1 })), n: 3 };
  for (let r = 0; r < 400; r++) { c.seed = r * 13 + 1; c.week.event = null; c.week.chat = []; F.farewellWeek(c); for (const l of c.week.chat) if (l.time === 'Do 18:20') set.add(l.text); }
  lines[kind] = [...set].sort();
}
console.log(JSON.stringify({ out, short: [...short], back, again, obits, news, lines, info, stuecke, anteil }));
