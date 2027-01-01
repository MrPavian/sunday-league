import { arm, armTo, legTo, BILD, BUCH_L, BUCH_R, CLIMB_HIGH, CLIMB_MID, DEHNEN, DOSE, FIST_HIGH, FIST_LOW, KARTE, leg, MIC_GUEST, MIC_SELF, mix3, mixPose, OHR, OHR_Y, PUNKT, REKLAMIEREN, SHRUG, smooth, snapPose, TROESTEN, TRINKEN, UNSCHULD, VORTEIL } from './poses.js';
import { HIDDEN } from './bones.js';
import { joyBlend, joyTime } from './joy.js';
import { MOTION } from './motion.js';

// --- Gesten und Torjubel --------------------------------------------------------------
// Armwinkel (vor, außen, Ellbogen) für quiet.js; SOCK: low und high – Hand am Stutzen, knee – die andere stützt sich auf ihr Knie.
const SOCK = { lean: 1.4, turn: 0.25, low: [-1, 0.15, -0.06], high: [-0.5, 0.2, -1.44], knee: [-1.08, -0.3, -0.36] };
const WAIST = [0, -0.4, -0.72], WAIST_IN = [-0.24, -0.34, -0.12], COLLAR = [0.1, -0.95, -1.85], COLLAR_OUT = [-0.18, -0.82, -1.62];
const BROW = [-1.80, -0.82, -1.26], BROW_OUT = [-2.10, -0.28, -1.38], RUB = [-0.3, -0.7, -1.08], BLOW = [-0.66, -1, -1.74], NECK = [-1.86, -1, -2.34];
const HAND = [-0.96, -0.46, -0.12]; // Handschlag: Hand 40 cm vor dem Bauch, 1 m hoch (Gitter-Suche, 1,3 cm)
const HUDDLE = [-0.35, 1.45, -0.45]; // Mannschaftskreis: Arm über der Schulter des Nachbarn (Spielwert)
const KNEES = { lean: 1.15, arm: [-0.96, -0.16, -0.06] };

// Tabellen nach Name: jede Geste bzw. jeder Jubel ist eine kleine Funktion (st, Zeit) und setzt nur Knochen und Gesicht.
// Aufgerufen von gestureLayer/celebrateLayer (feste Stellen in animate.js).
const table = (o) => Object.assign(Object.create(null), o);

