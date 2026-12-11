// Spielerprofile: Wie spielt einer? Abgeleitet aus Werten und Eigenschaften – ohne
// neue Spielstandsdaten, gleiche Werte ergeben immer dasselbe Profil. Jedes Profil
// wirkt in der Engine (nicht nur als Text):
//   spielmacher – fordert den Ball, Mitspieler suchen ihn, genauere Pässe
//   kaempfer    – gewinnt eher die schwierigen Zweikämpfe
//   sprinter    – gefährlich, wenn Raum hinter der Abwehr ist
//   ballmagnet  – will den Ball, auch wenn er gedeckt ist, spielt selbst seltener ab
//   teamplayer  – sucht die sichere Anspielstation, spielt eher ab
//   solist      – dribbelt lieber selbst
//   nervoes     – unter Druck mehr Fehler
//   ruhepol     – unter Druck ruhig, beruhigt die Mitspieler um sich herum
//   zweiteluft  – holt sich spät im Spiel einmal Kraft zurück (mentality.js)
import { tr } from '../core/i18n.js';
import { dist2d } from '../core/math.js';
import { hasTrait } from '../data/traits.js';
import { resultPressure } from './mentality.js';
import { BONUS_SIM, hasBonus } from './bonus.js';
import { NIVEAU_LIFT, techShare } from './niveau.js';

export const PROFILES = {
  spielmacher: { label: tr('Spielmacher', 'Playmaker'), desc: tr('Fordert den Ball und verteilt ihn.', 'Demands the ball and distributes it.') },
  kaempfer: { label: tr('Kämpfer', 'Battler'), desc: tr('Gewinnt eher die schwierigen Zweikämpfe.', 'Wins the tough challenges more often.') },
  sprinter: { label: tr('Sprinter', 'Sprinter'), desc: tr('Gefährlich, wenn Raum hinter der Abwehr ist.', 'Dangerous when there is space in behind.') },
  ballmagnet: { label: tr('Ballmagnet', 'Ball magnet'), desc: tr('Will ständig den Ball – auch wenn er gedeckt ist.', 'Always wants the ball – even when marked.') },
  teamplayer: { label: tr('Mannschaftsspieler', 'Team player'), desc: tr('Sucht die sichere Anspielstation.', 'Looks for the safe pass.') },
  solist: { label: tr('Einzelkämpfer', 'Soloist'), desc: tr('Versucht es lieber selbst mit dem Dribbling.', 'Would rather take them on himself.') },
  nervoes: { label: tr('Nervös', 'Nervy'), desc: tr('Unter Druck unterlaufen ihm mehr Fehler.', 'Makes more mistakes under pressure.') },
  ruhepol: { label: tr('Ruhepol', 'Calming presence'), desc: tr('Bleibt unter Druck ruhig und beruhigt die anderen.', 'Stays calm under pressure and settles the others.') },
  zweiteluft: { label: tr('Zweite Luft', 'Second wind'), desc: tr('Holt sich spät im Spiel noch einmal Kraft, wenn er müde ist.', 'Finds fresh legs late in the game when he is tired.') },
  wand: { label: tr('Wandspieler', 'Target man'), desc: tr('Behauptet den Ball mit dem Rücken zum Tor.', 'Holds the ball up with his back to goal.') },
  laufwunder: { label: tr('Laufwunder', 'Box-to-box'), desc: tr('Läuft von Strafraum zu Strafraum: nach Ballverlust als Erster wieder hinten.', 'Covers every blade of grass: first one back after losing the ball.') },
  hitzkopf: { label: tr('Hitzkopf', 'Hothead'), desc: tr('Jung und ungestüm: geht lieber rein, als den Ball zu spielen.', 'Young and reckless: would rather go in hard than play the ball.') },
  abfang: { label: tr('Abfangjäger', 'Interceptor'), desc: tr('Liest das Spiel und stellt sich in die Passwege.', 'Reads the game and steps into passing lanes.') },
  vollstrecker: { label: tr('Vollstrecker', 'Finisher'), desc: tr('Schließt im Strafraum lieber selbst ab.', 'Would rather finish it himself in the box.') },
  abgezockt: { label: tr('Abgezockter', 'Old head'), desc: tr('Erfahren und clever: stoppt einen Konter notfalls mit einem taktischen Foul.', 'Experienced and streetwise: stops a counter with a tactical foul if he must.') },
  presser: { label: tr('Pressingspezialist', 'Pressing specialist'), desc: tr('Läuft den Ballführenden auch ohne Kommando an.', 'Closes down the man on the ball even without being told.') },
};

