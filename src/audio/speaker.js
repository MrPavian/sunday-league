// Aufgenommener Stadionsprecher (ROADMAP 82 c), KI-erzeugt mit scripts/stimmen/sprecher.py. Setzt jede Durchsage aus Bausteinen zusammen
// (speakertext.js) und spielt sie über die Lautsprecher am Platz. Beim Heimtor antworten die Leute mit dem Nachnamen: dieselbe Aufnahme
// vielstimmig, je mehr Zuschauer, desto voller. Geladen wird erst, wenn er spricht, entpackt nur, was er gerade sagt.
import { getLang } from '../core/i18n.js';
import { speech } from './speakertext.js';
import de from './stimmen/sprecher-de.bin?url';
import deIndex from './stimmen/sprecher-de.json?url';
import en from './stimmen/sprecher-en.bin?url';
import enIndex from './stimmen/sprecher-en.json?url';

// level – Lautstärke; echoes – Rückwürfe der Anlage über den Platz: Verzögerung (s) und Anteil; crowd – Stimmen der Antwort bei wenigen und bei
// vielen Leuten, spread – so weit (s) liegen sie auseinander, eine führt und bleibt verständlich, fans – Lautstärke der Antwort; wait – so lange (s) darf eine Durchsage in der
// Schlange stehen, danach ist sie veraltet; fade – ausblenden, wenn Wichtigeres kommt (s). Spielwerte.
export const SPEAKER = { on: false, level: 0.8, echoes: [[0.13, 0.28], [0.29, 0.14]], crowd: [5, 22], spread: 0.07, fans: 1.1, wait: 12, fade: 0.12 };
const FILES = { de: [de, deIndex], en: [en, enIndex] };
const URGENT = ['goal', 'half', 'end']; // unterbrechen Aufstellung, Wechsel und Karten

const get = (url, kind) => fetch(url).then((r) => (r.ok ? r[kind]() : Promise.reject(new Error(r.status))));

// Verzeichnis der Aufnahmen: Gruppe und Text → [Anfang, Ende] in der Datei. Vorn steht einmal der Kopf, den alle Aufnahmen gemeinsam haben.
export function readIndex({ head, clips }) {
  const book = new Map();
  let at = head;
  for (const [g, list] of Object.entries(clips)) for (const [t, size] of list) book.set(`${g}|${t}`, [at, (at += size)]);
  return book;
}

// Eine Aufnahme als vollständige Tondatei: Kopf und ihr Stück.
export function cutClip(data, { head }, [from, to]) {
  const file = new Uint8Array(head + to - from);
  file.set(new Uint8Array(data, 0, head));
  file.set(new Uint8Array(data, from, to - from), head);
  return file.buffer;
}

