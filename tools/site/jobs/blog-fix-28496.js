// Fix 28496: grid without 11045 (soy gift set, not cake), featured = heart cake candles 22782 image.
const fs = require('fs'), path = require('path'); const login = require('../login');
(async () => { const { b, api } = await login();
  const pr = (await api('wc/v3/products/22782?_fields=images')).data;
  const grid = '<!-- wp:shortcode -->\n[products ids="22782,26097,25282" orderby="post__in" columns="3" class="mm-post-grid"]\n<!-- /wp:shortcode -->\n\n';
  const content = fs.readFileSync(path.join(__dirname, '../../../site-content/blog/2026-12-25-kazu-torte-sveces-topperi.html'), 'utf8').replace('%%GRID%%', grid);
  const r = await api('wp/v2/posts/28496', { method: 'POST', data: { content, featured_media: pr.images[0].id, author: 1 } });
  console.log('28496', r.status, r.data && r.data.featured_media, r.data && r.data.status, r.data && r.data.date, 'author', r.data && r.data.author);
  await b.close(); })();
