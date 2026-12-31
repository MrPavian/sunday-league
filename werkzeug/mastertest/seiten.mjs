// seiten.mjs <Stände-Ordner> <Ausgabe-Ordner> <Aufträge Stand:Sprache:Größe,…>: jeder Reiter des Vereinsheims mit einem gewachsenen Stand. Sucht kaputte Zahlen, abgeschnittene Texte, falsche Sprache, zu kleine Knöpfe,
// seitliches Scrollen, Seitenfehler und Barrieren (axe-core); macht je Seite ein Bild. Server: E2E_BASE.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const [staende, aus, auftraege] = process.argv.slice(2), R = process.env.REPO, { launch, page, click, hScroll, smallTargets, settle, SIZES } = await import(`file://${R}/scripts/e2e/lib.mjs`);
SIZES.hoch = { width: 360, height: 2600, touch: true }; // nur zum Ansehen: ganze Seite ohne Rollen
const TABS = [['home'], ['team', 'squad'], ['team', 'transfers'], ['team', 'lineup'], ['team', 'training'], ['season', 'table'], ['season', 'fixtures'], ['season', 'cup'], ['club', 'cash'], ['club', 'leben'], ['club', 'kit'], ['club', 'me'], ['pub'], ['phone', 'chat']];
const axe = readFileSync(process.env.AXE, 'utf8'); mkdirSync(aus, { recursive: true });
const pruef = (lang) => {
  const club = document.getElementById('club'), t = club.innerText, zeilen = [...new Set(t.split('\n').map((s) => s.trim()).filter(Boolean))], out = {};
  out.kaputt = zeilen.filter((z) => /undefined|NaN|\[object|\bnull\b|Infinity|\$\{/.test(z)).slice(0, 5);
  const de = /\b(der|die|das|und|ist|nicht|für|eine?r?|von|auf|noch|wird|sind|mit dem|euch|kein|heute|Woche|Spieler|Verein)\b/, en = /\b(the|and|with|your|you|are|week|player|for)\b/;
  out.sprache = zeilen.filter((z) => (lang === 'en' ? de : en).test(z)).slice(0, 12);
  out.ab = [];
  for (const el of club.querySelectorAll('*')) {
    if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) || !el.offsetParent) continue;
    const s = getComputedStyle(el); if (s.overflowX === 'visible' && s.overflowY === 'visible') continue; if (/(auto|scroll)/.test(s.overflowX + s.overflowY)) continue;
    if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 3) out.ab.push(`${(el.className?.baseVal ?? el.className) || el.tagName}: „${el.textContent.trim().slice(0, 50)}“ ${el.scrollWidth}x${el.scrollHeight} in ${el.clientWidth}x${el.clientHeight}`);
  }
  out.ab = [...new Set(out.ab)].slice(0, 8);
  // Text ragt aus dem Kasten seines Knopfs/seiner Karte heraus
  out.raus = [...club.querySelectorAll('button, .m-card, .ui-chip, .chip, .badge')].filter((b) => b.offsetParent).filter((b) => { const r = b.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(b); const q = g.getBoundingClientRect(); return r.width > 0 && q.width > 0 && (q.right > r.right + 3 || q.left < r.left - 3) && getComputedStyle(b).overflowX === 'visible'; }).map((b) => `${b.className} „${b.textContent.trim().slice(0, 40)}“`).slice(0, 6);
  return out;
};
const b = await launch(), erg = [];
for (const a of auftraege.split(',')) {
  const [stand, lang, size] = a.split(':');
  const p = await page(b, size, { query: '?notitle&debug', store: { 'sunday-league:career': readFileSync(`${staende}/${stand}.json`, 'utf8'), 'sunday-league:lang': lang } });
  await click(p, '.career [data-c="continue"]'); await p.waitForTimeout(1500); await p.evaluate(axe);
  for (const [area, tab] of TABS) {
    await click(p, `[data-action="area"][data-value="${area}"]`).catch((e) => p.errors.push(`${area}: ${e.message}`));
    if (tab) await p.evaluate((t) => document.querySelector(`[data-action="tab"][data-value="${t}"]`)?.click(), tab);
    await p.waitForTimeout(250); await settle(p);
    if (area === 'phone') { await p.evaluate(() => document.querySelector('[data-action="phone-open"]')?.click()); await p.waitForTimeout(400); }
    const o = { stand, lang, size, seite: tab ?? area, ...(await p.evaluate(pruef, lang)) };
    if (await hScroll(p)) o.scroll = true;
    if (SIZES[size].touch) { const k = await smallTargets(p, '#club button', ['.cal-day']); if (k.length) o.klein = k.slice(0, 4); }
    o.axe = await p.evaluate(async () => (await axe.run('#club', { resultTypes: ['violations'], runOnly: ['wcag2a', 'wcag2aa'] })).violations.map((v) => `${v.impact} ${v.id} ×${v.nodes.length}: ${v.nodes[0].target.join(' ')} ${v.nodes[0].any[0]?.message?.slice(0, 120) ?? ''}`)).catch((e) => ['axe: ' + e.message]);
    if (p.errors.length) { o.fehler = [...p.errors]; p.errors.length = 0; }
    await p.screenshot({ path: `${aus}/${stand}-${lang}-${size}-${o.seite}.png`, fullPage: true });
    erg.push(o);
  }
  await p.context().close(); console.log(a, 'fertig');
}
writeFileSync(`${aus}/erg-${auftraege.replace(/[^\w]+/g, '_').slice(0, 60)}.json`, JSON.stringify(erg)); await b.close();
