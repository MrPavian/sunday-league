// Nachfolge im Präsidium (ROADMAP 90 b, PM-01 in docs/PRESIDENT_MODE): Wer als Präsident aufhört, übergibt das Amt, und der Modus geht weiter.
// Vorher wurde jeder Nachfolger Trainer, und der eingestellte Trainer musste gehen. Jetzt kommt zuerst die Frage, wie es weitergeht: Jemand
// übernimmt das Präsidium (hier) oder die Mannschaft (wie bisher, legacy.js). Im Präsidium laufen Trainer, Bauten, Zukunftsplan, Zusagen
// und Geschichten weiter, nur das Gesicht ist neu. Schalter SUCCESSION.office (an, Nutzer-OK 2027-01-02), aus = wie vorher.
import { tr } from '../core/i18n.js';
import { playerOf } from './career.js';
import { clubLife } from './clublife.js';
import { OATHS } from './assembly.js';
import { openTales } from './desk.js';
import { openChains } from './due.js';
import { adjustMood } from './events.js';
import { FACILITIES, facilities } from './facilities.js';
import { planOf, planYear, VISIONS } from './futureplan.js';
import { pastOf } from './known.js';
import { grownKids, lastAlumnus, totalApps, veterans } from './legacy.js';
import { isPresident, kidName, kidWord } from './personal.js';
import { board, TRUST, weight } from './pressure.js';
import { adjustRel } from './sponsors.js';

// Alle Zahlen sind Spielwerte. keep: So viel bleibt vom Rückhalt bei den Mitgliedern und von der Laune des Trainers, der Rest geht zur Mitte.
// oldest: Wer älter ist, tritt das Amt nicht mehr an. start: was jemand mitbringt – trust Rückhalt, rel Verhältnis zu den Sponsoren,
// fans Förderverein, mood Stimmung der Mannschaft.
export const SUCCESSION = {
  office: true,
  keep: 0.5,
  most: 4,
  oldest: 65,
  start: {
    kind: { trust: 8, rel: -4, mood: 0.02 },
    vize: { trust: 2, rel: 6, mood: 0 },
    jugend: { trust: 2, rel: -4, fans: 3, mood: 0.02 },
    ehemaliger: { trust: 4, rel: -4, fans: 2, mood: 0.04 },
    kapitaen: { trust: 4, rel: -6, mood: 0.06 },
    neu: { trust: -4, rel: 0, mood: -0.02 },
  },
};
export const officeChoice = (c) => SUCCESSION.office && isPresident(c);

// Wer das Amt übernehmen kann: höchstens vier, damit es eine Entscheidung bleibt, dazu immer „jemand Neues“.
export function officeCandidates(c) {
  const k = c.coach;
  const out = [];
  for (const { child, age } of grownKids(c).sort((a, b) => b.age - a.age).filter((x) => x.age <= SUCCESSION.oldest).slice(0, 2))
    out.push({ type: 'kind', child: child.name, name: kidName(c, child), age, desc: tr(`${kidWord(child)}. Die Mitglieder kennen den Namen, die Sponsoren warten erst einmal ab.`, `${child.sex === 'w' ? 'Daughter' : 'Son'}. The members know the name, the sponsors will wait and see.`) });
  // Ämter aus der Mitgliederversammlung (assembly.js): bekannt ist nur der Name, das Alter folgt fest daraus.
  const held = (id) => (c.assembly?.offices?.[id]?.until >= c.season ? c.assembly.offices[id] : null);
  const known = (who) => who.idx != null && { idx: who.idx };
  const past = (who) => (pastOf(who) ? ` ${pastOf(who)[0].toUpperCase()}${pastOf(who).slice(1)}.` : '');
  const ageOf = (who) => who.idx != null ? Math.min(SUCCESSION.oldest, who.age + c.season - who.since) : Math.min(SUCCESSION.oldest, 38 + ([...who.name].reduce((s, ch) => s + ch.charCodeAt(0), 0) % 18) + c.season - who.since);
  const vize = held('vize');
  if (vize) out.push({ type: 'vize', ...known(vize), name: vize.name, age: ageOf(vize), desc: tr('Zweiter Vorsitz. Kennt jeden Vertrag und jeden Sponsor mit Vornamen. Das Amt im Vorstand wird frei.', 'Vice president. Knows every contract, and every sponsor by first name. The seat on the board becomes vacant.') + past(vize) });
  const jugend = held('jugend');
  if (jugend) out.push({ type: 'jugend', ...known(jugend), name: jugend.name, age: ageOf(jugend), desc: tr('Jugendleitung. Die Eltern treten gleich dem Förderverein bei, mit Sponsoren wurde noch nie verhandelt. Das Amt wird frei.', 'Head of youth. The parents join the supporters\' club at once, but there is no experience with sponsors. The seat becomes vacant.') + past(jugend) });
  const alum = lastAlumnus(c, (a) => a.age + c.season - a.season <= SUCCESSION.oldest && ![vize, jugend].some((o) => o && o.idx === a.idx));
  if (alum) out.push({ type: 'ehemaliger', idx: alum.idx, name: alum.name, age: alum.age + c.season - alum.season, desc: tr(`Früher auf dem Platz${alum.apps ? ` (${alum.apps} Spiele, ${alum.goals} Tore)` : ''}. Die Fans freuen sich, von Zahlen war nie die Rede.`, `Used to play here${alum.apps ? ` (${alum.apps} games, ${alum.goals} goals)` : ''}. The fans are delighted, nobody ever mentioned figures.`) });
  const vet = veterans(c, 1)[0];
  if (vet != null) out.push({ type: 'kapitaen', idx: vet, name: playerOf(c, vet).name, age: playerOf(c, vet).age, desc: tr(`${totalApps(c, vet) ? `${totalApps(c, vet)} Spiele für den Verein` : 'Gehört seit Jahren zum Kader'}. Hört dafür als Spieler auf, die Kabine steht dahinter.`, `${totalApps(c, vet) ? `${totalApps(c, vet)} games for the club` : 'Part of the squad for years'}. Gives up playing for it, with the dressing room behind the decision.`) });
  return [...out.filter((x) => x.idx == null || x.idx !== k?.idx).slice(0, SUCCESSION.most), { type: 'neu', name: tr('Neue Person anlegen', 'Create a new person'), desc: tr('Jemand von außen: niemandem etwas schuldig, aber die Mitglieder sind erst einmal misstrauisch.', 'Someone from outside: owes nobody anything, but the members are wary at first.') }];
}

