// 4.12 summary: orders 26.11–3.12 (by source), Trustindex review download, reviews on the home page. Output is encrypted.
const login = require('../login');
(async () => { const { b, p, api } = await login();
  const r = await api('wc/v3/orders?per_page=100&status=any&after=2026-11-26T00:00:00&before=2026-12-04T00:00:00&orderby=date&order=asc');
  const src = {}; let n = 0, sum = 0;
  for (const o of r.data || []) {
    const m = k => (o.meta_data.find(x => x.key === k) || {}).value || '';
    const s = (m('_wc_order_attribution_source_type') + '/' + m('_wc_order_attribution_utm_source')).replace(/^\/$/, 'admin/—');
    const test = /claude-test|alina\.jankova/i.test(o.billing.email);
    console.log(o.id, o.date_created.slice(0, 10), o.status, o.total, s, test ? 'TEST' : '', o.line_items.map(i => i.name.replace(/Ziemassvētku bumbas formas svece no dabīgā vaska ar zelta dekoru/, 'Bumba') + ' x' + i.quantity).join('; '));
    if (!test && ['processing', 'completed', 'on-hold'].includes(o.status)) { n++; sum += +o.total; src[s] = src[s] || [0, 0]; src[s][0]++; src[s][1] += +o.total; }
  }
  console.log('REAL orders', n, 'sum', sum.toFixed(2), JSON.stringify(src));
  // Trustindex
  const homeReviews = async () => { await p.goto('https://marmarcandles.com/lv/?nc=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 90000 });
    return p.evaluate(() => { const s = [...document.querySelectorAll('section,div')].find(e => /Ko saka klienti/i.test(e.innerText || '') && e.innerText.length < 8000); return s ? s.innerText.replace(/\s+/g, ' ').slice(0, 2500) : 'block not found'; }); };
  const before = await homeReviews();
  await p.goto('https://marmarcandles.com/wp-admin/admin.php?page=wp-reviews-plugin-for-google/settings.php&tab=my-reviews', { waitUntil: 'domcontentloaded', timeout: 120000 });
  const btn = await p.$('a.btn-download-reviews');
  const wait = await p.evaluate(() => (document.body.innerText.match(/pieejama pēc[^\n]*/i) || [''])[0]);
  console.log('trustindex button', !!btn, wait);
  if (btn && !wait) { await btn.click(); await p.waitForTimeout(30000); await require('../deploy').purge(p); }
  const after = await homeReviews();
  console.log('REVIEWS BEFORE:', before);
  console.log('REVIEWS AFTER:', after);
  await b.close(); })();
