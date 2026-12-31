// Nimmt Durchsagen genau so auf, wie das Spiel sie spielt (audio/speaker.js), je Durchsage eine Datei. node sprecherprobe.mjs <Server> <de|en> <Ordner> <Leute 0…1> [Nummern]
import { createRequire } from 'node:module'; import { mkdirSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [base, lang, dir, crowd, only] = process.argv.slice(2); mkdirSync(dir, { recursive: true });
const P = (name, shirtNo) => ({ name, shirtNo }), L = lang === 'en';
const [A, B, C, D] = L ? [P('Callum Hughes', 9), P('Łukasz Kowalski', 7), P('Ryan Fletcher', 11), P('Zorro Zettmann', 23)] : [P('Kevin Krause', 9), P('Łukasz Yılmaz', 7), P('Jan Wieczorek', 11), P('Zorro Zettmann', 23)];
const away = L ? 'Kingfisher 1919' : 'SV Kaimauer', reg = L ? 'Water Tower TSV' : 'TSV Blau-Weiß Schleusenhofen 1908', N = ['Meine Elf', away];
const lines = [
  { kind: 'welcome', names: N }, { kind: 'lineup', names: N, players: [B, C, A, D] },
  { kind: 'goal', home: true, team: 0, p: A, names: N, score: [1, 0] }, { kind: 'goal', team: 1, p: C, names: N, score: [1, 1] }, { kind: 'sub', team: 1, p: C, on: B, names: ['Meine Elf', reg], score: [1, 1] },
  { kind: 'card', color: 'yellow', team: 1, p: C, names: N }, { kind: 'crowd', count: 23450, names: N }, { kind: 'added', minutes: 3, names: N }, { kind: 'half', names: N, score: [1, 1] },
  { kind: 'goal', home: true, team: 0, p: B, names: N, score: [2, 1] }, { kind: 'end', names: N, score: [2, 1] }, { kind: 'end', names: N, score: [0, 0] }];
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), pick = only ? only.split(',').map(Number) : lines.map((_, i) => i);
await Promise.all(pick.map(async (i) => {
  const p = await b.newPage(); p.on('pageerror', (e) => console.log('Fehler', e.message));
  await p.goto(`${base}/src/core/i18n.js`); // leichte Seite derselben Herkunft, das Spiel selbst läuft nicht mit
  const r = await p.evaluate(async ([base, line, crowd, lang]) => {
    const { setLang } = await import(`${base}/src/core/i18n.js`); setLang(lang);
    const { createSpeaker } = await import(`${base}/src/audio/speaker.js`);
    const ctx = new AudioContext({ sampleRate: 24000 }), out = ctx.createGain(), rec = ctx.createScriptProcessor(4096, 2, 1), got = [];
    rec.onaudioprocess = (e) => got.push(Float32Array.from(e.inputBuffer.getChannelData(0), (v, k) => (v + e.inputBuffer.getChannelData(1)[k]) / 2));
    out.connect(rec).connect(ctx.destination); await ctx.resume();
    const s = createSpeaker(ctx, out); await s.load(); let fans = null; const t0 = ctx.currentTime;
    s.say(line, { crowd, onFans: () => (fans = ctx.currentTime - t0) });
    while (s.busy()) await new Promise((r) => setTimeout(r, 50));
    await new Promise((r) => setTimeout(r, 600));
    const n = got.reduce((a, g) => a + g.length, 0), all = new Float32Array(n); let k = 0; for (const g of got) all.set(g, k), (k += g.length);
    const bytes = new Uint8Array(all.buffer); let str = ''; for (let j = 0; j < bytes.length; j += 8192) str += String.fromCharCode(...bytes.subarray(j, j + 8192));
    return { data: btoa(str), sec: n / 24000, fans, peak: all.reduce((m, v) => Math.max(m, Math.abs(v)), 0) };
  }, [base, lines[i], Number(crowd), lang]);
  writeFileSync(`${dir}/${lang}_${String(i).padStart(2, '0')}.f32`, Buffer.from(r.data, 'base64')); console.log(i, lines[i].kind, 'Länge', r.sec.toFixed(1), 's, Leute ab', r.fans?.toFixed(1) ?? '–', 'Spitze', r.peak.toFixed(2)); await p.close();
}));
await b.close();
