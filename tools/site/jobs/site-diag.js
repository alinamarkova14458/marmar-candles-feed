// Diagnose: does the Imunify JS challenge pass if we wait?
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('https://marmarcandles.com/wp-login.php', { waitUntil: 'domcontentloaded', timeout: 60000 });
  for (let i = 0; i < 12; i++) { await p.waitForTimeout(5000); const t = await p.title(); console.log(i, JSON.stringify(t), p.url(), !!(await p.$('#user_login'))); if (await p.$('#user_login')) break; }
  console.log('cookies', (await p.context().cookies()).map(c => c.name).join(','));
  await p.goto('https://marmarcandles.com/lv/', { waitUntil: 'domcontentloaded', timeout: 60000 }); console.log('home after', JSON.stringify(await p.title()));
  await b.close(); })();