// Pressingspezialist (FIS 2.0 Folgeauftrag 3, Spielertypen). Schalter aus = wie vorher (bitgleich; das Profil wird gar nicht vergeben).
// Diagnose (scripts/fis-diag/profdiag.mjs): Außer im Stil „Pressing“ geht nur der Jäger auf den Ballführenden, alle anderen decken
// Räume – ob einer laufstark ist, sieht man nicht. Abgeleitet nur aus vorhandenen Werten: Mittel aus Tempo und Ausdauer über
// min (oberes Zehntel des Pools: 0,551 bei Niveau 1–5, das Niveau hebt beide nicht) oder Eigenschaft „Pferdelunge“ mit Tempo ab
// minPace. Wirkung (ai/team.js): Ohne Pressing-Stil geht er, wenn er nicht der Jäger ist, als zweiter Mann auf den Ballführenden –
// höchstens solo Meter vom Ball, Ball weiter vorn als zone (Anteil der halben Länge in Angriffsrichtung seiner Mannschaft,
// 0 = Mittellinie, −0,34 = ab dem Mittelfeld-Drittel) und nur mit Kraft über minSt. Im Stil „Pressing“ wird er als zweiter
// Presser bevorzugt (zählt pull Meter näher). solo, zone, minSt, pull, min, minPace sind Spielwerte.
// Gemessen (profdiag, je 100 Spiele, derselbe Spieler mit/ohne Profil): 10 m und ab Mittellinie wirkt nicht; mit 15 m ab dem
// Mittelfeld-Drittel im 7er +3,4 s je 10 min am gegnerischen Ballführenden, Kraft 2. Hälfte −0,09; Großfeld ohne Wirkung (er
// startet im Mittel 8–10 m entfernt, der Gegner spielt nach etwa 1 s ab). Ohne Wirkung und wieder entfernt: Absichern an den
// Nächsten abgeben, angesetzten Lauf 2 s durchziehen. Bevorzugung im Pressing-Stil (pull 3) gemessen schädlich: qa-fis 7er
// Pressing, Ballgewinne in der gegnerischen Hälfte 3,17 → 2,03 (er ging statt eines Näheren); mit pull 0 3,10.
// Eingeschaltet mit pull 0 (Nutzerentscheid 2026-12-09).
export const PRESSER = { on: true, min: 0.55, minPace: 0.45, solo: 15, zone: -0.34, minSt: 0.35, pull: 0 };

// Vollstrecker (FIS 2.0 Folgeauftrag 3, Spielertypen). Schalter aus = wie vorher (bitgleich; das Profil wird nicht vergeben).
// Stürmer, der lieber selbst abschließt: Schießen über min (oberes Viertel der Stürmer im Pool: 0,566) und mindestens gap über
// seinem Passen. Wirkung (ai/decide.js): Steht ein Gegner in der Schussbahn, legt er seltener quer bzw. dribbelt weiter – die
// Chance, den Schuss zurückzuhalten, wird mit hold multipliziert. Kein Erfolgsbonus: Schussgenauigkeit unverändert.
// min, gap, hold sind Spielwerte. Gemessen (profdiag, je 300 Spiele, derselbe Stürmer mit/ohne Profil): Schüsse je 10 min 5er
// +17 %, 9er +7 %, Großfeld +6 %, Pässe etwas weniger, xG je Schuss etwas niedriger, xG gesamt gleich. qa-fis: alles im Rauschen.
// Eingeschaltet (Nutzerentscheid 2026-12-09).
export const VOLL = { on: true, min: 0.56, gap: 0.1, hold: 0.4 };

