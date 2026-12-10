// Deploy MarMar Emails 1.2.3 (admin cart list shows items) and print the newest carts. Output is encrypted.
const login = require('../login'); const deploy = require('../deploy');
(async () => { const { b, p, api } = await login();
  await deploy(p, api, 'marmar-emails', 'marmar-emails.php');
  await p.goto('https://marmarcandles.com/wp-admin/admin.php?page=marmar-emails', { waitUntil: 'domcontentloaded', timeout: 90000 });
  const rows = await p.$$eval('table.widefat tbody tr', t => t.slice(0, 6).map(r => r.innerText.replace(/\s+/g, ' ')));
  console.log(rows.join('\n'));
  await b.close(); })();
