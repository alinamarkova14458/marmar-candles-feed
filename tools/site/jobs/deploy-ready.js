// Deploy marmar-ready 1.3.13: Christmas balls (24565) pinned first in «Pieejams uzreiz» (category + homepage strip).
const login = require('../login'); const deploy = require('../deploy');
(async () => { const { b, p, api } = await login();
  await deploy(p, api, 'marmar-ready', 'marmar-ready.php');
  for (const u of ['/lv/product-category/sveces-pieejamas-uzreiz/', '/lv/']) {
    await p.goto('https://marmarcandles.com' + u + '?nc=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 90000 });
    console.log(u, (await p.$$eval('.products li.product .woocommerce-loop-product__title', a => a.slice(0, 5).map(e => e.textContent.trim().slice(0, 40)))).join(' | '));
  }
  await b.close(); })();
