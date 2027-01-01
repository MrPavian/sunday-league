import { pixelTexture } from './materials.js';
import { cameraViewHeight, currentQuality, LADDER, QUALITY } from './quality.js';
import { endWallX } from '../sim/players.js';

// Texeldichte des Bodens: so fein wie die Bildschirmpixel der niedrigsten Stufe der Plattform (die
// Automatik kann im Spiel herunterschalten – feiner als der Bildschirm flimmert der Boden beim Schwenk,
// weil die Textur ohne Mipmaps pixelgenau abgetastet wird). Vorher fest 12 Texel/m: auf dem 7er-Rasen
// ≈ 2,3 Bildschirmpixel je Texel, gröber als die Figuren. Obergrenze für den Speicher: 3,2 Mio. Texel
// (≈ 13 MB auf der GPU; Großfeld dann ≈ 17 Texel/m).
export const GROUND_TEXELS_MAX = 3_200_000;
export function groundTexels(width, depth, viewHeight) {
  const ladder = LADDER[currentQuality().platform] ?? LADDER.pc;
  const minHeight = Math.min(...ladder.map((id) => QUALITY[id].internalHeight));
  const screen = Math.floor(minHeight / cameraViewHeight(viewHeight));
  const budget = Math.floor(Math.sqrt(GROUND_TEXELS_MAX / (width * depth)));
  return Math.max(12, Math.min(24, screen, budget));
}

// Asphalt mit Flicken, Rissen, Ölflecken, Parkbuchten und einer
// Kreide-Mittellinie, die Kinder draufgemalt haben.
export function makeAsphaltTexture(rng, { width, depth, texelsPerMeter = 12, base = [100, 102, 106], paint = [206, 204, 190] }) {
  const W = Math.round(width * texelsPerMeter);
  const H = Math.round(depth * texelsPerMeter);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(W, H);
  const data = img.data;
  const toPx = (x) => Math.round((x + width / 2) * texelsPerMeter);
  const toPy = (z) => Math.round((z + depth / 2) * texelsPerMeter);

  for (let i = 0; i < W * H; i++) {
    const n = (rng.next() - 0.5) * 14;
    // Gealterter Asphalt (Albedo um 0,12–0,15, hergeleitet aus gängigen Werten 0,05–0,10 frisch, 0,10–0,15 gealtert);
    // vorher 78/80/84 ≈ 0,08 – wirkte schwarz (Nutzerbefund 2026-11-04).
    data[i * 4] = base[0] + n;
    data[i * 4 + 1] = base[1] + n;
    data[i * 4 + 2] = base[2] + n;
    data[i * 4 + 3] = 255;
  }
  const put = (px, py, r, g, b, a = 1) => {
    if (px < 0 || py < 0 || px >= W || py >= H) return;
    const i = (py * W + px) * 4;
    data[i] = data[i] * (1 - a) + r * a;
    data[i + 1] = data[i + 1] * (1 - a) + g * a;
    data[i + 2] = data[i + 2] * (1 - a) + b * a;
  };

  // Ausgebesserte Flicken (dunkler, rechteckig), so viel dunkler wie vor dem Aufhellen des Asphalts (62 zu 78, jetzt 79 zu 100);
  // unter Laternenlicht waren sie sonst schwarze Rechtecke. Das Korn des Asphalts bleibt sichtbar.
  for (let k = 0; k < 14; k++) {
    const px = rng.int(0, W - 40);
    const py = rng.int(0, H - 30);
    const w = rng.int(12, 40);
    const h = rng.int(8, 28);
    for (let y = py; y < py + h; y++) for (let x = px; x < px + w; x++) put(x, y, 68, 70, 74, 0.65);
  }
  // Ölflecken
  for (let k = 0; k < 18; k++) {
    const cx = rng.int(0, W);
    const cy = rng.int(0, H);
    const r = rng.int(3, 9);
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r && rng.next() > 0.2) put(cx + x, cy + y, 50, 50, 56, 0.6);
  }
  // Risse (Random Walk)
  for (let k = 0; k < 26; k++) {
    let x = rng.int(0, W);
    let y = rng.int(0, H);
    let dir = rng.next() * Math.PI * 2;
    const steps = rng.int(20, 90);
    for (let s = 0; s < steps; s++) {
      put(Math.round(x), Math.round(y), 40, 41, 44, 0.9);
      dir += (rng.next() - 0.5) * 0.9;
      x += Math.cos(dir);
      y += Math.sin(dir);
    }
  }
  // Parkbuchten an beiden Längsseiten
  const line = (x0, z0, x1, z1, r, g, b, a, wobble = 0) => {
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) * texelsPerMeter));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const ox = wobble ? (rng.next() - 0.5) * wobble : 0;
      const px = toPx(x0 + (x1 - x0) * t + ox);
      const py = toPy(z0 + (z1 - z0) * t + ox);
      put(px, py, r, g, b, a);
      put(px + 1, py, r, g, b, a);
      put(px, py + 1, r, g, b, a);
    }
  };
  for (const side of [-1, 1]) {
    for (let x = -19.2; x <= 19.2; x += 3.2) line(x, side * 11.3, x, side * 16, ...paint, 0.85);
    line(-19.2, side * 11.3, 19.2, side * 11.3, ...paint, 0.35);
  }
  // Kreide: Mittellinie, Mittelkreis, Torlinien
  line(0, -10, 0, 10, 235, 235, 240, 0.7, 0.08);
  for (let a = 0; a < Math.PI * 2; a += 0.05) {
    const x = Math.cos(a) * 3;
    const z = Math.sin(a) * 3;
    line(x, z, x, z, 235, 235, 240, 0.7, 0.1);
  }
  for (const s of [-1, 1]) line(s * 18, -1.6, s * 18, 1.6, 235, 235, 240, 0.6, 0.06);

  ctx.putImageData(img, 0, 0);
  return pixelTexture(canvas);
}

