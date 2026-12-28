// menues.mjs <Spielstand> : Standbilder aller Menüs bei 1920×1080
import { open } from './kamera.mjs'; import fs from 'node:fs'; import { NEWEST_ID } from '/home/user/sunday-league/src/data/changelog.js';
export const STORE = (f) => ({ 'sunday-league:career': fs.readFileSync(f, 'utf8'), 'sunday-league:seenChangelog': NEWEST_ID, 'sunday-league:viewmode': 'ganz', 'sunday-league:advice': 'aus', 'sunday-league:announcer': 'aus', 'sunday-league:coachlevel': 'profi', 'sunday-league:quality': 'PC_ULTRA' });
// Aus dem Vereinsheim ins nächste Karrierespiel an die Seitenlinie
export async function anpfiff(p) {
  await p.settle(); await p.evaluate(() => document.querySelector('.career [data-c="continue"]').click()); await p.waitForTimeout(1200); await p.settle(10);
  await p.evaluate(() => document.querySelector('[data-action="onPokalCoach"], [data-action="onCoach"]').click()); await p.waitForTimeout(1200); await p.settle(5);
}
if (process.argv[1].endsWith('menues.mjs')) {
  const p = await open({ query: '?notitle&debug', store: STORE(process.argv[2]) }); await p.settle();
  await p.evaluate(() => document.querySelector('.career [data-c="continue"]').click()); await p.waitForTimeout(1200); await p.settle(30);
  const shot = async (n) => { await p.settle(30); await p.waitForTimeout(150); await p.settle(5); await p.screenshot({ path: `m_${n}.png` }); };
  await shot('home');
  for (const [a, t] of [['team', 'squad'], ['team', 'lineup'], ['team', 'transfers'], ['team', 'training'], ['season', 'table'], ['season', 'fixtures'], ['club', 'cash'], ['club', 'kit'], ['pub', ''], ['phone', '']]) {
    await p.evaluate(([x, y]) => { document.querySelector(`[data-action="area"][data-value="${x}"]`).click(); if (y) document.querySelector(`[data-action="tab"][data-value="${y}"]`)?.click(); }, [a, t]); await p.waitForTimeout(a === 'pub' ? 1500 : 200); await shot(t || a);
  }
  console.log(await p.evaluate(() => [__sl.pixel.width, __sl.pixel.height, document.querySelector('#club')?.className, [...document.querySelectorAll('#club *')].filter((e) => e.scrollHeight > e.clientHeight + 30 && /auto|scroll/.test(getComputedStyle(e).overflowY)).map((e) => e.className || e.id).slice(0, 5)])); await p.fin();
}
