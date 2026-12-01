// Guest checkout check: does the Unisend terminal picker work when shipping is free (>=50 €)? No order is placed.
const { chromium } = require('playwright');
async function run(qty) {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  const go = async u => { await p.goto(u, { waitUntil: 'domcontentloaded', timeout: 90000 }); for (let i = 0; i < 12 && /One moment/.test(await p.title().catch(() => '')); i++) await p.waitForTimeout(5000); };
  await go(`https://marmarcandles.com/lv/?add-to-cart=24565&variation_id=24572&attribute_pa_krasa=bordo&quantity=${qty}`);
  await go('https://marmarcandles.com/lv/checkout/'); await p.waitForTimeout(8000);
  const info = async () => p.evaluate(() => {
    const t = s => [...document.querySelectorAll(s)].map(e => (e.innerText || e.value || '').replace(/\s+/g, ' ').trim()).filter(Boolean);
    return { total: t('.wc-block-components-totals-footer-item')[0], rates: t('.wc-block-components-radio-control__option, .wc-block-components-shipping-rates-control label').slice(0, 8),
      checked: t('.wc-block-components-radio-control__option-checked, input[type=radio]:checked + *').slice(0, 3),
      pickers: [...document.querySelectorAll('select, [class*=terminal], [class*=unisend], [class*=lpexpress], [id*=terminal]')].map(e => e.tagName + '#' + e.id + '.' + String(e.className).slice(0, 40) + ' vis=' + !!e.offsetParent).slice(0, 12) };
  });
  console.log('qty', qty, JSON.stringify(await info()));
  // choose Unisend explicitly
  const u = p.locator('label:has-text("UNISEND")').first();
  if (await u.count()) { await u.click(); await p.waitForTimeout(6000); console.log('after Unisend click', JSON.stringify(await info())); }
  await b.close();
}
(async () => { await run(2); await run(6); })();
