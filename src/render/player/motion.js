// Natürlichere Bewegungen (Roadmap 70, Schritt c). Nur Darstellung, die Simulation merkt nichts davon. Jeder Teil einzeln schaltbar;
// aus = Bild wie bisher.
//   run – Federn der Hüfte im richtigen Moment (Lauf: in der Mitte der Standphase am tiefsten, Gehen: am höchsten), Ellbogen beugt sich im
//   Lauf und öffnet sich beim Rückschwung, im Gehen hängt der Arm fast gestreckt.
//   kick – bei Schuss und Pass landet der Standfuß und bleibt liegen; vorher rutschte er mit (gemessen je Schuss 0,5 m aus dem
//   Stand, 1,8 m bei 2,5 m/s, 2,5 m bei 5 m/s).
//   stand – jeder steht etwas anders (Fußstellung, Gewicht, Arme), fest aus Aussehen und Nummer abgeleitet.
//   smooth – fließende statt gerasterter Laufbewegung (acht Posen je Schrittpaar).
//   touch – Ballannahme: Der Fuß geht dem Ball schon vorher entgegen, das andere Bein trägt; Zweikampf, Rempler und Kurvenlage verstellen
//   die Hüfte vor dem Aufsetzen der Füße, sie rutschen nicht mehr mit.
//   head – Kopfball mit Ziel (header.js): Sprung passend zur Höhe des Balls, die Stirn trifft ihn.
//   tackle – Grätsche und Stochern mit Ziel, sichtbarer Sturz (tackle.js).
//   save – Parade mit Ziel (save.js): Der Torwart springt rechtzeitig ab, die Hände sind am Ball, wenn er ihn hält.
//   drive – Antritt, Bremsen und Kurve (drive.js): Die Füße stützen sich gegen die Richtung ab, kurze schnelle Schritte; wer im Lauf
//   taumelt, läuft weiter, statt mit starren Beinen zu gleiten.
//   joy – Torjubel, Gegentor und Gesten mit weichen Übergängen, Hüpfen aus den Knien, Knierutscher mit Hinfallen und Aufstehen (joy.js).
//   style – eigener Laufstil je Spieler, schwere Beine, Humpeln (style.js).
//   runup – Anlauf bei Freistoß, Ecke und Elfmeter (runup.js).
//   shot – eigener Schussstil je Spieler (style.js kickStyle).
//   talk – Gesten im laufenden Spiel, je nach Typ (render/talk.js).
//   quiet – zwischen den Szenen: Stutzen, Trikot, Schweiß, Hände auf den Knien (render/quiet.js); Handschlag nach dem Abpfiff (render/handshake.js).
//   edge – Rand: Trainer je Typ, Bank springt auf, Welle, Schals, Enttäuschung (render/edge.js, crowd.js).
//   lead – Ballführen: Das schwingende Bein geht an den Ball, bei ruhendem Ball steht die Sohle darauf (lead.js).
//   press – Zweikampf Schulter an Schulter: Arm ausgefahren, die Hand liegt am Gegner (save.js pressArm).
//   keeper – Torwart in Bereitschaft: tief und breit, aber mit kleinen schnellen Schritten statt über den Rasen zu gleiten (stride.js GUARD).
//   hands – Torwart: Abschlag und Abwurf beginnen so früh, dass Fuß oder Hand den Ball im richtigen Moment freigibt, jeder auf seine Art (release.js).
//   alert – Torwart: Grundstellung, sobald ein Gegner in Schussweite am Ball ist, und kurzer Auftaktsprung beim Schuss (keeper.js ALERT, splitStep).
//   prelude – vor dem Anpfiff: Mannschaftskreis, Seitenwahl, dann laufen alle an ihre Plätze (render/prelude.js).
//   sole – Halle und harter Boden: Wer langsam ist und den Ball von vorn bekommt, stoppt ihn oft mit der Sohle (SOLE).
//   strike – Pass und Schuss aus dem Spiel: sichtbar ausholen, der Fuß trifft den Ball, der Ball springt nicht mehr (strike.js).
export const MOTION = { run: true, kick: true, stand: true, smooth: true, touch: true, head: true, tackle: true, save: true, drive: true, joy: true, style: true, runup: true, shot: true, talk: true, quiet: true, edge: true, strike: true, lead: true, room: true, press: true, keeper: true, hands: true, alert: true, prelude: true, sole: false };

// Hub des Körpers je Schritt: [m/s, m]. Laufen hergeleitet aus Kontakt- und Flugzeit (stride.js GAIT) mit dem Sinusmodell der Bodenkraft
// (Morin u. a. 2005, J Appl Biomech 21:167): Einsinken F·tk²/π² − g·tk²/8 mit F = g·π/2·(tf/tk + 1), dazu Flug g·tf²/8. Gehen: Spielwert.
const RISE = [[0, 0.012], [1.4, 0.026], [1.9, 0.02], [2.6, 0.055], [3.5, 0.07], [5.7, 0.075], [7, 0.051], [8.3, 0.038], [9.3, 0.035]];
export function rise(v) {
  let i = 1;
  while (i < RISE.length - 1 && v > RISE[i][0]) i++;
  const [a, b] = [RISE[i - 1], RISE[i]];
  return a[1] + (b[1] - a[1]) * Math.min(1, (v - a[0]) / (b[0] - a[0]));
}

// Ellbogen (rad, Beugung) im Mittel und Ausschlag je Schritt, Gehen → Laufen. Richtung belegt (Gehen mit fast gestrecktem, Laufen mit
// gebeugtem Arm: Yegian u. a. 2019, J Exp Biol 222:jeb197228), Größe Spielwerte.
export const ELBOW = { walk: 0.3, run: 1.4, swingWalk: 0.12, swingRun: 0.32 };

// Eigener Stand je Figur (h = feste Zahl aus Aussehen und Nummer, nie gewürfelt): Füße wide m weiter auseinander, um toe rad nach außen
// gedreht, einer um ahead m vor; Gewicht auf der Seite load (±1); arms 0 locker, 2 eine Hand, 3 beide Hände in der Hüfte (erst nach
// WAIT s im Stand). Alles Spielwerte.
export const WAIT = 2.5;
export function habit(h) {
  const r = (k) => (Math.imul((h ^ (k * 0x9e3779b1)) | 1, 0x85ebca6b) >>> 8) / 0x1000000;
  return { wide: 0.015 + 0.06 * r(1), toe: 0.1 + 0.25 * r(2), ahead: 0.12 * r(3), foot: r(4) < 0.5 ? 'L' : 'R', load: r(5) < 0.5 ? 1 : -1, bend: 0.15 + 0.35 * r(6), out: 0.1 + 0.12 * r(7), arms: r(8) < 0.6 ? 0 : r(8) < 0.8 ? 2 : 3, slow: 0.7 + 0.6 * r(9) };
}