export function makeSignTexture(text, { bg = '#1f5e3a', fg = '#f4e9c8' } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 20;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 128, 20);
  ctx.fillStyle = fg;
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 64, 11);
  return pixelTexture(canvas);
}

export function makeShutterTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  for (let y = 0; y < 32; y++) {
    ctx.fillStyle = y % 3 === 0 ? '#6f757a' : '#9aa0a4';
    ctx.fillRect(0, y, 32, 1);
  }
  return pixelTexture(canvas);
}

// Gemeinsamer Pixel-Maler für Bodentexturen (Weltkoordinaten → Texel).
// deep: Linien in der Tiefe so viele Texel stärker. Durch den schrägen Blick kommt dort auf drei bis vier Texel nur ein Bildpunkt – mit
// zwei Texeln rissen die Linien auf dem Großfeld und im Stadion (Mittelkreis und Strafraum gestrichelt).
function painter(rng, { width, depth, texelsPerMeter = 12, base, noise = 14, deep = 0 }) {
  const W = Math.round(width * texelsPerMeter);
  const H = Math.round(depth * texelsPerMeter);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(W, H);
  const data = img.data;
  for (let i = 0; i < W * H; i++) {
    const n = (rng.next() - 0.5) * noise;
    data[i * 4] = base[0] + n;
    data[i * 4 + 1] = base[1] + n;
    data[i * 4 + 2] = base[2] + n;
    data[i * 4 + 3] = 255;
  }
  const px = (x) => Math.round((x + width / 2) * texelsPerMeter);
  const py = (z) => Math.round((z + depth / 2) * texelsPerMeter);
  const put = (x, y, [r, g, b], a = 1) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 4;
    data[i] = data[i] * (1 - a) + r * a;
    data[i + 1] = data[i + 1] * (1 - a) + g * a;
    data[i + 2] = data[i + 2] * (1 - a) + b * a;
  };
  const blob = (x, z, radius, color, a = 0.6, density = 0.8) => {
    const r = Math.round(radius * texelsPerMeter);
    const cx = px(x);
    const cy = py(z);
    for (let y = -r; y <= r; y++)
      for (let xx = -r; xx <= r; xx++) if (xx * xx + y * y <= r * r && rng.next() < density) put(cx + xx, cy + y, color, a);
  };
  const line = (x0, z0, x1, z1, color, a = 0.85, wobble = 0, thick = 2) => {
    const more = thick > 1 ? deep / 2 : 0;
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) * texelsPerMeter));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const o = wobble ? (rng.next() - 0.5) * wobble : 0;
      const X = px(x0 + (x1 - x0) * t + o);
      const Y = py(z0 + (z1 - z0) * t + o);
      if (rng.next() < 0.08) continue; // abgenutzt
      for (let dy = -more; dy < thick + more; dy++) for (let dx = 0; dx < thick; dx++) put(X + dx, Y + dy, color, a);
    }
  };
  const circle = (x, z, r, color, a, from = 0, to = Math.PI * 2) => {
    const steps = Math.ceil(r * (to - from) * texelsPerMeter);
    for (let s = 0; s <= steps; s++) {
      const ang = from + ((to - from) * s) / steps;
      line(x + Math.cos(ang) * r, z + Math.sin(ang) * r, x + Math.cos(ang) * r, z + Math.sin(ang) * r, color, a);
    }
  };
  // Großflächige Farbverläufe: glattes Rauschen auf einem groben Gitter (scale in m).
  const tint = (scale, colorA, colorB, strength = 0.5) => {
    const gw = Math.ceil(width / scale) + 2;
    const gh = Math.ceil(depth / scale) + 2;
    const grid = Array.from({ length: gw * gh }, () => rng.next());
    const g = (i, j) => grid[Math.min(gh - 1, j) * gw + Math.min(gw - 1, i)];
    const smooth = (t) => t * t * (3 - 2 * t);
    const per = scale * texelsPerMeter;
    for (let y = 0; y < H; y++) {
      const fy = y / per;
      const j = Math.floor(fy);
      const ty = smooth(fy - j);
      for (let x = 0; x < W; x++) {
        const fx = x / per;
        const i = Math.floor(fx);
        const tx = smooth(fx - i);
        const v = (g(i, j) * (1 - tx) + g(i + 1, j) * tx) * (1 - ty) + (g(i, j + 1) * (1 - tx) + g(i + 1, j + 1) * tx) * ty;
        const c = colorA.map((a, k) => a + (colorB[k] - a) * v);
        put(x, y, c, strength);
      }
    }
  };
  // Einzelne Pixel: Gänseblümchen, Steinchen.
  const speckle = (count, colors, area = null) => {
    for (let k = 0; k < count; k++) {
      const x = area ? px(rng.range(area[0], area[1])) : rng.int(0, W - 1);
      const y = area ? py(rng.range(area[2], area[3])) : rng.int(0, H - 1);
      put(x, y, colors[k % colors.length], 1);
    }
  };
  // Grasbüschel: kurze senkrechte Striche in dunklerem Grün.
  const tufts = (count, color, a = 0.7) => {
    for (let k = 0; k < count; k++) {
      const x = rng.int(0, W - 1);
      const y = rng.int(1, H - 1);
      put(x, y, color, a);
      put(x, y - 1, color, a * 0.8);
      if (rng.next() < 0.5) put(x + 1, y, color, a * 0.6);
    }
  };
  const finish = () => {
    ctx.putImageData(img, 0, 0);
    return pixelTexture(canvas);
  };
  // Jedes Texel mit Weltkoordinaten: fn(x, z) liefert [Farbe, Deckkraft] oder nichts.
  const field = (fn) => {
    for (let y = 0; y < H; y++) {
      const z = (y + 0.5) / texelsPerMeter - depth / 2;
      for (let x = 0; x < W; x++) {
        const r = fn((x + 0.5) / texelsPerMeter - width / 2, z);
        if (r) put(x, y, r[0], r[1]);
      }
    }
  };
  // Helligkeit je Texel malnehmen: fn(X, Y, x, z) liefert den Faktor.
  const shade = (fn) => {
    for (let y = 0; y < H; y++) {
      const z = (y + 0.5) / texelsPerMeter - depth / 2;
      for (let x = 0; x < W; x++) {
        const k = fn(x, y, (x + 0.5) / texelsPerMeter - width / 2, z), i = (y * W + x) * 4;
        if (k !== 1) for (let c = 0; c < 3; c++) data[i + c] *= k;
      }
    }
  };
  return { put, blob, line, circle, tint, speckle, tufts, field, shade, finish, W, H, px, py, tpm: texelsPerMeter };
}