// Wandspieler (FIS 2.0 Folgeauftrag 3, Spielertypen). Schalter aus = wie vorher (bitgleich; das Profil wird nicht vergeben).
// Stürmer mit Körper: Kraft (attrs.strength, aus dem Aussehen abgeleitet) über min (oberes Viertel der Stürmer im Pool: 0,556).
// Wirkung (ai/decide.js carryIntent): Steht ein Gegner direkt vor ihm (zugestellt), schirmt er den Ball mit dem Körper ab
// (shielding wie im sicheren Stil) statt hektisch abzuspielen. Kein Erfolgsbonus: Abschirmen wirkt für jeden gleich
// (strength.js STRENGTH_FX, holding.js). min ist ein Spielwert.
// Nachgeschärft (Nutzerentscheid 2026-12-09, nur Abschirmen brachte keine messbare Ballbehauptung), je einzeln zu messen:
// seek – Anspielbonus in options.js choosePassTarget (wie der Spielmacher, dort 0,65); 0 = aus.
// long – bedrängt in der eigenen Hälfte: Chance je Entscheidung auf den langen Ball auf ihn (ai/decide.js); 0 = aus. Beide Modell.
// Messung (300 Spielpaare je Format, gleicher Stürmer mit/ohne Profil; qa-fis gegen den Stand davor): mit seek 0,65 und long 0,25
// mehr Ballbesitz (Großfeld +6,9 s / 10 min) und mehr Anspiele; 9er-Tore ausgewogen 1,27 → 1,73, hohe Ballgewinne 9er 3,23 → 3,93;
// Großfeld-Tore unverändert. Eingeschaltet (Nutzerentscheid 2026-12-09, beide Teile).
export const WALL = { on: true, min: 0.56, seek: 0.65, long: 0.25 };

// Abfangjäger (FIS 2.0 Folgeauftrag 3, Spielertypen). Schalter aus = wie vorher (bitgleich; das Profil wird nicht vergeben).
// Abwehr und Mittelfeld, die das Spiel lesen: Mittel aus Antizipation und Stellungsspiel (attrs, mind.js deriveMind) über min
// (oberes Viertel Abwehr+Mittelfeld im Pool: Abwehr 0,583, Mittelfeld 0,560 → 0,57, hergeleitet).
// Wirkung (ai/team.js, gegen den Ball): Deckt er einen Gegenspieler (mark), rückt er um lane Meter in den Passweg zum Ball,
// höchstens bis keep Meter vor dem Ball (Modell). Kein Erfolgsbonus: Abfangen läuft über die normale Ballannahme.
// Messung (300 Spielpaare je Format; qa-fis gegen den Stand mit Wandspieler): Pässe abgefangen 5er +1,1, 9er +0,7 je 10 min;
// hohe Ballgewinne Großfeld 3,30 → 4,23, 9er 3,93 → 4,47; Passquote 7er 65,5 → 62,1 %; 9er-Tore ausgewogen 1,73 → 1,33.
// Eingeschaltet (Nutzerentscheid 2026-12-09).
export const INTERCEPT = { on: true, min: 0.57, lane: 2, keep: 4 };

