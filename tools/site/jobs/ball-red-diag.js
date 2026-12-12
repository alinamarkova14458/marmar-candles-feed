// 12.12 urgent: customer reports "error" when ordering ball Koši sarkans (28353). Diagnose.
const { chromium } = require('playwright'); const login = require('../login');
(async () => {
  const { b: b1, api } = await login();
  for (const v of (await api('wc/v3/products/24565/variations?per_page=20')).data)
    console.log('var', v.id, v.attributes.map(a => a.option).join('/'), 'status', v.status, 'price', v.price, 'manage', v.manage_stock, 'qty', v.stock_quantity, 'back', v.backorders, v.stock_status, 'purch', v.purchasable);
  const since = new Date(Date.now() - 36 * 3600e3).toISOString().slice(0, 19);
  for (const o of (await api('wc/v3/orders?after=' + since + '&status=any&per_page=30')).data || [])
    console.log('order', o.id, o.status, o.date_created, o.total, o.payment_method, (o.shipping_lines[0] || {}).method_title, o.line_items.map(i => i.name + ' x' + i.quantity).join('; '));
  await b1.close();
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  const go = async u => { await p.goto(u, { waitUntil: 'domcontentloaded', timeout: 90000 }); for (let i = 0; i < 12 && /One moment/.test(await p.title().catch(() => '')); i++) await p.waitForTimeout(5000); };
  const notes = async tag => console.log(tag, JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('.woocommerce-error, .woocommerce-message, .woocommerce-info, .wc-block-components-notice-banner, [role=alert]')].map(e => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 6))));
  p.on('response', r => { if (r.status() >= 400 && /marmarcandles/.test(r.url())) console.log('HTTP', r.status(), r.url().slice(0, 150)); });
  p.on('pageerror', e => console.log('JSERR', e.message.slice(0, 200)));
  await go('https://marmarcandles.com/lv/product/ziemassvetku-bumbas-formas-svece/'); await p.waitForTimeout(4000);
  console.log('product title', await p.title());
  // choose Koši sarkans via select
  const opts = await p.evaluate(() => [...document.querySelectorAll('form.variations_form select')].map(s => s.name + ':' + [...s.options].map(o => o.value).join(',')));
  console.log('selects', JSON.stringify(opts));
  await p.evaluate(() => { const s = document.querySelector('form.variations_form select'); const o = [...s.options].find(o => /sarkan/i.test(o.value + o.text)); s.value = o.value; jQuery(s).trigger('change'); });
  await p.waitForTimeout(2000);
  console.log('variation_id', await p.evaluate(() => (document.querySelector('input[name=variation_id]') || {}).value), 'btn disabled', await p.evaluate(() => (document.querySelector('.single_add_to_cart_button') || {}).className));
  await p.click('.single_add_to_cart_button').catch(e => console.log('click', e.message.split('\n')[0]));
  await p.waitForTimeout(6000); await notes('after add');
  await go('https://marmarcandles.com/lv/cart/'); await p.waitForTimeout(5000); await notes('cart');
  console.log('cart items', await p.evaluate(() => [...document.querySelectorAll('.wc-block-cart-item__product, .cart_item .product-name')].map(e => e.innerText.replace(/\s+/g, ' ').slice(0, 80)).join(' | ')));
  await go('https://marmarcandles.com/lv/checkout/'); await p.waitForTimeout(9000); await notes('checkout');
  await p.fill('#email', 'claude-test@marmarcandles.lv').catch(() => {});
  for (const s of ['#shipping-first_name', '#billing-first_name']) await p.fill(s, 'Tests Claude').catch(() => {});
  for (const s of ['#shipping-phone', '#billing-phone']) await p.fill(s, '20000000').catch(() => {});
  console.log('shipping options', JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('.wc-block-components-shipping-rates-control label, .wc-block-components-radio-control__option')].map(e => e.innerText.replace(/\s+/g, ' ').trim()).slice(0, 8))));
  await p.waitForTimeout(3000); await notes('checkout filled');
  await b.close();
})();
