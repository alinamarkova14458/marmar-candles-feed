// MarMar Design 1.15.8: share buttons in one row on phone, no duplicate Instagram line, smaller gap (Alina 15.12).
const login = require('../login'); const deploy = require('../deploy');
(async () => { const { b, p, api } = await login();
  await deploy(p, api, 'marmar-design', 'marmar-design.php');
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36' });
  const q = await ctx.newPage();
  await q.goto('https://marmarcandles.com/lv/vecmeitu-ballites-idejas/?nc=' + Date.now(), { waitUntil: 'networkidle', timeout: 90000 }).catch(() => {});
  await q.evaluate(() => document.querySelector('.cky-consent-container, [class*=cookie]')?.remove());
  console.log('share', await q.locator('.mmd-share').count(), 'igline', await q.locator('.mmd-share-ig').count(), 'buttons visible', await q.locator('.mmd-share-b:visible').count());
  const box = await q.locator('.mmd-share').boundingBox();
  await q.evaluate(y => window.scrollTo(0, y - 200), box.y);
  await q.waitForTimeout(800);
  console.log('SHOT a ' + (await q.screenshot({ type: 'jpeg', quality: 70 })).toString('base64'));
  await q.evaluate(y => window.scrollTo(0, y + 500), box.y);
  await q.waitForTimeout(800);
  console.log('SHOT b ' + (await q.screenshot({ type: 'jpeg', quality: 70 })).toString('base64'));
  await b.close(); })();
