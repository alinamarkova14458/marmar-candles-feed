// MarMar Ielūgumi 1.0.2: time as 24h select (no AM/PM). Check on draft 28483.
process.env.MARMAR_IMAGES = '1';
const login = require('../login'); const deploy = require('../deploy');
(async () => { const { b, p, api } = await login();
  await deploy(p, api, 'marmar-ielugumi', 'marmar-ielugumi.php');
  await p.setViewportSize({ width: 390, height: 844 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('https://marmarcandles.com/?page_id=28483&preview=true', { waitUntil: 'networkidle', timeout: 90000 }).catch(() => {});
  await p.evaluate(() => document.querySelectorAll('[class*=cookie],[class*=cky],#wpadminbar').forEach(e => e.remove()));
  await p.selectOption('#i-time', '15:30'); await p.waitForTimeout(800);
  console.log('opts', await p.evaluate(() => document.getElementById('i-time').options.length), 'has 15.30', await p.evaluate(() => document.querySelector('.mmi').innerHTML.includes('15.30')), 'errs', errs);
  const r = await p.locator('#i-time').boundingBox();
  console.log('SHOT time ' + (await p.screenshot({ type: 'jpeg', quality: 60, clip: { x: 0, y: Math.max(0, r.y - 200), width: 390, height: 360 } })).toString('base64'));
  await b.close(); })();
