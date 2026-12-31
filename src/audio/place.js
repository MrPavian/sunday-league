// Ton nach Ort (Audit P3-14, docs/TAKTIK-KERN-32-TON.md): Woher kommt ein Geräusch, und wie weit weg ist es? Das Ohr sitzt in der Bildmitte.
// Je weiter weg, desto leiser und dumpfer; geht die Kamera nah heran, wird es lauter. Alles Spielwerte.
//
// ref – halbe Bildbreite (m), bei der ein Ton seine normale Lautstärke hat; loud – höchstens so viel lauter ganz nah; wide – Stereobreite;
// fade – wie schnell es außerhalb des Bilds leiser wird; dull – ebenso dumpfer (Hz: höchste Frequenz in der Bildmitte).
// hall – je Spielort Anteil des Halls und Vorlauf (s): Im Stadion kommt der Schall von den Rängen später zurück als in der Halle.
export const PLACE = {
  on: true, ref: 14, loud: 1.25, wide: 0.85, fade: 0.5, dull: 1.2, hz: 16000,
  hall: { halle: [0.32, 0], hinterhof: [0.1, 0], stadion: [0.15, 0.09], grossfeld_tribuene: [0.06, 0.06] },
};

// pos {x, z} auf dem Platz, ear {x, z, half}: Bildmitte und halbe Bildbreite in Metern.
export function placeSound(pos, ear) {
  const P = PLACE, dx = pos.x - ear.x, far = Math.max(0, Math.hypot(dx, pos.z - ear.z) / ear.half - 1);
  return {
    pan: Math.max(-1, Math.min(1, (dx / ear.half) * P.wide)),
    gain: Math.min(P.loud, Math.sqrt(P.ref / ear.half)) / (1 + P.fade * far),
    hz: P.hz / (1 + P.dull * far),
  };
}