// Betonplatten im Hinterhof: Fugen, Unkraut, Kreide-Hüpfkästchen.
// scene (Gegnerplätze, venues/looks.js): Klinkerhof mit rotem Pflaster, Plattenbau mit Asphalt, Fußballkäfig mit Kunststoffbelag und Linien.
const YARD_FLOOR = { klinker: [[132, 104, 90], [98, 76, 66], 0.75], platte: [[112, 113, 116], [94, 95, 98], 3], kaefig: [[70, 112, 98], [64, 104, 91], 3] };
export function makeConcreteTexture(rng, { width, depth, scene, pitch }) {
  const [base, joint, slab] = YARD_FLOOR[scene] ?? [[128, 126, 120], [92, 90, 86], 1.5];
  const p = painter(rng, { width, depth, base, noise: 12 });
  for (let x = -width / 2; x <= width / 2; x += slab) p.line(x, -depth / 2, x, depth / 2, joint, 0.8, 0, 1);
  for (let z = -depth / 2; z <= depth / 2; z += slab) p.line(-width / 2, z, width / 2, z, joint, 0.8, 0, 1);
  if (scene === 'kaefig') {
    const { wallX: wx, halfWidth: hw } = pitch;
    for (const s of [-1, 1]) for (let r = 0; r < 3.4; r += 0.07) p.circle(s * wx, 0, r, [150, 74, 62], 0.55, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2); // roter Torraum
    for (const s of [-1, 1]) p.circle(s * wx, 0, 3.4, [236, 236, 230], 0.8, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2);
    p.line(0, -hw, 0, hw, [236, 236, 230], 0.8);
    p.circle(0, 0, 2, [236, 236, 230], 0.8);
    return p.finish();
  }
  for (let k = 0; k < 40; k++) {
    // Unkraut in den Fugen
    const x = Math.round(rng.range(-width / 2, width / 2) / slab) * slab;
    const z = rng.range(-depth / 2, depth / 2);
    p.blob(x, z, 0.12, [86, 120, 62], 0.9, 0.7);
  }
  for (let k = 0; k < 10; k++) p.blob(rng.range(-width / 2, width / 2), rng.range(-depth / 2, depth / 2), rng.range(0.3, 0.8), [104, 102, 98], 0.5);
  // Hüpfkästchen am Rand
  const hx = -5;
  const hz = 5.2;
  for (let i = 0; i < 6; i++) {
    const x = hx + i * 0.6;
    p.line(x, hz, x + 0.6, hz, [236, 230, 240], 0.7);
    p.line(x, hz + 0.6, x + 0.6, hz + 0.6, [236, 230, 240], 0.7);
    p.line(x, hz, x, hz + 0.6, [236, 230, 240], 0.7);
  }
  p.line(hx + 3.6, hz, hx + 3.6, hz + 0.6, [236, 230, 240], 0.7);
  p.line(-0.05, -6, -0.05, 6, [240, 236, 200], 0.55, 0.06);
  return p.finish();
}

