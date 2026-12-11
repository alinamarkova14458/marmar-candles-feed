// Deploy marmar-ready 1.3.14 (balls first also in «Ziemassvētku sveces») and check the category order. Output is encrypted.
const login = require('../login'); const deploy = require('../deploy');
(async () => { const { b, p, api } = await login();
  await deploy(p, api, 'marmar-ready', 'marmar-ready.php');
  for (const u of ['https://marmarcandles.com/lv/product-category/ziemassvetku-sveces/', 'https://marmarcandles.com/lv/product-category/sveces-pieejamas-uzreiz/']) {
    await p.goto(u + '?nocache=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 90000 });
    console.log(u, '→', (await p.$$eval('ul.products li.product .woocommerce-loop-product__title, ul.products li.product h2', e => e.slice(0, 4).map(x => x.innerText.trim()))).join(' | '));
  }
  await b.close(); })();
