// Deploy MarMar Jaunumi update and check the form text.
const login = require('../login'); const deploy = require('../deploy');
(async () => { const { b, p, api } = await login();
  await deploy(p, api, 'marmar-jaunumi', 'marmar-jaunumi.php');
  await p.goto('https://marmarcandles.com/lv/product/ziemassvetku-bumbas-formas-svece/?nc=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 90000 });
  console.log('text:', await p.locator('.mmj-p').first().innerText());
  await b.close(); })();
