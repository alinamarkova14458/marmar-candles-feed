// Deploy MarMar Checkout 1.4.10 (Unisend: pick terminal message) and test as guest:
// 1) no terminal -> our message, no order; 2) terminal chosen -> order goes through (then cancelled).
const { chromium } = require('playwright'); const login = require('../login'); const deploy = require('../deploy');
async function attempt(pick) {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  const go = async u => { await p.goto(u, { waitUntil: 'domcontentloaded', timeout: 90000 }); for (let i = 0; i < 12 && /One moment/.test(await p.title().catch(() => '')); i++) await p.waitForTimeout(5000); };
  await go('https://marmarcandles.com/lv/?add-to-cart=24565&variation_id=24572&attribute_pa_krasa=bordo&quantity=2');
  await go('https://marmarcandles.com/lv/checkout/?nc=' + Date.now()); await p.waitForSelector('#email', { timeout: 90000 }).catch(() => {}); await p.waitForTimeout(6000);
  console.log('script ver', await p.evaluate(() => [...document.scripts].map(s => s.src).filter(s => /marmar-checkout/.test(s)).join(' ')));
  await p.fill('#email', 'claude-test@marmarcandles.lv');
  for (const s of ['#shipping-first_name', '#billing-first_name']) await p.fill(s, 'Tests Claude').catch(() => {});
  for (const s of ['#shipping-phone', '#billing-phone']) await p.fill(s, '20000000').catch(() => {});
  await p.locator('label:has-text("Rēķins uz e-pastu")').first().click().catch(() => {});
  const terms = p.locator('.wc-block-checkout__terms input[type=checkbox], input[type=checkbox][id*=terms]').first();
  if (await terms.count()) await terms.check().catch(() => {});
  if (pick) {
    await p.evaluate(() => { const s = document.querySelector('select[class*="lithuaniapost_lpexpress_terminal"]'); const o = [...s.options].find(o => /Krasta iela/.test(o.text)) || s.options[5]; if (window.jQuery) jQuery(s).val(o.value).trigger('change'); else { s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true })); } });
    await p.waitForTimeout(4000);
  }
  console.log(pick ? 'WITH terminal' : 'NO terminal', 'select=', await p.evaluate(() => { const s = document.querySelector('select[class*="lithuaniapost_lpexpress_terminal"]'); return s.options[s.selectedIndex].text; }));
  await p.click('.wc-block-components-checkout-place-order-button'); await p.waitForTimeout(14000);
  console.log('  url', p.url().replace(/key=[^&]+/, 'key=…'));
  console.log('  messages', JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('.mmco-pick-terminal, .wc-block-components-notice-banner')].map(e => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean))));
  await b.close();
}
(async () => {
  const { b, p, api } = await login();
  await deploy(p, api, 'marmar-checkout', 'marmar-checkout.php'); await b.close();
  await attempt(false); await attempt(true);
  const { b: b2, api: api2 } = await login();
  const r = await api2('wc/v3/orders?search=claude-test%40marmarcandles.lv&status=any&per_page=5');
  for (const o of r.data || []) { console.log('test order', o.id, o.status, o.shipping.address_1, '|', o.shipping.address_2); if (!['cancelled', 'trash'].includes(o.status)) { const c = await api2('wc/v3/orders/' + o.id, { method: 'PUT', data: { status: 'cancelled' } }); console.log('  cancelled', c.status); } }
  await b2.close();
})();
