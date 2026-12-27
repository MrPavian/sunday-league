// Ton nach Ort (Audit P3-14, docs/TAKTIK-KERN-32-TON.md): Woher kommt ein Geräusch, und wie weit weg ist es? Das Ohr sitzt in der Bildmitte.
// Je weiter weg, desto leiser und dumpfer; geht die Kamera nah heran, wird es lauter. Alles Spielwerte.
//
// ref – halbe Bildbreite (m), bei der ein Ton seine normale Lautstärke hat; loud – höchstens so viel lauter ganz nah; wide – Stereobreite;
// fade – wie schnell es außerhalb des Bilds leiser wird; dull – ebenso dumpfer (Hz: höchste Frequenz in der Bildmitte).
// hall – je Spielort Anteil des Halls und Vorlauf (s): Im Stadion kommt der Schall von den Rängen später zurück als in der Halle.
export const SPACE = {
  on: false, ref: 14, loud: 1.25, wide: 0.85, fade: 0.5, dull: 1.2, hz: 16000,
  hall: { halle: [0.32, 0], hinterhof: [0.1, 0], stadion: [0.15, 0.09], grossfeld_tribuene: [0.06, 0.06] },
};

// pos {x, z} auf dem Platz, ear {x, z, half}: Bildmitte und halbe Bildbreite in Metern.
export function placeSound(pos, ear) {
  const P = SPACE, dx = pos.x - ear.x, far = Math.max(0, Math.hypot(dx, pos.z - ear.z) / ear.half - 1);
  return {
    pan: Math.max(-1, Math.min(1, (dx / ear.half) * P.wide)),
    gain: Math.min(P.loud, Math.sqrt(P.ref / ear.half)) / (1 + P.fade * far),
    hz: P.hz / (1 + P.dull * far),
  };
}

// Rufstimme. f0 – Grundton gerufener Männerstimmen 259 Hz (Raitio u. a. 2013, Tab. 1; normal 102). Selbstlaute: Formanten in Hz nach Peterson und
// Barney 1952 (Männer); ö nach „bird“, ü wie i (Näherung). Der Rest sind Spielwerte: spread – Unterschied zwischen den Spielern (Hz), Dauer je Silbe (s),
// q und level je Formant, breath – Anlaut.
export const VOICE = { f0: 259, spread: 70, syllable: 0.17, last: 0.34, q: [5, 8, 9], level: [0.5, 0.32, 0.12], breath: 0.03 };
const A = [730, 1090, 2440], E = [530, 1840, 2480], I = [270, 2290, 3010], O = [570, 840, 2410], U = [300, 870, 2240], OE = [490, 1350, 1690];
const VOWEL = { a: A, e: E, i: I, o: O, u: U, y: I, ä: E, ö: OE, ü: I };
const PAIR = { ei: [A, I], eu: [O, I], äu: [O, I] }; // gesprochen anders als geschrieben

// Silben eines Zurufs: je Gruppe von Selbstlauten [Anfang, Ende] der Formanten, höchstens fünf.
export const syllables = (text) => (text.toLowerCase().match(/[aeiouyäöü]+/g) ?? ['a']).slice(0, 5).map((v) => PAIR[v.slice(0, 2)] ?? [VOWEL[v[0]], VOWEL[v.at(-1)]]);
