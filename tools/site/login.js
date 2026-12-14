const { chromium } = require('playwright');
// Logs into wp-admin with WP_ADMIN_USER / WP_ADMIN_PASSWORD and returns a REST helper (cookie + nonce).
module.exports = async function login() {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1400, height: 1000 } });
  const p = await ctx.newPage();
  await p.goto('https://marmarcandles.com/wp-login.php', { waitUntil: 'domcontentloaded', timeout: 60000 });
  // Imunify360 sometimes shows a JS challenge ("One moment, please...") to a runner IP: wait for it to pass.
  const has = async () => { try { await p.waitForLoadState('domcontentloaded'); return !!(await p.$('#user_login')); } catch { return false; } };
  for (let i = 0; i < 18 && !(await has()); i++) {
    await p.waitForTimeout(5000);
    if (i === 8) await p.goto('https://marmarcandles.com/wp-login.php', { waitUntil: 'domcontentloaded', timeout: 60000 });
  }
  if (!(await has())) throw new Error('Imunify challenge did not pass for this runner IP: ' + (await p.title()));
  const loggedIn = async () => (await ctx.cookies()).some(c => c.name.startsWith('wordpress_logged_in_'));
  for (let t = 0; t < 4 && !(await loggedIn()); t++) {
    if (t) { await p.goto('https://marmarcandles.com/wp-login.php', { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(()=>{});
      for (let i = 0; i < 18 && !(await has()); i++) await p.waitForTimeout(5000); }
    if (!(await has())) continue;
    await p.fill('#user_login', process.env.WP_ADMIN_USER);
    await p.fill('#user_pass', process.env.WP_ADMIN_PASSWORD);
    await Promise.all([p.waitForNavigation({ timeout: 60000 }).catch(()=>{}), p.click('#wp-submit')]);
    await p.waitForLoadState('domcontentloaded').catch(()=>{});
    for (let i = 0; i < 12 && !(await loggedIn()); i++) await p.waitForTimeout(5000);
    console.log('LOGIN try', t + 1, (await loggedIn()) ? 'ok' : 'no cookie | ' + (await p.title().catch(() => '')));
  }
  // Lighter on the hosting (area.lv 14.12): after login skip images, fonts, media (the Imunify challenge needs them) unless MARMAR_IMAGES=1.
  if (!process.env.MARMAR_IMAGES) await ctx.route('**/*', r => ['image', 'font', 'media'].includes(r.request().resourceType()) ? r.abort() : r.continue());
  await p.goto('https://marmarcandles.com/wp-admin/edit.php?post_type=product', { waitUntil: 'domcontentloaded', timeout: 90000 });
  await p.waitForFunction(() => window.wpApiSettings && wpApiSettings.nonce, null, { timeout: 60000 }).catch(() => {});
  const nonce = await p.evaluate(() => (window.wpApiSettings && wpApiSettings.nonce) || '');
  if (!nonce) { const err = await p.$eval('#login_error', e => e.innerText).catch(() => ''); console.log('LOGIN DIAG: no nonce | url', p.url().replace(/\?.*/, ''), '| title', await p.title(), '| login_error', err.slice(0, 200)); }
  const api = async (path, opts={}) => p.evaluate(async ([path, opts, nonce]) => {
    const o = { method: opts.method || 'GET', headers: { 'X-WP-Nonce': nonce, 'Content-Type': 'application/json' } };
    if (opts.data) o.body = JSON.stringify(opts.data);
    const r = await fetch('/wp-json/' + path, o); const t = await r.text();
    try { return { status: r.status, data: JSON.parse(t) }; } catch { return { status: r.status, data: t.slice(0,300) }; }
  }, [path, opts, nonce]);
  return { b, ctx, p, api };
};