// Gesten bei Vorfällen: finger (Zeigefinger hoch, wackelt), arme (verschränkt),
// scheuchen (beide Arme fuchteln), rufen (ein Arm winkt hoch über dem Kopf), schulter (Achselzucken),
// schimpfen (Faust schüttelt), wade (Zerrung), klettern (am Zaun hoch), zaun (Hände am Zaun).
const GESTEN = table({
  finger(st, g) {
    const { bn } = st;
    arm(bn, 'R', -1.75, 0.15, -0.55 + Math.sin(g * 9) * 0.3);
    arm(bn, 'L', -0.15, 0.5, -1.5); // Hand an der Hüfte
    bn.head.rotation.y += Math.sin(g * 2.2) * 0.15;
  },
  arme(st, g) {
    const { bn } = st;
    arm(bn, 'L', -0.95, -0.4, -1.95);
    arm(bn, 'R', -0.95, -0.4, -1.95);
    bn.spine.rotation.x -= 0.06;
  },
  scheuchen(st, g) {
    const { bn } = st;
    arm(bn, 'L', -1.3 + Math.sin(g * 11) * 0.55, 0.8, -0.3);
    arm(bn, 'R', -1.3 + Math.sin(g * 11 + Math.PI) * 0.55, 0.8, -0.3);
    bn.spine.rotation.x += 0.15;
  },
  // Ecke: ein Arm gestreckt nach oben, ruhig gehalten (Zeichen des Schützen).
  eckeArm(st, g) {
    const { bn } = st;
    arm(bn, 'R', -3.0, 0.12, -0.05);
    bn.head.rotation.x -= 0.08;
  },
  call(st, g) {
    const { bn } = st;
    arm(bn, 'R', -2.8, 0.3 + Math.sin(g * 8) * 0.35, -0.2);
  },
  haende(st, g) {
    const { bn } = st;
    // Vergeben: beide Hände an den Kopf, Kopf in den Nacken.
    // Winkel per Gitter-Suche: Hand liegt oben auf dem Kopf (Abstand < 1 cm).
    arm(bn, 'L', -2.5, -0.4, -1.3);
    arm(bn, 'R', -2.5, -0.4, -1.3);
    bn.head.rotation.x -= 0.3;
    bn.spine.rotation.x -= 0.08;
  },
  abwinken(st, g) {
    const { bn } = st;
    // Ärger: ein Arm schlägt nach unten durch die Luft.
    // talk: erst hoch, dann der Schlag; vorher schluckte ihn der Übergang (joy.js), man sah fast nichts.
    const k = MOTION.talk ? smooth(0.3, 0.55, g) : Math.min(1, g / 0.35);
    arm(bn, 'R', MOTION.talk ? -2.1 + 2 * k : -1.6 + 1.5 * k, 0.35, -0.4);
    bn.spine.rotation.x += 0.1 * k;
  },
  abklatschen(st, g) {
    const { bn } = st;
    // Wechsel: rechte Hand hoch nach vorn, zum Abklatschen.
    arm(bn, 'R', -2.4, 0.2, -0.35);
  },
  zeigen(st, g) {
    const { bn } = st;
    // Schiri: gestreckter Arm nach vorn, Blick mit.
    arm(bn, 'R', -1.55, 0.05, -0.05);
    arm(bn, 'L', 0.05, 0.12, -0.1);
  },
  // Videoassistent: ein Finger am Ohr, der andere Arm ausgestreckt (IFAB-Protokoll: Das Spiel geht noch nicht weiter).
  ohr(st, g) {
    const { bn } = st;
    arm(bn, 'R', ...OHR);
    bn.upperArmR.rotation.y = OHR_Y;
    arm(bn, 'L', -1.45, 0.35, -0.1);
    bn.head.rotation.x += 0.12;
  },
  // Videoassistent: beide Hände zeichnen einen Bildschirm in die Luft, oben von der Mitte nach außen, dann hinunter und wieder zusammen.
  bildschirm(st, g) {
    const { bn } = st;
    const k = ((g * 1.1) % 1) * 3.6, u = Math.min(3, k), i = Math.min(2, Math.floor(u));
    const a = MOTION.joy && k > 3 ? mix3(BILD[3], BILD[0], (k - 3) / 0.6) : mix3(BILD[i], BILD[i + 1], u - i); // und wieder nach oben
    for (const s of ['L', 'R']) arm(bn, s, a[0], a[1], a[2]);
  },
  geballt(st, g) {
    const { bn } = st;
    // Gehalten: Faust auf Brusthöhe, kurz angezogen.
    arm(bn, 'R', -0.9 - Math.min(1, g / 0.25) * 0.5, 0.2, -1.9);
  },
  schulter(st, g) {
    const { bn } = st;
    // Achselzucken: beide Hände seitlich auf Hüfthöhe, die Schultern wippen (Gitter-Suche, 0,2 cm).
    const w = Math.sin(g * 4) * 0.06;
    arm(bn, 'L', SHRUG[0], SHRUG[1] + w, SHRUG[2]);
    arm(bn, 'R', SHRUG[0], SHRUG[1] + w, SHRUG[2]);
    bn.head.rotation.z += Math.sin(g * 2) * 0.12;
  },
  schimpfen(st, g) {
    const { bn } = st;
    // Schimpfen: Faust schüttelt vor dem Gesicht (zwischen Kopfhöhe und Brust, Gitter-Suche 1,7 und 0,5 cm),
    // die andere Hand in der Hüfte (0,6 cm).
    const a = mix3(FIST_LOW, FIST_HIGH, 0.5 + 0.5 * Math.sin(g * 11));
    arm(bn, 'R', a[0], a[1], a[2]);
    arm(bn, 'L', 0.55, 0.2, -1.3);
    bn.spine.rotation.x += 0.08;
    bn.head.rotation.y += Math.sin(g * 5) * 0.12;
    st.face = 'angry';
  },
  wade(st, g) {
    const { bn } = st;
    // Zerrung: Oberkörper vor, die rechte Hand am Oberschenkel (Gitter-Suche, 0,6 cm), linkes Bein angewinkelt, humpelt.
    bn.spine.rotation.x += 0.7;
    bn.head.rotation.x -= 0.35;
    bn.hips.position.y += Math.sin(g * 4) * 0.015 - 0.04;
    arm(bn, 'R', -0.4, -0.2, -0.28);
    arm(bn, 'L', -0.1, 0.5, -0.5);
    leg(bn, 'L', -0.3, 1.2, 0.3);
    st.face = 'pain';
  },
  klettern(st, g) {
    const { bn } = st;
    // Am Zaun hoch: die Hände greifen abwechselnd nach oben (Gitter-Suche, 0,6 und 0,4 cm), die Knie ziehen nach.
    const w = 0.5 + 0.5 * Math.sin(g * 5);
    const hi = mix3(CLIMB_MID, CLIMB_HIGH, w);
    const lo = mix3(CLIMB_MID, CLIMB_HIGH, 1 - w);
    arm(bn, 'R', hi[0], hi[1], hi[2]);
    arm(bn, 'L', lo[0], lo[1], lo[2]);
    leg(bn, 'R', -1.0 * (1 - w) - 0.15, 1.1 * (1 - w), 0.2);
    leg(bn, 'L', -1.0 * w - 0.15, 1.1 * w, 0.2);
    bn.head.rotation.x -= 0.3;
    st.face = 'effort';
  },
  // Schuh binden in der Pause (Punkt 27): ein Knie am Boden, das andere Bein vorn aufgestellt, beide Hände am vorderen Schuh,
  // der Kopf schaut runter. Hüfthöhe und Winkel gewählt (Vorzeichen wie bei der Zerrung: Oberschenkel nach vorn < 0).
  schuh(st, g) {
    const { bn } = st;
    const k = Math.min(1, g / 0.4);
    bn.hips.position.y -= 0.42 * k;
    legTo(bn, 'R', -1.45, 1.45, 0.1, k); // vorn aufgestellt
    legTo(bn, 'L', 0.15, 1.75, 0.6, k); // Knie am Boden
    bn.spine.rotation.x += 0.75 * k;
    bn.head.rotation.x += 0.35 * k;
    const tie = Math.sin(g * 9) * 0.12;
    armTo(bn, 'R', -0.55 + tie, 0.08, -0.55, k);
    armTo(bn, 'L', -0.55 - tie, -0.05, -0.55, k);
  },
  // Zwischen den Szenen (quiet.js), Armwinkel per Gitter-Suche: Hand am Stutzen, am Hosenbund, am Kragen, an der Stirn, am Nacken, auf dem Knie.
  stutzen(st, g) {
    const { bn } = st;
    // Bückt sich, zieht erst den einen, dann den anderen Stutzen hoch (die Hüfte geht über joy.js DIP mit).
    const k = smooth(0, 0.35, g) - smooth(1.7, 2, g), right = g < 1, u = smooth(0.35, 0.85, right ? g : g - 0.8);
    bn.spine.rotation.x += SOCK.lean * k;
    bn.spine.rotation.y += SOCK.turn * (2 * smooth(0.85, 1.15, g) - 1) * k;
    bn.head.rotation.x -= 0.1 * k;
    const pull = mix3(SOCK.low, SOCK.high, u), w = smooth(0.95, 1.15, g); // Wechsel der Seiten
    armTo(bn, 'R', ...(right ? pull : mix3(SOCK.high, SOCK.knee, w)), k);
    armTo(bn, 'L', ...(right ? SOCK.knee : mix3(SOCK.knee, pull, w)), k);
  },
  trikot(st, g) {
    const { bn } = st;
    // Trikot in die Hose: beide Hände vorn am Bund, stopfen im Wechsel, der Kopf schaut runter.
    for (const [s, ph] of [['L', 0], ['R', Math.PI]]) {
      const a = mix3(WAIST, WAIST_IN, 0.5 + 0.5 * Math.sin(g * 9 + ph));
      arm(bn, s, a[0], a[1], a[2]);
    }
    bn.head.rotation.x += 0.35;
  },
  zupfen(st, g) {
    const { bn } = st;
    // Luft ans Trikot: rechte Hand am Kragen, zieht dreimal nach vorn.
    const a = mix3(COLLAR, COLLAR_OUT, 0.5 - 0.5 * Math.cos(g * 13));
    arm(bn, 'R', a[0], a[1], a[2]);
    bn.head.rotation.x -= 0.1;
  },
  schweiss(st, g) {
    const { bn } = st;
    // Mit dem Unterarm über die Stirn, von innen nach außen.
    const a = mix3(BROW, BROW_OUT, smooth(0.3, 1, g));
    arm(bn, 'R', a[0], a[1], a[2]);
    bn.head.rotation.x += 0.12;
  },
  handschlag(st, g) {
    const { bn } = st;
    // Handschlag nach dem Spiel (render/handshake.js): rechte Hand (Knochen L) nach vorn, dreimal schütteln, kurzer Blick auf die Hände.
    const k = smooth(0, 0.3, g), r = 0.1 * Math.sin((g - 0.35) * 17) * smooth(0.3, 0.45, g) * (1 - smooth(0.95, 1.1, g));
    armTo(bn, 'L', HAND[0] + r, HAND[1], HAND[2] - r * 0.5, k);
    bn.spine.rotation.x += 0.07 * k;
    bn.head.rotation.x += 0.1 * k * (1 - smooth(0.5, 0.8, g));
  },
  // Mannschaftskreis vor dem Anpfiff (render/prelude.js): Arme über die Schultern der Nachbarn, Oberkörper vor, Kopf unten, leichtes Wippen.
  kreis(st, g) {
    const { bn } = st;
    arm(bn, 'L', ...HUDDLE);
    arm(bn, 'R', ...HUDDLE);
    bn.spine.rotation.x += 0.36 + 0.03 * Math.sin(g * 5);
    bn.head.rotation.x += 0.22;
    bn.head.rotation.y += 0.25 * Math.sin(g * 1.7);
  },
  // Seitenwahl: Der Schiedsrichter schnippt die Münze hoch, schaut ihr nach und fängt sie auf dem Handrücken.
  muenze(st, g) {
    const { bn } = st;
    const k = smooth(0, 0.25, g), up = smooth(0.35, 0.45, g) - smooth(0.6, 0.85, g), got = smooth(0.95, 1.1, g);
    armTo(bn, 'L', -0.75 - 0.35 * up, 0.05, -1.05 + 0.35 * up, k);
    armTo(bn, 'R', -0.7, -0.35, -1.15, got);
    bn.head.rotation.x += 0.3 * k - 0.6 * up;
  },
  reiben(st, g) {
    const { bn } = st;
    // Kalt: Hände vor der Brust reiben, dann hineinhauchen.
    const k = smooth(1, 1.25, g), r = 0.09 * Math.sin(g * 22) * (1 - k);
    const a = mix3(RUB, BLOW, k);
    arm(bn, 'L', a[0] + r, a[1], a[2]);
    arm(bn, 'R', a[0] - r, a[1], a[2]);
    bn.head.rotation.x += 0.2 * k;
    bn.spine.rotation.x += 0.06;
  },
  nacken(st, g) {
    const { bn } = st;
    // Nacken lockern: eine Hand am Hals, der Kopf rollt.
    arm(bn, 'R', ...NECK);
    bn.head.rotation.z += 0.32 * Math.sin(g * 3.5);
    bn.head.rotation.x += 0.18 * Math.cos(g * 3.5);
  },
  puste(st, g) {
    const { bn } = st;
    // Ausgepumpt: Hände auf die Knie, der Rücken hebt und senkt sich mit dem Atem.
    const k = smooth(0, 0.4, g);
    bn.spine.rotation.x += (KNEES.lean + 0.05 * Math.sin(g * 6)) * k;
    bn.head.rotation.x -= 0.25 * k;
    armTo(bn, 'L', ...KNEES.arm, k);
    armTo(bn, 'R', ...KNEES.arm, k);
    st.face = 'exhausted';
  },
  dehnenL(st, g) {
    const { bn, gesture } = st;
    // Aufwärmen, Oberschenkel dehnen: Standbein trägt, das andere Knie ist angewinkelt, die Hand der Seite hält
    // den Fuß am Gesäß, der andere Arm hält das Gleichgewicht (Winkel per Gitter-Suche: Hand am Fußgelenk).
    const hold = gesture === 'dehnenL' ? 'L' : 'R';
    const free = hold === 'L' ? 'R' : 'L';
    leg(bn, hold, DEHNEN.thigh, DEHNEN.knee, DEHNEN.foot);
    arm(bn, hold, ...DEHNEN.arm);
    arm(bn, free, -0.4, 0.6, -0.2);
    bn.spine.rotation.x += 0.05;
    bn.hips.position.y -= 0.02;
  },
  kreisen(st, g) {
    const { bn } = st;
    // Hüftkreisen: Hände in die Hüften, Stand breit, der Oberkörper beschreibt einen Kreis.
    arm(bn, 'L', 0.1, 0.55, -1.5);
    arm(bn, 'R', 0.1, 0.55, -1.5);
    bn.upperLegL.rotation.z = -0.12;
    bn.upperLegR.rotation.z = 0.12;
    bn.spine.rotation.x += 0.16 * Math.sin(g * 3.2);
    bn.spine.rotation.z += 0.16 * Math.cos(g * 3.2);
    bn.head.rotation.x -= 0.06 * Math.sin(g * 3.2);
  },
  armkreisen(st, g) {
    const { bn } = st;
    // Arme seitlich/vorn kreisen lassen, locker im Stand.
    const r = -g * 5;
    arm(bn, 'L', r, 0.12, 0);
    arm(bn, 'R', r, 0.12, 0);
    bn.spine.rotation.x -= 0.03;
  },
  hopser(st, g) {
    const { bn, model } = st;
    // Hopserlauf (Skippings): Knie hoch im Wechsel, ein kleiner Sprung je Schritt, Arme schwingen gegengleich.
    for (const [side, p] of [['L', model.phase], ['R', model.phase + Math.PI]]) {
      const up = Math.max(0, Math.sin(p));
      leg(bn, side, -0.15 - 0.95 * up, 0.25 + 1.0 * up, 0.2 * up);
      arm(bn, side, 0.9 * Math.cos(p) * (side === 'L' ? 1 : -1), 0.12, -0.7);
    }
    bn.hips.position.y += 0.07 * Math.abs(Math.sin(model.phase));
    bn.spine.rotation.x -= 0.04;
  },
  zaun(st, g) {
    const { bn } = st;
    // Beide Hände am Zaun auf Brusthöhe (Gitter-Suche, 0,8 cm), der Kopf schaut hin und her.
    arm(bn, 'L', -1.05, 0.05, -1.2);
    arm(bn, 'R', -1.05, 0.05, -1.2);
    bn.spine.rotation.x += 0.08;
    bn.head.rotation.y += Math.sin(g * 1.7) * 0.35;
  },
  unschuld(st, g) {
    const { bn } = st;
    // Foulender nach dem Pfiff, „war doch nichts“: beide offenen Hände vor der Brust, Achselzucken, Kopfschütteln.
    const k = smooth(0, 0.18, g);
    const w = Math.sin(g * 6) * 0.06;
    armTo(bn, 'L', UNSCHULD[0] + w, UNSCHULD[1], UNSCHULD[2], k);
    armTo(bn, 'R', UNSCHULD[0] - w, UNSCHULD[1], UNSCHULD[2], k);
    bn.head.rotation.y += Math.sin(g * 5) * 0.28 * k;
    bn.head.rotation.z += Math.sin(g * 2.5) * 0.1 * k;
    bn.spine.rotation.x -= 0.05 * k;
    st.face = 'surprised';
  },
  reklamieren(st, g) {
    const { bn } = st;
    // Gefoulter: Arme weit auseinander, „Schiri, das ist doch ein Foul!“ – Kopf zum Schiri, nickt scharf.
    const k = smooth(0, 0.2, g);
    const w = Math.sin(g * 7) * 0.08;
    armTo(bn, 'L', REKLAMIEREN[0] + w, REKLAMIEREN[1], REKLAMIEREN[2], k);
    armTo(bn, 'R', REKLAMIEREN[0] - w, REKLAMIEREN[1], REKLAMIEREN[2], k);
    bn.spine.rotation.x += 0.06 * k;
    bn.head.rotation.x += 0.05 * Math.sin(g * 7) * k;
    st.face = 'angry';
  },
  troesten(st, g) {
    const { bn, actS } = st;
    // Mitspieler legt dem Ausgeschlossenen die Hand auf die Schulter (Gitter-Suche auf die Schulter, actS = Seite).
    const k = smooth(0, 0.3, g);
    armTo(bn, actS > 0 ? 'R' : 'L', TROESTEN[0], TROESTEN[1], TROESTEN[2], k);
    armTo(bn, actS > 0 ? 'L' : 'R', 0.1, 0.55, -1.5, k); // andere Hand in der Hüfte
    bn.head.rotation.x += 0.25 * k;
    bn.spine.rotation.z += actS * 0.06 * k;
    st.face = 'sad';
  },
  kopfschuetteln(st, g) {
    const { bn } = st;
    // Roter Karte: eine Hand an den Kopf, die andere in der Hüfte, der Kopf schüttelt sich, Blick zu Boden.
    const k = smooth(0, 0.25, g);
    armTo(bn, 'R', -2.5, -0.4, -1.3, k);
    armTo(bn, 'L', 0.1, 0.55, -1.5, k);
    bn.head.rotation.x += 0.3 * k;
    bn.head.rotation.y += Math.sin(g * 6) * 0.3 * k;
    bn.spine.rotation.x += 0.12 * k;
    st.face = 'sad';
  },
  abgang(st, g) {
    const { bn } = st;
    // Langsam vom Platz: Kopf gesenkt, Schultern hängen, Arme schlaff.
    const k = smooth(0, 0.4, g);
    armTo(bn, 'L', 0.12, 0.14, -0.12, k);
    armTo(bn, 'R', 0.12, 0.14, -0.12, k);
    bn.spine.rotation.x += 0.2 * k;
    bn.head.rotation.x += 0.4 * k;
    bn.head.rotation.y += Math.sin(g * 1.4) * 0.12 * k;
    st.face = 'sad';
  },
  // Interview (render/interview.js): Der Reporter hält das Mikrofon in der Hand auf der Seite des Gastes; model.mic 0 – am eigenen Mund, 1 – beim
  // Gast (Gitter-Suche: Kopf des Mikrofons, 10 bis 12 cm vom Ziel). Die andere Hand hält den Block.
  mikro(st, g) {
    const { bn, model } = st, k = model.mic ?? 0, a = mix3(MIC_SELF, MIC_GUEST, k);
    arm(bn, 'R', ...a);
    arm(bn, 'L', -0.45, -0.25, -1.35);
    bn.head.rotation.y += 0.1 + 0.15 * k;
    bn.head.rotation.x += 0.05 * Math.sin(g * (k > 0.5 ? 1.6 : 6)); // spricht oder nickt
  },
  // Der Gast redet: beide Hände vor dem Bauch, mal hebt sich die eine, mal die andere, der Kopf geht mit.
  reden(st, g) {
    const { bn } = st, k = smooth(0, 0.3, g);
    for (const [s, w] of [['L', 0], ['R', 2.1]]) {
      const up = Math.max(0, Math.sin(g * 2.3 + w)) * Math.max(0, Math.sin(g * 0.9 + w * 2));
      armTo(bn, s, -0.42 - 0.45 * up, 0.12 + 0.25 * up, -1.25 + 0.25 * up, k);
    }
    bn.head.rotation.x += 0.05 * Math.sin(g * 6.5) * k;
    bn.head.rotation.y -= (0.1 + 0.16 * Math.sin(g * 1.3)) * k; // mal zum Reporter, mal in die Kamera
  },
  // Er hört zu: Hände in den Hüften, Blick zum Reporter, nickt ab und zu.
  zuhoeren(st, g) {
    const { bn } = st, k = smooth(0, 0.35, g);
    armTo(bn, 'L', 0.1, 0.55, -1.5, k);
    armTo(bn, 'R', 0.1, 0.55, -1.5, k);
    bn.head.rotation.y -= 0.25 * k;
    bn.head.rotation.x += 0.09 * Math.max(0, Math.sin(g * 2.4)) * Math.sin(g * 9) * k;
  },
  // Am Moderatorentisch (render/tvtable.js) hört er zu: beide Unterarme vorn auf der Platte, nickt ab und zu.
  tisch(st, g) {
    const { bn } = st, k = smooth(0, 0.35, g);
    armTo(bn, 'L', -0.55, 0.06, -1.05, k);
    armTo(bn, 'R', -0.55, 0.06, -1.05, k);
    bn.head.rotation.x += 0.08 * Math.max(0, Math.sin(g * 2.4)) * Math.sin(g * 9) * k;
  },
  // Schweigeminute: Kopf gesenkt, Hände vor dem Körper übereinander.
  stille(st) {
    const { bn } = st;
    arm(bn, 'L', -0.42, -0.34, -0.5);
    arm(bn, 'R', -0.42, -0.34, -0.5);
    bn.spine.rotation.x += 0.05;
    bn.head.rotation.x += 0.42;
    st.face = 'sad';
  },
  vorteil(st, g) {
    const { bn } = st;
    // Schiri: Vorteil – beide Arme nach vorn gestreckt, Handflächen nach unten, leicht schwenkend.
    const k = smooth(0, 0.15, g);
    const w = Math.sin(g * 4) * 0.07;
    armTo(bn, 'L', VORTEIL[0] + w, VORTEIL[1], VORTEIL[2], k);
    armTo(bn, 'R', VORTEIL[0] - w, VORTEIL[1], VORTEIL[2], k);
    bn.spine.rotation.x -= 0.05 * k;
  },
  karteGelb(st, g) {
    const { bn, gesture } = st;
    // Schiri: Karte hoch, der Arm gestreckt über den Kopf (Gitter-Suche: Faust über der Schulter), die Linke an der Hüfte.
    const k = smooth(0, 0.25, g);
    const w = Math.sin(g * 5) * 0.03;
    armTo(bn, 'R', KARTE[0] + w, KARTE[1], KARTE[2], k);
    armTo(bn, 'L', 0.1, 0.4, -1.1, k);
    bn.spine.rotation.x -= 0.07 * k;
    bn.head.rotation.x -= 0.1 * k;
    const card = bn[gesture === 'karteGelb' ? 'cardY' : 'cardR'];
    if (card) card.scale.setScalar(k > 0.05 ? 1 : HIDDEN);
  },
  fahne(st, g) {
    const { bn } = st;
    // Assistent: Fahne senkrecht hoch, die Linke bleibt unten.
    const k = smooth(0, 0.2, g);
    armTo(bn, 'R', KARTE[0], KARTE[1], KARTE[2], k);
    armTo(bn, 'L', 0.05, 0.12, -0.1, k);
  },
  tafel(st, g) {
    const { bn } = st;
    // Vierter Offizieller: die Tafel mit beiden Händen über dem Kopf.
    const k = smooth(0, 0.25, g);
    armTo(bn, 'L', -2.75, 0.3, -0.2, k);
    armTo(bn, 'R', -2.75, 0.3, -0.2, k);
  },
  notizbuch(st, g) {
    const { bn } = st;
    // Schiri nach der Karte: das Notizbuch vor der Brust in der Linken, die Rechte schreibt (Namen und Nummer).
    const k = smooth(0, 0.3, g);
    armTo(bn, 'L', BUCH_L[0], BUCH_L[1], BUCH_L[2], k);
    const sc = Math.sin(g * 14) * 0.015;
    armTo(bn, 'R', BUCH_R[0] + sc, BUCH_R[1], BUCH_R[2] + sc, k);
    bn.spine.rotation.x += 0.1 * k;
    bn.head.rotation.x += 0.38 * k;
    if (bn.book) bn.book.scale.setScalar(k > 0.05 ? 1 : HIDDEN);
  },
  dose(st, g) {
    const { bn } = st;
    // Edelfan am Zaun: die Dose in der Linken vor dem Bauch, die Rechte in der Hüfte, der Kopf folgt dem Spiel.
    const k = smooth(0, 0.3, g);
    armTo(bn, 'L', DOSE[0], DOSE[1], DOSE[2], k);
    armTo(bn, 'R', 0.1, 0.55, -1.5, k);
    bn.head.rotation.y += Math.sin(g * 0.9) * 0.14;
    bn.spine.rotation.z += Math.sin(g * 1.3) * 0.025;
    bn.hips.position.y += Math.sin(g * 2) * 0.004;
  },
  bier(st, g) {
    const { bn } = st;
    // Schluck aus der Dose: Hand von der Brust zum Mund (Gitter-Suche auf den Mund), Kopf in den Nacken, danach zurück.
    const up = smooth(0, 0.5, g) * (1 - smooth(1.9, 2.5, g));
    const a = mix3(DOSE, TRINKEN, up);
    arm(bn, 'L', a[0], a[1], a[2]);
    armTo(bn, 'R', 0.1, 0.55, -1.5, 1);
    bn.head.rotation.x -= 0.4 * up;
    bn.spine.rotation.x -= 0.06 * up;
  },
  dosejubel(st, g) {
    const { bn } = st;
    // Torjubel am Zaun: die Dose steht hoch über dem Kopf, die andere Hand winkt, er hüpft.
    const k = smooth(0, 0.15, g);
    armTo(bn, 'L', -2.9, 0.35 + Math.sin(g * 9) * 0.08, -0.15, k);
    armTo(bn, 'R', -2.8, 0.3 + Math.sin(g * 8) * 0.35, -0.2, k);
    bn.head.rotation.x -= 0.25 * k;
    bn.spine.rotation.x -= 0.08 * k;
    bn.hips.position.y += Math.abs(Math.sin(g * 6)) * 0.08 * k;
    st.face = 'happy';
  },
  punkt(st, g) {
    const { bn } = st;
    // Schiri: Elfmeter – der Arm zeigt gestreckt schräg nach unten zum Punkt, die andere Hand an der Hüfte.
    const k = smooth(0, 0.2, g);
    armTo(bn, 'R', PUNKT[0], PUNKT[1], PUNKT[2], k);
    armTo(bn, 'L', 0.1, 0.4, -1.1, k);
    bn.spine.rotation.x += 0.1 * k;
  },
  // Gesten im laufenden Spiel (talk.js). Deuten: Arm auf der Seite des Ziels (model.aim, rad aus Sicht der Figur), zwei kurze Stöße, Blick mit.
  deuten(st, g) {
    const { bn, model } = st, a = Math.atan2(Math.sin(model.aim ?? 0), Math.cos(model.aim ?? 0)), s = a < 0 ? 'L' : 'R';
    arm(bn, s, -1.42, Math.min(1.9, Math.abs(a)), -0.35 + 0.3 * Math.sin(g * 11));
    bn.head.rotation.y += Math.max(-1, Math.min(1, a));
  },
  // Aufrücken: beide Arme schieben die Mannschaft nach vorn.
  raus(st, g) {
    const k = 0.5 - 0.5 * Math.cos(g * 9);
    for (const s of ['L', 'R']) arm(st.bn, s, -1.5 - 0.2 * k, 0.45, -1.9 + 1.75 * k);
  },
  // Ruhe: beide Hände flach vor dem Bauch, drücken nach unten.
  ruhig(st, g) {
    const w = 0.16 * Math.sin(g * 8);
    for (const s of ['L', 'R']) arm(st.bn, s, -0.95 + w, 0.3, -0.35 - w);
  },
  // Verstanden, gut gemacht: Daumen hoch.
  daumen(st, g) {
    arm(st.bn, 'R', -2.0, 0.35, -0.45);
    st.bn.head.rotation.x += 0.08 * Math.sin(g * 9);
  },
  // Klatschen vor der Brust: Hände 6 bis 48 cm auseinander (Gitter-Suche an der Figur, unter 1 cm).
  klatschen(st, g) {
    const a = mix3([-0.65, -0.55, -0.7], [-0.45, -0.1, -1.25], Math.abs(Math.sin(g * 11)));
    for (const s of ['L', 'R']) arm(st.bn, s, a[0], a[1], a[2]);
    st.face = 'happy';
  },
  // „Ich war doch frei!“: beide Arme fliegen hoch und fallen an die Hüfte.
  frust(st, g) {
    const { bn } = st, k = smooth(0, 0.2, g) * (1 - smooth(0.6, 0.95, g));
    for (const s of ['L', 'R']) armTo(bn, s, -1.0, 1.7, -0.25, k);
    bn.head.rotation.x -= 0.2 * k;
    st.face = 'angry';
  },
  // „Mein Fehler“: ein Arm ruhig hoch, Kopf gesenkt.
  sorry(st) {
    arm(st.bn, 'R', -2.75, 0.3, -0.25);
    st.bn.head.rotation.x += 0.2;
    st.face = 'sad';
  },
});
GESTEN.dehnenR = GESTEN.dehnenL;
GESTEN.karteRot = GESTEN.karteGelb;

