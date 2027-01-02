// Abschied (ROADMAP 79 a, b und g, Nutzerauftrag 2026-12-28): Menschen rund um den Verein können sterben – Ehrenamtler, Trainer,
// Ehemalige, Legenden, Alte Herren und drei ältere Mitglieder, die der Spielstand kennt. Für jeden gilt genau die amtliche
// Sterberate seines Alters (data/mortality.js), keiner wird bevorzugt.
// Grenzen (Nutzerentscheid 2026-12-27): niemand aus einem Kader, keine Kinder und Jugendlichen, nicht die eigene Figur oder ihre
// Kinder. Keine Ursache, keine Witze, keine Punkte. Die Mannschaft trauert mit (mourn), gleich stark bei jeder Entscheidung.
// Wochen später meldet sich die Familie (afterwards.js estate).
// Sperren (Spielwerte): nichts in den ersten zwei Saisons, danach zwei ganze Saisons Abstand, nicht in den letzten drei Spieltagen
// (Aufstieg, Fest) und nicht kurz nach Hochzeit oder Feier.
// Wer gestorben ist, taucht nirgends mehr auf (forget) und behält seinen Platz im Museum und in der Festschrift.
import { vacate } from './known.js';
import { tr } from '../core/i18n.js';
import { createRng } from '../core/rng.js';
import { elderlyOfYear } from '../data/girlnames.js';
import { deathRate } from '../data/mortality.js';
import { nameLocale, personName } from '../data/origins.js';
import { humanClub, humanFixture, playerOf } from './career.js';
import { estate } from './afterwards.js';
import { TEAM_ROLES } from './coachteam.js';
import { adjustMood } from './events.js';
import { leaveOldBoys } from './oldboys.js';
import { privat } from './privat.js';
import { chronicle, clubAge, yearOf } from './sagas.js';
import { outsideCandidate, roleLabel, ROLES } from './staff.js';
import { newCoach } from './women.js';
import { standIn } from './youth.js';

export const LIFEPATHS = { on: true }; // Hauptschalter (Nutzer-OK 2027-01-01)
export const FAREWELL = { from: 3, gap: 3, calm: 3, joy: 2, elders: 3, elderAge: [60, 82], newElderAge: [60, 68], mood: 0.05, mournWeeks: 3 }; // Trauer: Spielwerte
// Der Schalter „Schwere Ereignisse“ (Privatleben, Vereinsleben) gilt für den ganzen Verein.
export const heavyOn = (c) => c.heavy ?? privat(c)?.heavy ?? true;
export const farewellOn = (c) => LIFEPATHS.on && heavyOn(c);

