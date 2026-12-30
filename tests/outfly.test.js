import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { BALL_FENCE, ballFence, createOutFly, OUTFLY } from '../src/render/outfly.js';
import { VENUES } from '../src/render/venues/index.js';
import { BALL_RADIUS } from '../src/sim/ball.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { BUND_PITCHES, NET_DEPTH, PITCHES } from '../src/sim/pitch.js';
import { startSetPiece } from '../src/sim/setpieces.js';
import { createRng } from '../src/core/rng.js';

// Nutzerwunsch 2026-12-30: Der Ball fliegt nach dem Toraus sichtbar in den Fangzaun, statt an der Torlinie herunterzufallen.
const FENCED = [PITCHES.ascheplatz, PITCHES.rasenplatz, PITCHES.sportplatz, PITCHES.grossfeld, BUND_PITCHES.stadion, BUND_PITCHES.grossfeld_tribuene];

// Toraus bei (hl + 0.2, y, z) mit Tempo v: gezeigten Ball Schritt für Schritt mitschreiben.
function out(pitch, { y = 0.5, z = 6, v = { x: 18, y: 2, z: 0 }, type = 'goalkick' } = {}) {
  const m = createMatch({ seed: 3, pitch, human: false });
  for (let i = 0; i < 300; i++) stepMatch(m, undefined, 1 / 60);
  const side = 1, hl = pitch.halfLength, hits = [], path = [];
  Object.assign(m.ball.pos, { x: side * (hl + 0.2), y, z });
  m.ball.holder = null;
  const gk = m.players.filter((p) => p.role === 'gk').sort((a, b) => b.pos.x - a.pos.x)[0].team;
  if (type === 'goalkick') startSetPiece(m, { type, team: gk, spot: { x: hl - 1.5, z: 0 } });
  else startSetPiece(m, { type, team: 1 - gk, spot: { x: hl - 0.3, z: Math.sign(z) * (pitch.halfWidth - 0.3) } });
  const o = createOutFly((...p) => hits.push(p));
  o.start(m, v);
  const { lineup } = m.setPiece;
  for (let i = 0; i < 1200 && o.at; i++) {
    path.push({ ...o.at });
    stepMatch(m, undefined, 1 / 60);
    o.step(m);
  }
  return { m, hits, path, lineup };
}
const inGoal = (pitch, p) => Math.abs(p.x) > pitch.halfLength + BALL_RADIUS && Math.abs(p.x) < pitch.halfLength + NET_DEPTH && Math.abs(p.z) < pitch.goalHalfWidth && p.y < pitch.goalHeight;

