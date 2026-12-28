// ligabild.mjs <Bildordner>: Tabelle, Startseite, Saisonende, Einstellungen mit Spielständen in echter Ligagröße
import { readFileSync } from 'node:fs'; const dir = process.argv[2]; const L = await import(process.argv[3] + '/scripts/e2e/lib.mjs');
const b = await L.launch(); const jobs = (process.argv[4] ?? 'l5:port,l5:tiny,l5:land,l12:port,l10:desk,l3k:port,l5e:port,l5:port:en').split(',').map((x) => x.split(':'));
const run = async ([f, size, lang]) => { const raw = readFileSync(`${dir}/${f}.json`, 'utf8');
  const p = await L.page(b, size, { store: { 'sunday-league:career': raw, ...(lang ? { 'sunday-league:lang': lang } : {}) } }); const n = `${dir}/${f}-${size}${lang ?? ''}`;
  await p.click('.career button').catch((e) => console.log(n, 'Karriereknopf', e.message.slice(0, 80))); await p.waitForTimeout(1500);
  await p.screenshot({ path: `${n}-heute.png`, fullPage: false });
  const ok = await p.evaluate(() => { const x = document.querySelector('[data-action="tab"][data-value="table"]'); x?.click(); return !!x; }); await p.waitForTimeout(700);
  const m = await p.evaluate(() => { const t = document.querySelector('table.league'); const s = document.querySelector('.pin-sheet'); return t ? { zeilen: t.querySelectorAll('tbody tr').length, zonen: t.querySelectorAll('td.zone').length, breite: [s.scrollWidth, s.clientWidth], seite: [document.documentElement.scrollWidth, innerWidth], legende: document.querySelector('[data-testid=zone-legend]')?.innerText.replace(/\n/g, ' | ') } : 'keine Tabelle'; });
  console.log(n.split('/').at(-1), ok, JSON.stringify(m), 'Fehler', p.errors.length, p.errors[0]?.slice(0, 200) ?? '');
  const s = await p.$('.pin-sheet'); if (s) await s.screenshot({ path: `${n}-tabelle.png` }); await p.context().close(); };
for (let i = 0; i < jobs.length; i += 3) await Promise.all(jobs.slice(i, i + 3).map((j) => run(j).catch((e) => console.log(j, e.message.slice(0, 200)))));
await b.close();
