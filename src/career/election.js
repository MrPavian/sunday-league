// Echte Wahlen (PM-06, ROADMAP 90 b und 89 c): Alle drei Saisons stellt sich der Präsident in der Mitgliederversammlung zur Wahl. Ohne Grund
// tritt niemand an, dann reicht ein Handzeichen. Wer gegen dich antritt, ist jemand aus dem Verein und hat einen Anlass aus den letzten
// drei Jahren: ein Rücktritt im Streit, ein gebrochenes Versprechen, ein Publikumsliebling, der ziehen musste, ein gekündigter Sponsor,
// zu viele entlassene Trainer oder schlicht kein Rückhalt mehr. Er meldet sich ab der Winterpause. Danach bleiben zwei Abende Wahlkampf.
// Abgestimmt wird nach Lagern, und wie sie stehen, sieht man vorher. Von der Ansage bis zur Wahl gibt es keinen Misstrauensantrag
// (pressure.js). In der Freizeitliga gibt es nur das Handzeichen. Verloren heißt abgewählt: Dann zählt der Ruf (standing.js).
// Schalter: DESK.election, braucht DESK.cabinet und DESK.standing. Alle Zahlen sind Spielwerte.
//
// Zustand: c.election = { next: Saison der nächsten Wahl, rival: { name, age, origin, wants, manner, role, why, camp, says, more: [Lager] },
//   used: [Aktionen], plus: { Lager: Stimmen }, soft, log: [Texte], quiet: jemand hat zurückgezogen, pledge: { camp, season, base }, broken: [{ season, camp, text }],
//   lost: [{ season, name, apps }], after: { rival, until }, friend, sulk, result: { season, pct, won, name, camps: [[Lager, Prozent]] } }
import { createRng } from '../core/rng.js';
import { tr } from '../core/i18n.js';
import { personIdentity } from '../data/origins.js';
import { assembly, ASSEMBLY, OATHS, officeOf } from './assembly.js';
import { cabinet, cabinetOn, nature } from './cabinet.js';
import { humanClub, playerOf, seasonOver } from './career.js';
import { clubLife, feeDelta } from './clublife.js';
import { deskOn, deskRng, eveningsLeft, spendEvening } from './desk.js';
import { backing, supporters } from './deskmatters.js';
import { lastAlumnus, totalApps } from './legacy.js';
import { hasGround, platz } from './platz.js';
import { board, firedState, TRUST, voteOut, weight } from './pressure.js';
import { chronicle } from './sagas.js';
import { bossOf, BAN_SEASONS, sponsorDef } from './sponsors.js';
import { standing, standingOn, word } from './standing.js';