// Gesten bei Vorfällen, Aufwärmen, Schiri und Fan (gesture); jede beginnt bei null (model.gestT zählt hoch).
export function gestureLayer(st) {
  const { bn, model, dt, gesture, state, dive } = st;
  if (gesture && (state === 'normal' || (state === 'recover' && gesture === 'reklamieren')) && !dive) {
    if (model.gestName !== gesture) (model.gestName = gesture), (model.gestT = 0); // jede Geste beginnt bei null
    model.gestT = (model.gestT ?? 0) + (dt ?? 0);
    const g = model.gestT;
    GESTEN[gesture]?.(st, g);
  } else (model.gestT = 0), (model.gestName = null);
}

// Knierutscher: auf die Knie, Unterschenkel flach nach hinten, Oberkörper zurück (w = Anteil).
function kneel({ model, bn }, w) {
  const base = w < 1 ? snapPose(model) : null;
  bn.hips.position.y = 0.46;
  bn.hips.rotation.set(0, 0, 0);
  leg(bn, 'L', -0.05, 1.5, 0.6);
  leg(bn, 'R', -0.05, 1.5, 0.6);
  bn.spine.rotation.set(-0.35, 0, 0);
  bn.head.rotation.x = -0.35;
  arm(bn, 'L', -2.8, 0.3, -0.2);
  arm(bn, 'R', -2.8, 0.3, -0.2);
  if (base) mixPose(model, base, w);
}

