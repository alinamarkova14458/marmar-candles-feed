// 12.12: deploy MarMar Kartiņa (Alina: handwritten card +1 € for Christmas candles) and check as a guest (no order placed).
const { chromium } = require('playwright'); const login = require('../login');
(async () => {
  const { b: b1, p: p1, api } = await login();
  await require('../deploy')(p1, api, 'marmar-kartina', 'marmar-kartina.php');
  await b1.close();
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  const go = async u => { await p.goto(u, { waitUntil: 'domcontentloaded', timeout: 90000 }); for (let i = 0; i < 12 && /One moment/.test(await p.title().catch(() => '')); i++) await p.waitForTimeout(5000); };
  p.on('pageerror', e => console.log('JSERR', e.message.slice(0, 200)));
  await go('https://marmarcandles.com/lv/product/ziemassvetku-eglite-svece/'); await p.waitForTimeout(3000);
  console.log('field on tree', await p.locator('input[name=marmar_kartina]').count());
  await p.check('input[name=marmar_kartina]'); await p.waitForTimeout(500);
  console.log('textarea visible', await p.locator('textarea[name=marmar_kartina_teksts]').isVisible());
  await p.fill('textarea[name=marmar_kartina_teksts]', 'Priecīgus svētkus! Tests');
  await p.click('.single_add_to_cart_button'); await p.waitForTimeout(6000);
  await go('https://marmarcandles.com/lv/cart/'); await p.waitForTimeout(6000);
  console.log('cart', (await p.evaluate(() => (document.querySelector('.wc-block-cart, .woocommerce-cart-form') || document.body).innerText)).replace(/\s+/g, ' ').match(/.{0,80}(Kartiņa).{0,120}/g));
  await go('https://marmarcandles.com/lv/product/dabiga-vaska-galda-svece-18-cm/'); await p.waitForTimeout(2000);
  console.log('field on table candle (in xmas cat?)', await p.locator('input[name=marmar_kartina]').count());
  await go('https://marmarcandles.com/lv/product/piparkuku-cilvecina-formas-svece/'); console.log('field on gingerbread', await p.locator('input[name=marmar_kartina]').count());
  await b.close();
})();