export const ELECTION = {
  every: 3, // Saisons je Amtszeit
  from: 0.5, // ab diesem Anteil der Spieltage im Jahr davor kann sich jemand melden
  evenings: 2, // so viele Abende Wahlkampf
  trust: 0.3, // so stark zählt der Rückhalt in jedem Lager (bei den Fans mehr, siehe LEAN)
  name: 0.2, // und so stark der Ruf
  main: 30, // so viele Stimmen kostet der Gegner im Lager, um das es ihm geht …
  rest: 14, // … und in den übrigen
  more: 10, // jeder weitere Anlass in seinem Lager
  pledge: 14, ally: 10, // Wahlversprechen, Fürsprache aus dem Präsidium
  talked: 0.5, // nach der Aussprache wiegt der Anlass noch so viel
  out: { diplomatisch: 0.4, still: 0.25, direkt: 0.2, beleidigt: 0.05 }, // so oft zieht jemand danach zurück
  noise: 4, // Prozentpunkte Zufall je Lager
  missed: 10, // wer seine Versammlung schwänzt, verliert in jedem Lager so viel
  hands: 4, won: 6, // Rückhalt nach Handzeichen und nach gewonnener Wahl
  kept: 6, // ein gehaltenes Wahlversprechen zählt bei der nächsten Wahl nach
  sacked: 2, // so viele entlassene Trainer in einer Amtszeit sind ein Anlass
  favourite: 60, // ab so vielen Spielen ist jemand ein Publikumsliebling (und unter den ersten zwei im Kader)
  runs: 2, // so oft tritt dieselbe Person an
  ally_from: 60, // ab dieser Treue wirbt jemand aus dem Präsidium für dich
};
// Anteil an den Stimmen: unterste und oberste Liga, dazwischen gleichmäßig.
export const CAMPS = {
  eltern: { name: tr('Eltern', 'Parents'), share: [25, 10] },
  altherren: { name: tr('Alte Herren', 'Old boys'), share: [25, 15] },
  mannschaft: { name: tr('Mannschaft', 'The team'), share: [25, 10] },
  fans: { name: tr('Fans', 'Fans'), share: [15, 40] },
  geld: { name: tr('Geldgeber', 'Backers'), share: [10, 25] },
};
const CAMP_OF = { jugend: 'eltern', geld: 'geld', erfolg: 'fans', gemeinschaft: 'mannschaft', tradition: 'altherren' }; // Wunsch im Präsidium → Lager
const OATH_CAMP = { ziel: 'fans', kasse: 'geld', ausbau: 'fans', jugend: 'eltern' }; // gebrochenes Versprechen → Lager, sonst die Alten Herren
const LEVELS = 12;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Wahlversprechen: base = Merker bei der Wahl, kept = gehalten? (nach dem letzten Spieltag)
export const PLEDGES = {
  eltern: { label: tr('Dieses Jahr geht die Jugend vor', 'This year, youth comes first'), kept: (c) => (c.desk?.growth?.youth ?? 0) >= 0.1 },
  altherren: { label: tr('Ruhe mit den Nachbarn, Ordnung auf dem Platz', 'Peace with the neighbours, a tidy pitch'), kept: (c) => clubLife(c).neighbors >= 2 && (!hasGround(c) || platz(c).cond >= 0.7) },
  mannschaft: { label: tr('Der Trainer bleibt die ganze Saison', 'The manager stays all season'), kept: (c) => !standing(c).sacked.includes(c.season) },
  fans: { label: tr('Kein Publikumsliebling muss gehen', 'No crowd favourite has to leave'), kept: (c) => !(c.election.lost ?? []).some((x) => x.season === c.season) },
  geld: { label: tr('Am Saisonende ist mehr in der Kasse als heute', 'There will be more in the kitty at the end of the season than today'), base: (c) => c.cash, kept: (c, b) => c.cash > b },
};

export const electionOn = (c) => deskOn(c, 'election') && cabinetOn(c) && standingOn(c);
const since = (c) => Math.max(c.coach?.presidentSince ?? 1, c.coach?.clubSince ?? 1);
export function election(c) {
  const e = (c.election ??= { next: Math.max(since(c) + ELECTION.every, c.season + 1) }); // laufende Karrieren: frühestens zur nächsten Saison
  if (e.next < c.season) e.next = c.season + 1;
  if (e.next <= since(c)) c.election = { next: since(c) + ELECTION.every }; // Übergabe im Wahljahr: Die neue Person hat eine volle Amtszeit
  return c.election;
}
export const electionDue = (c) => electionOn(c) && election(c).next === c.season && assembly(c).held !== c.season && c.round <= ASSEMBLY.until + 1;
// Von der Winterpause im Jahr davor bis zur Wahl.
export const campaigning = (c) => electionOn(c) && !firedState(c) && (electionDue(c) || (election(c).next === c.season + 1 && c.round >= (c.fixtures?.length ?? 0) * ELECTION.from));
export const rivalOf = (c) => (campaigning(c) ? election(c).rival ?? null : null);

