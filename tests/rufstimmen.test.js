// Aufgenommene Zurufe (audio/voices.js, ROADMAP 82): Jeder Satz hat in jeder Sprache und Stimme seine Aufnahme, die Stimme passt zum Spieler,
// und fehlt die Datei, bleibt es still statt falsch.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { clipRange, createVoices, pitchOf, voiceOf } from '../src/audio/voices.js';
import INDEX from '../src/audio/stimmen/zurufe.json';
import { createCalls, LINES, WORDS } from '../src/render/calls.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';

const all = Object.values(LINES);
const p = (more = {}) => ({ id: '0-1', age: 27, traits: [], look: { height: 1 }, ...more });

describe('Aufnahmen der Zurufe', () => {
  for (const [lang, k] of [['de', 0], ['en', 1]])
    it(`${lang}: zu jedem Satz, jeder Stimme und beiden Lagen liegt genau eine lesbare Aufnahme in der Datei`, () => {
      const file = readFileSync(new URL(`../src/audio/stimmen/zurufe-${lang}.ogg`, import.meta.url)), lines = all.flatMap((l) => l[k]).length;
      expect(INDEX.lines).toBe(lines);
      expect(INDEX[lang].length).toBe(lines * INDEX.voices.length * 2);
      let end = 0;
      for (let pitch = 0; pitch < 2; pitch++)
        for (const v of INDEX.voices)
          for (let i = 0; i < lines; i++) {
            const [a, b] = clipRange(lang, pitch, v, i);
            expect(a).toBe(end);
            expect(file.subarray(a, a + 4).toString()).toBe('OggS');
            expect(file.subarray(a, b).includes('OpusHead')).toBe(true);
            expect(file.subarray(a, b).includes('AI-generated voice')).toBe(true); // Kennzeichnung in jeder Aufnahme
            end = b;
          }
      expect(end).toBe(file.length);
    });

  it('der Zuruf nennt die Nummer seines Satzes', () => {
    const texts = Object.values(WORDS).flat(), m = createMatch({ seed: 9101, pitch: PITCHES.park, human: false }), calls = createCalls();
    let n = 0;
    for (let k = 0; m.phase !== 'ended' && k < 30000; k++) {
      stepMatch(m, undefined, 1 / 60);
      const call = calls.feed(m);
      m.events.length = 0;
      if (call) n++, expect(texts[call.line]).toBe(call.text);
    }
    expect(n).toBeGreaterThan(3);
  });
});

describe('Wer wie klingt', () => {
  it('Meckerer, Anführer, Junge, Große und Ältere haben ihre Stimme, jeder behält seine', () => {
    expect(voiceOf(p({ traits: ['meckerer'] }))).toBe('meckernd');
    expect(voiceOf(p({ captain: true }))).toBe('kraeftig');
    expect(voiceOf(p({ age: 18 }))).toBe('jung');
    expect(voiceOf(p({ look: { height: 1.1 } }))).toBe('tief');
    expect(voiceOf(p({ age: 40 }))).toBe('ruhig');
    expect(voiceOf(p())).toBe(voiceOf(p()));
  });
  it('auf dem Platz klingen die Spieler verschieden, und jede Stimme gibt es', () => {
    for (const pitch of [PITCHES.park, PITCHES.grossfeld]) {
      const got = createMatch({ seed: 5, pitch, human: false }).players.map(voiceOf);
      expect(got.every((v) => INDEX.voices.includes(v))).toBe(true);
      expect(new Set(got).size).toBeGreaterThan(2);
    }
  });
  it('die Spieler verteilen sich auf beide Stimmlagen', () => {
    const high = createMatch({ seed: 5, pitch: PITCHES.grossfeld, human: false }).players.map(pitchOf).filter((x) => x === 1).length;
    expect(high).toBeGreaterThan(6);
    expect(high).toBeLessThan(16);
  });
});

describe('Laden', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('die Datei wird einmal geholt, jeder Ruf einmal entpackt', async () => {
    const fetch = vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(400000) })), ctx = { decodeAudioData: vi.fn(async (d) => ({ bytes: d.byteLength })) };
    vi.stubGlobal('fetch', fetch);
    const v = createVoices(ctx);
    const big = p({ look: { height: 1.1 } }), kid = p({ age: 18 });
    const [a, b] = await Promise.all([v.clip(big, 0), v.clip(kid, 4)]);
    await v.clip(big, 0);
    expect([fetch.mock.calls.length, ctx.decodeAudioData.mock.calls.length]).toEqual([1, 2]);
    expect([a.bytes, b.bytes]).toEqual([INDEX.de[0], INDEX.de[INDEX.voices.indexOf('jung') * INDEX.lines + 4]]);
  });
  it('ohne Datei oder mit unbekanntem Format kommt kein Ton und kein Fehler', async () => {
    vi.stubGlobal('fetch', async () => ({ ok: false, status: 404 }));
    expect(await createVoices({}).clip(p(), 0)).toBe(null);
    vi.stubGlobal('fetch', async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(400000) }));
    expect(await createVoices({ decodeAudioData: async () => { throw new Error('Format'); } }).clip(p(), 0)).toBe(null);
  });
});
