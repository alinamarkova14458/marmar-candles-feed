// Order 28440: line items were added twice by a repeated job run (total 190 €, paid 95 €). Remove the duplicates (no customer e-mail). Output is encrypted.
const login = require('../login');
(async () => { const { b, api } = await login();
  const o = (await api('wc/v3/orders/28440')).data;
  if (o.total === '95.00') { console.log('already 95.00'); await b.close(); return; }
  const seen = new Set(), drop = [];
  for (const i of o.line_items) { const k = i.product_id + ':' + i.variation_id + ':' + i.quantity; if (seen.has(k)) drop.push(i.id); else seen.add(k); }
  console.log('before', o.total, 'items', o.line_items.length, 'drop', drop.join(','));
  const r = await api('wc/v3/orders/28440', { method: 'PUT', data: { line_items: drop.map(id => ({ id, quantity: 0 })) } });
  const n = r.data || {};
  console.log('after', r.status, n.total, (n.line_items || []).map(i => `${i.quantity}× ${i.name.slice(0, 45)} = ${i.total}`).join(' | '));
  await api('wc/v3/orders/28440/notes', { method: 'POST', data: { note: 'Labots: dubultās pozīcijas noņemtas (tehniska kļūda 10.12). Pareizā summa 95 €, apmaksāts 95 €.', customer_note: false } });
  await b.close(); })();
