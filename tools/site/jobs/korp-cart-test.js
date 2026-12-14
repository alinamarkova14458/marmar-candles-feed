// 14.12: test corporate constructor 28330: 49 not allowed, 50 → 225 €, 100 → 400 €. Cart cleaned after.
const login = require('../login');
(async () => { const { b, p } = await login();
  const U = 'https://marmarcandles.com/lv/product/korporativas-davanas-sveces-ar-logo/';
  const fill = async (q) => {
    await p.goto(U + '?nocache=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 90000 });
    await p.check('input[name=mmw_type] >> nth=1', { force: true });
    await p.check('input[name=mmw_ribbon] >> nth=0', { force: true });
    await p.check('input[name=mmw_pers][value=tag]', { force: true }).catch(() => {});
    await p.fill('#mmw_names', 'Tests — SIA Piemērs');
    await p.fill('#mmw_wedding_date', '2027-02-20').catch(() => {});
    await p.fill('#mmw_qty', String(q));
  };
  await fill(49);
  console.log('price on page:', (await p.textContent('.summary .price').catch(() => '')).replace(/\s+/g, ' ').trim());
  console.log('qty min attr:', await p.getAttribute('#mmw_qty', 'min'), 'default:', await p.inputValue('#mmw_qty'));
  console.log('tiers table:', (await p.textContent('.mmw-tiers').catch(() => '')).replace(/\s+/g, ' ').trim());
  await p.evaluate(() => { const i = document.querySelector('#mmw_qty'); i.min = '1'; i.value = '49'; });
  await p.click('button.single_add_to_cart_button'); await p.waitForTimeout(5000);
  console.log('49 notice:', (await p.textContent('.woocommerce-error, .woocommerce-notices-wrapper').catch(() => '')).replace(/\s+/g, ' ').trim().slice(0, 200));
  const cart = () => p.evaluate(async () => { const r = await fetch('/wp-json/wc/store/v1/cart', { credentials: 'include' }); return { nonce: r.headers.get('Nonce'), c: await r.json() }; });
  let { c } = await cart(); console.log('items after 49:', c.items.filter(i => i.id === 28330).length);
  await fill(50); await p.click('button.single_add_to_cart_button'); await p.waitForTimeout(5000);
  let x = await cart(); let it = x.c.items.find(i => i.id === 28330);
  console.log('50 →', it && it.quantity, it && it.totals.line_total / 100, '€');
  const upd = (q) => p.evaluate(async ([k, q, n]) => { const r = await fetch('/wp-json/wc/store/v1/cart/update-item', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json', Nonce: n }, body: JSON.stringify({ key: k, quantity: q }) }); return { s: r.status, j: await r.json() }; }, [it.key, q, x.nonce]);
  let u = await upd(100); let it2 = u.j.items ? u.j.items.find(i => i.id === 28330) : null; console.log('100 →', u.s, it2 && it2.quantity, it2 && it2.totals.line_total / 100, '€');
  u = await upd(49); it2 = u.j.items ? u.j.items.find(i => i.id === 28330) : null; console.log('update 49 →', u.s, it2 ? it2.quantity : (u.j.message || '').slice(0, 120));
  x = await cart(); for (const i of x.c.items) await p.evaluate(async ([k, n]) => { await fetch('/wp-json/wc/store/v1/cart/remove-item', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json', Nonce: n }, body: JSON.stringify({ key: k }) }); }, [i.key, x.nonce]);
  console.log('cart cleaned');
  // wedding unchanged
  await p.goto('https://marmarcandles.com/lv/product/personalizetas-kazu-sveces-viesiem-izveidojiet-savas/?nocache=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 90000 });
  console.log('wedding min:', await p.getAttribute('#mmw_qty', 'min'), 'price:', (await p.textContent('.summary .price').catch(() => '')).replace(/\s+/g, ' ').trim());
  await b.close(); })();