// Parkwiese: ungleichmäßiges Grün, Klee, Gänseblümchen, kahle Stellen vor den
// "Toren", Maulwurfshügel und ein Trampelpfad.
export function makeParkGrassTexture(rng, { width, depth, goalX, texelsPerMeter = 12 }) {
  const k = (texelsPerMeter / 12) ** 2;
  const p = painter(rng, { width, depth, texelsPerMeter, base: [92, 128, 64], noise: 20 });
  p.tint(7, [80, 118, 56], [112, 148, 74], 0.65);
  p.tint(2.2, [86, 124, 60], [104, 140, 70], 0.3);
  for (let k = 0; k < 70; k++) p.blob(rng.range(-width / 2, width / 2), rng.range(-depth / 2, depth / 2), rng.range(0.4, 1.8), rng.pick([[104, 142, 70], [74, 110, 52], [118, 144, 76]]), 0.45, 0.6);
  for (let k = 0; k < 18; k++) p.blob(rng.range(-width / 2, width / 2), rng.range(-depth / 2, depth / 2), rng.range(0.3, 0.7), [66, 104, 58], 0.6, 0.85); // Klee
  p.tufts(Math.round(1400 * k), [62, 96, 44], 0.55);
  p.tufts(Math.round(400 * k), [116, 150, 80], 0.3);
  if (TURF.on) turf(p, () => null); // Parkwiese: ungemäht, überall hohes Gras
  // Kahle Stellen vor den Rucksack-Toren und am Anstoß.
  for (const s of [-1, 1]) {
    for (let k = 0; k < 9; k++) p.blob(s * (goalX - 0.8) + rng.range(-1.2, 1.2), rng.range(-1.8, 1.8), rng.range(0.4, 1.1), [132, 108, 74], 0.75, 0.75);
    p.blob(s * (goalX - 0.6), 0, 0.9, [120, 96, 64], 0.8, 0.85);
    p.speckle(Math.round(40 * k), [[150, 128, 96]], [s * goalX - 2, s * goalX + 2, -2, 2]);
  }
  p.blob(0, 0, 0.9, [120, 112, 70], 0.55, 0.7);
  for (let k = 0; k < 8; k++) p.blob(rng.range(-width / 3, width / 3), rng.range(-depth / 3, depth / 3), 0.2, [96, 72, 50], 1, 1); // Maulwurf
  // Gänseblümchen und Löwenzahn.
  p.speckle(Math.round(520 * k), [[246, 244, 236], [246, 244, 236], [238, 236, 226], [244, 206, 52]]);
  // Trampelpfad hinten
  for (let x = -width / 2; x < width / 2; x += 0.3) p.blob(x, -depth / 2 + 3 + Math.sin(x * 0.2) * 1.2, 0.7, [170, 150, 110], 0.9, 0.9);
  return p.finish();
}

// Ascheplatz: rotbraun, gesprenkelt, Pfützen, verwaschene Kreidelinien. Matteres Rotbraun (Nutzer-OK 2026-12-30): nur die Asche
// verliert Sättigung (auf das gezeigte Bild eingemessen), nicht das ganze Bild – Trikots und Rasen drumherum bleiben kräftig.
const ash = (r, g, b) => { const l = 0.299 * r + 0.587 * g + 0.114 * b; return [r, g, b].map((v) => Math.round(1.06 * (l + 0.55 * (v - l)))); };
export function makeAshTexture(rng, { width, depth, pitch, texelsPerMeter = 12 }) {
  // Zechensiedlung: graue bis schwarze Asche statt der roten.
  const tone = pitch.look?.scene === 'zeche' ? (r, g, b) => { const l = 0.299 * r + 0.587 * g + 0.114 * b; return [l * 0.93, l * 0.92, l * 0.96]; } : ash;
  const p = painter(rng, { width, depth, texelsPerMeter, base: tone(150, 82, 58), noise: 26, deep: 2 });
  p.tint(6, tone(138, 74, 52), tone(162, 92, 64), 0.5);
  // Rechenspuren vom Platzwart: feine, leicht geschwungene Bahnen.
  for (let z = -depth / 2; z < depth / 2; z += 0.5) {
    const drift = rng.range(-0.3, 0.3);
    p.line(-width / 2, z, width / 2, z + drift, tone(164, 96, 70), 0.18, 0.05, 1);
  }
  for (let k = 0; k < 900; k++) p.blob(rng.range(-width / 2, width / 2), rng.range(-depth / 2, depth / 2), 0.05, rng.pick([tone(176, 104, 76), tone(120, 64, 46), [96, 88, 84]]), 0.9, 1);
  // Pfützen: dunkel, mit hellem Rand aus ausgewaschenem Sand.
  for (let k = 0; k < 7; k++) {
    const x = rng.range(-pitch.halfLength, pitch.halfLength);
    const z = rng.range(-pitch.halfWidth, pitch.halfWidth);
    const r = rng.range(0.35, 0.8);
    p.blob(x, z, r + 0.15, tone(170, 104, 78), 0.35, 0.7);
    p.blob(x, z, r, tone(112, 66, 52), 0.5, 0.9);
    p.blob(x - r * 0.3, z - r * 0.3, r * 0.3, [140, 118, 116], 0.3, 0.7); // Himmel spiegelt
  }
  if (pitch.worn) wearPatches(p, pitch, 1, [tone(120, 70, 52), tone(104, 62, 48)], 1.2);
  drawPitchLines(p, pitch, tone(124, 70, 52));
  for (const s of [-1, 1]) p.blob(s * (pitch.halfLength - 1), 0, 1.8, tone(118, 64, 48), 0.35, 0.8); // feuchter Torraum
  return p.finish();
}

