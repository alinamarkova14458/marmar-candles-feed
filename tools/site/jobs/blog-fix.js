// Fix product grids / featured image of posts 28421, 28422 (products missing from the include query).
const login = require('../login'); const fs = require('fs'); const path = require('path');
(async () => { const { b, api } = await login();
  const st = {};
  for (const id of [24565, 15443, 15442, 15441, 11045]) { const r = (await api('wc/v3/products/' + id + '?_fields=id,status,images')).data; st[id] = r; console.log(id, r.status, r.images && r.images[0] && r.images[0].id); }
  const fix = async (pid, file, ids, feat) => {
    let html = fs.readFileSync(path.join(__dirname, '../../../site-content/blog', file), 'utf8');
    const ok = ids.filter(i => st[i] && st[i].status === 'publish');
    html = html.replace(/\[products ids="[^"]+"/, `[products ids="${ok.join(',')}"`).replace('https://marmarcandles.com/lv/product/sojas-vaska-svecu-komplekts-vins-un-vina/', 'https://marmarcandles.com/lv/product/sojas-vaska-svecu-komplekts-vins-un-vina/');
    const data = { content: html }; if (feat && st[feat].images[0]) data.featured_media = st[feat].images[0].id;
    const r = await api('wp/v2/posts/' + pid, { method: 'POST', data });
    console.log('post', pid, r.status, ok.join(','), r.data.featured_media, r.data.author, r.data.status);
  };
  await fix(28421, '2026-12-08-garas-galda-sveces.html', [15442, 15441, 15443, 24565], 15442);
  await fix(28422, '2026-12-11-davana-mammai-ziemassvetkos.html', [24565, 15442, 15441, 11045], 24565);
  await b.close(); })();
