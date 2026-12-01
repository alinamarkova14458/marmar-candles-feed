// Guest checkout with Unisend but WITHOUT choosing a terminal: what error does the customer see?
// If an order is created anyway, it is cancelled via admin API.
const { chromium } = require('playwright'); const login = require('../login');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  const go = async u => { await p.goto(u, { waitUntil: 'domcontentloaded', timeout: 90000 }); for (let i = 0; i < 12 && /One moment/.test(await p.title().catch(() => '')); i++) await p.waitForTimeout(5000); };
  await go('https://marmarcandles.com/lv/?add-to-cart=24565&variation_id=24572&attribute_pa_krasa=bordo&quantity=2');
  await go('https://marmarcandles.com/lv/checkout/'); await p.waitForTimeout(8000); await p.waitForSelector('#email', { timeout: 90000 }).catch(() => {}); console.log('title', await p.title(), p.url());
  await p.fill('#email', 'claude-test@marmarcandles.lv').catch(e => console.log('email', e.message.split('\n')[0]));
  for (const s of ['#shipping-first_name', '#billing-first_name']) await p.fill(s, 'Tests Claude').catch(() => {});
  for (const s of ['#shipping-phone', '#billing-phone']) await p.fill(s, '20000000').catch(() => {});
  await p.locator('label:has-text("Rēķins uz e-pastu")').first().click().catch(e => console.log('pay', e.message.split('\n')[0]));
  const terms = p.locator('.wc-block-checkout__terms input[type=checkbox], input[type=checkbox][id*=terms]').first();
  if (await terms.count()) await terms.check().catch(() => {});
  console.log('terminal value', await p.evaluate(() => { const s = document.querySelector('select.woo_block_lithuaniapost_lpexpress_terminal_id, select[class*=lpexpress]'); return s ? JSON.stringify([s.value, s.options[s.selectedIndex] && s.options[s.selectedIndex].text]) : 'none'; }));
  await p.waitForTimeout(2000);
  await p.click('.wc-block-components-checkout-place-order-button');
  await p.waitForTimeout(12000);
  console.log('url', p.url());
  console.log('errors', JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('.wc-block-components-notice-banner, .wc-block-components-validation-error, .woocommerce-error, [role=alert]')].map(e => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean))));
  await b.close();
  // cleanup any test order
  const { b: b2, api } = await login();
  const r = await api('wc/v3/orders?search=claude-test%40marmarcandles.lv&status=any&per_page=5');
  for (const o of r.data || []) { console.log('test order', o.id, o.status); if (!['cancelled', 'trash'].includes(o.status)) { const c = await api('wc/v3/orders/' + o.id, { method: 'PUT', data: { status: 'cancelled' } }); console.log('cancelled', c.status); } }
  await b2.close();
})();