const hashSeed = (...parts) => parts.reduce((h, p) => (Math.imul(h ^ p, 0x9e3779b1) + 0x7f4a7c15) >>> 0, 0x2c1b3c6d);
const strHash = (s) => [...s].reduce((h, ch) => (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0, 7);
export const lost = (c) => c.farewell?.dead ?? [];
export const lostHere = (c) => lost(c).filter((d) => d.club === humanClub(c).id);

// --- Ältere Mitglieder ---------------------------------------------------------------------------------------------
// who: ein Satz, den Vereinsleben, Kreisblatt und Museum benutzen.
const ELDERS = {
  gruender: { what: tr('Gründungsmitglied', 'founding member'), who: tr('hat den Verein mitgegründet', 'helped to found the club') },
  urgestein: { what: tr('ältestes Mitglied', 'longest-serving member'), who: tr('ist seit der Jugend im Verein', 'has been with the club since childhood') },
  platzwart: { what: tr('früherer Platzwart', 'former groundsman'), who: tr('hat jahrzehntelang den Platz gepflegt', 'looked after the pitch for decades') },
  zaun: { what: tr('Stammgast am Zaun', 'regular at the fence'), who: tr('steht bei jedem Heimspiel an derselben Stelle am Zaun', 'stands at the same spot by the fence at every home game'), female: true },
  kassierer: { what: tr('frühere Kassiererin', 'former cashier'), who: tr('hat jahrelang am Eingang kassiert', 'took the money at the gate for years'), female: true },
  jugend: { what: tr('früherer Jugendtrainer', 'former youth coach'), who: tr('hat vielen hier das Fußballspielen beigebracht', 'taught many people here how to play football') },
  gerettet: { what: tr('Stammgast am Zaun', 'regular at the fence'), who: tr('ist nach seinem Zusammenbruch wiedergekommen und geblieben', 'came back after his collapse and stayed') }, // afterwards.js
  fahrer: { what: tr('früherer Mannschaftsfahrer', 'former team driver'), who: tr('hat die Mannschaft jahrelang zu den Auswärtsspielen gefahren', 'drove the team to away games for years') },
};
const FIRST_F_EN = ['Margaret', 'Jean', 'Patricia', 'Maureen', 'Pauline', 'Brenda', 'Sheila', 'Janet', 'Christine', 'Susan', 'Linda', 'Barbara', 'Ann', 'Carol'];
export const elderInfo = (kind) => ELDERS[kind];
export const elders = (c) => (c.elders?.list ?? []).map((e) => ({ ...e, age: e.age + (c.season ?? 1) - e.since, ...ELDERS[e.kind] }));

function fillElders(c) {
  const el = (c.elders ??= { list: [], n: 0 });
  while (el.list.length < FAREWELL.elders) {
    const first = el.n < FAREWELL.elders;
    const rng = createRng(hashSeed(c.seed ?? 0, strHash(humanClub(c).id), el.n, 61));
    const age = rng.int(...(first ? FAREWELL.elderAge : FAREWELL.newElderAge));
    // Mitgegründet haben kann nur, wer damals schon erwachsen war.
    const start = age - clubAge(c) >= 18 ? 'gruender' : 'urgestein';
    const order = [start, 'platzwart', 'zaun', 'kassierer', 'jugend', 'fahrer'];
    const kind = order.slice(el.n % order.length).concat(order).find((k) => (k !== 'gruender' || el.n === 0) && !el.list.some((e) => e.kind === k));
    let name = personName(rng, age);
    if (ELDERS[kind].female) name = `${rng.pick(nameLocale() === 'en' ? FIRST_F_EN : elderlyOfYear(yearOf(c) - age))} ${name.split(' ').slice(1).join(' ')}`;
    el.list.push({ id: el.n++, kind, name, female: !!ELDERS[kind].female, age, since: c.season ?? 1 });
  }
}

// Ab und zu eine Zeile im Chat, damit man die Menschen kennt (Häufigkeit: Spielwert).
const SOUL_LINES = {
  gruender: [(n) => tr(`${n} hat Fotos aus der Gründungszeit mitgebracht. Im Vereinsheim will jeder sie sehen.`, `${n} has brought photos from the founding days. Everyone in the clubhouse wants to see them.`), (n) => tr(`${n} erzählt beim Kaffee, wie sie damals die ersten Tore selbst gebaut haben.`, `Over coffee, ${n} talks about how they built the first goals themselves.`)],
  urgestein: [(n) => tr(`${n} sitzt nach dem Training im Vereinsheim und hört den Jüngeren zu.`, `${n} sits in the clubhouse after training and listens to the younger ones.`), (n) => tr(`${n} hat ein altes Trikot vorbeigebracht. Es hängt jetzt über der Theke.`, `${n} has dropped off an old shirt. It now hangs above the bar.`)],
  platzwart: [(n) => tr(`${n} ist am Samstag die Linien abgegangen. Sein Urteil: gerade.`, `${n} walked the lines on Saturday. His verdict: straight.`), (n) => tr(`${n} hat eine Kuhle im Strafraum aufgefüllt. Gebeten hat ihn keiner.`, `${n} has filled in a hollow in the penalty area. Nobody asked him to.`)],
  zaun: [(n) => tr(`${n} steht eine Stunde vor Anpfiff schon am Zaun, mit Thermoskanne.`, `${n} is at the fence an hour before kick-off, flask in hand.`), (n) => tr(`${n} hat für die Mannschaft Kuchen gebacken.`, `${n} has baked a cake for the team.`)],
  kassierer: [(n) => tr(`${n} hilft am Eingang aus und begrüßt jeden mit Namen.`, `${n} is helping out at the gate and greets everyone by name.`)],
  jugend: [(n) => tr(`${n} schaut beim Training der Kleinen zu und bindet nebenbei Schuhe zu.`, `${n} watches the little ones train and ties a few laces along the way.`)],
  gerettet: [(n) => tr(`${n} steht wieder am Zaun und winkt jedem zu, den er vom Training kennt.`, `${n} is back at the fence, waving to everyone he knows from training.`), (n) => tr(`${n} hat Brötchen mitgebracht. „Ich war sowieso spazieren.“`, `${n} has brought bread rolls. "I was out for a walk anyway."`)],
  fahrer: [(n) => tr(`${n} bietet an, zum nächsten Auswärtsspiel wieder zu fahren.`, `${n} offers to drive to the next away game again.`)],
};
function soulChat(c) {
  const rng = createRng(hashSeed(c.seed ?? 0, c.season, c.round, 67));
  if (!rng.chance(0.15) || !c.elders?.list.length) return;
  const e = rng.pick(c.elders.list);
  c.week.chat.push({ from: null, text: rng.pick(SOUL_LINES[e.kind])(e.name), time: 'Do 18:20' });
}

// --- Wer gehört dazu ---------------------------------------------------------------------------------------------------
// Alter eines Menschen vom Aushang: Der Spielstand kennt es nicht, die Bewerbung lässt sich aber genau nachrechnen (staff.js).
// Passt keine (sehr alter Stand, andere Sprache), gilt ein fester Wert aus derselben Spanne 38 bis 67.
function outsideAge(c, role, h) {
  for (let s = c.season ?? 1; s >= 1; s--) {
    const x = outsideCandidate({ ...c, season: s }, role);
    if (x.name === h.name) return x.age + (c.season ?? 1) - s;
  }
  return createRng(hashSeed(c.seed ?? 0, strHash(h.name), 43)).int(38, 67) + (c.season ?? 1) - (h.since ?? 1);
}

export function people(c) {
  const season = c.season ?? 1;
  // Kader aller Vereine, Jugend, laufende Geschichten, die eigene Figur und ihre Kinder sind ausgenommen.
  const safe = new Set([
    c.coach?.idx,
    ...(c.coach?.children ?? []).map((k) => k.idx),
    ...(c.youth?.prospects ?? []),
    ...c.clubs.flatMap((x) => x.squad),
    ...(c.transfers?.neighbors ?? []).flatMap((n) => n.squad),
    ...(c.arcs ?? []).map((a) => a.idx),
  ]);
  const out = new Map();
  const add = (kind, { idx = null, name, age, female = false, ...more }) => {
    if (idx != null && (safe.has(idx) || c.formers?.[idx]?.pro)) return;
    const key = idx != null ? `p${idx}` : `n${name}`;
    const old = out.get(key);
    if (old) Object.assign(old, { ...more, ...old });
    else out.set(key, { key, kind, idx, name, female, age: age ?? playerOf(c, idx).age, ...more });
  };
  for (const e of elders(c)) add('elder', { name: e.name, age: e.age, female: e.female, elder: e.kind });
  for (const role of ROLES) {
    const h = role === 'jugendleiter' ? c.youth?.coach : c.staff?.[role];
    if (!h?.name) continue;
    const idx = (role === 'jugendleiter' ? h.from : h.idx) ?? null;
    add('amt', { idx, name: h.name, age: idx != null ? undefined : outsideAge(c, role, h), role });
  }
  for (const [role, h] of Object.entries(c.coachTeam ?? {})) if (h) add('amt', { name: h.name, age: h.age + season - h.since, role });
  const w = c.women?.coach;
  if (w) add('amt', { name: w.name, age: w.age + season - (w.since ?? c.saga?.frauen?.founded ?? season), female: true, role: 'frauen' });
  for (const l of c.legends ?? []) add('legende', { idx: l.idx, name: l.name, apps: l.apps, goals: l.goals });
  for (const idx of c.oldBoys?.squad ?? []) add('ah', { idx, name: playerOf(c, idx).name });
  for (const a of c.alumni ?? []) add('ehemalig', { idx: a.idx, name: a.name, age: a.idx == null ? a.age + season - a.season : undefined, apps: a.apps, goals: a.goals });
  return [...out.values()].filter((p) => !lost(c).some((d) => d.name === p.name && d.idx === p.idx));
}

// --- Auslosung -----------------------------------------------------------------------------------------------------------
// Einmal je Saison, vor dem ersten Spieltag, mit eigenem Zufall: Jeder zieht gegen die Rate seines Alters. Höchstens einer.
export function draw(c) {
  const f = (c.farewell ??= { dead: [] });
  if (f.drawn === c.season) return null;
  f.drawn = c.season;
  f.due = null;
  fillElders(c);
  if (c.round > 0 || c.season < FAREWELL.from || c.season - (f.last ?? -99) < FAREWELL.gap) return null;
  const hits = people(c).filter((p) => createRng(hashSeed(c.seed ?? 0, c.season, strHash(p.key), 79)).next() < deathRate(p.age, p.female));
  if (!hits.length) return null;
  const rng = createRng(hashSeed(c.seed ?? 0, c.season, 83));
  f.due = { key: rng.pick(hits).key, round: rng.int(1, Math.max(1, c.fixtures.length - 1 - FAREWELL.calm)), club: humanClub(c).id };
  return f.due;
}

const JOY = ['hochzeit', 'hochzeitstag', 'priv_hochzeit', 'priv_nachwuchs', 'sommerfest', 'jubilaeum', 'aufstiegsfeier', 'abschiedsspiel', 'legende_abschied', 'sponsor_feier', 'weihnachtsfeier', 'trainingslager', 'tiger_geburtstag', 'ah_grillen', 'priv_trauer'];
export const recentJoy = (c) => (c.eventLog ?? []).some((e) => e.season === c.season && c.round - e.round <= FAREWELL.joy && JOY.includes(e.id));

// Zu Wochenbeginn, vor den Zufallsereignissen. Steht schon eine Entscheidung an oder wurde gerade gefeiert, wartet die Nachricht.
export function farewellWeek(c) {
  if (!farewellOn(c) || !c.week) return null;
  draw(c);
  soulChat(c);
  const f = c.farewell;
  if (f.mourn && (f.mourn.season !== c.season || c.round >= f.mourn.round)) {
    if (f.mourn.club === humanClub(c).id) adjustMood(c, FAREWELL.mood);
    f.mourn = null;
  }
  if (!f.due || c.round < f.due.round) return null;
  const p = f.due.club === humanClub(c).id && c.round < c.fixtures.length - FAREWELL.calm ? people(c).find((x) => x.key === f.due.key) : null;
  if (!p) return (f.due = null); // spielt wieder, ist weggezogen oder die Saison ist fast vorbei
  if (c.week.event || recentJoy(c)) return null;
  f.due = null;
  return farewell(c, p);
}

// Der Abschied selbst: aus allen Listen nehmen, Nachruf, Chronik, Entscheidung der Woche.
export function farewell(c, p) {
  const f = (c.farewell ??= { dead: [] });
  f.last = c.season;
  f.dead.push({ idx: p.idx, name: p.name, age: p.age, female: p.female, what: whatOf(p), season: c.season, club: humanClub(c).id, ...(p.apps != null ? { apps: p.apps, goals: p.goals ?? 0 } : {}) });
  forget(c, p);
  const ctx = { name: p.name, age: p.age, female: p.female, kind: p.kind, elder: p.elder ?? null, role: p.role ?? null, apps: p.apps ?? null, goals: p.goals ?? null };
  const def = FAREWELL_EVENTS.abschied;
  c.week.quiet = true; // diese Woche keine Sprüche im Chat und kein Schwarzes Brett
  c.week.event = { id: 'abschied', ctx, text: def.text(c, ctx), options: def.options.map((o) => (typeof o.label === 'function' ? o.label(c) : o.label)), choice: null, result: null, story: 'Vereinsgeschichte' };
  (c.eventLog ??= []).push({ id: 'abschied', season: c.season, round: c.round });
  c.week.chat.splice(1, 0, { from: null, text: obituary(ctx), time: 'Mo 08:05', press: true });
  adjustMood(c, -FAREWELL.mood);
  f.mourn = { season: c.season, round: c.round + FAREWELL.mournWeeks, club: humanClub(c).id };
  estate(c, ctx);
  chronicle(c, tr(`Der Verein trauert um ${p.name} (${whatOf(p)}, ${p.age} Jahre).`, `The club mourns ${p.name} (${whatOf(p)}, aged ${p.age}).`), 'tod', p.idx != null ? { [`p${p.idx}`]: p.name } : undefined);
  return c.week.event;
}

// Aus allen Listen des Vereinslebens nehmen. Das Amt bleibt frei, die Bilanz zieht zu den früheren Spielern um (renewal.js).
export function forget(c, { idx, name }) {
  const same = (x) => !!x && (idx != null ? (x.idx ?? x.from) === idx : x.name === name);
  if (c.elders) c.elders.list = c.elders.list.filter((e) => idx != null || e.name !== name);
  for (const list of [c.staff, c.coachTeam]) for (const role of Object.keys(list ?? {})) if (same(list[role])) list[role] = null;
  if (same(c.youth?.coach)) c.youth.coach = standIn(c);
  for (const t of Object.values(c.youth?.teams ?? {})) if (t.coach?.name === name) t.coach = null;
  if (idx == null && c.women?.coach?.name === name) c.women.coach = { ...newCoach(c, createRng(hashSeed(c.seed ?? 0, c.season, 89))), since: c.season };
  if (c.alumni) c.alumni = c.alumni.filter((a) => !same(a));
  vacate(c, idx);
  if (idx != null) {
    leaveOldBoys(c, idx);
    const old = c.formers?.[idx];
    if (old) {
      (c.formersPast ??= []).push({ name: old.name ?? name, goals: old.goals ?? 0, apps: old.apps ?? 0 });
      delete c.formers[idx];
    }
    for (const k of Object.keys(c.relations ?? {})) if (k.split('-').includes(String(idx))) delete c.relations[k];
    if (c.week?.rumors) c.week.rumors = c.week.rumors.filter((r) => r.idx !== idx);
    if (c.week?.chat) for (let i = c.week.chat.length - 1; i >= 0; i--) if (c.week.chat[i].from === idx) c.week.chat.splice(i, 1);
  }
}

// --- Texte ------------------------------------------------------------------------------------------------------------------
const roleText = (role) => (role === 'frauen' ? tr('Trainerin des Frauenteams', "coach of the women's team") : TEAM_ROLES[role]?.name ?? roleLabel(role));
function whatOf(p) {
  if (p.elder) return ELDERS[p.elder].what;
  if (p.role) return roleText(p.role);
  if (p.kind === 'legende') return tr('Vereinslegende', 'club legend');
  return p.kind === 'ah' ? tr('Alte Herren', 'old boys') : tr('früherer Spieler', 'former player');
}
const he = (x) => (x.female ? tr('Sie', 'She') : tr('Er', 'He'));
// Wer dieser Mensch für den Verein war. Zahlen nur, wenn der Spielstand sie kennt.
function lifeText(x) {
  const games = x.apps ? tr(`${x.apps} ${x.apps === 1 ? 'Spiel' : 'Spiele'}${x.goals ? ` und ${x.goals} ${x.goals === 1 ? 'Tor' : 'Tore'}` : ''}`, `${x.apps} ${x.apps === 1 ? 'game' : 'games'}${x.goals ? ` and ${x.goals} ${x.goals === 1 ? 'goal' : 'goals'}` : ''}`) : '';
  if (x.elder === 'gruender') return tr('Er hat den Verein mitgegründet und fast kein Heimspiel verpasst.', 'He helped to found the club and hardly ever missed a home game.');
  if (x.elder === 'urgestein') return tr('Er war seit der Jugend im Verein. Kaum jemand gehörte länger dazu.', 'He had been with the club since childhood. Hardly anyone belonged to it for longer.');
  if (x.elder === 'platzwart') return tr('Er hat jahrzehntelang unseren Platz gepflegt und jede Linie selbst gezogen.', 'He looked after our pitch for decades and marked every line himself.');
  if (x.elder === 'zaun') return tr('Sie stand bei jedem Heimspiel an derselben Stelle am Zaun, bei jedem Wetter.', 'She stood at the same spot by the fence at every home game, whatever the weather.');
  if (x.elder === 'kassierer') return tr('Sie hat jahrelang am Eingang kassiert und jeden mit Namen begrüßt.', 'She took the money at the gate for years and greeted everyone by name.');
  if (x.elder === 'jugend') return tr('Er hat vielen von uns das Fußballspielen beigebracht.', 'He taught many of us how to play football.');
  if (x.elder === 'gerettet') return tr('Er ist nach seinem Zusammenbruch zu uns zurückgekommen und hat kaum noch ein Heimspiel verpasst.', 'He came back to us after his collapse and hardly missed a home game after that.');
  if (x.elder === 'fahrer') return tr('Er hat die Mannschaft jahrelang zu den Auswärtsspielen gefahren.', 'He drove the team to away games for years.');
  const played = games ? tr(` Früher hat er selbst für uns gespielt: ${games}.`, ` He used to play for us himself: ${games}.`) : '';
  if (x.role) return tr(`${he(x)} hat als ${roleText(x.role)} Woche für Woche für uns gearbeitet.${played}`, `${he(x)} worked for us week after week as ${roleText(x.role)}.${played}`);
  if (x.kind === 'legende') return tr(`${games} für unseren Verein – sein Name steht auf der Tafel der Vereinslegenden.`, `${games} for our club – his name is on the board of club legends.`);
  if (x.kind === 'ah') return tr(`Er hat zuletzt bei unseren Alten Herren gespielt.${played}`, `He was playing for our old boys.${played}`);
  return games ? tr(`Er hat ${games} für unseren Verein gemacht und kam danach noch oft an den Platz.`, `He made ${games} for our club and often came back to the ground afterwards.`) : tr('Er hat früher für uns gespielt und kam noch oft an den Platz.', 'He used to play for us and often came back to the ground.');
}
export const obituary = (x) => tr(`Kreisblatt, Nachruf: ${x.name} ist im Alter von ${x.age} Jahren gestorben. ${lifeText(x)} Unser Mitgefühl gilt der Familie.`, `District Gazette, obituary: ${x.name} has died at the age of ${x.age}. ${lifeText(x)} Our thoughts are with the family.`);

const minute = (c, ctx) => (c.farewell.tribute = { name: ctx.name, club: humanClub(c).id });
const photo = (ctx) => tr(`Ein Foto von ${ctx.name} hängt jetzt im Vereinsheim.`, `A photo of ${ctx.name} now hangs in the clubhouse.`);
const lastName = (name) => name.split(' ').slice(1).join(' ') || name;
export const memorialCup = (c) => (c.memorialCup ? tr(`${lastName(c.memorialCup)}-Gedächtnisturnier`, `${lastName(c.memorialCup)} Memorial Tournament`) : null);

export const FAREWELL_EVENTS = {
  abschied: {
    weight: 0,
    heavy: true,
    needs: () => null, // wird nie gezogen, nur gesetzt (farewell)
    text: (c, x) =>
      tr(
        `${x.name} ist gestorben, ${x.age < 60 ? 'mit nur' : 'mit'} ${x.age} Jahren. ${lifeText(x)}${x.role ? ' Das Amt bleibt erst einmal frei.' : ''} Wie nimmt der Verein Abschied?`,
        `${x.name} has died, aged ${x.age < 60 ? 'only ' : ''}${x.age}. ${lifeText(x)}${x.role ? ' The post will stay vacant for now.' : ''} How does the club say goodbye?`,
      ),
    options: [
      {
        label: (c) => (c.memorialCup ? tr('Schweigeminute und ein Gedenkspiel der alten Weggefährten', "A minute's silence and a memorial match of old companions") : tr('Schweigeminute, und unser Sommerturnier trägt künftig den Namen', "A minute's silence, and our summer tournament will bear the name")),
        effect: (c, x) => {
          minute(c, x);
          if (c.memorialCup) return tr(`Alte Weggefährten spielen am Samstag noch einmal zusammen. Was in der Sammelbüchse liegt, bekommt die Familie. ${photo(x)}`, `Old companions play together once more on Saturday. Whatever is in the collection box goes to the family. ${photo(x)}`);
          c.memorialCup = x.name;
          return tr(`Wenn wir das Sommerturnier ausrichten, heißt es ab jetzt ${memorialCup(c)}. Die Familie kommt zur Siegerehrung. ${photo(x)}`, `Whenever we host the summer tournament, it is now called the ${memorialCup(c)}. The family will come to the prize-giving. ${photo(x)}`);
        },
      },
      {
        label: tr('Still Abschied nehmen, so wie es die Familie möchte', 'Say goodbye quietly, the way the family wishes'),
        effect: (c, x) => tr(`Eine kleine Gruppe aus dem Verein geht mit zur Beerdigung. Danach sitzen alle im Vereinsheim und erzählen von früher. ${photo(x)}`, `A small group from the club goes along to the funeral. Afterwards everyone sits in the clubhouse and talks about the old days. ${photo(x)}`),
      },
      {
        label: tr('Schweigeminute und Trauerflor beim nächsten Heimspiel', "A minute's silence and black armbands at the next home game"),
        effect: (c, x) => (minute(c, x), tr(`Vor dem nächsten Heimspiel stehen beide Mannschaften eine Minute still, und unsere Spieler tragen Trauerflor. ${photo(x)}`, `Before the next home game both teams will stand in silence for a minute, and our players will wear black armbands. ${photo(x)}`)),
      },
    ],
  },
};

// Beim nächsten Heimspiel: Schweigeminute und Trauerflor (main.js, render/). Danach ist es erledigt.
export const tributeFor = (c) => (c.farewell?.tribute?.club === humanClub(c).id ? { name: c.farewell.tribute.name } : null);
// Nach dem Spieltag, noch vor der Entscheidung unbeantworteter Ereignisse: War es ein Heimspiel, ist die Schweigeminute gehalten.
export function tributeDone(c) {
  if (c.farewell?.tribute && humanFixture(c)?.home === humanClub(c).id) c.farewell.tribute = null;
}
