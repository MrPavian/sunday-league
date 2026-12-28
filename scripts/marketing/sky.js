// Abendhimmel im Stil des Startbilds (src/ui/TitleScreen.js): breite Farbbänder mit gerasterten Säumen, Wolken aus Ellipsen,
// Hügel, Dorf mit Kirche – und am Horizont, weit weg, das helle Stadion: der Traum vom großen Fußball.
import * as THREE from 'three';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const mix = (a, b, t) => {
  const c = (s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return (c(16) << 16) | (c(8) << 8) | c(0);
};

// Von oben nach unten: Nachtblau, Violett, Glut über dem Dorf.
const BANDS = [0x10163a, 0x161d4a, 0x1f2760, 0x2f3176, 0x483c86, 0x6b478a, 0x935286, 0xbb607a, 0xdc7768, 0xf0975e, 0xf8b968];

class Pix {
  constructor(w, h) {
    this.w = w; this.h = h;
    this.img = new ImageData(w, h);
    this.d = new Uint32Array(this.img.data.buffer);
  }
  set(x, y, c) {
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.d[y * this.w + x] = 0xff000000 | ((c & 255) << 16) | (c & 0xff00) | ((c >> 16) & 255);
  }
  get(x, y) {
    x = Math.max(0, Math.min(this.w - 1, x | 0)); y = Math.max(0, Math.min(this.h - 1, y | 0));
    const v = this.d[y * this.w + x];
    return ((v & 255) << 16) | (v & 0xff00) | ((v >> 16) & 255);
  }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); }
  add(x, y, c, t) { this.set(x, y, mix(this.get(x, y), c, t)); }
}

// horizon: Bildzeile des Horizonts · W, H: innere Auflösung · items: was am Horizont steht (Lage in Bildpunkten)
export function paintSky(W, H, { horizon, glowX = W * 0.55, clouds = [], stars = 90, church = null, houses = [], arena = null, halos = [], k = 1, seed = 5 }) {
  const px = new Pix(W, H);
  const n = BANDS.length - 1;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      // Glut ist über dem Dorf am hellsten, zu den Seiten hin früher dunkel.
      const side = Math.abs(x - glowX) / W;
      const f = Math.max(0, Math.min(0.999, (y / horizon) * (1 - side * 0.22))) ** 1.25 * n;
      const i = Math.floor(f), fr = f - i, t = fr < 0.55 ? 0 : (fr - 0.55) / 0.45;
      px.set(x, y, t > bayer(x, y) ? BANDS[i + 1] : BANDS[i]);
    }
  const r = rng(seed);
  for (let i = 0; i < stars; i++) {
    const x = Math.floor(r() * W), y = Math.floor(r() ** 1.6 * horizon * 0.55);
    px.set(x, y, mix(px.get(x, y), 0xf6f1e4, 0.35 + r() * 0.5));
  }
  for (const c of clouds) cloud(px, { ...c, horizon, k });
  for (const h of halos) halo(px, h);
  if (arena) stadium(px, { ...arena, base: horizon, k });
  hills(px, horizon, k, seed);
  for (const h of houses) house(px, { ...h, base: horizon, k });
  if (church) churchTower(px, { ...church, base: horizon, k });
  forest(px, horizon, k, seed);
  const tex = new THREE.DataTexture(new Uint8Array(px.img.data.buffer), W, H);
  tex.flipY = true;
  const flip = new Uint8Array(W * H * 4), src = new Uint8Array(px.img.data.buffer);
  for (let y = 0; y < H; y++) flip.set(src.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
  const t = new THREE.DataTexture(flip, W, H);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  tex.dispose();
  return t;
}