// --- Anlässe ----------------------------------------------------------------------------------------------------------
const rngOf = (c, salt) => createRng(((c.seed ?? 0) * 31 + election(c).next * 7919 + salt) >>> 0); // dieselben Leute bis zur Wahl
function person(c, salt) {
  const rng = rngOf(c, salt);
  const age = Math.round(rng.range(38, 64));
  return { ...personIdentity(rng, age), age };
}
// Jemand, der hier gespielt hat, sonst ein Mitglied.
function oldBoy(c, salt, role) {
  const a = lastAlumnus(c, (x) => x.age + c.season - x.season <= 65 && (x.apps ?? 0) >= 20);
  return a ? { name: a.name, age: a.age + c.season - a.season, role: tr(`${a.apps} Spiele für den Verein`, `${a.apps} games for the club`) } : { ...person(c, salt), role };
}
// Alle Anlässe aus der laufenden Amtszeit, der schwerste zuerst. Jeder: { why, camp, who, says, text }.
export function grievances(c) {
  const e = election(c);
  const first = Math.max(e.next - ELECTION.every, since(c));
  const out = [];
  if (e.sulk && e.sulk.runs < ELECTION.runs) out.push({ why: 'revanche', camp: e.sulk.camp, who: () => ({ ...e.sulk, age: e.sulk.age + c.season - e.sulk.season }), says: tr('„Letztes Mal war ich zu höflich.“', '"Last time I was too polite."'), text: tr('die Niederlage vom letzten Mal', 'the defeat last time') });
  const gone = (c.assembly?.gone ?? []).filter((g) => g.season >= first && (g.why === 'ruecktritt' || g.manner === 'beleidigt')).at(-1);
  if (gone) {
    out.push({
      why: 'amt', camp: CAMP_OF[gone.wants], who: () => ({ name: gone.name, age: (gone.age ?? 55) + c.season - gone.season, origin: gone.origin, wants: gone.wants, manner: gone.manner, role: tr('war im Präsidium', 'used to be on the committee') }),
      says: gone.why === 'ruecktritt' ? tr('„Ich habe euch damals den Schlüssel dagelassen. Jetzt hätte ich ihn gern zurück.“', '"I left you the key back then. Now I would like it back."') : tr('„Man hat mich nicht wiedergewählt. Das können wir auch andersherum.“', '"I was not re-elected. Two can play at that game."'),
      text: gone.why === 'ruecktritt' ? tr(`der Rücktritt von ${gone.name}`, `the resignation of ${gone.name}`) : tr(`die Abwahl von ${gone.name}`, `voting out ${gone.name}`),
    });
  }
  const broken = (e.broken ?? []).filter((b) => b.season >= first).at(-1);
  if (broken) {
    out.push({
      why: 'wort', camp: broken.camp,
      who: () => (broken.camp === 'eltern' ? { ...person(c, 11), role: tr('spricht für die Eltern', 'speaks for the parents') } : oldBoy(c, 11, tr('seit dreißig Jahren Mitglied', 'a member for thirty years'))),
      says: tr(`„${broken.text}“, hieß es. Ich habe mitgeschrieben.`, `"${broken.text}", we were told. I took notes.`), text: tr(`das gebrochene Versprechen „${broken.text}“`, `the broken promise "${broken.text}"`),
    });
  }
  const p = e.petition; // die Unterschriftenliste (deskchains.js)
  if (p?.season >= first) out.push({ why: 'liste', camp: p.camp, who: () => ({ name: p.name, age: p.age + c.season - p.season, origin: p.origin, role: tr('sammelt Unterschriften', 'collects signatures') }), says: tr('„Zweihundert Namen. Ich lese sie gern vor.“', '"Two hundred names. I am happy to read them out."'), text: tr(`die Unterschriftenliste von ${p.name}`, `${p.name}'s petition`) });
  const lost = (e.lost ?? []).filter((x) => x.season >= first).at(-1);
  if (lost) out.push({ why: 'liebling', camp: 'fans', who: () => ({ ...person(c, 13), role: tr('spricht für den Fanclub', 'speaks for the fan club') }), says: tr(`„${lost.name} hat hier ${lost.apps} Spiele gemacht. Der Abschied war ein Aushang.“`, `"${lost.name} played ${lost.apps} games here. The farewell was a note on the board."`), text: tr(`der Abgang von ${lost.name}`, `the departure of ${lost.name}`) });
  const ban = (c.sponsorBans ?? []).filter((b) => b.until - BAN_SEASONS >= first && sponsorDef(b.id)).at(-1);
  if (ban) out.push({ why: 'sponsor', camp: 'geld', who: () => ({ ...person(c, 17), name: bossOf(ban), role: sponsorDef(ban.id).name }), says: tr('„Mir kündigt man nicht per Brief. Gegen mich tritt man an.“', '"You do not cancel me by letter. You run against me."'), text: tr(`die Kündigung von ${sponsorDef(ban.id).name}`, `dropping ${sponsorDef(ban.id).name}`) });
  const sacked = standing(c).sacked.filter((s) => s >= first).length;
  if (sacked >= ELECTION.sacked) out.push({ why: 'trainer', camp: 'mannschaft', who: () => oldBoy(c, 19, tr('früher Kapitän', 'former captain')), says: tr(`„${sacked} Trainer in drei Jahren. Die Schilder an der Kabinentür halten länger.“`, `"${sacked} managers in three years. The signs on the dressing-room door last longer."`), text: tr(`${sacked} entlassene Trainer`, `${sacked} sacked managers`) });
  if (weight(c) && board(c).trust < TRUST.warn) out.push({ why: 'rueckhalt', camp: null, who: () => oldBoy(c, 23, tr('seit dreißig Jahren Mitglied', 'a member for thirty years')), says: tr('„Irgendjemand muss es ja machen.“', '"Somebody has to do it."'), text: tr('der fehlende Rückhalt', 'the lack of backing') });
  return out;
}

