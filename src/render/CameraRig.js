import * as THREE from 'three';

// Hochformat: Abstand unter der vorderen Linie (m) und Anteil der Bildhöhe für die Bedienleiste unten.
const PORTRAIT_FOOT = 1.2;
const PORTRAIT_BAR = 0.1;
// Vorausschau: Einblendrate (1/s) der Verschiebung; ≈ 1 s bis sie nach einem Wechsel der Spielrichtung steht.
const LEAD_RATE = 1.2;
// Flugrichtung des Balls: Sekunden Vorlauf und größte Verschiebung (m).
const VEL_LEAD = 0.2;
const VEL_LEAD_MAX = 6;
// Kameraregie: kleinster und größter Ausschnitt (Anteil der Spielkamera), wie schnell sie heranfährt (1/s) und welcher Anteil der Bildhöhe
// oben von der Anzeigetafel und unten von den Knöpfen verdeckt ist (an der Seite nachgemessen, Handy quer). Spielwerte.
const FRAME_MIN = 0.4;
const FRAME_MAX = 1.12;
const FRAME_RATE = 3.5;
const FRAME_HUD = { top: 0.15, bottom: 0.13 };

// Orthografische Seitenansicht (~20° Neigung, TV-Perspektive). Die Kameraposition wird im Kameraraum auf das
// Texelraster gerastet, damit die Pixel beim Scrollen nicht flimmern.
export class CameraRig {
  constructor({ viewHeight = 12.5, offset = new THREE.Vector3(0, 8, 22) } = {}) {
    this.viewHeight = viewHeight;
    this.offset = offset;
    // near < 0: Parallelprojektion – Boden vor der Kameraposition (Hochformat, Großfeld) wird nicht
    // abgeschnitten. Die Tiefe ab der Kamera (Dunst, Himmel im Shader) bleibt für alles andere gleich.
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -40, 160);
    this.camera.position.copy(offset);
    this.camera.lookAt(0, 0, 0);
    this.target = new THREE.Vector3();
    this.internalHeight = 300;
    this._inv = new THREE.Quaternion();
    this._p = new THREE.Vector3();
  }

  resize(internalWidth, internalHeight) {
    this.internalHeight = internalHeight;
    this.screen = { w: internalWidth, h: internalHeight };
    this.camera.clearViewOffset();
    const aspect = internalWidth / internalHeight;
    // Hochformat (Handy): weiter rauszoomen, damit genug Spielfeld in die Breite passt.
    const h = ((aspect < 1 && this.viewHeightPortrait ? this.viewHeightPortrait : this.viewHeight) / 2) * Math.max(1, 1.0 / aspect);
    // Hochformat: Das Bild ist viel höher als der Platz tief. Statt unter dem Platz eine leere Fläche
    // zu zeigen (Großfeld: nur Himmelfarbe), sitzt die vordere Linie knapp über der Bedienleiste –
    // oben bekommt die Kulisse den Platz.
    let bottom = -h;
    if (aspect < 1 && this.depth) {
      const tilt = this.offset.y / this.offset.length();
      const near = this.depth * tilt + PORTRAIT_FOOT + 2 * h * PORTRAIT_BAR;
      if (near < h) bottom = -near;
    }
    Object.assign(this.camera, { left: -h * aspect, right: h * aspect, top: bottom + 2 * h, bottom });
    this.base = { left: -h * aspect, right: h * aspect, top: bottom + 2 * h, bottom };
    this.zoomApplied = null; // neuer Ausschnitt: Zoom beim nächsten Bild wieder anwenden
    this.camera.updateProjectionMatrix();
  }

  // Eröffnungsbild (Heimspiel im ausgebauten Stadion, render/venues/stands.js): erst weit draußen mit Blick auf die Ränge,
  // dann in dur Sekunden auf die Spielkamera zoomen. Nur Darstellung.
  startIntro(dur = 3.5, scale = 5, lookZ = -30) {
    this.intro = { t: 0, dur, scale, lookZ };
  }

  stepIntro(dt) {
    const it = this.intro;
    if (!it || !this.base) return 0;
    it.t += dt;
    const u = Math.min(1, it.t / it.dur);
    const w = u < 0.25 ? 1 : (1 - (u - 0.25) / 0.75) ** 3; // kurz stehen, dann sanft heran
    const f = 1 + (it.scale - 1) * w;
    const b = this.base;
    Object.assign(this.camera, { left: b.left * f, right: b.right * f, top: b.top * f, bottom: b.bottom * f });
    this.camera.updateProjectionMatrix();
    if (u >= 1) this.intro = null;
    return it.lookZ * w;
  }

  // Zweite Perspektive für die Tor-Wiederholung (sim/highlights.js): Dieselbe Kamera schaut um turn (rad) um die Hochachse gedreht und
  // um den Faktor lift höher aufs Geschehen, mit festem Ausschnitt zoom. Ohne Angaben zurück auf die Spielkamera.
  setAngle(turn = 0, lift = 1, zoom = 1) {
    this.home ??= this.offset.clone();
    this.offset.copy(this.home).multiply(new THREE.Vector3(1, lift, 1)).applyAxisAngle(new THREE.Vector3(0, 1, 0), turn);
    this.camera.position.copy(this.offset);
    this.camera.lookAt(0, 0, 0);
    this.turned = turn !== 0;
    this.zoomNow = zoom;
    this.snap = true;
  }

  // Näher heran (f < 1) oder zurück (f = 1), weich mit rate (1/s) – z. B. beim Elfmeter auf den Schützen (render/mood.js).
  setZoom(f = 1, rate = 2.5) {
    this.zoomWant = f;
    this.zoomRate = rate;
  }

  stepZoom(dt) {
    if (this.intro || !this.base) return;
    const want = this.zoomWant ?? 1;
    const now = this.zoomNow ?? 1;
    if (Math.abs(want - now) < 1e-4 && this.zoomApplied === now) return;
    const z = Math.abs(want - now) < 1e-3 ? want : now + (want - now) * (1 - Math.exp(-dt * (this.zoomRate ?? 2.5)));
    this.zoomNow = z;
    this.zoomApplied = z;
    const b = this.base;
    Object.assign(this.camera, { left: b.left * z, right: b.right * z, top: b.top * z, bottom: b.bottom * z });
    this.camera.updateProjectionMatrix();
  }

  // ahead: Spielrichtung des Ballbesitzers (+1/-1, 0 = Richtung beibehalten), lead: Anteil der halben Bildbreite, um den der
  // Ball hinter der Bildmitte liegt (Vorausschau, nur Großfeld/Stadion; langsam geglättet, damit ein Ballverlust nicht ruckt).
  follow(x, z, dt, bounds, ahead = 0, lead = 0, vx = 0) {
    const look = this.stepIntro(dt);
    this.stepZoom(dt);
    const halfW = this.camera.right;
    if (ahead) this.aheadDir = ahead;
    const wantLead = (this.aheadDir ?? 0) * lead * halfW;
    this.leadX = (this.leadX ?? 0) + (wantLead - (this.leadX ?? 0)) * (1 - Math.exp(-dt * LEAD_RATE));
    const maxX = Math.max(0, bounds.x - halfW);
    // Mit Vorausschau (lead > 0) zusätzlich ein Stück in Flugrichtung des Balls: Die Kamera hängt dem Ball sonst um ≈ vx/4 hinterher
    // (Folgerate 4/s) – lange Pässe auf dem Großfeld (bis 24 m/s) liefen aus dem Bild (gemessen: Ball 7 % der Spielzeit nicht im Bild).
    const flight = lead > 0 ? Math.max(-VEL_LEAD_MAX, Math.min(VEL_LEAD_MAX, vx * VEL_LEAD)) : 0;
    // Gedrehte Kamera (setAngle): direkt am Ball, die Grenzen gelten nur für den Blick von der Seite.
    const tx = this.turned ? x : Math.max(-maxX, Math.min(maxX, x + this.leadX + flight));
    const tz = this.turned ? z : Math.max(-bounds.z, Math.min(bounds.z, z * 0.35)) + look;
    const k = this.intro || this.snap ? 1 : 1 - Math.exp(-dt * 4); // snap: Bildschnitt, sofort am Ball
    this.place(tx, tz, k);
  }

  // Einstellung der Kameraregie (cameraplan.js): Mitte (x, z) und Größe (w breit, d tief) eines Ausschnitts in Metern. Der Zoom ergibt sich daraus auf
  // jedem Bildschirm (mindestens min), genutzt wird nur die Fläche zwischen Anzeigetafel und Knopfleiste. Passt der Ausschnitt in der Breite nicht
  // (Hochformat), bleibt der Punkt key im Bild. cut: Schnitt.
  frame({ x, z, w, d, key, min = FRAME_MIN }, dt, cut = false) {
    const b = this.base, tilt = this.offset.y / this.offset.length(), free = 1 - FRAME_HUD.top - FRAME_HUD.bottom;
    const fit = Math.max(w / (b.right - b.left), (d * tilt) / ((b.top - b.bottom) * free));
    this.setZoom(Math.max(min, Math.min(FRAME_MAX, fit)), FRAME_RATE);
    if (cut) this.zoomNow = this.zoomWant;
    this.stepZoom(dt);
    const room = b.right * this.zoomWant - 2;
    if (key && w / 2 > room) x = Math.max(key.x - room, Math.min(key.x + room, x));
    // Hochformat: Die Bildmitte liegt über der Kameramitte (resize).
    const { top, bottom } = this.camera, mid = bottom + (top - bottom) * (FRAME_HUD.bottom + free / 2);
    this.place(x, z + mid / tilt, cut || this.snap ? 1 : 1 - Math.exp(-dt * 4));
  }

  // Lage eines Punkts im Bild (0…1, von links oben), nur für den Blick von der Seite; y: Höhe über dem Boden.
  screenOf(x, z, y = 0) {
    const { right, top, bottom } = this.camera, len = this.offset.length();
    const up = (this.target.z - z) * (this.offset.y / len) + y * (this.offset.z / len);
    return { x: (x - this.target.x) / (2 * right) + 0.5, y: (top - up) / (top - bottom) };
  }

  sees(x, z) {
    const at = this.screenOf(x, z);
    return at.x > 0 && at.x < 1 && at.y > 0 && at.y < 1;
  }

  place(tx, tz, k) {
    this.snap = false;
    this.target.x += (tx - this.target.x) * k;
    this.target.z += (tz - this.target.z) * k;

    // Ein internes Pixel in Metern – aus dem tatsächlichen Kamerafenster, auch im Hochformat.
    const view = this.camera.view?.enabled ? this.camera.view : null;
    const texel = (this.camera.top - this.camera.bottom) / (view ? (this.internalHeight * view.fullHeight) / view.height : this.internalHeight);
    const q = this.camera.quaternion;
    this._inv.copy(q).invert();
    const p = this._p.copy(this.target).applyQuaternion(this._inv);
    p.x = Math.round(p.x / texel) * texel;
    p.y = Math.round(p.y / texel) * texel;
    p.applyQuaternion(q);
    this.camera.position.copy(p).add(this.offset);
  }
}