// Abgespielter Platz (pitch.worn 0..1, aus platz.js): kahle Stellen vor den Toren, im Mittelkorridor und an den Seiten.
// Eigene Würfelfolge, damit der übrige Boden (und der Standardplatz ohne Verschleiß) unverändert bleibt.
function wearPatches(p, pitch, k, colors, size) {
  const r = pitchRng(Math.round(pitch.worn * 1000) + 7);
  const n = Math.round(pitch.worn * 60 * k);
  const { halfLength: hl, halfWidth: hw } = pitch;
  for (let i = 0; i < n; i++) {
    const nearGoal = r() < 0.5;
    const x = nearGoal ? (r() < 0.5 ? -1 : 1) * (hl - r() * 6) : (r() - 0.5) * hl * 1.5;
    const z = nearGoal ? (r() - 0.5) * 8 : (r() - 0.5) * hw * 1.2;
    p.blob(x, z, (0.4 + r() * 0.9) * size * (0.5 + pitch.worn), colors[i % colors.length], 0.35 + 0.4 * pitch.worn, 0.7);
  }
}
// Strafraum und Torraum sind dünner bewachsen als der übrige Rasen. Dichte nach zehn Jahren Spielbetrieb (Note 1–9, Herbst): Vergleichsfläche
// 6,26, Torraum 4,69, Strafraum 3,98, übriges Feld 6,20, Mitte 6,90 (Scientific Reports 2023, doi 10.1038/s41598-023-42562-8, Tabelle 5) –
// daraus box und goal (hergeleitet: fehlender Anteil), übriges Feld und Mitte bleiben. arena: Anteil im Stadion, wo öfter nachgesät wird, core:
// halbe Breite, bis zu der es am meisten trifft, als Anteil des Strafraums, clump m Größe der Flecken (Spielwerte).
export const THIN = { on: true, box: 0.36, goal: 0.25, arena: 0.5, core: 0.6, clump: 1.7 };
function thinBoxes(p, pitch, share) {
  const { halfLength: hl } = pitch, { box, depth, goal } = markings(pitch);
  const ga = goal ?? { depth: depth * 0.33, halfWidth: box * 0.45 }, r = pitchRng(4711), size = 64, grid = Array.from({ length: size * size }, r);
  const at = (i, j) => grid[(j % size) * size + (i % size)], ease = (t) => t * t * (3 - 2 * t);
  const noise = (x, z) => {
    const i = Math.floor(x), j = Math.floor(z), u = ease(x - i), v = ease(z - j);
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
  };
  for (const s of [-1, 1])
    for (let d = 0; d < depth + 1.5; d += 1 / p.tpm)
      for (let z = -box; z <= box; z += 1 / p.tpm) {
        const inGoal = d < ga.depth && Math.abs(z) < ga.halfWidth, side = Math.max(0, (Math.abs(z) / box - THIN.core) / (1 - THIN.core)), far = Math.max(0, (d - depth + 2) / 3.5);
        const gone = 2 * share * (inGoal ? THIN.goal : THIN.box) * (1 - side) * (1 - far) * ease(noise((s * d) / THIN.clump + 20, z / THIN.clump + 30)); // im Mittel der volle Anteil
        const v = 0.35 * r() + 0.65 * noise((s * d) / 0.3 + 50, z / 0.3 + 50); // feine Büschel statt einzelner Punkte
        if (v < gone) p.put(p.px(s * (hl - d)), p.py(z), v < gone - 0.22 ? [112, 112, 66] : [96, 126, 64], 0.6);
      }
}
const pitchRng = (seed) => {
  let a = seed >>> 0;
  return () => ((a = (a + 0x6d2b79f5) >>> 0), ((((a ^ (a >>> 15)) * (1 | a)) >>> 0) / 4294967296));
};

// Maße der gekreideten Linien: Strafraum, Torraum, Elfmeterpunkt, Mittelkreis. Plätze mit echten Maßen (Großfeld: pitch.penaltyBox, goalArea, centerCircle)
// nehmen diese, sonst die Kleinfeld-Näherung.
export function markings(pitch) {
  const box = pitch.penaltyBox?.halfWidth ?? Math.min(8, pitch.goalHalfWidth * 2.4 + 2), depth = pitch.penaltyBox?.depth ?? Math.min(8, pitch.halfLength * 0.3);
  return { box, depth, spot: pitch.penaltyBox ? pitch.penaltyDistance : depth + 1, circle: pitch.centerCircle ?? Math.min(5, pitch.halfWidth * 0.3), goal: pitch.goalArea ?? null };
}

// Kreidelinien eines Kleinfelds; worn = Farbe für den ausgetretenen Torraum.
function drawPitchLines(p, pitch, worn) {
  const chalk = [236, 232, 222];
  const fade = 1 - 0.8 * (pitch.fade ?? 0); // Linien verblassen, wenn die Kreide lange nicht nachgezogen wurde (platz.js); 0 = wie immer
  const { halfLength: hl, halfWidth: hw } = pitch;
  const t = Math.max(2, Math.round(0.15 * p.tpm)); // ≈ 15 cm breit, mindestens 2 Texel (bei 12 Texel/m wie bisher 3)
  const { box, depth, spot, circle, goal: ga } = markings(pitch);
  p.line(-hl, -hw, hl, -hw, chalk, 0.8 * fade, 0.03, t);
  p.line(-hl, hw, hl, hw, chalk, 0.8 * fade, 0.03, t);
  p.line(-hl, -hw, -hl, hw, chalk, 0.8 * fade, 0.03, t);
  p.line(hl, -hw, hl, hw, chalk, 0.8 * fade, 0.03, t);
  p.line(0, -hw, 0, hw, chalk, 0.75 * fade, 0.03, t);
  p.circle(0, 0, circle, chalk, 0.75 * fade);
  for (const s of [-1, 1]) {
    const x = s * hl;
    p.line(x, -box, x - s * depth, -box, chalk, 0.75 * fade, 0.03, t);
    p.line(x, box, x - s * depth, box, chalk, 0.75 * fade, 0.03, t);
    p.line(x - s * depth, -box, x - s * depth, box, chalk, 0.75 * fade, 0.03, t);
    p.blob(x - s * spot, 0, 0.12, chalk, 0.9 * fade, 1);
    if (ga) {
      p.line(x, -ga.halfWidth, x - s * ga.depth, -ga.halfWidth, chalk, 0.75 * fade, 0.03, t);
      p.line(x, ga.halfWidth, x - s * ga.depth, ga.halfWidth, chalk, 0.75 * fade, 0.03, t);
      p.line(x - s * ga.depth, -ga.halfWidth, x - s * ga.depth, ga.halfWidth, chalk, 0.75 * fade, 0.03, t);
    }
    if (worn) p.blob(x - s * 0.8, 0, 1.4, worn, 0.5, 0.7);
  }
}

