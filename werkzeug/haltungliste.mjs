// Liste aller Anliegen mit Wahlen und mittlerer Wirkung auf fünf Wünsche: node haltungliste.mjs <Repo> <haltung.json>
import { readFileSync } from 'node:fs';
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const { MATTERS } = await import(`file://${process.argv[2]}/src/career/deskmatters.js`);
const h = JSON.parse(readFileSync(process.argv[3]));
const f = (v) => (Math.abs(v) < 0.05 ? '·' : (v > 0 ? '+' : '') + v.toFixed(1));
for (const [id, x] of Object.entries(MATTERS)) { const r = h[id]; console.log(`${id} [${x.area}] ${x.title}`);
  x.options.forEach((o, k) => { const vs = (r ?? []).map((z) => z.v[k]).filter(Boolean); if (!vs.length) return console.log('   ', o.label, '?'); const m = (q) => vs.reduce((s, v) => s + q(v), 0) / vs.length;
    console.log('   ', o.label.padEnd(34), `G${f(m((v) => (v.cash - v.cost) / 6))} J${f(m((v) => v.youth / 0.0044))} E${f(m((v) => v.team / 0.0032 + v.happy / 4))} M${f(m((v) => v.mood / 0.02))} N${f(m((v) => v.nb))} F${f(m((v) => v.fans))} P${f(m((v) => v.pitch / 0.04))} T${f(m((v) => v.trust / 2))} r${m((v) => v.lasts)}`); }); }
