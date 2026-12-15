// Publish bachelorette page 28476 + article 28477 (Alina «ок, публикуй» 15.12.2026); check cross-links.
const login = require('../login'); const deploy = require('../deploy');
(async () => { const { b, p, api } = await login();
  const pg = await api('wp/v2/pages/28476', { method: 'POST', data: { status: 'publish' } });
  console.log('page', pg.status, pg.data.status, pg.data.link);
  const po = await api('wp/v2/posts/28477', { method: 'POST', data: { status: 'publish', date: new Date().toISOString().slice(0, 19) } });
  console.log('post', po.status, po.data.status, 'author', po.data.author, po.data.link);
  await deploy.purge(p);
  for (const u of ['https://marmarcandles.com/lv/vecmeitu-ballites-speles/', 'https://marmarcandles.com/lv/vecmeitu-ballites-idejas/', 'https://marmarcandles.com/lv/product-category/personalizetas-sveces/', 'https://marmarcandles.com/lv/product-category/tortes-sveces/']) {
    const r = await p.request.get(u + '?nc=' + Date.now(), { maxRedirects: 0 }).catch(e => null);
    console.log('check', u, r ? r.status() : 'ERR', r ? (r.headers().location || '') : '');
  }
  await b.close(); })();