// Halme in Pixelart (ROADMAP 72 b): kurze senkrechte Striche auf ruhigem Grund statt nur gleichmäßigem Rauschen; in hellen Mähbahnen sieht man die
// Lichtseite der Halme, in dunklen die Schattenseite (sie liegen von der Kamera weg oder zu ihr hin), die Bahnen selbst sind klarer getrennt. Nur
// die Textur, keine Mehrkosten im Spiel. Schalter on, aus = wie vorher. share Anteil der Zellen mit Halm, tip/foot Helligkeit von Licht- und
// Schattenseite, band Unterschied der Bahnen, long Anteil im hohen Gras neben dem Platz. Alles Spielwerte.
export const TURF = { on: false, share: 0.2, tip: 1.1, foot: 0.88, band: 0.035, long: 0.5 };
const cellHash = (i, j) => {
  let a = Math.imul(i, 374761393) + Math.imul(j, 668265263);
  a = Math.imul(a ^ (a >>> 13), 1274126177);
  return ((a ^ (a >>> 16)) >>> 0) / 4294967296;
};
// light(x, z): helle Bahn (true), dunkle (false) oder keine Bahn (null, hohes Gras).
function turf(p, light) {
  p.shade((X, Y, x, z) => {
    const row = Math.floor(Y / 4), sx = X + (row % 2) * 2, h = cellHash(Math.floor(sx / 4), row), band = light(x, z);
    const u = (sx - Math.floor(h * 97)) & 3, w = Y & 3, grow = band === null ? TURF.long : TURF.share;
    const base = band === null ? 1 : band ? 1 + TURF.band : 1 - TURF.band;
    if (h > grow) return base;
    // Helle Bahn: Lichtkante links am Halm, dunkle Bahn: Schattenkante – jeder Halm ein senkrechter Strich von zwei bis drei Texeln.
    if (u === 1 && w < (h < grow / 2 ? 3 : 2)) return base * (band === false ? TURF.foot : TURF.tip);
    if (u === 2 && w > 0 && w < 3 && h < grow / 2) return base * (band === false ? TURF.tip : TURF.foot);
    return base;
  });
}

