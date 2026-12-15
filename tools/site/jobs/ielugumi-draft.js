// Birthday invitation constructor (Alina «да, делай черновик» 15.12): deploy MarMar Ielūgumi 1.0.0, DRAFT page, mobile screenshots, live PNG test.
process.env.MARMAR_IMAGES = '1';
const login = require('../login'); const deploy = require('../deploy');
const fs = require('fs'); const path = require('path');
(async () => { const { b, p, api } = await login();
  await deploy(p, api, 'marmar-ielugumi', 'marmar-ielugumi.php');
  const cand = [19481, 20440, 26097, 24744, 28380, 19361, 11212];
  const ok = [];
  for (const id of cand) { const x = (await api('wc/v3/products/' + id + '?_fields=id,name,status,price,stock_status')).data; console.log('product', id, x.status, x.price, x.name); if (x.status === 'publish' && ok.length < 4) ok.push(id); }
  const html = fs.readFileSync(path.join(__dirname, '../../../site-content/ielugums-uz-dzimsanas-dienu.blocks.html'), 'utf8').replace('{{PRODUCTS}}', ok.join(','));
  const ex = (await api('wp/v2/pages?slug=ielugums-uz-dzimsanas-dienu&status=draft,publish,private&_fields=id')).data;
  const data = { title: 'Ielūgums uz dzimšanas dienu — izveidojiet bez maksas', slug: 'ielugums-uz-dzimsanas-dienu', content: html, status: 'draft', author: 1 };
  const pg = ex.length ? await api('wp/v2/pages/' + ex[0].id, { method: 'POST', data }) : await api('wp/v2/pages', { method: 'POST', data });
  console.log('page', pg.status, pg.data.id, pg.data.status, 'author', pg.data.author, 'products', ok.join(','));
  const m = await api('rankmath/v1/updateMeta', { method: 'POST', data: { objectType: 'post', objectID: pg.data.id, meta: {
    rank_math_focus_keyword: 'ielūgums uz dzimšanas dienu,ielūgumu paraugi,ielūgums uz dzimšanas dienu teksts,ielūgums uz jubileju',
    rank_math_title: 'Ielūgums uz dzimšanas dienu — izveidojiet bez maksas | MarMar Candles',
    rank_math_description: 'Izveidojiet ielūgumu uz dzimšanas dienu bez maksas: 8 dizaini bērniem un pieaugušajiem, lejupielāde WhatsApp vai izdrukai. Plus ielūgumu tekstu paraugi.' } } });
  console.log('seo', m.status);
  const u = `https://marmarcandles.com/?page_id=${pg.data.id}&preview=true`;
  console.log('PREVIEW', u);
  await p.setViewportSize({ width: 390, height: 844 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(u, { waitUntil: 'networkidle', timeout: 90000 }).catch(() => {});
  await p.evaluate(() => document.querySelectorAll('[class*=cookie],[class*=cky]').forEach(e => e.remove()));
  console.log('thumbs', await p.locator('#th button').count(), 'products', await p.locator('ul.products li.product').count(), 'footer jaunumi', await p.locator('.mmj').count());
  await p.fill('#i-name', 'Kārlis'); await p.fill('#i-age', '7'); await p.fill('#i-date', '2027-02-13'); await p.fill('#i-time', '15:00'); await p.fill('#i-place', 'Rotaļu istabā „Pūce”'); await p.fill('#i-addr', 'Brīvības ielā 100, Rīgā');
  await p.locator('#th button').nth(5).click();
  const [d] = await Promise.all([p.waitForEvent('download', { timeout: 30000 }), p.click('#dl')]);
  const f = '/tmp/inv.png'; await d.saveAs(f);
  console.log('download', fs.statSync(f).size, 'bytes', await p.textContent('#msg'), 'errors', JSON.stringify(errs));
  console.log('SHOT png ' + fs.readFileSync(f).toString('base64'));
  await p.evaluate(() => window.scrollTo(0, 0));
  console.log('SHOT page ' + (await p.screenshot({ fullPage: true, type: 'jpeg', quality: 50 })).toString('base64'));
  await b.close(); })();
