// Inspect ordering of "Pieejams uzreiz" category + homepage strip (read only).
const login = require('../login');
(async () => { const { b, p, api } = await login();
  const s = (await api('wc/v3/settings/products/woocommerce_default_catalog_orderby')).data; console.log('default orderby', s.value);
  const pg = (await api('wp/v2/pages/452?context=edit')).data.content.raw;
  const i = pg.indexOf('pieejamas'); console.log('home strip:', pg.slice(Math.max(0, i - 700), i + 300).replace(/\s+/g, ' '));
  const cat = (await api('wc/v3/products/categories?slug=sveces-pieejamas-uzreiz')).data[0];
  const pr = (await api(`wc/v3/products?category=${cat.id}&per_page=50&status=publish`)).data;
  console.log('cat', cat.id, cat.count); for (const x of pr) console.log(' ', x.id, x.menu_order, x.stock_status, x.name.slice(0, 60));
  await p.goto('https://marmarcandles.com/lv/product-category/sveces-pieejamas-uzreiz/', { waitUntil: 'domcontentloaded' });
  console.log('page order:', (await p.$$eval('.products li.product .woocommerce-loop-product__title, .products li.product h2', a => a.map(e => e.textContent.trim().slice(0, 40)))).join(' | '));
  await b.close(); })();
