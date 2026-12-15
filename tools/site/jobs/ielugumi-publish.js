// Publish invitation page 28483 (Alina «да, публикуй и добавь в футер» 15.12.2026) + link in footer text-13.
const ssh = require('../ssh'); const login = require('../login'); const deploy = require('../deploy');
const php = `<?php
$t = get_option('widget_text');
if (strpos($t[13]['text'], 'ielugums-uz-dzimsanas-dienu') === false) {
  $t[13]['text'] = str_replace('</ul>', "<li><a href=\\"https://marmarcandles.com/ielugums-uz-dzimsanas-dienu/\\"><strong>Ielūgums uz dzimšanas dienu</strong></a></li>\\n</ul>", $t[13]['text']);
  update_option('widget_text', $t);
}
echo "text13: ", $t[13]['text'], "\\n";
`;
(async () => { const { b, p, api } = await login();
  const pg = await api('wp/v2/pages/28483', { method: 'POST', data: { status: 'publish' } });
  console.log('page', pg.status, pg.data.status, 'author', pg.data.author, pg.data.link);
  console.log(ssh(`cd ~/public_html && F=$(mktemp /tmp/mmXXXX.php) && echo ${Buffer.from(php).toString('base64')} | base64 -d > $F && wp eval-file $F; rm -f $F; wp litespeed-purge all 2>&1 | tail -1`));
  await deploy.purge(p);
  for (const u of ['https://marmarcandles.com/lv/ielugums-uz-dzimsanas-dienu/', 'https://marmarcandles.com/ielugums-uz-dzimsanas-dienu/']) {
    const r = await p.request.get(u + '?nc=' + Date.now(), { maxRedirects: 0 }).catch(e => null);
    console.log('check', u, r ? r.status() : 'ERR', r ? (r.headers().location || '') : '');
  }
  await p.goto('https://marmarcandles.com/lv/?nc=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 90000 });
  console.log('footer links', await p.evaluate(() => [...document.querySelectorAll('footer a')].filter(a => /ielugums|vecmeitu/.test(a.href)).map(a => a.textContent.trim() + ' ' + a.href)));
  await b.close(); })();
