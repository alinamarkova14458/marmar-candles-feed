// Missing order, step 3: WooCommerce logs from 9–10.12 (checkout errors). Output is encrypted.
const login = require('../login');
(async () => { const { b, p } = await login();
  await p.goto('https://marmarcandles.com/wp-admin/admin.php?page=wc-status&tab=logs', { waitUntil: 'domcontentloaded', timeout: 60000 });
  const links = await p.evaluate(() => [...document.querySelectorAll('a')].map(a => [a.innerText.trim(), a.href]).filter(([t, h]) => /file_id=/.test(h)));
  console.log('LOG FILES:', links.slice(0, 40).map(l => l[0] + ' ' + (l[1].match(/file_id=([^&]+)/) || [])[1]).join(' | '));
  for (const [t, h] of links.filter(l => /2026-12-(09|10)/.test(l[1])).slice(0, 8)) {
    await p.goto(h, { waitUntil: 'domcontentloaded', timeout: 60000 });
    const txt = await p.evaluate(() => (document.querySelector('.wc-logs-single-file-rows, #wpbody-content') || document.body).innerText.replace(/[ \t]+/g, ' '));
    const lines = txt.split('\n').filter(l => /2026-12-09T(1[89]|2\d)|2026-12-09 (1[89]|2\d)|2026-12-10/.test(l));
    console.log('=== ' + h.match(/file_id=([^&]+)/)[1] + ' (' + lines.length + ' lines 9.12 evening+)');
    console.log(lines.slice(-25).join('\n').slice(0, 3000));
  }
  await b.close(); })();
