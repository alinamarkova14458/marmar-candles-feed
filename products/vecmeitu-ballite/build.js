// Sastāda PDF: node build.js "Laura"  -> vecmeitu-ballites-speles-<vārds>.pdf
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const name = process.argv[2] || '________';
  const dir = __dirname;
  const html = fs.readFileSync(path.join(dir, 'komplekts.html'), 'utf8').replace(/{{NAME}}/g, name);
  const tmp = path.join(dir, '.tmp.html');
  fs.writeFileSync(tmp, html);
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto('file://' + tmp);
  await p.evaluate(() => document.fonts.ready);
  const slug = name.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '') || 'paraugs';
  const out = path.join(dir, `vecmeitu-ballites-speles-${slug}.pdf`);
  await p.pdf({ path: out, format: 'A4', printBackground: true });
  if (process.argv[3]) { // priekšskatījumi
    await p.setViewportSize({ width: 794, height: 1123 });
    const n = await p.locator('.page').count();
    for (let i = 0; i < n; i++) await p.locator('.page').nth(i).screenshot({ path: path.join(process.argv[3], `p${i + 1}.png`) });
  }
  await b.close(); fs.unlinkSync(tmp); console.log(out);
})();
