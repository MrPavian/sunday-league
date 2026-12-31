// Klang synthetisch (WebAudio), nur die Zurufe der Spieler sind Aufnahmen (voices.js).
// Ballkontakte, Trillerpfeife, Pfosten, Jubel, Autoalarm und je Platz eine
// eigene Geräuschkulisse (Verkehr, Vögel, Hunde, Kirchenglocke). Dazu die
// Atmosphäre: Zuschauer, die mit der Menge lauter werden und bei Torgefahr
// anschwellen, Raunen, Applaus, die Tor-Tröte vom Wirt – und Hall in der Halle.

const STORAGE_KEY = 'sunday-league:muted';
const VOLUME_KEY = 'sunday-league:volume';
const LEVELS_KEY = 'sunday-league:levels'; // getrennte Regler (Barrierefreiheit, ROADMAP 58): Effekte, Musik, Stadionsprecher
export const LEVEL_KINDS = ['fx', 'music', 'speech'];

import { crowdMood, nearMiss } from '../render/mood.js';
import { MOTION } from '../render/player/motion.js';
import { STRIKE } from '../render/player/strike.js';
import { placeSound, PLACE, syllables, VOICE } from './place.js';
import { createVoices, voiceOf, VOICES } from './voices.js';

export class Sound {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.volume = 0.8; // 0…1, Regler in den Einstellungen
    this.levels = { fx: 1, music: 1, speech: 1 }; // je 0…1, unter der Gesamtlautstärke
    try {
      const lv = JSON.parse(localStorage.getItem(LEVELS_KEY) ?? 'null');
      if (lv) for (const k of LEVEL_KINDS) if (Number.isFinite(lv[k])) this.levels[k] = Math.min(1, Math.max(0, lv[k]));
      this.muted = localStorage.getItem(STORAGE_KEY) === '1';
      const v = Number(localStorage.getItem(VOLUME_KEY));
      if (localStorage.getItem(VOLUME_KEY) !== null && Number.isFinite(v)) this.volume = Math.min(1, Math.max(0, v));
    } catch {
      // Ohne Speicher bleibt der Ton an.
    }
    this.venue = null;
    this.ambienceTimer = 0;
    this.crowdLevel = 0;
    this.tension = 0;
    // Browser erlauben Ton erst nach einer Nutzeraktion.
    const unlock = () => this.start();
    window.addEventListener('keydown', unlock, { once: true });
    window.addEventListener('pointerdown', unlock, { once: true });
  }

  start() {
    if (this.ctx) return;
    const Ctx = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctx) return;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.gain();
    this.master.connect(this.ctx.destination);
    this.fx = this.ctx.createGain(); // alle Effekte laufen hierüber, die Musik direkt auf master
    this.fx.gain.value = this.levels.fx;
    this.fx.connect(this.master);
    this.noiseBuffer = this.makeNoise();
    // Hall: in der Halle kräftig, im Hinterhof zwischen den Hauswänden ein wenig.
    this.reverb = this.ctx.createConvolver();
    this.reverb.buffer = this.makeImpulse(2.2);
    this.wet = this.ctx.createGain();
    this.wet.gain.value = 0;
    this.pre = this.ctx.createDelay(0.2); // Vorlauf des Halls: große Räume antworten später
    this.pre.delayTime.value = 0;
    this.master.connect(this.pre).connect(this.reverb).connect(this.wet).connect(this.ctx.destination);
    if (this.venue) this.setVenue(this.venue, true);
    this.applyGain();
    this.onStart?.(); // z. B. Musik, die schon vor der Freigabe laufen sollte
  }

  toggleMute() {
    this.muted = !this.muted;
    try {
      localStorage.setItem(STORAGE_KEY, this.muted ? '1' : '0');
    } catch {
      // egal
    }
    this.applyGain();
    return this.muted;
  }

  gain() {
    return this.muted ? 0 : 0.75 * this.volume;
  }

  // Stumm (Ton aus oder Lautstärke 0): keine Klänge bauen und den AudioContext anhalten – sonst
  // rechnen Hall, Kulisse und Zuschauerrauschen unhörbar weiter.
  silent() {
    return this.gain() === 0;
  }

  applyGain() {
    if (!this.ctx) return;
    this.master.gain.value = this.gain();
    if (this.silent()) this.ctx.suspend?.().catch(() => {});
    else this.ctx.resume?.().catch(() => {});
  }

  // Getrennter Regler: 'fx' | 'music' | 'speech' (0…1), gemerkt.
  setLevel(kind, v) {
    if (!LEVEL_KINDS.includes(kind) || !Number.isFinite(v)) return;
    this.levels[kind] = Math.min(1, Math.max(0, v));
    try {
      localStorage.setItem(LEVELS_KEY, JSON.stringify(this.levels));
    } catch {
      // egal
    }
    if (kind === 'fx' && this.fx) this.fx.gain.value = this.levels.fx;
    this.onLevel?.(kind);
  }

  setVolume(v) {
    if (!Number.isFinite(v)) return; // ungültig (z. B. Klick ohne Wert) – Lautstärke bleibt
    this.volume = Math.min(1, Math.max(0, v));
    try {
      localStorage.setItem(VOLUME_KEY, String(this.volume));
    } catch {
      // egal
    }
    this.applyGain();
  }

  makeNoise() {
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  // Nachhall als abklingendes Rauschen – reicht für Sporthalle und Hinterhof.
  makeImpulse(sec) {
    const len = Math.floor(this.ctx.sampleRate * sec);
    const buf = this.ctx.createBuffer(2, len, this.ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.5;
    }
    return buf;
  }

  // --- Bausteine -----------------------------------------------------------

  // at: Stereolage −1…1 oder Ort mit Entfernung (place.js).
  out(at = 0) {
    const p = this.ctx.createStereoPanner(), here = typeof at === 'object';
    p.pan.value = Math.max(-1, Math.min(1, here ? at.pan : at));
    if (!here) return p.connect(this.fx), p;
    const f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    f.type = 'lowpass';
    f.frequency.value = at.hz;
    g.gain.value = at.gain;
    p.connect(f).connect(g).connect(this.fx);
    return p;
  }

  env(node, t0, attack, peak, decay) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + decay);
    node.connect(g);
    return g;
  }

  tone(type, f0, f1, dur, peak, dest, t0 = this.ctx.currentTime) {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t0);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    this.env(o, t0, 0.005, peak, dur).connect(dest);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
    return o;
  }

  noise(filterType, freq, q, dur, peak, dest, t0 = this.ctx.currentTime, attack = 0.005) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = filterType;
    f.frequency.value = freq;
    f.Q.value = q;
    src.connect(f);
    this.env(f, t0, attack, peak, dur).connect(dest);
    src.start(t0, Math.random());
    src.stop(t0 + attack + dur + 0.05);
    return f;
  }

  // --- Effekte ---------------------------------------------------------------

  // Abspiel (render/player/strike.js): Der Fuß trifft den gezeigten Ball STRIKE.sound s später. Mehr als 45 ms zu früher Ton fällt auf (ITU-R BT.1359-1).
  kick(power = 0.5, pan = 0) {
    const d = this.out(pan), t = this.ctx.currentTime + (MOTION.strike ? STRIKE.sound : 0);
    this.tone('sine', 110 + power * 40, 45, 0.12, 0.35 + power * 0.5, d, t);
    this.noise('bandpass', 900, 1.2, 0.05, 0.2 + power * 0.3, d, t);
  }

  touch(pan = 0) {
    const d = this.out(pan);
    this.tone('sine', 95, 60, 0.07, 0.12, d);
  }

  header(pan = 0) {
    const d = this.out(pan);
    this.tone('sine', 180, 90, 0.09, 0.3, d);
    this.noise('bandpass', 1400, 2, 0.04, 0.12, d);
  }

  whistle(kind = 'short', at = this.refAt ?? 0) {
    const d = this.out(at);
    const blow = (t0, dur) => {
      const o = this.ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = 2900;
      const lfo = this.ctx.createOscillator();
      lfo.frequency.value = 38; // Trillerkugel
      const depth = this.ctx.createGain();
      depth.gain.value = 90;
      lfo.connect(depth).connect(o.frequency);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.18, t0 + 0.02);
      g.gain.setValueAtTime(0.18, t0 + dur - 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g).connect(d);
      o.start(t0);
      lfo.start(t0);
      o.stop(t0 + dur + 0.05);
      lfo.stop(t0 + dur + 0.05);
    };
    const t = this.ctx.currentTime;
    if (kind === 'short') blow(t, 0.25);
    else if (kind === 'sharp') {
      blow(t, 0.12);
      blow(t + 0.16, 0.35);
    } else if (kind === 'long') {
      blow(t, 0.35);
      blow(t + 0.45, 0.9);
    } else if (kind === 'offside') {
      // Abseits: zwei kurze Pfiffe (ROADMAP 60)
      blow(t, 0.11);
      blow(t + 0.17, 0.11);
    } else if (kind === 'final') {
      blow(t, 0.3);
      blow(t + 0.4, 0.3);
      blow(t + 0.8, 1.1);
    }
  }

  // Geblockter Schuss: dumpfer Aufprall am Körper (ROADMAP 60, Spielwerte).
  block(pan = 0) {
    const d = this.out(pan);
    this.tone('sine', 140, 70, 0.1, 0.35, d);
    this.noise('lowpass', 420, 0.8, 0.08, 0.2, d);
  }

  // Ball an die Bande (Halle): kurzes Holzklopfen.
  board(pan = 0) {
    const d = this.out(pan);
    this.tone('triangle', 230, 170, 0.11, 0.22, d);
    this.noise('bandpass', 1800, 4, 0.04, 0.12, d);
  }

  // Verletzung: besorgtes, leises Raunen der Leute am Rand.
  concern() {
    if (this.crowdLevel < 0.05) return;
    const d = this.out(0);
    const f = this.noise('lowpass', 520, 0.9, 1.1, 0.07 + 0.08 * Math.min(1, this.crowdLevel), d, undefined, 0.25);
    f.frequency.exponentialRampToValueAtTime(300, this.ctx.currentTime + 1.1);
  }

  // Taktik-Hinweis (sim/orderfeedback.js): leiser Zweiklang, nur wenn der Ton an ist.
  hint() {
    if (!this.ctx || this.silent()) return;
    const d = this.out(0);
    const t = this.ctx.currentTime;
    this.tone('sine', 880, 880, 0.12, 0.08, d, t);
    this.tone('sine', 1320, 1320, 0.16, 0.07, d, t + 0.09);
  }

  post(pan = 0) {
    const d = this.out(pan);
    this.tone('sine', 520, 510, 0.7, 0.3, d);
    this.tone('sine', 1370, 1360, 0.5, 0.15, d);
    this.tone('triangle', 2210, 2200, 0.3, 0.06, d);
  }

  save(pan = 0) {
    const d = this.out(pan);
    this.tone('sine', 80, 50, 0.15, 0.5, d);
    this.noise('lowpass', 600, 0.7, 0.12, 0.25, d);
  }

  scrape(hard, pan = 0) {
    const d = this.out(pan);
    this.noise(hard ? 'highpass' : 'bandpass', hard ? 2500 : 700, 0.8, 0.35, hard ? 0.18 : 0.12, d, undefined, 0.03);
  }

  whoosh(pan = 0) {
    const d = this.out(pan);
    const f = this.noise('bandpass', 500, 3, 0.2, 0.15, d, undefined, 0.05);
    f.frequency.exponentialRampToValueAtTime(2500, this.ctx.currentTime + 0.25);
  }

  // Ein paar Leute am Rand – kein Stadion, eher ein kollektives "JAAA!".
  cheer(size = 1) {
    const d = this.out(0);
    const t = this.ctx.currentTime;
    for (let i = 0; i < 3 + size * 2; i++) {
      this.noise('bandpass', 700 + Math.random() * 900, 4, 1.2 + Math.random() * 0.6, 0.06 * size, d, t + Math.random() * 0.15, 0.15);
    }
    this.tone('sawtooth', 220, 330, 0.5, 0.04, d, t + 0.05);
  }

  groan() {
    const d = this.out(0);
    this.tone('sawtooth', 200, 120, 0.8, 0.05, d);
  }

  // Meckern: unverständliches Gebrummel.
  grumble(pan = 0) {
    const d = this.out(pan);
    const t = this.ctx.currentTime;
    for (let i = 0; i < 4; i++) this.tone('sawtooth', 140 + Math.random() * 80, 110 + Math.random() * 40, 0.12, 0.05, d, t + i * 0.13);
  }

  carAlarm(pan = 0) {
    const d = this.out(pan);
    const t = this.ctx.currentTime;
    for (let i = 0; i < 8; i++) this.tone('square', i % 2 ? 1000 : 780, i % 2 ? 1000 : 780, 0.14, 0.05, d, t + i * 0.16);
  }

  bark(pan = 0) {
    const d = this.out(pan);
    const t = this.ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      this.tone('sawtooth', 420, 180, 0.12, 0.06, d, t + i * 0.22);
      this.noise('bandpass', 900, 2, 0.08, 0.05, d, t + i * 0.22);
    }
  }

  // Taube: zweimal tiefes, weiches Gurren (sinkender Ton).
  coo(pan = 0) {
    const d = this.out(pan);
    const t = this.ctx.currentTime;
    this.tone('sine', 420, 330, 0.28, 0.05, d, t);
    this.tone('sine', 400, 300, 0.4, 0.05, d, t + 0.36);
  }

  // Krähe: heiseres, rauhes „Kraah“ – Sägezahn mit Rauschen, kurz abfallend.
  caw(pan = 0) {
    const d = this.out(pan);
    const t = this.ctx.currentTime;
    this.tone('sawtooth', 620, 480, 0.26, 0.07, d, t);
    this.noise('bandpass', 1400, 1.5, 0.22, 0.05, d, t);
  }

  // Grollen in der Ferne: nur tief und leise, ohne den Knall des Blitzes (Vorwarnung vor dem Gewitter).
  rumble() {
    const d = this.out(Math.random() - 0.5);
    const t = this.ctx.currentTime;
    this.noise('lowpass', 120, 0.6, 2.8, 0.14, d, t, 0.6);
  }

  thunder() {
    const d = this.out(Math.random() - 0.5);
    const t = this.ctx.currentTime;
    this.noise('lowpass', 900, 0.5, 0.25, 0.3, d, t);
    this.noise('lowpass', 160, 0.7, 2.6, 0.35, d, t + 0.15, 0.3);
  }

  siren() {
    const d = this.out(-0.7);
    const t = this.ctx.currentTime;
    for (let i = 0; i < 4; i++) this.tone('triangle', i % 2 ? 590 : 440, i % 2 ? 590 : 440, 0.4, 0.04, d, t + i * 0.42);
  }

  hiss() {
    this.noise('highpass', 3500, 0.7, 3, 0.05, this.out(0), undefined, 0.3);
  }

  bird(pan = 0) {
    const d = this.out(pan);
    const t = this.ctx.currentTime;
    const n = 2 + Math.floor(Math.random() * 3);
    const base = 3000 + Math.random() * 1500;
    for (let i = 0; i < n; i++) this.tone('sine', base, base * (1.2 + Math.random() * 0.3), 0.07, 0.03, d, t + i * 0.11);
  }

  bell() {
    const d = this.out(-0.6);
    for (const [f, a] of [[392, 0.05], [784, 0.025], [1175, 0.012]]) this.tone('sine', f, f, 3, a, d);
  }

  carPassing() {
    const d = this.out(Math.random() * 2 - 1);
    const f = this.noise('lowpass', 250, 0.7, 2.5, 0.08, d, undefined, 1.2);
    f.frequency.linearRampToValueAtTime(500, this.ctx.currentTime + 1.2);
  }

  // --- Stimmen und Zuschauer ------------------------------------------------------

  // Zuruf eines Spielers (render/calls.js): aufgenommen (voices.js) oder Männerstimme aus Sägezahn und drei Formanten, je Silbe die Selbstlaute des
  // Worts (place.js VOICE). voice 0…1: Stimmlage.
  call({ text, player, voice = 0.5, line }) {
    if (!this.ctx || this.silent()) return;
    const at = placeSound(player.pos, this.ear ?? { x: 0, z: 0, half: PLACE.ref });
    if (VOICES.on) return this.shout(voiceOf(player), line, at);
    const d = this.out(at), all = syllables(text);
    let t = this.ctx.currentTime;
    all.forEach(([from, to], i) => {
      const last = i === all.length - 1, dur = last ? VOICE.last : VOICE.syllable, f0 = VOICE.f0 + (voice - 0.5) * VOICE.spread;
      const o = this.ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(f0 * 0.92, t);
      o.frequency.linearRampToValueAtTime(f0, t + dur * 0.25);
      if (last) o.frequency.linearRampToValueAtTime(f0 * 0.85, t + dur);
      from.forEach((f, k) => {
        const b = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
        b.type = 'bandpass';
        b.Q.value = VOICE.q[k];
        b.frequency.setValueAtTime(f, t);
        b.frequency.linearRampToValueAtTime(to[k], t + dur);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(VOICE.level[k], t + 0.03);
        g.gain.setValueAtTime(VOICE.level[k], t + dur * 0.55); // Rufen hält den Ton, statt gleich abzuklingen
        g.gain.linearRampToValueAtTime(0.0001, t + dur);
        o.connect(b).connect(g).connect(d);
      });
      this.noise('highpass', 3000, 0.7, 0.05, VOICE.breath, d, t);
      o.start(t);
      o.stop(t + dur + 0.02);
      t += dur * 0.9;
    });
  }

  async shout(voice, line, at) {
    const t = this.ctx.currentTime, buffer = await (this.voices ??= createVoices(this.ctx)).clip(voice, line);
    if (!buffer || this.silent() || this.ctx.currentTime - t > VOICES.late) return;
    const src = this.ctx.createBufferSource(), g = this.ctx.createGain();
    src.buffer = buffer;
    g.gain.value = VOICES.level;
    src.connect(g).connect(this.out(at));
    src.start();
  }

  // Raunen: knapp vorbei, an den Pfosten, glänzende Parade – ein kurzes Anschwellen
  // der Menge, ohne Stimmen.
  oooh() {
    const c = this.crowdLevel;
    if (c < 0.05) return;
    const d = this.out(0);
    const t = this.ctx.currentTime;
    const f = this.noise('bandpass', 380, 1.2, 1.1, 0.1 + c * 0.08, d, t, 0.25);
    f.frequency.setValueAtTime(380, t);
    f.frequency.linearRampToValueAtTime(620, t + 0.3);
    f.frequency.linearRampToValueAtTime(300, t + 1.3);
  }

  // Applaus: kurze Klatscher, dichter bei mehr Zuschauern.
  applause(len = 1.6) {
    const c = this.crowdLevel;
    if (c < 0.05) return;
    const d = this.out(0);
    const t = this.ctx.currentTime;
    const claps = Math.round((10 + c * 50) * len);
    for (let i = 0; i < claps; i++) this.noise('bandpass', 1500 + Math.random() * 1800, 1.5, 0.03, 0.1 + c * 0.06, d, t + Math.random() * len, 0.002);
  }

  // Die Tor-Tröte vom Wirt und vier Töne Vereinshymne.
  goalHorn() {
    const d = this.out(0.2);
    const t = this.ctx.currentTime + 0.2;
    for (const f of [233, 294, 349]) {
      const o = this.tone('sawtooth', f, f * 0.98, 0.9, 0.1, d, t);
      const lfo = this.ctx.createOscillator();
      lfo.frequency.value = 6;
      const depth = this.ctx.createGain();
      depth.gain.value = 4;
      lfo.connect(depth).connect(o.frequency);
      lfo.start(t);
      lfo.stop(t + 1);
    }
    [523, 659, 784, 1047].forEach((f, i) => this.tone('square', f, f, i === 3 ? 0.5 : 0.18, 0.08, d, t + 1.05 + i * 0.2));
  }

  // Stadionsprecher: Gong der Lautsprecheranlage (drei Töne, abfallend) mit etwas Hall.
  gong() {
    if (!this.ctx || this.silent()) return;
    const d = this.out(0);
    const t = this.ctx.currentTime;
    [784, 659, 523].forEach((f, i) => {
      this.tone('sine', f, f, 1.1, 0.12, d, t + i * 0.42);
      this.tone('sine', f * 2, f * 2, 0.5, 0.025, d, t + i * 0.42);
    });
    this.echo(1.6);
  }
  // Kurzer Hall für Durchsagen (auch im Freien klingt die Anlage über den Platz nach).
  echo(sec) {
    if (!this.wet) return;
    const base = this.wet.gain.value;
    const t = this.ctx.currentTime;
    this.wet.gain.cancelScheduledValues(t);
    this.wet.gain.setValueAtTime(Math.max(base, 0.22), t);
    this.wet.gain.setValueAtTime(this.venueWet ?? 0, t + sec);
  }
  // Die Kurve ruft den Nachnamen: zwei kräftige „Silben" aus gefiltertem Rauschen, Stärke nach Menge.
  chant(syllables = 2) {
    if (!this.ctx || this.silent() || this.crowdLevel < 0.05) return;
    const d = this.out(0);
    const t = this.ctx.currentTime;
    const peak = 0.12 + 0.18 * Math.min(1, this.crowdLevel);
    for (let i = 0; i < syllables; i++) {
      this.noise('bandpass', 620 - i * 90, 2.2, 0.32, peak, d, t + i * 0.36, 0.04);
      this.noise('bandpass', 1250 - i * 140, 3, 0.28, peak * 0.5, d, t + i * 0.36, 0.04);
    }
  }

  // Grundrauschen der Zuschauer; Lautstärke folgt Menge und Spannung.
  ensureCrowdBed() {
    if (this.crowdBed || !this.ctx) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 520;
    f.Q.value = 0.7;
    const g = this.ctx.createGain();
    g.gain.value = 0;
    if (PLACE.on) {
      // Die Leute sitzen rundherum: links und rechts verschiedenes Rauschen statt alles aus der Mitte.
      const right = this.ctx.createBufferSource(), both = this.ctx.createChannelMerger(2);
      right.buffer = this.noiseBuffer;
      right.loop = true;
      src.connect(both, 0, 0);
      right.connect(both, 0, 1);
      both.connect(f);
      right.start(0, 0.9);
    } else src.connect(f);
    f.connect(g).connect(this.fx);
    src.start();
    this.crowdBed = { src, gain: g, filter: f };
  }

  // Menge 0…1,5 aus der Zuschauerzahl (3 im Hinterhof, 100 beim Hallenturnier).
  setCrowd(n) {
    this.crowdLevel = Math.max(0, Math.min(1.5, (n ?? 0) / 45));
  }

  // --- Kulisse ----------------------------------------------------------------

  setVenue(id, force = false) {
    if (this.venue === id && !force) return;
    this.venue = id;
    if (!this.ctx) return;
    if (VOICES.on) (this.voices ??= createVoices(this.ctx)).load().catch(() => {});
    this.bed?.stop();
    // Grundrauschen: Wind bzw. Stadt.
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = id === 'park' ? 900 : 280;
    const g = this.ctx.createGain();
    g.gain.value = id === 'hinterhof' ? 0.025 : 0.035;
    src.connect(f).connect(g).connect(this.fx);
    src.start();
    this.bed = src;
    const [wet, pre] = (PLACE.on || id === 'halle' || id === 'hinterhof') && PLACE.hall[id] ? PLACE.hall[id] : [0, 0];
    this.venueWet = wet;
    this.pre.delayTime.value = pre;
    this.wet.gain.value = this.venueWet;
  }

  update(dt, match = null) {
    if (!this.ctx || this.silent()) return;
    // Zuschauer: Grundmurmeln nach Menge, lauter bei Torgefahr und nach Toren.
    if (match && this.crowdLevel > 0.02) {
      this.ensureCrowdBed();
      const hl = match.pitch.halfLength;
      const nearGoal = match.phase === 'play' ? Math.max(0, 1 - (hl - Math.abs(match.ball.pos.x)) / (hl * 0.35)) : 0;
      // Stimmung (Punkt 33): zum Schluss eines knappen Spiels lauter, vor dem Elfmeter still.
      const mood = crowdMood(match);
      const target = match.phase === 'goal' ? 1 : match.phase === 'ended' ? 0.2 : Math.max(nearGoal, mood.tension);
      this.tension += (target - this.tension) * Math.min(1, dt * 1.5);
      const level = this.crowdLevel * (0.07 + 0.16 * this.tension) * mood.hush;
      this.crowdBed.gain.gain.setTargetAtTime(level, this.ctx.currentTime, 0.2);
      this.crowdBed.filter.frequency.setTargetAtTime(480 + 400 * this.tension, this.ctx.currentTime, 0.3);
    } else if (this.crowdBed) this.crowdBed.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.3);
    this.ambienceTimer -= dt;
    if (this.ambienceTimer > 0) return;
    this.ambienceTimer = 1.5 + Math.random() * 3;
    const r = Math.random();
    const pan = Math.random() * 2 - 1;
    if (this.venue === 'park') {
      if (r < 0.7) this.bird(pan);
      else if (r < 0.8) this.bark(pan);
    } else if (this.venue === 'parkplatz') {
      if (r < 0.35) this.carPassing();
    } else if (this.venue === 'hinterhof') {
      if (r < 0.25) this.bird(pan);
    } else if (this.venue === 'ascheplatz') {
      if (r < 0.03) this.bell();
      else if (r < 0.2) this.bird(pan);
    }
  }

  // --- Spielereignisse ----------------------------------------------------------

  // camera: Bildmitte und halbe Bildbreite { x, z, half } in Metern.
  handle(match, camera) {
    if (!this.ctx) return;
    if (this.crowdMatch !== match) {
      this.crowdMatch = match;
      this.setCrowd(match.crowd);
    }
    if (this.silent()) return;
    const ear = typeof camera === 'object' ? camera : { x: camera, z: 0, half: PLACE.ref };
    this.ear = ear;
    const pan = PLACE.on ? placeSound(match.ball.pos, ear) : (match.ball.pos.x - ear.x) / 14;
    this.refAt = PLACE.on && match.referee ? placeSound(match.referee.pos, ear) : 0; // die Pfeife klingt, wo der Schiedsrichter steht

    const hard = match.pitch.surface.hard;
    // Knapp vorbei: Die Menge raunt (Punkt 33).
    if (this.missMatch !== match) (this.missMatch = match), (this.missMemo = {});
    if (nearMiss(match, this.missMemo)) this.oooh();
    // Ball an die Bande/Wand (Plätze mit Wänden): Aufprall = Richtung kehrt sich am Rand um, mit Schwung (ROADMAP 60).
    if (match.pitch.boundary === 'walls') {
      const b = match.ball;
      const pv = this.prevBall?.match === match ? this.prevBall : null;
      const edgeZ = Math.abs(b.pos.z) > match.pitch.halfWidth - 1.2;
      const edgeX = Math.abs(b.pos.x) > match.pitch.halfLength - 1.2 && Math.abs(b.pos.z) > (match.pitch.goalHalfWidth ?? 1.5) + 0.3;
      if (pv && ((edgeZ && Math.sign(b.vel.z) !== Math.sign(pv.vz) && Math.abs(pv.vz) > 3) || (edgeX && Math.sign(b.vel.x) !== Math.sign(pv.vx) && Math.abs(pv.vx) > 3))) this.board(pan);
      this.prevBall = { match, vx: b.vel.x, vz: b.vel.z };
    }
    for (const e of match.events) {
      switch (e.type) {
        case 'shot':
          this.kick(e.power, pan);
          if (e.acro) this.oooh();
          break;
        case 'trick':
          if (e.ok && Math.random() < 0.5) this.oooh();
          break;
        case 'pass':
          this.kick(e.lofted ? 0.5 : 0.3, pan);
          break;
        case 'touch':
          this.touch(pan);
          break;
        case 'header':
          this.header(pan);
          break;
        case 'offside':
          this.whistle('offside');
          break;
        case 'block':
        case 'deflected':
          this.block(pan);
          break;
        case 'injury':
          this.concern();
          break;
        case 'save':
          this.save(pan);
          if (Math.random() < 0.5) this.oooh();
          if (Math.random() < 0.4) this.applause(1);
          break;
        case 'catch':
          this.save(pan);
          break;
        case 'post':
        case 'bar':
          this.post(pan);
          this.oooh();
          break;
        case 'goal': {
          const ours = e.team === match.humanTeam || match.humanTeam === null;
          if (ours) this.cheer(e.ownGoal ? 1 : 2);
          else this.groan();
          // Heimtor: Die Leute am Zaun sind die Heimfans – Tröte, Hymne, Applaus.
          if (e.team === (match.homeTeam ?? 0) && !e.ownGoal && this.crowdLevel > 0.1) {
            this.goalHorn();
            this.applause(2.2);
          } else if (!ours && this.crowdLevel > 0.1) this.applause(0.8);
          break;
        }
        case 'foul':
          this.whistle('sharp');
          break;
        case 'pen_goal':
          if (e.team === match.humanTeam || match.humanTeam === null) this.cheer(1);
          else this.groan();
          break;
        case 'pen_miss':
          if (e.team === match.humanTeam) this.groan();
          else this.cheer(1);
          break;
        case 'shootout_kick':
          this.whistle('short');
          break;
        case 'setpiece':
          if (e.kind === 'kickoff') this.whistle('short');
          break;
        case 'incident':
          if (e.stage !== 'start') break;
          if (e.kind === 'hund') this.bark(pan);
          else if (e.kind === 'polizei') this.siren();
          else if (e.kind === 'sprenger') this.hiss();
          else if (e.kind === 'taube') this.coo(pan);
          else if (e.kind === 'kraehe') this.caw(pan);
          else if (e.kind === 'ersatzschiri' || e.kind === 'zaun') this.grumble(pan);
          else if (e.kind === 'fan') this.cheer(0.6); // die Halle johlt
          break;
        case 'fan_jump':
          this.cheer(0.8);
          break;
        case 'fan_caught':
          this.whistle('short');
          break;
        case 'bark':
          this.bark(pan);
          break;
        case 'coo':
          this.coo(pan);
          break;
        case 'caw':
          this.caw(pan);
          break;
        case 'alarm':
          this.carAlarm(pan);
          break;
        case 'lightning':
          this.thunder();
          break;
        case 'rumble':
          this.rumble();
          break;
        case 'halftime':
        case 'extratime_start':
        case 'extratime_half':
          this.whistle('long');
          break;
        case 'end':
          this.whistle('final');
          break;
        case 'slide':
          this.scrape(hard, pan);
          break;
        case 'whiff':
          this.whoosh(pan);
          break;
        case 'card':
          this.whistle('sharp');
          break;
        // Videobeweis: erst der Aufschrei wie bei jedem Tor. Zählt es, folgt das Tor selbst, sonst pfeift er Abseits.
        case 'var_check':
          if (e.what !== 'goal') this.whistle('short');
          else if (e.team === match.humanTeam || match.humanTeam === null) this.cheer(1);
          else this.groan();
          break;
        case 'var_over':
          if (e.what !== 'goal' || e.ok) break;
          if (e.team === match.humanTeam || match.humanTeam === null) this.groan();
          else this.cheer(1);
          break;
        case 'no_goal':
          this.whistle('sharp');
          this.groan();
          break;
        case 'no_call':
        case 'complain':
          this.grumble(pan);
          break;

        case 'car':
          this.carAlarm(pan);
          break;
      }
    }
  }
}