// --- Lager ------------------------------------------------------------------------------------------------------------
const share = (c, id) => { const [a, b] = CAMPS[id].share; return a + ((b - a) * (clamp(c.level ?? 1, 1, LEVELS) - 1)) / (LEVELS - 1); };
// Was ein Lager an dir hat, zusätzlich zu Rückhalt und Ruf.
const LEAN = {
  eltern: (c) => (c.desk?.growth?.youth ?? 0) * 80 + (officeOf(c, 'jugend') ? 3 : -3) - feeDelta(c) * 4,
  altherren: (c) => clubLife(c).neighbors * 2.5 + (hasGround(c) ? (platz(c).cond - 0.6) * 15 : 0),
  mannschaft: (c) => (c.mood ?? 0) * 10 + (c.hired ? (c.hired.happy - 50) * 0.12 : -4),
  fans: (c) => Math.min(6, clubLife(c).supporters * 0.5) + (weight(c) ? (board(c).trust - 50) * 0.3 : 0),
  geld: (c) => ((c.sponsors ?? []).length ? (c.sponsors.reduce((s, x) => s + (x.rel ?? 50), 0) / c.sponsors.length - 50) * 0.2 : -3) + (c.cash < 0 ? -12 : 3),
};
// Wie die Lager heute stehen: [{ id, share, v }], v = Prozent für dich. Ohne Zufall, darum vorher sichtbar.
export function camps(c) {
  const e = election(c);
  const r = e.rival;
  const common = 50 + (weight(c) ? (board(c).trust - 50) * ELECTION.trust : 10) + (standing(c).v - 50) * ELECTION.name;
  return Object.keys(CAMPS).map((id) => {
    const hurt = r ? (r.camp === id ? ELECTION.main : ELECTION.rest) * (e.soft ? ELECTION.talked : 1) + (r.more ?? []).filter((x) => x === id).length * ELECTION.more : 0;
    return { id, share: share(c, id), v: clamp(common + LEAN[id](c) + (e.plus?.[id] ?? 0) + (e.credit?.[id] ?? 0) - hurt, 5, 95) };
  });
}
const total = (list) => list.reduce((s, x) => s + (x.share * x.v) / 100, 0);
export const forecast = (c) => total(camps(c));

