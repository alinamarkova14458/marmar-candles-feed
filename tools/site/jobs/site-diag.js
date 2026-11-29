// Diagnose: can the runner open the site and the login page?
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage();
  for (const u of ['https://marmarcandles.com/lv/', 'https://marmarcandles.com/wp-login.php', 'https://marmarcandles.com/lv/checkout/']) {
    try { const r = await p.goto(u, { waitUntil: 'domcontentloaded', timeout: 60000 });
      console.log(u, r && r.status(), JSON.stringify(await p.title()), (await p.evaluate(() => document.body.innerText.slice(0, 300))).replace(/\s+/g, ' '));
    } catch (e) { console.log(u, 'ERR', e.message.split('\n')[0]); } }
  const ip = await (await fetch('https://api.ipify.org')).text(); console.log('runner ip', ip);
  await b.close(); })();
