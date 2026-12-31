// ansichten.mjs <Bildordner> <Repo> <datei:größe[:sprache],…> <tab,tab,…>: Vereinsheim-Tabs ganzseitig, prüft Überlauf und Seitenfehler
import { readFileSync } from 'node:fs'; const [, , dir, repo, jl, tl] = process.argv; const L = await import(repo + '/scripts/e2e/lib.mjs');
const b = await L.launch(); const tabs = tl.split(',');
const run = async ([f, size, lang]) => { const p = await L.page(b, size, { store: { 'sunday-league:career': readFileSync(`${dir}/${f}.json`, 'utf8'), ...(lang ? { 'sunday-league:lang': lang } : {}) } });
  await p.click('.career button').catch((e) => console.log(f, 'Karriereknopf', e.message.slice(0, 80))); await p.waitForTimeout(1200);
  for (const t of tabs) { const ok = t === 'home' || await p.evaluate((v) => { const x = document.querySelector(`[data-action="tab"][data-value="${v}"]`); x?.click(); return !!x; }, t); await p.waitForTimeout(600);
    const m = await p.evaluate(() => { const over = [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > innerWidth + 1 && getComputedStyle(e).position !== 'fixed'; }).slice(0, 3).map((e) => `${e.tagName}.${e.className}`.slice(0, 60)); return { seite: [document.documentElement.scrollWidth, innerWidth], over }; });
    console.log(f, size, lang ?? 'de', t, ok ? '' : 'KEIN KNOPF', JSON.stringify(m), 'Fehler', p.errors.length, p.errors[0]?.slice(0, 160) ?? '');
    await p.screenshot({ path: `${dir}/a-${f}-${size}-${t}.png`, fullPage: false }); }
  await p.context().close(); };
await Promise.all(jl.split(',').map((x) => run(x.split(':')).catch((e) => console.log(x, e.message.slice(0, 200)))));
await b.close();
