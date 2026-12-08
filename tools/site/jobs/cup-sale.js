// 8.12 (Alina): vintage cup candle 24915 — sale price 20 € (only if regular price is above 20).
const login = require('../login');
(async () => { const { b, api } = await login();
  const x = (await api('wc/v3/products/24915')).data;
  console.log('before', x.type, '| regular', x.regular_price, '| sale', x.sale_price, '| qty', x.stock_quantity, x.stock_status, '|', x.name);
  if (x.type === 'simple' && parseFloat(x.regular_price) > 20) {
    const r = (await api('wc/v3/products/24915', { method: 'PUT', data: { sale_price: '20' } })).data;
    console.log('after | regular', r.regular_price, '| sale', r.sale_price, '| price', r.price, '| on_sale', r.on_sale);
  } else console.log('NOT CHANGED');
  await b.close(); })();
