// Bildtakt (ROADMAP 72 c): nicht mehr Bilder zeichnen, als man sieht. Die Simulation läuft mit 60 Schritten je Sekunde, ein 120-Hz-Handy
// zeichnete jedes Bild zweimal, und hinter Vereinsheim und Menü lief der Platz mit voller Bildrate weiter – beides kostet nur Akku.
// Es werden ganze Bilder des Bildschirms ausgelassen, damit der Takt gleichmäßig bleibt: 90 Hz bleiben im Spiel 90, 120 Hz werden 60.
// Takte: SPIELWERTE (Spiel = Takt der Simulation). Schalter aus = jedes Bild wie bisher.
export const PACE = { on: false, play: 60, menu: 30, still: 20 };
const SAMPLES = 24; // so viele Abstände, dann neu schätzen

export function createPace() {
  const gaps = [];
  let last = null;
  let every = 1; // jedes wievielte Bild des Bildschirms
  let tick = 0;
  let hz = 0;
  return {
    // Bild auslassen? kind: 'play' | 'menu' | 'still' (Tafel offen, das Bild steht) | 'free' (Vorauslaufen: immer rechnen).
    skip(now, kind) {
      if (!PACE.on) return false;
      const gap = now - last;
      if (last !== null && gap > 0 && gap < 100) gaps.push(gap);
      last = now;
      if (gaps.length >= SAMPLES) {
        gaps.sort((a, b) => a - b);
        hz = 1000 / gaps[SAMPLES >> 2]; // unteres Viertel: der Bildschirm selbst, nicht die Bilder, die zu lange dauern
        gaps.length = 0;
      }
      every = kind === 'free' || !hz ? 1 : Math.max(1, Math.floor(hz / PACE[kind] + 0.1));
      tick = (tick + 1) % every;
      return tick !== 0;
    },
  };
}
