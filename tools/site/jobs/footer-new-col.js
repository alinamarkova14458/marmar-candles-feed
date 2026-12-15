// Footer (Alina 15.12): socials → bottom row (with copyright); new column «Bezmaksas idejas» (widget-area-6, text-13) instead.
process.env.MARMAR_IMAGES = '1';
const ssh = require('../ssh'); const login = require('../login');
const php = `<?php
$fp = get_theme_mod('footer_placements');
if (!get_option('mm_footer_backup_1512')) add_option('mm_footer_backup_1512', $fp, '', 'no');
foreach ($fp['sections'] as &$s) {
  if (($s['id'] ?? '') !== $fp['current_section']) continue;
  foreach ($s['rows'] as &$r) {
    if ($r['id'] === 'middle-row') foreach ($r['columns'] as &$c) $c = array_values(array_map(fn($x) => $x === 'socials' ? 'widget-area-6' : $x, $c));
    unset($c);
    if ($r['id'] === 'bottom-row') $r['columns'] = [['socials', 'copyright']];
  }
  unset($r);
  echo "rows: ", json_encode(array_map(fn($r) => $r['columns'], $s['rows'])), "\\n";
}
unset($s);
set_theme_mod('footer_placements', $fp);
$t = get_option('widget_text');
$t[12]['text'] = preg_replace('#\\s*<li><a href="[^"]*vecmeitu[^"]*">.*?</a></li>#s', '', $t[12]['text']);
$t[13] = ['title' => 'Bezmaksas idejas', 'text' => "<ul>\\n<li><a href=\\"https://marmarcandles.com/vecmeitu-ballites-speles/\\"><strong>Vecmeitu ballītes spēles</strong></a></li>\\n</ul>", 'filter' => false, 'visual' => false];
update_option('widget_text', $t);
$sw = get_option('sidebars_widgets');
$old = $sw['ct-footer-sidebar-6'] ?? [];
$sw['wp_inactive_widgets'] = array_values(array_unique(array_merge($sw['wp_inactive_widgets'] ?? [], array_diff($old, ['text-13']))));
$sw['ct-footer-sidebar-6'] = ['text-13'];
update_option('sidebars_widgets', $sw);
echo "text12 vecmeitu: ", substr_count($t[12]['text'], 'vecmeitu'), " | sidebar6: ", implode(',', $sw['ct-footer-sidebar-6']), "\\n";
`;
(async () => {
  console.log(ssh(`cd ~/public_html && F=$(mktemp /tmp/mmXXXX.php) && echo ${Buffer.from(php).toString('base64')} | base64 -d > $F && wp eval-file $F; rm -f $F; wp litespeed-purge all 2>&1 | tail -1`));
  const { b } = await login();
  for (const [k, w] of [['mob', 390], ['pc', 1280]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: 2 });
    const q = await ctx.newPage();
    await q.goto('https://marmarcandles.com/lv/kontakti/?nc=' + Date.now(), { waitUntil: 'networkidle', timeout: 90000 }).catch(() => {});
    await q.evaluate(() => document.querySelectorAll('[class*=cookie],[class*=cky]').forEach(e => e.remove()));
    const f = q.locator('footer#footer, footer.ct-footer').first();
    console.log('SHOT ' + k + ' ' + (await f.screenshot({ type: 'jpeg', quality: 70 })).toString('base64'));
  }
  await b.close();
})();