describe('Ball nach dem Toraus', () => {
  it('fliegt auf jedem Platz mit Zaun hinein, fällt herunter und liegt am Ende am Punkt', () => {
    for (const pitch of FENCED) {
      const { off } = ballFence(pitch), { hits, path, lineup } = out(pitch), fx = pitch.halfLength + off, last = path.at(-1);
      expect(hits.length, pitch.id).toBe(1);
      expect(Math.max(...path.map((p) => p.x)), pitch.id).toBeLessThanOrEqual(fx);
      expect(Math.max(...path.map((p) => p.x)), pitch.id).toBeGreaterThan(fx - 0.3);
      expect(Math.hypot(last.x - lineup.ball.x, last.z - lineup.ball.z), pitch.id).toBeLessThan(0.6);
    }
  });

  it('nie durchs Tor: knapp über die Latte, knapp am Pfosten vorbei, flach und hoch, Abstoß und Ecke', () => {
    for (const pitch of FENCED)
      for (const type of ['goalkick', 'corner'])
        for (const [y, z, vx, vz] of [[pitch.goalHeight + 0.3, 0.2, 4, 0.3], [pitch.goalHeight + 0.3, -0.5, 18, 2], [0.3, pitch.goalHalfWidth + 0.3, 6, -4], [1.2, -pitch.goalHalfWidth - 0.4, 20, 5], [0.11, 7, 3, 0]]) {
          const { path } = out(pitch, { y, z, v: { x: vx, y: 0.5, z: vz }, type });
          expect(path.filter((p) => inGoal(pitch, p)), `${pitch.id} ${type} ${y}/${z}`).toEqual([]);
          for (let i = 1; i < path.length; i++) expect(Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z), `${pitch.id} ${type} ${y}/${z} Sprung`).toBeLessThan(0.75);
        }
  });

  it('nach einer Kerze liegt er rechtzeitig beim Torwart', () => {
    for (const pitch of FENCED) {
      const { path } = out(pitch, { y: 6, z: 5, v: { x: 2, y: 16, z: 0 } });
      expect(path.at(-1).y, pitch.id).toBeLessThan(1);
    }
  });

  it('höher als der Zaun: fliegt darüber und kommt darüber zurück', () => {
    for (const pitch of FENCED) {
      const { off, h } = ballFence(pitch), fx = pitch.halfLength + off, { hits, path } = out(pitch, { y: h + 1, z: 8, v: { x: 20, y: 3, z: 0 } });
      expect(hits, pitch.id).toEqual([]);
      expect(Math.max(...path.map((p) => p.x)), pitch.id).toBeGreaterThan(fx + 0.5);
      for (let i = 1; i < path.length; i++) if ((path[i].x > fx) !== (path[i - 1].x > fx)) expect(path[i].y, pitch.id).toBeGreaterThan(h);
    }
  });

  it('ändert am Spiel nichts und bleibt auf Plätzen ohne Fangzaun aus', () => {
    const run = (show) => {
      const m = createMatch({ seed: 5, pitch: PITCHES.rasenplatz, human: false, duration: 60 }), vel = {}, log = [];
      const o = createOutFly();
      let n = 0;
      for (let i = 0; i < 9000 && m.phase !== 'ended'; i++) {
        stepMatch(m, undefined, 1 / 60);
        if (show) {
          o.step(m);
          if (m.events.some((e) => e.type === 'out' && e.restart !== 'throwin')) o.start(m, vel), n++;
          Object.assign(vel, m.ball.vel);
        }
        m.events.length = 0;
        if (i % 60 === 0) log.push(m.ball.pos.x, m.ball.pos.y, m.ball.pos.z, m.players[3].pos.x);
      }
      return { log, n };
    };
    const shown = run(true);
    expect(shown.n).toBeGreaterThan(2);
    expect(shown.log).toEqual(run(false).log);
    const n = createMatch({ seed: 3, pitch: PITCHES.park, human: false }), o = createOutFly();
    startSetPiece(n, { type: 'goalkick', team: 0, spot: { x: -n.pitch.halfLength + 1.5, z: 0 } });
    o.start(n, { x: -18, y: 2, z: 0 });
    expect(o.at).toBe(null);
    expect(OUTFLY.on).toBe(true);
  });

  it('die Spielorte zeichnen den Zaun genau dort, wo der Ball hängen bleibt', () => {
    const canvas = () => ({ getContext: () => ({ createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData() {}, fillRect() {}, fillText() {}, strokeRect() {}, beginPath() {}, measureText: () => ({ width: 10 }) }) });
    vi.stubGlobal('document', { createElement: canvas });
    for (const id of Object.keys(BALL_FENCE)) {
      const pitch = PITCHES[id] ?? BUND_PITCHES[id], venue = VENUES.find((v) => v.id === id), root = new THREE.Group(), { off, h, over } = BALL_FENCE[id];
      venue.build(root, pitch, createRng(1), new THREE.Scene());
      root.updateMatrixWorld(true);
      const fence = root.children.filter((g) => g.isGroup && g.children.length > 12).map((g) => new THREE.Box3().setFromObject(g)).find((b) => b.max.x - b.min.x < 0.2 && Math.abs((b.max.x + b.min.x) / 2 - pitch.halfLength - off) < 0.05);
      expect(fence, id).toBeTruthy();
      expect(fence.max.y, id).toBeCloseTo(h, 1);
      expect(fence.max.z, id).toBeCloseTo(pitch.halfWidth + over, 0);
    }
    vi.unstubAllGlobals();
  });
});