export function createSpeaker(ctx, out) {
  let ready = null, playing = null, queue = [], version = 0;
  const clips = new Map();
  const load = () => (ready ??= Promise.all([get(FILES[getLang()][0], 'arrayBuffer'), get(FILES[getLang()][1], 'json')]).then(([data, index]) => ({ data, index, book: readIndex(index) })));
  const clip = ({ data, index, book }, step) => {
    const key = `${step.g}|${step.t}`;
    if (!clips.has(key)) clips.set(key, ctx.decodeAudioData(cutClip(data, index, book.get(key))));
    return clips.get(key);
  };

  // Alle Bausteine ab Zeit t auf den Ausgang legen; Ergebnis: Ende und Zeitpunkt der ersten Antwort der Leute.
  function schedule(steps, buffers, dest, t, crowd) {
    let fans = null;
    steps.forEach((s, i) => {
      const b = buffers[i];
      if (s.fans) {
        fans ??= t;
        const n = Math.round(SPEAKER.crowd[0] + (SPEAKER.crowd[1] - SPEAKER.crowd[0]) * crowd);
        for (let k = 0; k < n; k++) {
          const src = ctx.createBufferSource(), g = ctx.createGain(), pan = ctx.createStereoPanner();
          src.buffer = b;
          const rate = k ? 0.9 + ((k * 0.618) % 1) * 0.28 : 1; // tiefe und helle Stimmen
          src.playbackRate.value = rate;
          g.gain.value = ((SPEAKER.fans * s.fans) / Math.sqrt(n)) * (0.7 + 0.6 * crowd) * (k ? 1 : 1.8);
          pan.pan.value = ((k * 0.382) % 1) * 1.6 - 0.8;
          src.connect(g).connect(pan).connect(dest.fans);
          // Mitten übereinander: Schnellere Stimmen setzen etwas später ein, sonst verschwimmt der Name.
          src.start(t + Math.max(0, (b.duration - b.duration / rate) / 2) + (k ? ((k * 0.755) % 1) * SPEAKER.spread : SPEAKER.spread / 2));
        }
        t += SPEAKER.spread;
      } else {
        const src = ctx.createBufferSource();
        src.buffer = b;
        src.connect(dest.voice);
        src.start(t);
      }
      t += b.duration + s.gap;
    });
    return { end: t, fans };
  }

  // Ausgang einer Durchsage: Stimme mit Rückwürfen, Antwort der Leute ohne Anlage.
  function buses(level) {
    const main = ctx.createGain(), voice = ctx.createGain(), fans = ctx.createGain();
    main.gain.value = level * SPEAKER.level;
    voice.connect(main);
    for (const [sec, share] of SPEAKER.echoes) {
      const d = ctx.createDelay(0.5), g = ctx.createGain();
      d.delayTime.value = sec;
      g.gain.value = share;
      voice.connect(d).connect(g).connect(main);
    }
    fans.connect(main);
    main.connect(out);
    return { main, voice, fans };
  }

  async function next() {
    const job = queue.shift();
    if (!job) return void (playing = null);
    const mine = version;
    playing = { job };
    try {
      const store = await load(), rng = (a) => a[Math.floor(Math.random() * a.length)];
      const steps = speech(job.line, getLang(), (g, t) => store.book.has(`${g}|${t}`), rng);
      const buffers = await Promise.all(steps.map((s) => clip(store, s)));
      if (mine !== version) return;
      if (steps.length && ctx.currentTime - job.at < SPEAKER.wait) {
        const dest = buses(job.level()), start = ctx.currentTime + 0.05, plan = schedule(steps, buffers, dest, start, job.crowd);
        playing = { job, dest };
        if (plan.fans && job.onFans) setTimeout(() => mine === version && job.onFans(), (plan.fans - ctx.currentTime) * 1000);
        await new Promise((r) => setTimeout(r, (plan.end - ctx.currentTime) * 1000));
      } else job.onFans?.();
    } catch {
      job.onFans?.(); // Datei fehlt oder das Gerät kennt das Format nicht: Die Einblendungen bleiben.
    }
    if (mine === version) next();
  }

  const cut = () => {
    const d = playing?.dest;
    version++;
    playing = null;
    if (!d) return;
    d.main.gain.setTargetAtTime(0, ctx.currentTime, SPEAKER.fade / 3);
    setTimeout(() => d.main.disconnect(), SPEAKER.fade * 2000);
  };

  return {
    load,
    // line – Zeile aus sim/announcer.js, level() – Lautstärke des Reglers, crowd – 0…1, onFans – wenn die Leute antworten.
    say(line, { level = () => 1, crowd = 0.5, onFans = null } = {}) {
      const urgent = URGENT.includes(line.kind);
      if (urgent) {
        queue = queue.filter((j) => URGENT.includes(j.line.kind));
        if (playing && !URGENT.includes(playing.job.line.kind)) cut();
      } else if (playing?.job.line.kind === 'lineup') cut(); // sonst liest er noch die Aufstellung vor, während es schon Karten gibt
      queue.push({ line, level, crowd, onFans, at: ctx.currentTime });
      if (!playing) next();
    },
    stop() {
      queue = [];
      cut();
    },
    busy: () => !!playing,
  };
}
