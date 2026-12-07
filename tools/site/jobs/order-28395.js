// Diagnose order 28395: shipping method, Venipak pickup point meta, address, notes. Output is encrypted.
const login = require('../login');
(async () => { const { b, api } = await login();
  const o = (await api('wc/v3/orders/28395')).data;
  console.log('status', o.status, '| ship lines', JSON.stringify(o.shipping_lines.map(s => [s.method_id, s.instance_id, s.method_title, s.meta_data.map(m => [m.key, String(m.value).slice(0, 200)])])));
  console.log('shipping', JSON.stringify(o.shipping));
  for (const m of o.meta_data) if (/venipak|pickup|terminal|dpd|lp_|unisend|omniva/i.test(m.key)) console.log('meta', m.key, '=', JSON.stringify(m.value).slice(0, 600));
  const n = (await api('wc/v3/orders/28395/notes')).data;
  for (const x of n) console.log('note', x.date_created, x.note.replace(/\s+/g, ' ').slice(0, 300));
  await b.close(); })();
