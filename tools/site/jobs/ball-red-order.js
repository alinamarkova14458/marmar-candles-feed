// 12.12 urgent: full guest order test for ball Koši sarkans (customer reports error). Test orders are cancelled.
const { chromium } = require('playwright'); const login = require('../login');
async function run(ship, pay) {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  const go = async u => { await p.goto(u, { waitUntil: 'domcontentloaded', timeout: 90000 }); for (let i = 0; i < 12 && /One moment/.test(await p.title().catch(() => '')); i++) await p.waitForTimeout(5000); };
  p.on('response', async r => { const u = r.url(); if (/wc\/store\/v1\/checkout|batch/.test(u) && r.request().method() !== 'GET') { let t = ''; try { t = (await r.text()).slice(0, 700); } catch (e) {} console.log(ship, pay, 'API', r.status(), u.slice(-60), t.replace(/claude-test[^"]*/g, '')); }
    else if (r.status() >= 500 && /marmarcandles/.test(u)) console.log(ship, pay, 'HTTP', r.status(), u.slice(0, 120)); });
  p.on('pageerror', e => console.log(ship, pay, 'JSERR', e.message.slice(0, 200)));
  await go('https://marmarcandles.com/lv/?add-to-cart=24565&variation_id=28353&attribute_pa_izvelieties-krasu=kosi-sarkans&quantity=1');
  await go('https://marmarcandles.com/lv/checkout/'); await p.waitForTimeout(9000); await p.waitForSelector('#email', { timeout: 60000 }).catch(() => {});
  await p.fill('#email', 'claude-test@marmarcandles.lv').catch(() => {});
  for (const s of ['#shipping-first_name', '#billing-first_name']) await p.fill(s, 'Tests Claude').catch(() => {});
  for (const s of ['#shipping-phone', '#billing-phone']) await p.fill(s, '20000000').catch(() => {});
  await p.locator(`label:has-text("${ship}")`).first().click().catch(e => console.log('ship', e.message.split('\n')[0])); await p.waitForTimeout(6000);
  // pick first terminal in any visible select / select2
  console.log(ship, 'selects', JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('select')].filter(s => s.offsetParent || s.closest('.wc-block-components-radio-control__option-checked, .wc-block-components-shipping-rates-control')).map(s => s.id + '|' + s.name + '|' + s.className.slice(0, 50) + '|' + s.options.length))));
  await p.evaluate(() => { for (const s of document.querySelectorAll('select')) { if (/terminal|pickup|venipak|dpd|lpexpress|parcel/i.test(s.id + s.name + s.className) && s.options.length > 2) { s.value = s.options[2].value; s.dispatchEvent(new Event('change', { bubbles: true })); if (window.jQuery) jQuery(s).trigger('change'); } } });
  await p.waitForTimeout(4000);
  await p.locator(`label:has-text("${pay}")`).first().click().catch(e => console.log('pay', e.message.split('\n')[0]));
  const terms = p.locator('.wc-block-checkout__terms input[type=checkbox]').first(); if (await terms.count()) await terms.check().catch(() => {});
  await p.waitForTimeout(2000);
  await p.click('.wc-block-components-checkout-place-order-button').catch(e => console.log('place', e.message.split('\n')[0]));
  await p.waitForTimeout(15000);
  console.log(ship, pay, 'url', p.url().replace(/key=[^&]+/, 'key=…').slice(0, 120));
  console.log(ship, pay, 'errors', JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('.wc-block-components-notice-banner, .wc-block-components-validation-error, .woocommerce-error, [role=alert]')].map(e => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean))));
  await b.close();
}
(async () => {
  await run('UNISEND', 'Rēķins uz e-pastu');
  await run('Venipak', 'Rēķins uz e-pastu');
  await run('DPD', 'Rēķins uz e-pastu');
  await run('UNISEND', 'Internetbanka');
  const { b: b2, api } = await login();
  const r = await api('wc/v3/orders?search=claude-test%40marmarcandles.lv&status=any&per_page=10');
  for (const o of r.data || []) { console.log('test order', o.id, o.status, o.total); if (!['cancelled', 'trash'].includes(o.status)) { const c = await api('wc/v3/orders/' + o.id, { method: 'PUT', data: { status: 'cancelled' } }); console.log('cancelled', c.status); } }
  await b2.close();
})();
