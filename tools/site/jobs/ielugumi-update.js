// MarMar Ielūgumi 1.0.1: brand buttons, «jūs» texts. Screenshots of draft 28483 (top + products after scroll).
process.env.MARMAR_IMAGES = '1';
const login = require('../login'); const deploy = require('../deploy');
(async () => { const { b, p, api } = await login();
  await deploy(p, api, 'marmar-ielugumi', 'marmar-ielugumi.php');
  await p.setViewportSize({ width: 390, height: 844 });
  await p.goto('https://marmarcandles.com/?page_id=28483&preview=true', { waitUntil: 'networkidle', timeout: 90000 }).catch(() => {});
  await p.evaluate(() => document.querySelectorAll('[class*=cookie],[class*=cky],#wpadminbar').forEach(e => e.remove()));
  console.log('lead', await p.textContent('.mmi .lead'));
  for (let y = 0; y < 9000; y += 600) { await p.evaluate(v => window.scrollTo(0, v), y); await p.waitForTimeout(250); }
  await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(500);
  console.log('SHOT page ' + (await p.screenshot({ fullPage: true, type: 'jpeg', quality: 50 })).toString('base64'));
  await b.close(); })();
