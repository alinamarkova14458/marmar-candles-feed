// MarMar Design 1.15.9: center socials + copyright in footer bottom row; screenshot footer on phone and PC.
process.env.MARMAR_IMAGES = '1';
const login = require('../login'); const deploy = require('../deploy');
(async () => { const { b, p, api } = await login();
  await deploy(p, api, 'marmar-design', 'marmar-design.php');
  for (const [k, w] of [['mob', 390], ['pc', 1280]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: 2 });
    const q = await ctx.newPage();
    await q.goto('https://marmarcandles.com/lv/kontakti/?nc=' + Date.now(), { waitUntil: 'networkidle', timeout: 90000 }).catch(() => {});
    await q.evaluate(() => document.querySelectorAll('[class*=cookie],[class*=cky],.mmd-wa,[class*=whatsapp]').forEach(e => e.remove()));
    if (k === 'mob') console.log('bottom html', (await q.locator('.ct-footer [data-row*="bottom"]').first().innerHTML().catch(() => 'none')).slice(0, 600));
    const f = q.locator('.ct-footer [data-row*="middle"], .ct-footer [data-row*="bottom"]');
    const a = await f.first().boundingBox(), z = await f.last().boundingBox();
    await q.evaluate(y => window.scrollTo(0, y), a.y - 20);
    const top = await q.evaluate(() => window.scrollY);
    console.log('SHOT ' + k + ' ' + (await q.screenshot({ type: 'jpeg', quality: 70, fullPage: true, clip: { x: 0, y: a.y - 10, width: w, height: z.y + z.height - a.y + 20 } })).toString('base64'));
  }
  await b.close(); })();