// Gepflegter Rasen mit Mähmuster je Platz – nur Streifen oder Ringe, keine Karos: 7er-Rasen Streifen (3 m),
// Sportplatz Ringe um den Anstoßpunkt (4 m), Großfeld
// breite Bahnen (5,25 m = 20 Bahnen auf 105 m). Halme und Büschel in der Texeldichte, außerhalb der
// Linien längeres, dunkleres Gras mit Klee, Abnutzung vor den Toren und im Mittelkorridor.
// Gegnerplätze (venues/looks.js): Mähmuster und Farbe des Rasens. Bahnbreiten und Farbstiche: Spielwerte.
const MOW = {
  quer: (x) => Math.floor(x / 3.5),
  laengs: (x, z) => Math.floor(z / 3.5),
  schach: (x, z) => Math.floor(x / 4) + Math.floor(z / 4),
  schraeg: (x, z) => Math.floor((x + z) / 5),
  ohne: () => 1,
};
const GRAS = { satt: [0.84, 0.97, 0.92], trocken: [1.3, 1.06, 0.95], moos: [0.98, 0.9, 1.08] };
// Wiese rund um die Bodentextur, passend zum Farbstich (Mittel der Texturfarben neben dem Platz).
export const meadow = (gras) => { const f = GRAS[gras] ?? [1, 1, 1]; return (Math.min(255, 74 * f[0]) << 16) | ((118 * f[1]) << 8) | (56 * f[2]); };
// Kunstrasen (career/kunstrasen.js): gleichmäßig grün ohne Mähmuster, in Bahnen verlegt, die leicht verschieden glänzen; Granulat sammelt sich vor den
// Toren, daneben wächst echtes Gras. Bahnbreite und Farben: Spielwerte.
function makeArtificialTexture(rng, { width, depth, pitch, t }) {
  const p = painter(rng, { width, depth, texelsPerMeter: t, base: [66, 118, 60], noise: 7, deep: 2 });
  const { halfLength: hl, halfWidth: hw } = pitch, k = (t / 12) ** 2, out = (x, z, by) => Math.max(Math.abs(x) - hl, Math.abs(z) - hw) > by;
  p.field((x, z) => (out(x, z, 2) ? [[70, 112, 52], 0.85] : Math.floor((x + hl + 2) / 4) % 2 ? [[74, 128, 66], 0.45] : null));
  p.tufts(Math.round(900 * k), [50, 98, 48], 0.22);
  for (const s of [-1, 1]) {
    p.speckle(Math.round(240 * k), [[30, 40, 32], [40, 52, 42]], [s * hl - 4, s * hl + 1, -5, 5]);
    p.blob(s * (hl - 1), 0, 1.3, [46, 96, 54], 0.4, 0.7);
  }
  drawPitchLines(p, { ...pitch, fade: 0 }, null);
  return p.finish();
}
export function makeLawnTexture(rng, { width, depth, pitch, texelsPerMeter = 12, arena = false }) {
  if (pitch.surface?.id === 'artificial') return makeArtificialTexture(rng, { width, depth, pitch, t: texelsPerMeter });
  const { look } = pitch;
  const f = GRAS[look?.gras] ?? [1, 1, 1];
  const green = (r, g, b) => [r * f[0], g * f[1], b * f[2]];
  const t = texelsPerMeter;
  const k = (t / 12) ** 2; // Mengen in Texeln wachsen mit der Fläche in Texeln
  const p = painter(rng, { width, depth, texelsPerMeter: t, base: green(78, 128, 60), noise: 16, deep: 2 });
  const { halfLength: hl, halfWidth: hw } = pitch;
  p.tint(9, green(72, 120, 56), green(90, 140, 66), 0.45);
  p.tint(2.5, green(76, 124, 58), green(88, 136, 64), 0.22);
  const light = green(90, 145, 70);
  const mow = look ? (x, z) => MOW[look.mow](x, z) % 2 === 0 : (pitch.base ?? pitch.id) === 'grossfeld' ? (x) => Math.floor((x + hl) / 5.25) % 2 === 0 : pitch.id === 'sportplatz' ? (x, z) => Math.floor(Math.hypot(x, z) / 4) % 2 === 0 : (x) => Math.floor((x + width / 2) / 3) % 2 === 0;
  const rough = green(66, 110, 50);
  p.field((x, z) => {
    const out = Math.max(Math.abs(x) - hl, Math.abs(z) - hw);
    if (out > 1.2) return [rough, 0.38]; // längeres Gras neben dem Platz
    return mow(x, z) ? [light, 0.5] : null;
  });
  // Halme: dunkle Büschel und helle Spitzen, außerhalb der Linien dichter.
  p.tufts(Math.round(1500 * k), green(62, 104, 48), 0.42);
  p.tufts(Math.round(500 * k), green(104, 154, 78), 0.3);
  for (let i = 0; i < Math.round(1200 * k); i++) {
    const x = rng.range(-width / 2, width / 2);
    const z = rng.range(-depth / 2, depth / 2);
    if (Math.max(Math.abs(x) - hl, Math.abs(z) - hw) > 1.2) p.blob(x, z, 0.06, green(58, 98, 44), 0.5, 0.7);
  }
  if (TURF.on) turf(p, (x, z) => (Math.max(Math.abs(x) - hl, Math.abs(z) - hw) > 1.2 ? null : mow(x, z)));
  for (let i = 0; i < 14; i++) {
    // Klee und Gänseblümchen im Randgras
    const side = rng.next() < 0.5 ? -1 : 1;
    p.blob(rng.range(-hl, hl), side * (hw + rng.range(1.6, depth / 2 - hw - 0.5)), rng.range(0.25, 0.6), [70, 112, 58], 0.55, 0.8);
  }
  p.speckle(Math.round(90 * k), [[244, 242, 232], [244, 242, 232], [244, 206, 52]], [-width / 2, width / 2, hw + 1.6, depth / 2]);
  p.speckle(Math.round(60 * k), [[244, 242, 232], [244, 206, 52]], [-width / 2, width / 2, -depth / 2, -hw - 1.6]);
  // Abgenutzt vor den Toren, am Elfmeterpunkt und am Anstoßpunkt.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) p.blob(s * (hl - 1.2) + rng.range(-1.4, 1.4), rng.range(-2, 2), rng.range(0.4, 1.1), [118, 104, 66], 0.6, 0.72);
    p.blob(s * (hl - 0.7), 0, 0.8, [128, 108, 70], 0.7, 0.85);
    p.speckle(Math.round(30 * k), [[140, 120, 84]], [s * hl - 2.5, s * hl + 0.5, -2, 2]);
  }
  p.blob(0, 0, 0.8, [100, 110, 62], 0.5, 0.7);
  // Mittelkorridor von Strafraum zu Strafraum: hier wird am meisten gelaufen – etwas heller, stumpfer.
  for (let i = 0; i < 26; i++) p.blob(rng.range(-hl * 0.65, hl * 0.65), rng.range(-hw * 0.25, hw * 0.25), rng.range(0.6, 1.4), [102, 124, 66], 0.16, 0.6);
  // Trampelpfad des Linienrichters an der Seitenlinie.
  for (let x = -hl; x < hl; x += 0.4) p.blob(x, hw + 0.8, 0.35, [104, 118, 66], 0.4, 0.6);
  if (THIN.on) thinBoxes(p, pitch, arena ? THIN.arena : 1);
  if (pitch.worn) wearPatches(p, pitch, k, [[118, 104, 66], [128, 108, 70]], 1.6);
  drawPitchLines(p, pitch, null);
  return p.finish();
}

