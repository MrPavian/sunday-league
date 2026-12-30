import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 900, height: 620 } });
await p.goto('file://' + process.argv[2]); await p.screenshot({ path: process.argv[3] }); await b.close();
