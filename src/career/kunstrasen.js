import { SURFACES } from '../sim/surfaces.js';
import { hasFacility } from './facilities.js';

// Kunstrasen (ROADMAP 73): Wer ihn gebaut hat, spielt darauf, und mancher Gegner hat auch einen. Der Ball läuft etwas weiter und verspringt kaum
// (sim/surfaces.js artificial), der Boden wird nicht tief und nicht abgenutzt.
//   share – Anteil der Plätze: rund 5.200 Kunststoffrasenplätze (DFB, https://www.dfb.de/ueber-uns/der-dfb/fussballinfrastruktur/spielflaechen)
//           bei rund 50.000 Fußballplätzen (DFB), also etwa jeder zehnte (hergeleitet);
//   top   – ab der 3. Liga Naturrasen: DFB-Statut 3. Liga, technisch-organisatorische Zulassung, „Naturrasenspielfeld“.
export const ARTIFICIAL = { on: false, share: 0.1, top: 10 };

// Fest je Verein aus seiner Kennung, im Pokal derselbe Platz wie in der Liga.
const share = (club) => {
  let h = 2166136261;
  for (const ch of `${String(club.id).replace(/^pokal-[a-z]+-/, '')}:kunst`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};
export const hasArtificial = (c, club, level = c.level ?? 1) => ARTIFICIAL.on && level < ARTIFICIAL.top && (club.human ? hasFacility(c, 'kunstrasen') : share(club) < ARTIFICIAL.share);

// Platz eines Heimvereins: pitch wie er ist oder mit Kunstrasen (nur wo sonst Rasen liegt).
export const turfOf = (c, club, pitch, level) => (pitch.surface.id === 'grass' && hasArtificial(c, club, level) ? { ...pitch, surface: SURFACES.artificial } : pitch);
