// Deploy MarMar Jaunumi 1.0.0 and test: form on a product page (guest), REST subscribe with info@ (welcome e-mail), admin count.
const { chromium } = require('playwright'); const login = require('../login'); const deploy = require('../deploy');
(async () => {
  const { b, p, api } = await login();
  await deploy(p, api, 'marmar-jaunumi', 'marmar-jaunumi.php');
  await b.close();
  const g = await chromium.launch(); const q = await (await g.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  const go = async u => { await q.goto(u, { waitUntil: 'domcontentloaded', timeout: 90000 }); for (let i = 0; i < 12 && /One moment/.test(await q.title().catch(() => '')); i++) await q.waitForTimeout(5000); };
  for (const u of ['https://marmarcandles.com/lv/product/ziemassvetku-bumbas-formas-svece/', 'https://marmarcandles.com/lv/']) {
    await go(u + '?nc=' + Date.now());
    console.log(u, 'forms', await q.locator('.mmj-f').count(), 'overflow', await q.evaluate(() => document.documentElement.scrollWidth));
  }
  // real UI submit on the home page
  await q.fill('.mmj-f input[type=email]', 'info@marmarcandles.lv'); await q.waitForTimeout(2500);
  await q.click('.mmj-f button'); await q.waitForTimeout(3000);
  console.log('no-consent msg:', await q.locator('.mmj-msg').first().innerText());
  await q.check('.mmj-f input[name=consent]'); await q.click('.mmj-f button'); await q.waitForTimeout(6000);
  console.log('msg:', await q.locator('.mmj-msg').first().innerText());
  await g.close();
  const { b: b2, p: p2 } = await login();
  await p2.goto('https://marmarcandles.com/wp-admin/admin.php?page=marmar-jaunumi', { waitUntil: 'domcontentloaded', timeout: 90000 });
  console.log('admin:', (await p2.evaluate(() => document.querySelector('.wrap') && document.querySelector('.wrap').innerText.replace(/\s+/g, ' ').slice(0, 300))));
  await require('../deploy').purge(p2);
  await b2.close();
})();