// --- Wahlkampf --------------------------------------------------------------------------------------------------------
const allyOf = (c) => cabinet(c).filter((m) => m.o.loyal >= ELECTION.ally_from && m.o.name !== election(c).rival?.name).sort((a, b) => b.o.loyal - a.o.loyal)[0] ?? null;
export const campaignLeft = (c) => (rivalOf(c) ? ELECTION.evenings - (election(c).used?.length ?? 0) : 0);
// Was an einem Abend geht. Jede Sache einmal, ein Wahlversprechen gibt es nur an ein Lager.
export function campaign(c) {
  const r = rivalOf(c);
  if (!r || campaignLeft(c) <= 0) return [];
  const e = election(c);
  const used = (id) => (e.used ?? []).some((u) => u.split(':')[0] === id);
  const off = !eveningsLeft(c);
  const ally = allyOf(c);
  return [
    !used('talk') && { id: 'talk', label: tr(`Aussprache mit ${r.name}`, `Clear the air with ${r.name}`), note: tr('Der Anlass wiegt danach halb so schwer. Manchmal zieht jemand zurück.', 'The grievance then counts half as much. Sometimes people step back.'), off },
    !used('ally') && ally && { id: 'ally', label: tr(`${ally.o.name} wirbt für dich`, `${ally.o.name} campaigns for you`), note: `${CAMPS[CAMP_OF[ally.o.wants]].name}: +${ELECTION.ally}`, off },
    ...(used('pledge') ? [] : Object.keys(PLEDGES).map((id) => ({ id: `pledge:${id}`, label: tr(`Versprechen: ${PLEDGES[id].label}`, `Promise: ${PLEDGES[id].label}`), note: `${CAMPS[id].name}: +${ELECTION.pledge}`, off }))),
  ].filter(Boolean);
}
export function campaignStep(c, id) {
  const o = campaign(c).find((x) => x.id === id);
  if (!o || o.off) return null;
  const e = election(c);
  const r = e.rival;
  spendEvening(c);
  (e.used ??= []).push(id);
  const [what, camp] = id.split(':');
  const gain = (k, n) => ((e.plus ??= {})[k] = (e.plus[k] ?? 0) + n);
  let text;
  if (what === 'talk') {
    if (deskRng(c, 419).chance(ELECTION.out[r.manner])) {
      Object.assign(e, { rival: null, quiet: true });
      text = tr(`Zwei Stunden, drei Kaffee. Danach zieht ${r.name} die Kandidatur zurück: „Mach du mal. Aber mach es besser.“`, `Two hours, three coffees. Then ${r.name} withdraws: "You do it. But do it better."`);
    } else {
      e.soft = true;
      text = tr(`${r.name} hört zu und tritt trotzdem an. Der Ton ist jetzt ein anderer.`, `${r.name} listens and still runs. The tone has changed.`);
    }
  } else if (what === 'ally') {
    const { o: m } = allyOf(c);
    gain(CAMP_OF[m.wants], ELECTION.ally);
    text = tr(`${m.name} spricht für dich und bleibt länger als geplant.`, `${m.name} speaks up for you and stays longer than planned.`);
  } else {
    gain(camp, ELECTION.pledge);
    e.pledge = { camp, season: e.next };
    text = tr(`Versprochen: „${PLEDGES[camp].label}.“ Jemand schreibt mit.`, `Promised: "${PLEDGES[camp].label}." Somebody is taking notes.`);
  }
  (e.log ??= []).push(text);
  return text;
}