// Laufwunder (FIS 2.0 Folgeauftrag 3, Spielertypen). Schalter aus = wie vorher (bitgleich; das Profil wird nicht vergeben).
// Mittelfeldspieler mit Ausdauer ab min (0,6 = obere 16 % der Mittelfeldspieler, 6,4 % aller Feldspieler im Pool, hergeleitet).
// Wirkung, je Teil einzeln messbar (Spielwerte):
//   caught – nach Ballverlust nur caught · CAUGHT_TIME auf dem Rückweg, danach verteidigt er wieder mit (ai/team.js caughtUp).
//            Gemessen mit 0,5 (je 300 Spiele): keine sichere Wirkung, darum nachgeschärft auf 0 (sofort wieder dabei).
//   fwd    – Ball im letzten Drittel (ab MID_RUN.from): er sprintet in den Strafraum wie der 8er (midrun.js), in jedem Format
//            (ai/support.js anchor). Kraft ab minSt, sonst nicht.
// Gemessen (profdiag je 300 Spiele, qa-fis): weder caught noch fwd noch beide ändern seine Werte sicher (am Ballführenden, Schüsse,
// xG); Mannschaft eher schlechter (Großfeld Tore 0,93 → 0,67, im Rauschen). Bleibt aus (Nutzerentscheid 2026-12-10), Code bleibt.
// Überarbeitung (Nutzerauftrag 2026-12-10/11, „Beides“), zwei weitere Regler, je einzeln messbar (Spielwerte, 1 bzw. 0 = ohne Wirkung):
//   drain – ermüdet langsamer: Kraftverlust beim Laufen/Sprinten · drain (actions.js), wie die Pferdelunge (0,5), aber nur Profil.
//   press – Gegenpressing (ai/team.js, unabhängig vom Schalter INTENT): bis pressT Sekunden nach Ballverlust (wie INTENT.loss)
//           geht er auf den Ball, wenn er im Umkreis press · 0,25 · halbe Länge steht (wie INTENT.counterpress.radius), und darf
//           den Zweikampf annehmen (cp). Kraft ab minSt, sonst nicht.
// Gemessen (profdiag je 300 Spiele, nur drain 0,6): Kraft 2. Hälfte 7er/9er/Großfeld +0,08 bis +0,12 (sicher), 9er +1,4 s je 10 min
// am gegnerischen Ballführenden; 5er: spielt 179 statt 83 s (wird nicht mehr müde ausgewechselt). press allein kaum Wirkung (7er
// +3,1 s am Ballführenden, aber weniger Ballgewinne in der gegnerischen Hälfte). Mannschaft (qa-fis, drain + press) ohne Abweichung
// ≥ 2 SE. Eingeschaltet nur die Ausdauer (Nutzerentscheid 2026-12-11): caught 1 und fwd aus (= ohne Wirkung), press 0.
export const LUNG = { on: true, min: 0.6, caught: 1, fwd: false, minSt: 0.35, drain: 0.6, press: 0, pressT: 3 };

// Hitzkopf (FIS 2.0 Folgeauftrag 3, Spielertypen). Schalter aus = wie vorher (bitgleich; das Profil wird nicht vergeben).
// Junger Feldspieler (unter 23), der lieber reingeht als den Ball spielt: Zweikampf − Technik ab gap (0,1 = obere 22 % der Jungen,
// 4,5 % aller Feldspieler im Pool, hergeleitet). Wirkung (fouls.js roughness): rauer um den Faktor rough – Spielwert wie der
// Wesenszug „hart im Nehmen" (1,4). Mehr Fouls, damit mehr Karten und Elfmeter; der Zweikampf selbst bleibt gleich.
export const HOTHEAD = { on: true, gap: 0.1, rough: 1.4 };

// Nachschärfen der schwachen Typen (Folgeauftrag 3, Nutzerauftrag 2026-12-11). Messung vorher (scripts/fis-diag/profdiag.mjs,
// 300 Spielpaare je Format, mit gegen ohne Profile): Kämpfer, Mannschaftsspieler, Sprinter und Nervös ändern ihre Zielwerte kaum
// (Zweikampfquote, Passquote, Tiefenläufe, Pass unter Druck) – je ein Schalter, aus = wie vorher (bitgleich). Spielwerte.
//   FIGHTER  – Kämpfer: Ballklau beim Anlaufen (actions.js) und Block (actions.js) je um steal/block besser.
//   TEAMPLAY – Mannschaftsspieler: Passwahl meidet Risiko stärker – Faktor risk statt 1,2 (options.js).
//   SPRINT   – Sprinter (Stürmer): startet den Tiefenlauf hinter die Abwehr run-mal so oft (runs.js depthRun);
//              läuft er gerade, bekommt er seek als Anspielbonus (options.js); im Steilpass zählt er through statt 0,25
//              (ai/decide.js), und im Sprint ist er um burst schneller (actions.js) – wirkt auf allen Plätzen.
//   NERVY    – Nervös: Streuung unter Druck k statt 0,6 (pressureChaos).
// Messung nachher (gleiche Messung, Differenz ±1,96 SE): Nervös Pass unter Druck −1,4 bis −5,1 Punkte (9er signifikant);
// Kämpfer (0,2) Pass abgefangen +0,17 bis +0,53 je 10 min (9er/Großfeld signifikant), Zweikampf +0,7 bis +2,6 Punkte;
// Mannschaftsspieler (2,2) Pass unter Druck +0,8 bis +3,0 Punkte (5er signifikant). Mannschaftswerte (scripts/qa-fis.mjs, alle
// drei zusammen) ohne Abweichung ≥ 2 SE → eingeschaltet. Sprinter: weder öfter angespielt noch mehr Schüsse/xG in keinem
// Format (Großfeld: Läufe +74 %, Anspiele in den Lauf ×2, ohne Ertrag) → bleibt aus.
export const FIGHTER = { on: true, steal: 0.2, block: 0.2 };
export const TEAMPLAY = { on: true, risk: 2.2 };
export const SPRINT = { on: false, run: 2, seek: 0.4, through: 0.6, burst: 0.06 };
export const NERVY = { on: true, k: 1.2 };

