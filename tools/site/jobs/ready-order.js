// 8.12 (Alina): Christmas balls first in "Pieejams uzreiz" — menu_order 0 for 24565; homepage strip sorted by menu_order.
const login = require('../login');
(async () => { const { b, p, api } = await login();
  const r = await api('wc/v3/products/24565', { method: 'PUT', data: { menu_order: 0 } }); console.log('menu_order', r.status, r.data.menu_order);
  const pg = (await api('wp/v2/pages/452?context=edit')).data.content.raw;
  const OLD = '[products category="sveces-pieejamas-uzreiz" limit="4" columns="4" orderby="date" order="DESC"]';
  const NEW = '[products category="sveces-pieejamas-uzreiz" limit="4" columns="4" orderby="menu_order" order="ASC"]';
  if (pg.includes(OLD)) { const u = await api('wp/v2/pages/452', { method: 'POST', data: { content: pg.replace(OLD, NEW) } }); console.log('home', u.status); } else console.log('home: shortcode not found / already changed');
  for (const u of ['/lv/product-category/sveces-pieejamas-uzreiz/', '/lv/']) {
    await p.goto('https://marmarcandles.com' + u + '?nocache=' + Date.now(), { waitUntil: 'domcontentloaded' });
    console.log(u, (await p.$$eval('.products li.product .woocommerce-loop-product__title', a => a.slice(0, 5).map(e => e.textContent.trim().slice(0, 40)))).join(' | '));
  }
  await b.close(); })();
