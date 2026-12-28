const [dir, out, size] = process.argv.slice(2); const { launch, page, founding, newCareer } = await import(`file://${dir}/scripts/e2e/lib.mjs`);
const b = await launch(); const p = await page(b, size, {}); 
await p.click('.career button'); await p.waitForTimeout(700); await p.fill('#cc-first', 'Toni').catch(() => {}); await p.fill('#cc-last', 'Test').catch(() => {}); await p.click('#creator [data-action="done"]').catch(() => {}); await p.waitForTimeout(1200);
await p.locator('select[data-verband]').scrollIntoViewIfNeeded(); await p.screenshot({ path: `${out}/ausw-${size}-verband.png` }); console.log('Fehler', p.errors.length); await b.close();
