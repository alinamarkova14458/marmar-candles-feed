// Guest checkout: inspect Venipak and DPD pickup pickers and what happens on «Pasūtīt» without choosing a point.
const { chromium } = require('playwright'); const login = require('../login');
async function attempt(label, pick) {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  const go = async u => { await p.goto(u, { waitUntil: 'domcontentloaded', timeout: 90000 }); for (let i = 0; i < 12 && /One moment/.test(await p.title().catch(() => '')); i++) await p.waitForTimeout(5000); };
  await go('https://marmarcandles.com/lv/?add-to-cart=24565&variation_id=24572&attribute_pa_krasa=bordo&quantity=2');
  await go('https://marmarcandles.com/lv/checkout/?nc=' + Date.now()); await p.waitForSelector('#email', { timeout: 90000 }); await p.waitForTimeout(5000);
  await p.locator(`label:has-text("${label}")`).first().click(); await p.waitForTimeout(6000);
  if (pick) { await p.click('#select2-dpd-wc-pickup-point-shipping-select-block-container'); await p.waitForTimeout(1500); await p.keyboard.type('Rīga', { delay: 60 }); await p.waitForTimeout(2500); await p.keyboard.press('Enter'); await p.waitForTimeout(4000); console.log('  picked', await p.evaluate(() => { const s = document.querySelector('select[name=dpd_location_identifier]'); return s && (s.value + ' / ' + (s.options[s.selectedIndex] || {}).text); })); }
  const dom = await p.evaluate(() => [...document.querySelectorAll('select, input, button, [class*=venipak], [class*=dpd], [class*=pickup], [id*=venipak], [id*=dpd]')]
    .filter(e => /venipak|dpd|pickup|terminal|parcel/i.test((e.id || '') + ' ' + (e.className || '') + ' ' + (e.name || '')))
    .map(e => `${e.tagName}#${e.id}.${String(e.className).slice(0, 60)} name=${e.name || ''} val=${String(e.value || '').slice(0, 40)} vis=${!!e.offsetParent} txt=${(e.innerText || '').replace(/\s+/g, ' ').slice(0, 80)}`).slice(0, 25));
  console.log('==', label); console.log('  js', await p.evaluate(() => [...document.scripts].map(s => s.src).filter(s => /marmar-checkout/.test(s)).join()));
  await p.fill('#email', 'claude-test@marmarcandles.lv');
  for (const s of ['#shipping-first_name', '#billing-first_name']) await p.fill(s, 'Tests Claude').catch(() => {});
  for (const s of ['#shipping-phone', '#billing-phone']) await p.fill(s, '20000000').catch(() => {});
  await p.locator('label:has-text("Rēķins uz e-pastu")').first().click().catch(() => {});
  const t = p.locator('.wc-block-checkout__terms input[type=checkbox], input[type=checkbox][id*=terms]').first(); if (await t.count()) await t.check().catch(() => {});
  await p.click('.wc-block-components-checkout-place-order-button'); await p.waitForTimeout(14000);
  console.log('  url', p.url().replace(/key=[^&]+/, 'key=…'));
  console.log('  msgs', JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('.wc-block-components-notice-banner, .wc-block-components-validation-error, .mmco-pick-terminal')].map(e => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean))));
  await b.close();
}
(async () => {
  await attempt('DPD', true);
  const { b, api } = await login();
  const r = await api('wc/v3/orders?search=claude-test%40marmarcandles.lv&status=any&per_page=10');
  for (const o of r.data || []) if (!['cancelled', 'trash'].includes(o.status)) { const c = await api('wc/v3/orders/' + o.id, { method: 'PUT', data: { status: 'cancelled' } }); console.log('cancelled test order', o.id, o.status, (o.shipping_lines[0] || {}).method_title, o.shipping.address_1, c.status); }
  await b.close();
})();
