// Blog: 12 posts per page (3 columns × 4 rows) — Alina «да, ставь 12» 15.12.2026.
const ssh = require('../ssh'); const login = require('../login');
(async () => {
  console.log(ssh(`cd ~/public_html && echo before $(wp option get posts_per_page) && wp option update posts_per_page 12 && echo after $(wp option get posts_per_page); wp litespeed-purge all 2>&1 | tail -1`));
  const { b, p } = await login();
  for (const u of ['https://marmarcandles.com/lv/blogs/', 'https://marmarcandles.com/lv/blog/']) {
    const r = await p.goto(u + '?nc=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 90000 }).catch(() => null);
    if (!r) continue;
    console.log(u, r.status(), p.url(), 'articles', await p.evaluate(() => document.querySelectorAll('article').length), 'pages', await p.evaluate(() => [...document.querySelectorAll('.ct-pagination a, .ct-pagination span')].map(e => e.textContent.trim()).join(' ')));
  }
  await b.close(); })();