// --- Wahltag ----------------------------------------------------------------------------------------------------------
// In der Mitgliederversammlung (assembly.js). Liefert die Zeilen fürs Protokoll; lost = abgewählt.
export function holdElection(c, { missed = false } = {}) {
  const e = election(c);
  const r = e.rival;
  const { pledge } = e;
  // Was vor der Wahl war, ist mit ihr abgestimmt: Nur das neue Wahlversprechen bleibt stehen.
  const close = (more) => { c.election = { next: c.season + ELECTION.every, ...(pledge && { pledge: { ...pledge, season: c.season, base: PLEDGES[pledge.camp].base?.(c) ?? null } }), ...more }; };
  if (!r) {
    close({ result: { season: c.season, won: true } });
    backing(c, missed ? 0 : ELECTION.hands);
    chronicle(c, tr('Wiederwahl des Präsidenten per Handzeichen.', 'The president is re-elected by a show of hands.'), 'wahl');
    return { lines: [tr('Wiederwahl per Handzeichen. Niemand zählt nach, alle wollen ans Buffet.', 'Re-elected by a show of hands. Nobody counts, everybody wants the buffet.')] };
  }
  const rng = deskRng({ seed: c.seed, season: c.season, round: 0 }, 421);
  const list = camps(c).map((x) => ({ ...x, v: clamp(x.v + rng.range(-ELECTION.noise, ELECTION.noise) - (missed ? ELECTION.missed : 0), 3, 97) }));
  const pct = Math.round(total(list));
  const won = pct >= 50;
  const result = { season: c.season, pct, won, name: r.name, camps: list.map((x) => [x.id, Math.round(x.v)]) };
  const line = won ? tr(`Wahl gegen ${r.name}: ${pct} % für dich. Du bleibst im Amt.`, `Election against ${r.name}: ${pct} % for you. You stay in office.`) : tr(`Wahl gegen ${r.name}: nur ${pct} % für dich. Das Amt ist weg.`, `Election against ${r.name}: only ${pct} % for you. The office is gone.`);
  if (!won) {
    close({ result });
    voteOut(c, tr(`Mitgliederversammlung: ${r.name} gewinnt die Wahl mit ${100 - pct} %. Du bist als Präsident abgewählt.`, `Annual meeting: ${r.name} wins the election with ${100 - pct} %. You have been voted out as president.`), tr(`${r.name} wird Präsident und löst den bisherigen nach der Wahl ab (${100 - pct} %).`, `${r.name} is elected president and replaces the previous one (${100 - pct} %).`));
    return { lines: [line], pct, lost: true };
  }
  close({ result, after: { rival: r, until: c.round + 4 } });
  if (weight(c)) board(c).trust = Math.max(TRUST.after, board(c).trust);
  backing(c, ELECTION.won);
  chronicle(c, tr(`Wahl gewonnen: ${pct} % für den Präsidenten, ${100 - pct} % für ${r.name}.`, `Election won: ${pct} % for the president, ${100 - pct} % for ${r.name}.`), 'wahl');
  return { lines: [line], pct };
}
// Danach: die Hand reichen (ein Abend) oder nicht. Wer ins Präsidium kommt, steht bei der nächsten freien Stelle zur Wahl (assembly.js candidates).
export const aftermath = (c) => (electionOn(c) ? election(c).after ?? null : null);
export function settleRival(c, hand) {
  const a = aftermath(c);
  if (!a || (hand && !eveningsLeft(c))) return null;
  const e = election(c);
  const r = a.rival;
  const last = { wants: r.wants, manner: r.manner, name: r.name, age: r.age, origin: r.origin, camp: r.camp, role: r.role, season: c.season, runs: (r.runs ?? 0) + 1 };
  const again = last.runs < ELECTION.runs ? ['In drei Jahren wird wieder gewählt.', 'The next election is in three years.'] : ['Noch einmal antreten will da niemand.', 'There is no appetite for another run.'];
  delete e.after;
  let text;
  if (hand) spendEvening(c);
  if (hand && r.manner !== 'beleidigt') {
    e.friend = last;
    supporters(c, 1);
    text = tr(`${r.name} nimmt die Hand und will beim nächsten freien Amt im Präsidium antreten.`, `${r.name} takes your hand and will stand for the next vacant committee post.`);
  } else if (hand || r.manner === 'direkt' || r.manner === 'beleidigt') {
    e.sulk = last;
    text = hand ? tr(`${r.name} schaut auf deine Hand und dann auf die Uhr. ${again[0]}`, `${r.name} looks at your hand, then at the clock. ${again[1]}`) : tr(`${r.name} sitzt jetzt immer hinten links und zählt mit. ${again[0]}`, `${r.name} now always sits at the back left, keeping count. ${again[1]}`);
  } else {
    supporters(c, -1);
    text = tr(`${r.name} tritt aus dem Förderverein aus und spielt jetzt Boule.`, `${r.name} leaves the supporters' club and has taken up boules.`);
  }
  e.end = { season: c.season, text };
  return text;
}
// Für assembly.js candidates: Wer nach der Wahl die Hand genommen hat, steht für das Amt bereit, das zu ihm passt.
export const newcomer = (c, office) => {
  const f = electionOn(c) ? election(c).friend : null;
  return f && ({ geld: 'kasse', jugend: 'jugend' }[f.wants] ?? 'vize') === office ? f : null;
};

// Aus den Ketten über Jahre (deskchains.js): ein gebrochenes Wort, eine Unterschriftenliste, jemand für das nächste freie Amt.
export const breakWord = (c, camp, text) => electionOn(c) && (election(c).broken ??= []).push({ season: c.season, camp, text });
export const petition = (c, { name, age, origin, camp }) => electionOn(c) && (election(c).petition = { name, age, origin, camp, season: c.season });
export const standFor = (c, { name, age, origin }, wants) => electionOn(c) && (election(c).friend = { ...nature(c, name), name, age, origin, wants, season: c.season });

