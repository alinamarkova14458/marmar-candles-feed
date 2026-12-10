// Manual order prep 2: Venipak meta template + table candle variation. Output is encrypted.
const login = require('../login');
(async () => { const { b, api } = await login();
  const o = (await api('wc/v3/orders/28432')).data;
  console.log('VENIPAK META', JSON.stringify(o.meta_data.filter(m => /venipak|_post_/i.test(m.key)).map(m => [m.key, m.value])));
  console.log('BILLING KEYS', Object.keys(o.billing).join(','), 'LINE META', JSON.stringify(o.line_items[0].meta_data.map(m => [m.key, m.value])));
  for (const id of [13397, 15210, 15428, 15441, 15442, 15443]) {
    const p = (await api(`wc/v3/products/${id}`)).data || {};
    const vv = p.type === 'variable' ? ((await api(`wc/v3/products/${id}/variations?per_page=100`)).data || []) : [];
    console.log('P', id, p.status, p.name, p.price, p.attributes && p.attributes.map(a => a.name + ':' + a.options.join('/')).join(' ; '), '|', vv.filter(x => /pienbalt/i.test(JSON.stringify(x.attributes)) && /rose/i.test(JSON.stringify(x.attributes))).map(x => `${x.id} ${x.attributes.map(a => a.name + '=' + a.option).join('/')} ${x.price} st=${x.stock_status}`).join(' | '));
  }
  await b.close(); })();