// Abgezockter (FIS 2.0 Folgeauftrag 3, Spielertypen; Grundlage „abgezockt führen“). Schalter aus = wie vorher (bitgleich).
// Erfahrener Abwehr- oder Mittelfeldspieler: Alter ab age (30 = Median der Feldspieler im Pool) und Antizipation ab min (0,6 ≈ oberes
// Viertel dieser Gruppe; zusammen 10 % aller Feldspieler, hergeleitet). Wirkung (fouls.js stepContactFouls): Ist er überlaufen und
// der Ballführende im Mittelfeld (|x| < zone · halbe Feldlänge, nicht im Strafraum), hält er ihn um den Faktor cyn öfter fest –
// das taktische Foul gegen den Konter, mit Gelbrisiko. Spielwerte.
// Messung (scripts/fis-diag/profdiag.mjs, 300 Spielpaare je Format): cyn 3 – Fouls nur 5er und 9er sicher mehr; cyn 6 – Fouls
// 5er +100 %, 7er +43 %, 9er +46 %, Großfeld +63 % (alle sicher), Karten 9er 0,07 → 0,13 je 10 min; Mannschaftswerte (qa-fis)
// unverändert. Eingeschaltet mit cyn 6 (Nutzerentscheid 2026-12-10).
export const CYNIC = { on: true, age: 30, min: 0.6, zone: 0.5, cyn: 6 };

function hash(s) {
  let h = 2166136261;
  for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return h;
}

// Höchstens zwei Profile, die stärksten zuerst.
// Balancing-QA V7 (docs/BALANCING-QA-19-V7-PROFILE.md, Problem I13): Das Niveau hebt alle Technikwerte an (sim/niveau.js); mit
// festen Schwellen wurde ab Niveau 5 fast jeder zum Spielmacher, Teamplayer, Einzelkämpfer und Ballmagnet verschwanden. Jetzt zählen
// die Schwellen gegen die Werte ohne den Aufschlag seines Niveaus – das Profil beschreibt den Spieler im Vergleich zu seiner Liga.
// Tempo und Ausdauer hebt das Niveau nicht. Schalter aus = wie vorher.
export const PROFILE_NIVEAU = { on: true };
const LIFTED = new Set(['technique', 'passing', 'shooting', 'tackling', 'heading']);
function profileAttrs(p) {
  const a = p.attrs ?? {};
  const niv = p.niveau ?? 1;
  if (!PROFILE_NIVEAU.on || niv <= 1 || (p.position ?? p.role) === 'gk') return a;
  const lift = NIVEAU_LIFT[Math.min(NIVEAU_LIFT.length, niv) - 1] ?? 0;
  if (!lift) return a;
  const d = lift / (100 * techShare(p.position ?? p.role));
  const out = { ...a };
  for (const k of LIFTED) if (out[k] != null) out[k] -= d;
  return out;
}

