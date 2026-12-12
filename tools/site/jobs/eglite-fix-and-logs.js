// 12.12: remove "1 gab. gatavs" lines from tree candle 28448 (Alina); light look at WC logs / past-due actions after outage.
const login = require('../login');
(async () => { const { b, p, api } = await login();
  const pr = (await api('wc/v3/products/28448?_fields=description,short_description')).data;
  const desc = pr.description.replace(/<p>⚡[^<]*<\/p>\s*/, '');
  const short = pr.short_description.replace(/\s*1 gab\. pieejams uzreiz, pārējās — pēc pasūtījuma\./, '');
  const u = await api('wc/v3/products/28448', { method: 'PUT', data: { description: desc, short_description: short } });
  console.log('fix', u.status, /1 gab/.test(u.data.description + u.data.short_description) ? 'STILL HAS 1 gab' : 'clean', u.data.stock_quantity, u.data.categories.map(c => c.slug).join(','));
  await p.goto('https://marmarcandles.com/wp-admin/admin.php?page=wc-status&tab=logs', { waitUntil: 'domcontentloaded', timeout: 90000 });
  const logs = await p.evaluate(() => [...document.querySelectorAll('a, option')].map(a => (a.innerText || '').trim() + ' ' + (a.href || a.value || '')).filter(t => /2026-12-1[12]/.test(t)).slice(0, 30));
  console.log('logs', JSON.stringify(logs));
  const fatal = logs.find(t => /fatal/i.test(t)); const m = fatal && fatal.match(/https?:\S+/);
  if (m) { await p.goto(m[0], { waitUntil: 'domcontentloaded' }); console.log('FATAL', (await p.evaluate(() => document.body.innerText)).split('\n').filter(l => /2026-12-12T(1[89]|20)/.test(l)).slice(-25).join('\n').slice(0, 4000)); }
  await p.goto('https://marmarcandles.com/wp-admin/admin.php?page=wc-status&tab=action-scheduler&status=past-due', { waitUntil: 'domcontentloaded', timeout: 90000 });
  console.log('AS', await p.evaluate(() => [...document.querySelectorAll('.subsubsub li')].map(l => l.innerText.trim()).join(' ')));
  console.log('AS past-due hooks', await p.evaluate(() => [...document.querySelectorAll('td.hook, td.column-hook')].map(t => t.innerText.split('\n')[0]).slice(0, 15).join(', ')));
  await require('../deploy').purge(p);
  await b.close(); })();