// Was der Vorgänger angefangen hat und jetzt weiterläuft.
export function inheritance(c) {
  const out = [];
  const p = planOf(c);
  if (p) out.push(tr(`Zukunftsplan „${VISIONS[p.id].name}“, Jahr ${planYear(c)} von ${p.years}`, `plan "${VISIONS[p.id].name}", year ${planYear(c)} of ${p.years}`));
  const f = facilities(c);
  for (const b of [f.building, ...(f.queue ?? [])]) if (b) out.push(tr(`Bau „${FACILITIES[b.id].name}“`, `building work "${FACILITIES[b.id].name}"`));
  const o = c.assembly?.oath;
  if (o?.season === c.season && OATHS[o.id]) out.push(tr(`Versprechen an die Mitglieder „${OATHS[o.id].label(c)}“`, `promise to the members "${OATHS[o.id].label(c)}"`));
  if (c.hired?.wish) out.push(tr(`eine Zusage an ${c.hired.name}`, `a promise to ${c.hired.name}`));
  for (const t of [...openTales(c), ...openChains(c)]) out.push(tr(`die Sache „${t}“`, `the matter "${t}"`));
  return out;
}

// Amtsantritt: Der Rückhalt und die Laune des Trainers gehen halb zur Mitte zurück, dazu kommt, was die Person mitbringt.
export function takeOffice(c, type) {
  const s = SUCCESSION.start[type];
  const half = (v) => 50 + (v - 50) * SUCCESSION.keep;
  if (weight(c)) {
    const b = board(c);
    Object.assign(b, { trust: Math.max(TRUST.warn, Math.min(100, half(b.trust) + s.trust)), warned: false, ultimatum: null });
  }
  if (c.hired) c.hired.happy = half(c.hired.happy);
  for (const sp of c.sponsors ?? []) adjustRel(sp, s.rel);
  if (s.fans) clubLife(c).supporters += s.fans;
  delete c.standing; // der Ruf gehört zur Person (standing.js)
  if (c.assembly?.offices?.[type]) delete c.assembly.offices[type]; // Vize oder Jugendleitung rückt auf, der Platz wird frei
  adjustMood(c, s.mood);
}

// Der letzte Präsident vor dem heutigen, solange er noch ins Vereinsheim kommt (für deskmatters.js ehrenpraesident).
export function predecessor(c) {
  if (!officeChoice(c)) return null;
  const e = (c.legacy?.eras ?? []).filter((x) => x.office === 'president').at(-1);
  return e && (e.age ?? 99) + c.season - e.to <= 88 ? e : null;
}