// Ein Publikumsliebling geht (career.js releasePlayer, vor dem Austragen).
export function departed(c, idx) {
  if (!electionOn(c)) return;
  const apps = totalApps(c, idx);
  if (apps < ELECTION.favourite || humanClub(c).squad.filter((i) => totalApps(c, i) > apps).length > 1) return;
  const e = election(c);
  (e.lost ??= []).push({ season: seasonOver(c) ? c.season + 1 : c.season, name: playerOf(c, idx).name, apps });
}

// --- Hooks (hooks.js) -------------------------------------------------------------------------------------------------
const say = (c, text) => c.week?.chat?.push({ from: null, text, time: 'Mo 10:20' });
export function startWeek(c) {
  if (!electionOn(c) || firedState(c)) return;
  const e = election(c);
  if (e.after && c.round > e.after.until) settleRival(c, false);
  // Wahl ohne Präsident: Wer die Versammlung nicht einberuft, wird trotzdem gewählt oder eben nicht.
  if (e.next === c.season && c.round > ASSEMBLY.until) {
    for (const line of holdElection(c, { missed: true }).lines) say(c, line);
    return;
  }
  if (!campaigning(c) || e.rival || !weight(c)) return;
  const [main, ...rest] = grievances(c).filter((g) => !e.quiet || g.why === 'rueckhalt'); // nach einem Rückzug: ohne Rückhalt findet sich jemand anderes
  if (!main) return;
  const who = main.who();
  e.rival = { ...nature(c, who.name), ...who, why: main.why, camp: main.camp, says: main.says, text: main.text, more: rest.map((x) => x.camp).filter(Boolean), also: rest.map((x) => x.text) };
  delete e.sulk;
  const when = e.next === c.season ? tr('bei der Mitgliederversammlung', 'at the annual meeting') : tr('im Sommer', 'in the summer');
  say(c, tr(`${who.name} (${who.role}) will ${when} gegen dich antreten: ${main.says}`, `${who.name} (${who.role}) wants to run against you ${when}: ${main.says}`));
  (c.pendingNews ??= []).push(tr(`Kreisblatt: Bei ${humanClub(c).name} wird es eine echte Wahl. ${who.name} fordert den Präsidenten heraus.`, `District Gazette: ${humanClub(c).name} will have a real election. ${who.name} challenges the president.`));
}
// Nach dem letzten Spieltag: Ist das Wahlversprechen gehalten? (vor dem Saisonwechsel, der setzt den Schreibtisch zurück)
export function finishRound(c) {
  const p = electionOn(c) && seasonOver(c) ? election(c).pledge : null;
  if (p?.season !== c.season) return;
  const e = election(c);
  const ok = !!PLEDGES[p.camp].kept(c, p.base);
  delete e.pledge;
  word(c, ok);
  if (ok) (e.credit ??= {})[p.camp] = ELECTION.kept;
  else (e.broken ??= []).push({ season: c.season + 1, camp: p.camp, text: PLEDGES[p.camp].label });
  say(c, ok ? tr(`Dein Wahlversprechen „${PLEDGES[p.camp].label}“ ist gehalten. ${CAMPS[p.camp].name}: zufrieden.`, `Your election promise "${PLEDGES[p.camp].label}" has been kept. ${CAMPS[p.camp].name}: pleased.`) : tr(`Dein Wahlversprechen „${PLEDGES[p.camp].label}“ ist gebrochen. Das merkt man sich bis zur nächsten Wahl.`, `Your election promise "${PLEDGES[p.camp].label}" has been broken. People will remember until the next election.`));
}
// Nach der Versammlung (assembly.js nextSeason): Ein gebrochenes Versprechen vom Vorjahr ist ein Anlass.
export function nextSeason(c) {
  if (!electionOn(c)) return;
  const e = election(c);
  const o = c.assembly?.oath;
  if (o?.season === c.season - 1 && o.kept === false) (e.broken ??= []).push({ season: c.season, camp: OATH_CAMP[o.id] ?? 'altherren', text: o.id === 'ziel' ? tr('Wir schaffen das Saisonziel', 'We will reach the season target') : OATHS[o.id].label(c) });
  const keep = (list) => list?.filter((x) => c.season - x.season < ELECTION.every);
  Object.assign(e, { broken: keep(e.broken) ?? [], lost: keep(e.lost) ?? [] });
}