// Wolkenbank: oben noch blau, unten von der Glut angestrahlt.
function cloud(px, { x, y, size, seed, horizon, stretch = 1.5 }) {
  const r = rng(seed), puffs = [];
  let cx = 0;
  const n = 5 + Math.floor(r() * 5);
  for (let i = 0; i < n; i++) {
    const rad = size * (0.5 + r() * 0.65) * (i === 0 || i === n - 1 ? 0.6 : 1);
    puffs.push({ x: cx, y: -rad * 0.5 - r() * size * 0.2, rx: rad * stretch, ry: rad * 0.8 });
    cx += rad * stretch * (0.7 + r() * 0.4);
  }
  const x0 = Math.round(x - cx / 2);
  const inside = (X, Y) => Y <= 0 && puffs.some((p) => ((X - p.x) / p.rx) ** 2 + ((Y - p.y) / p.ry) ** 2 <= 1);
  const heat = Math.max(0, Math.min(1, y / horizon)) ** 1.3;
  const top = mix(0x2c3570, 0x7a4f8c, heat), body = mix(0x3b4180, 0xa65d8c, heat), low = mix(0x6a5296, 0xef9a78, heat), rim = mix(0x9a6ca4, 0xffd294, heat);
  for (let Y = -Math.ceil(size * 2); Y <= 0; Y++)
    for (let X = -Math.ceil(size * 2); X < cx + size * 2; X++) {
      if (!inside(X, Y)) continue;
      const wx = x0 + X, wy = Math.round(y) + Y;
      const depth = -Y / size; // 0 Unterkante … oben
      const under = !inside(X, Y + 1) || !inside(X, Y + 2);
      const t = depth + (bayer(wx, wy) - 0.5) * 0.35;
      px.set(wx, wy, under ? rim : t < 0.28 ? low : t < 0.75 ? body : top);
    }
}
// Lichthof hinter einem Flutlichtkopf, in Stufen gerastert.
function halo(px, { x, y, r, s = 1 }) {
  for (let j = -r; j <= r; j++)
    for (let i = -r; i <= r; i++) {
      const g = 1 - Math.hypot(i, j) / r;
      if (g <= 0) continue;
      const t = Math.floor(g * g * 6 + bayer(x + i, y + j)) / 6;
      px.add(Math.round(x + i), Math.round(y + j), 0xffeec2, Math.min(0.85, t * 0.8 * s));
    }
}
function hills(px, HZ, k) {
  for (let x = 0; x < px.w; x++) {
    const u = x / k;
    const far = (17 + Math.sin(u * 0.013) * 8 + Math.sin(u * 0.031 + 1) * 4) * k;
    for (let y = Math.round(HZ - far); y < px.h; y++) px.set(x, y, mix(0x5a3f74, px.get(x, y), 0.12));
    const near = (9 + Math.sin(u * 0.021 + 2) * 5 + Math.sin(u * 0.053) * 2) * k;
    for (let y = Math.round(HZ - near); y < px.h; y++) px.set(x, y, 0x3a3160);
  }
}
function forest(px, HZ, k, seed) {
  const r = rng(seed + 41);
  for (let x = -6; x < px.w + 6; x += (3 + r() * 5) * k) {
    const rad = (3 + r() * 5) * k, cy = HZ - rad * 0.4;
    const c = r() < 0.5 ? 0x1f2647 : 0x252b50;
    for (let j = -rad; j <= rad; j++) for (let i = -rad; i <= rad; i++) if (i * i + j * j * 1.2 <= rad * rad) px.set(x + i, cy + j, i + j < -rad * 0.7 ? 0x3a3560 : c);
  }
}
function house(px, { x, w, h, base, k, lit = 1, up = 0 }) {
  x = Math.round(x); w = Math.round(w * k); h = Math.round(h * k);
  const y = Math.round(base - h - up * k), wall = 0x4b3f68, roof = 0x33284e, rh = Math.round(w * 0.42);
  px.rect(x, y, w, h + up * k + 4, wall);
  px.rect(x + w - Math.max(1, Math.round(w * 0.14)), y, Math.max(1, Math.round(w * 0.14)), h + up * k + 4, 0x6b4d72);
  for (let j = 0; j < rh; j++) { const o = Math.round((j * (w / 2 + 2 * k)) / rh); px.rect(x + Math.round(w / 2) - o, y - rh + j, o * 2, 1, j < 2 ? 0x6d4a6c : roof); }
  const s = Math.max(2, Math.round(2.4 * k)), n = Math.max(1, Math.floor(w / (s * 3)));
  for (let i = 0; i < n; i++) px.rect(x + Math.round((w * (i + 0.5)) / n - s / 2), y + Math.round(h * 0.3), s, s, (i * 7 + x) % 3 < lit * 2 ? 0xffcf6e : 0x2b2348);
}
function churchTower(px, { x, h = 62, w = 13, base, k }) {
  x = Math.round(x); w = Math.round(w * k); h = Math.round(h * k);
  const top = Math.round(base - h), sp = Math.round(h * 0.55), m = x + w / 2;
  px.rect(x, top, w, h + 4, 0x57466f);
  px.rect(x + Math.round(w * 0.72), top, Math.round(w * 0.28), h + 4, 0x84586f);
  for (let j = 0; j < sp; j++) { const o = Math.round((j * (w / 2 + 1.5 * k)) / sp); px.rect(Math.round(m - o), top - sp + j, Math.max(1, o * 2), 1, 0x2c2a4c); if (o > 1) px.rect(Math.round(m + o * 0.45), top - sp + j, Math.max(1, Math.round(o * 0.5)), 1, 0x5a4568); }
  px.rect(Math.round(m), top - sp - Math.round(6 * k), Math.max(1, Math.round(k)), Math.round(6 * k), 0xe0a94a);
  px.rect(Math.round(m - 2 * k), top - sp - Math.round(4 * k), Math.max(3, Math.round(4 * k)) + 1, Math.max(1, Math.round(k)), 0xe0a94a);
  const c = Math.round(5 * k);
  px.rect(Math.round(m - c / 2), top + Math.round(5 * k), c, c, 0xffe9b0);
  px.rect(Math.round(m), top + Math.round(5 * k) + 1, 1, Math.round(c / 2), 0x2a2340);
  px.rect(Math.round(m), top + Math.round(5 * k) + Math.round(c / 2), Math.round(c / 2) - 1, 1, 0x2a2340);
}
// Das große Stadion am Horizont: flache Schüssel mit Lichterkranz, vier Masten, Schein in den Himmel.
function stadium(px, { x, w = 110, h = 20, base, k, up = 14 }) {
  w = Math.round(w * k); h = Math.round(h * k);
  const y = Math.round(base - (h + up * k)), R = w * 0.95;
  for (let j = -Math.round(R * 0.8); j < h; j++)
    for (let i = -Math.round(R); i <= R; i++) {
      const g = 1 - Math.hypot(i / R, (j - h * 0.2) / (R * 0.75));
      if (g <= 0) continue;
      const t = Math.floor(g * 5 + bayer(x + i, y + j)) / 5;
      px.add(Math.round(x + i), y + j, 0xfff0c8, t * 0.55);
    }
  const heads = [-0.46, -0.3, 0.3, 0.46];
  for (const u of heads) { // Lichtstrahlen
    const hx = x + u * w, hy = y - 13 * k;
    const dir = u < 0 ? -1 : 1, lean = Math.abs(u) > 0.4 ? 0.62 : 0.3;
    for (let j = 0; j < 105 * k; j++) {
      const cx = hx + dir * lean * j, wd = 1 + j * 0.075;
      for (let i = -Math.ceil(wd); i <= wd; i++) { const X = Math.round(cx + i), Y = Math.round(hy - j); if ((1 - j / (105 * k)) * 0.5 > bayer(X, Y)) px.add(X, Y, 0xfff3d4, 0.4); }
    }
  }
  for (let i = -w / 2; i < w / 2; i++) {
    const e = Math.abs(i) / (w / 2), top = Math.round(y + e ** 4 * h * 0.5);
    for (let j = top; j < y + h + up * k + 3; j++) {
      const v = j - top;
      px.set(x + i, j, v < Math.max(1, k) ? 0xfff2cc : v < 3 * k ? 0xe8b98a : v < 5 * k ? 0x4a3a66 : (Math.round(i / k) % 6 + 6) % 6 === 0 ? 0x8a6a94 : 0x6a5690);
    }
    if ((Math.round(i) % Math.round(5 * k) + 50) % Math.round(5 * k) < 2 * k) px.rect(Math.round(x + i), y + Math.round(9 * k), 1, Math.max(1, Math.round(2 * k)), 0xffd98a);
  }
  for (const u of heads) {
    const hx = Math.round(x + u * w), hy = Math.round(y - 13 * k), s = Math.max(1, Math.round(k));
    px.rect(hx, hy, s, 14 * k, 0x3a3158);
    px.rect(hx - 3 * s, hy - 2 * s, 7 * s, 3 * s, 0xfffbe8);
  }
}