export function profilesOf(p) {
  if (p._profiles) return p._profiles;
  const a = profileAttrs(p);
  const out = [];
  const add = (id, score) => score > 0 && out.push([id, score]);
  const pos = p.position ?? p.role;
  if (pos !== 'gk') {
    add('spielmacher', hasTrait(p, 'gutes_auge') ? 1 : (a.passing + a.technique) / 2 - 0.64 + (pos === 'mid' ? 0.04 : 0));
    add('kaempfer', hasTrait(p, 'hart_im_nehmen') ? 0.8 : (a.tackling + a.stamina) / 2 - 0.62);
    add('sprinter', hasTrait(p, 'schnell') ? 1 : a.pace - 0.7);
    add('ballmagnet', a.technique - a.passing - 0.12 + (hasTrait(p, 'meckerer') ? 0.1 : 0) + (pos === 'fwd' ? 0.03 : 0));
    add('teamplayer', a.passing - a.technique - 0.1);
    add('solist', a.technique - a.passing - 0.1 + (a.pace > 0.6 ? 0.03 : 0) - (hasTrait(p, 'meckerer') ? 0.05 : 0));
  }
  const young = (p.age ?? 30) < 23;
  add('ruhepol', hasTrait(p, 'ballsicher') || hasTrait(p, 'ex_profi') ? 1 : (p.age ?? 0) >= 32 && a.technique >= 0.6 ? 0.1 + a.technique - 0.6 : 0);
  // Nervosität: junge, unsichere Spieler – und ein paar, bei denen es einfach so ist.
  add('nervoes', young && a.technique < 0.4 ? 0.2 : hash(p.name ?? p.id) % 11 === 0 && !hasTrait(p, 'ballsicher') ? 0.05 : 0);
  if (LUNG.on && pos === 'mid') add('laufwunder', a.stamina - LUNG.min);
  if (CYNIC.on && (pos === 'def' || pos === 'mid') && (p.age ?? 0) >= CYNIC.age) add('abgezockt', (p.attrs?.anticipation ?? 0.5) - CYNIC.min);
  if (HOTHEAD.on && pos !== 'gk' && young && a.tackling - a.technique >= HOTHEAD.gap) add('hitzkopf', a.tackling - a.technique);
  if (INTERCEPT.on && (pos === 'def' || pos === 'mid')) add('abfang', ((p.attrs?.anticipation ?? 0.5) + (p.attrs?.positioning ?? 0.5)) / 2 - INTERCEPT.min);
  if (WALL.on && pos === 'fwd') add('wand', (p.attrs?.strength ?? 0.5) - WALL.min);
  if (VOLL.on && pos === 'fwd' && a.shooting - a.passing >= VOLL.gap) add('vollstrecker', a.shooting - VOLL.min);
  if (PRESSER.on && pos !== 'gk') add('presser', hasTrait(p, 'pferdelunge') && a.pace >= PRESSER.minPace ? 0.6 : (a.pace + a.stamina) / 2 - PRESSER.min);
  // Zweite Luft: etwa jeder Fünfzehnte mit wenigstens mittlerer Ausdauer, nie der Raucher (Spielwert, ohne Zufallsstrom).
  if (pos !== 'gk') add('zweiteluft', (hash(`${p.name ?? p.id}:luft`) % 15 === 0 && a.stamina >= 0.45 && !hasTrait(p, 'raucher')) ? 0.3 : 0);
  out.sort((x, y) => y[1] - x[1]);
  // Ballmagnet und Einzelkämpfer schließen sich mit Mannschaftsspieler aus.
  const ids = [];
  for (const [id] of out) {
    if (ids.length >= 2) break;
    if (id === 'teamplayer' && (ids.includes('solist') || ids.includes('ballmagnet'))) continue;
    if ((id === 'solist' || id === 'ballmagnet') && ids.includes('teamplayer')) continue;
    if (id === 'nervoes' && ids.includes('ruhepol')) continue;
    ids.push(id);
  }
  // Nur Spielfiguren merken sich ihr Profil (Werte ändern sich im Spiel nicht).
  if (p.team != null) Object.defineProperty(p, '_profiles', { value: ids, enumerable: false, writable: true });
  return ids;
}
export const hasProfile = (p, id) => profilesOf(p).includes(id);

