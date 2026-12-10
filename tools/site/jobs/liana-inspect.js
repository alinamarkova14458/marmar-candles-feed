// Prepare a manual company order: gateways, Venipak order meta template, product variations. Output is encrypted.
const login = require('../login');
(async () => { const { b, api } = await login();
  const g = await api('wc/v3/payment_gateways');
  console.log('GATEWAYS', (g.data || []).filter(x => x.enabled).map(x => x.id + '=' + x.title).join(' | '));
  const o = (await api('wc/v3/orders/28432')).data;
  console.log('META', JSON.stringify(o.meta_data.filter(m => !/attribution|cart_token/.test(m.key)).map(m => [m.key, m.value])).slice(0, 2500));
  console.log('SHIP', JSON.stringify(o.shipping_lines), JSON.stringify(o.shipping), JSON.stringify(o.billing).replace(/"email":"[^"]*"|"phone":"[^"]*"/g, ''));
  const oh = (await api('wc/v3/orders?status=on-hold,completed&per_page=30')).data || [];
  const inv = oh.find(x => /Rēķins|bacs|invoice/i.test(x.payment_method + x.payment_method_title));
  if (inv) console.log('INVOICE ORDER', inv.id, inv.payment_method, inv.payment_method_title, inv.status, JSON.stringify(inv.meta_data.filter(m => /marmar|pdf|invoice/i.test(m.key)).map(m => [m.key, m.value])).slice(0, 600));
  const v = (await api('wc/v3/products/24565/variations?per_page=20')).data || [];
  console.log('BALLS', v.map(x => `${x.id} ${x.attributes.map(a => a.option).join('/')} ${x.price} stock=${x.stock_quantity}`).join(' | '));
  const s = (await api('wc/v3/products?search=18%20cm&per_page=20&status=publish')).data || [];
  for (const p of s.filter(p => /galda/i.test(p.name))) {
    const vv = (await api(`wc/v3/products/${p.id}/variations?per_page=100`)).data || [];
    console.log('TABLE', p.id, p.name, vv.filter(x => /pienbalt/i.test(JSON.stringify(x.attributes))).map(x => `${x.id} ${x.attributes.map(a => a.option).join('/')} ${x.price}`).join(' | '));
  }
  const ship = (await api('wc/v3/shipping/zones')).data || [];
  for (const z of ship) { const m = (await api(`wc/v3/shipping/zones/${z.id}/methods`)).data || []; console.log('ZONE', z.id, z.name, m.map(x => `${x.instance_id}:${x.method_id}:${x.title}:${x.enabled}`).join(' | ')); }
  await b.close(); })();