export function makeSignTextureWide(text, { bg = '#1f5e3a', fg = '#f4e9c8', width = 192 } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = 20;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, 20);
  ctx.fillStyle = fg;
  ctx.font = 'bold 12px monospace';
  // Lange Firmennamen (Sponsoren) schrumpfen, bis sie ins Feld passen; die bisherigen Texte bleiben unverändert.
  const need = ctx.measureText(text).width;
  if (need > width - 8) ctx.font = `bold ${Math.max(7, Math.floor((12 * (width - 8)) / need))}px monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, width / 2, 11);
  return pixelTexture(canvas);
}

// Tafel des vierten Offiziellen: texts [[Text, Farbe], …] nebeneinander, Leuchtziffern auf Schwarz.
export function drawBoard(canvas, texts) {
  canvas.width = 64;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#101214';
  ctx.fillRect(0, 0, 64, 32);
  ctx.font = 'bold 21px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  texts.forEach(([text, color], i) => {
    ctx.fillStyle = color;
    ctx.fillText(text, (64 / texts.length) * (i + 0.5), 17);
  });
}
export const boardTexture = () => pixelTexture(document.createElement('canvas'));

// Hallenboden: helles Parkett in Bahnen, bunte Linien für Handball, Basketball, Volleyball.
// Glanz auf dem Parkett (ROADMAP 72 b): Das Fensterband hoch in der hinteren Hallenwand spiegelt sich im Boden. Bei dieser Kamera (Parallelsicht) liegt
// die Spiegelung fest auf dem Boden, deshalb steckt sie in der Textur und kostet im Spiel nichts. Schalter on, aus = matter Boden ohne Fenster.
// y0/y1 Unter- und Oberkante der Fenster (m), every Abstand, width Breite, light Aufhellung, slope Neigung des Sehstrahls (Kamera 8 hoch, 22 zurück),
// back Abstand der Wand hinter der Seitenlinie (m, hall.js). Maße und Stärke: Spielwerte.
export const GLOSS = { on: false, y0: 4, y1: 6.4, every: 4, width: 2.7, light: 0.16, slope: 8 / 22, back: 4.35 };
function hallGloss(p, hw) {
  const wall = -hw - GLOSS.back, z0 = wall + GLOSS.y0 / GLOSS.slope, z1 = wall + GLOSS.y1 / GLOSS.slope;
  p.shade((X, Y, x, z) => {
    const u = Math.abs((((x % GLOSS.every) + GLOSS.every) % GLOSS.every) - GLOSS.every / 2), edge = Math.min((GLOSS.width / 2 - u) / 0.3, (z - z0) / 1.2, (z1 - z) / 1.2);
    if (edge <= 0 || u < 0.06) return 1; // Fensterkreuz in der Mitte
    const plank = 0.75 + 0.5 * cellHash(Math.floor(z / 0.8), Math.floor(x / 2.4)); // jede Diele glänzt etwas anders
    return 1 + GLOSS.light * plank * (edge >= 1 || cellHash(X, Y) < edge ? 1 : 0.35);
  });
}
export function makeHallTexture(rng, { width, depth, pitch }) {
  const p = painter(rng, { width, depth, base: [206, 164, 108], noise: 10 });
  for (let z = -depth / 2; z < depth / 2; z += 0.8) p.line(-width / 2, z, width / 2, z, [188, 146, 92], 0.5, 0, 2);
  for (let k = 0; k < 40; k++) p.blob(rng.range(-width / 2, width / 2), rng.range(-depth / 2, depth / 2), rng.range(0.3, 0.8), [196, 150, 96], 0.35, 0.6);
  const { halfLength: hl, halfWidth: hw } = pitch;
  const blue = [40, 90, 170];
  const yellow = [230, 190, 40];
  const red = [190, 50, 40];
  for (const [z0, z1] of [[-hw, -hw], [hw, hw]]) p.line(-hl, z0, hl, z1, blue, 0.9, 0.03, 3);
  for (const s of [-1, 1]) {
    p.line(s * hl, -hw, s * hl, hw, blue, 0.9, 0.03, 3);
    // Torraum: Halbkreis wie beim Handball
    for (let a = -Math.PI / 2; a <= Math.PI / 2; a += 0.08) {
      const x0 = s * hl - s * Math.cos(a) * 6;
      const z0 = Math.sin(a) * 6;
      const x1 = s * hl - s * Math.cos(a + 0.08) * 6;
      const z1 = Math.sin(a + 0.08) * 6;
      p.line(x0, z0, x1, z1, blue, 0.9, 0.03, 3);
    }
    p.line(s * (hl - 9), -hw, s * (hl - 9), hw, yellow, 0.6, 0.02, 2);
  }
  p.line(0, -hw, 0, hw, blue, 0.9, 0.03, 3);
  p.circle(0, 0, 3, red, 0.8);
  if (GLOSS.on) hallGloss(p, hw);
  // Außerhalb der Bande liegt kein Parkett, sondern blaugrauer Hallen-PVC in Bahnen (Nähte alle 2 m, Stoß leicht dunkler),
  // direkt an der Bande ein dunkler Gummistreifen (Prallschutz/Laufweg). Gleiche Textur, kein zusätzlicher Draw Call.
  const bz = hw + 0.1; // Bandenmitte hinten/vorn
  p.field((x, z) => {
    const ax = Math.abs(x);
    const az = Math.abs(z);
    const wallX = endWallX(pitch, z); // Stirnseite: neben dem Tor auf der Torlinie, dahinter die Tornische (players.js)
    if (ax <= wallX && az <= bz) return null; // Spielfeld: Parkett bleibt
    const d = Math.max(ax - wallX, az - bz); // Abstand zur Bandenkante
    const h = Math.sin(x * 91.7 + z * 57.3) * 43758.5;
    const n = (h - Math.floor(h) - 0.5) * 8; // fester Pixelraster-Schimmer
    if (d < 0.7) return [[58 + n, 64 + n, 74 + n], 1]; // Gummistreifen
    const seam = Math.abs(((x + 1000) % 2) - 1) > 0.96 || Math.abs(((z + 1000) % 3.2) - 1.6) > 1.55;
    const c = seam ? [74, 90, 112] : [100 + n, 118 + n, 140 + n];
    return [c, 1];
  });
  return p.finish();
}