// Ebene 3 – Druck: Wie eng ist der Ballführer bedrängt? 0 frei … 1 Gegner direkt dran.
export function pressureOn(m, p) {
  let near = Infinity;
  for (const o of m.players) if (o.team !== p.team && o.state === 'normal') near = Math.min(near, dist2d(o.pos, p.pos));
  return near < 2.2 ? (2.2 - near) / 2.2 : 0;
}

// Überzahl am Ball (FIS 2.0 Schritt 8d, docs/FIS-2.0-12-UEBERZAHL.md). Schalter PRESS_COUNT, aus = wie vorher (bitgleich).
// Diagnose: Druck zählt heute nur über den nächsten Gegner (pressureOn); ob einer oder drei drücken, ist für den Pass gleich – so
// bringen weitere Presser (Gegenpressing, Auslöser) keinen Ertrag. Nur wenn der Passgeber bedrängt ist (pressureOn > 0), wächst die
// Passstreuung zusätzlich:
//   count   – je weiterem Gegner im Umkreis radius (ohne den nächsten), gewichtet (radius − d) / radius
//   options – mit dem Anteil zugestellter Anspielstationen (Mitspieler im Umkreis cone, ein Gegner höchstens near Meter dran)
// Der nächste Gegner wirkt wie bisher (pressureChaos): Mit ihm liegt die Passquote unter Druck schon nah am Bezug (La Liga und
// Premier League 2026/27, Kognia, 144 Spiele: nach vorn 63 % unter Druck, 75 % ohne). count, options, radius, near, cone sind Spielwerte.
export const PRESS_COUNT = { on: false, count: 0, options: 0, radius: 3, near: 2, cone: 25 };
export function pressCrowd(m, p) {
  const P = PRESS_COUNT;
  if (!P.on || !pressureOn(m, p)) return 1;
  let f = 1;
  if (P.count) {
    const ds = [];
    for (const o of m.players) if (o.team !== p.team && o.state === 'normal' && o.role !== 'gk') { const d = dist2d(o.pos, p.pos); if (d < P.radius) ds.push(d); }
    ds.sort((a, b) => a - b);
    for (let i = 1; i < ds.length; i++) f += P.count * (P.radius - ds[i]) / P.radius;
  }
  if (P.options) {
    let n = 0, shut = 0;
    for (const q of m.players) {
      if (q.team !== p.team || q === p || q.role === 'gk' || q.state !== 'normal' || dist2d(q.pos, p.pos) > P.cone) continue;
      n++;
      if (m.players.some((o) => o.team !== p.team && o.state === 'normal' && dist2d(o.pos, q.pos) < P.near)) shut++;
    }
    if (n) f += P.options * shut / n;
  }
  return f;
}

// Wie stark wächst die Streuung unter Druck? Nervöse mehr, Ruhepole weniger – und
// ein Ruhepol in der Nähe beruhigt auch die anderen.
export function pressureChaos(m, p) {
  const pr = pressureOn(m, p);
  if (!pr) return 1;
  let k = 0.3;
  let jitter = 0.5; // Ergebnisdruck (mentality.js): verstärkt die Streuung beim knapp Führenden
  if (hasBonus(p, 'weltklasse') || hasBonus(p, 'fuehrung')) (k = 0.1), (jitter = 0); // verdeckte Boni (bonus.js): unbeirrt
  else if (hasProfile(p, 'nervoes')) (k = NERVY.on ? NERVY.k : 0.6), (jitter = 1);
  else if (hasProfile(p, 'ruhepol')) (k = 0.1), (jitter = 0);
  else if (m.players.some((q) => q !== p && q.team === p.team && hasProfile(q, 'ruhepol') && dist2d(q.pos, p.pos) < 10)) (k = 0.2), (jitter = 0.25);
  else if (m.players.some((q) => q !== p && q.team === p.team && hasBonus(q, 'fuehrung') && dist2d(q.pos, p.pos) < BONUS_SIM.leaderRange)) (k = 0.2), (jitter = 0.25);
  if (jitter && m.players.some((q) => q.team === p.team && hasBonus(q, 'fuehrung'))) jitter *= BONUS_SIM.leaderJitter;
  return 1 + k * pr * (1 + jitter * resultPressure(m, p.team));
}