// Torjubel – jeder hat seinen eigenen (t = model.phase bzw. joy.js joyTime).
const JUBEL = table({
  flugzeug(st, t) {
    const { bn } = st;
    arm(bn, 'L', 0, 1.45, 0);
    arm(bn, 'R', 0, 1.45, 0);
    bn.spine.rotation.z = Math.sin(t * 0.8) * 0.25;
    bn.spine.rotation.x = 0.1;
  },
  faust(st, t) {
    const { bn } = st;
    arm(bn, 'R', -2.6 + Math.sin(t * 3) * 0.3, 0.15, -0.6);
    arm(bn, 'L', -0.2, 0.3, -1.2);
    if (!MOTION.joy) bn.hips.position.y += Math.abs(Math.sin(t * 3)) * 0.06;
  },
  tanz(st, t) {
    const { bn } = st;
    arm(bn, 'L', -2.4 + Math.sin(t * 4) * 0.7, 0.35, -0.3);
    arm(bn, 'R', -2.4 - Math.sin(t * 4) * 0.7, 0.35, -0.3);
    if (!MOTION.joy) bn.hips.position.y += Math.abs(Math.sin(t * 4)) * 0.12;
    bn.spine.rotation.x = -0.12;
  },
  rutscher(st, t) {
    const { bn, speed } = st;
    if (speed > 1.5 && !MOTION.joy) kneel(st, 1);
    else {
      arm(bn, 'L', -2.8, 0.3, -0.2);
      arm(bn, 'R', -2.8, 0.3, -0.2);
    }
  },
  trikot(st, t) {
    const { bn } = st;
    // Trikot über den Kopf, die Hände halten es oben fest.
    arm(bn, 'L', -2.75, 0.2, -1.25);
    arm(bn, 'R', -2.75, 0.2, -1.25);
    bn.spine.rotation.x = -0.12;
    if (!MOTION.joy || st.model.joy.s > st.model.joy.T * 0.6) bn.hood.scale.setScalar(1); // erst wenn die Hände oben sind
  },
  ohr(st, t) {
    const { bn } = st;
    // Hand ans Ohr: „Ich hör nix!" – zu den Zuschauern gedreht, Oberkörper geneigt.
    arm(bn, 'R', -2.3, -0.4, -2.0); // Hand am Ohr (Gitter-Suche, 1 cm)
    arm(bn, 'L', -0.35, 1.15, -0.25);
    bn.spine.rotation.z = -0.18 + Math.sin(t * 2) * 0.05;
    bn.head.rotation.z = -0.22;
  },
  ruecken(st, t) {
    const { bn } = st;
    // Daumen über die Schultern auf Name und Nummer hinten.
    arm(bn, 'L', -2.6, -1.2, -2.2); // Hand hinter der Schulter (Gitter-Suche, 2 cm)
    arm(bn, 'R', -2.6, -1.2, -2.2);
    bn.spine.rotation.x = -0.18;
    bn.head.rotation.x = -0.35;
  },
  brust(st, t) {
    const { bn } = st;
    // Faust schlägt aufs Wappen, die andere Hand ballt sich.
    arm(bn, 'L', -1.15 - Math.max(0, Math.sin(t * 5)) * 0.3, -0.05, -2.45);
    arm(bn, 'R', -0.6, 0.55, -1.4);
    bn.spine.rotation.x = -0.1;
    bn.head.rotation.x = -0.3;
  },
  umarmen(st, t) {
    const { bn } = st;
    // Traube um den Torschützen: Arme um ihn herum, alle hüpfen.
    arm(bn, 'L', -1.7, 0.75, -0.9);
    arm(bn, 'R', -1.7, 0.75, -0.9);
    if (!MOTION.joy) bn.hips.position.y += Math.abs(Math.sin(t * 6)) * 0.09;
    bn.spine.rotation.x = 0.12;
  },
  hinterher(st, t) {
    const { bn } = st;
    // Zum Torschützen laufen, ein Arm oben.
    arm(bn, 'R', -2.9, 0.25, -0.15);
  },
  schrei(st, t) {
    const { bn } = st;
    // Elfmeter verwandelt: die Anspannung fällt ab – beide Fäuste geballt an die Hüften gezogen, Kopf in den Nacken, Schrei.
    arm(bn, 'L', -0.55 + Math.sin(t * 6) * 0.08, 0.45, -1.9);
    arm(bn, 'R', -0.55 - Math.sin(t * 6) * 0.08, 0.45, -1.9);
    bn.spine.rotation.x = -0.2;
    bn.head.rotation.x = -0.5;
    if (!MOTION.joy) bn.hips.position.y += Math.abs(Math.sin(t * 5)) * 0.07;
  },
});

// Torjubel (celebrate) bzw. Gegentor (sad).
export function celebrateLayer(st) {
  const { model, bn, celebrate, sad } = st, J = MOTION.joy ? model.joy : null;
  if (celebrate) {
    const t = J ? joyTime(J, celebrate) : model.phase;
    st.face = 'happy';
    bn.head.rotation.x = -0.25;
    JUBEL[celebrate]?.(st, t);
  } else if (sad) {
  // Gegentor: Kopf runter, Schultern hängen, Hände in die Hüften.
  bn.spine.rotation.x = 0.16;
  bn.head.rotation.x = 0.4;
  arm(bn, 'L', 0.1, 0.55, -1.5);
  arm(bn, 'R', 0.1, 0.55, -1.5);
  st.face = 'sad';
  }
  if (!J) return;
  joyBlend(model);
  if (J.knee > 0) kneel(st, smooth(0, 1, J.knee));
  else if (J.y > 0) (bn.hips.position.y += J.y), (bn.footL.rotation.x += 2.5 * J.y), (bn.footR.rotation.x += 2.5 * J.y); // in der Luft hängen die Spitzen
}
