// Link the bachelorette page (Alina «да, добавь везде» 15.12): footer text-12, /kazu-sveces/ (24278),
// 4 wedding posts, header menu under 28333. Content via $wpdb (no kses), idempotent, revisions kept by backup meta.
const ssh = require('../ssh');
const php = `<?php
global $wpdb; $U = 'https://marmarcandles.com/lv/vecmeitu-ballites-speles/';
// 1. footer
$w = get_option('widget_text');
if (strpos($w[12]['text'], 'vecmeitu') === false) { $w[12]['text'] = str_replace('</ul>', '<li><a href="https://marmarcandles.com/vecmeitu-ballites-speles/"><strong>Vecmeitu ballītes spēles</strong></a></li>' . "\\n</ul>", $w[12]['text']); update_option('widget_text', $w); echo "footer: added\\n"; } else echo "footer: exists\\n";
// 2. kazu-sveces
$c = get_post_field('post_content', 24278, 'raw');
if (strpos($c, 'vecmeitu-ballites-speles') === false) {
  $i = strpos($c, 'Biežāk uzdotie jautājumi'); $j = $i !== false ? strrpos(substr($c, 0, $i), '<!-- wp:') : false;
  if ($j !== false && substr($c, $j, 15) === '<!-- wp:heading') {
    update_post_meta(24278, '_mm_backup_1512', wp_slash($c));
    $blk = "<!-- wp:paragraph -->\\n<p style=\\"background:#FAF3F0;border:1px solid #EADCD6;border-radius:16px;padding:16px 20px\\">💌 <strong>Rīkojat vecmeitu ballīti draudzenei?</strong> Mums ir 8 izdrukājamas spēles bez maksas — <a href=\\"$U\\">saņemiet PDF šeit</a>.</p>\\n<!-- /wp:paragraph -->\\n\\n";
    $wpdb->update($wpdb->posts, ['post_content' => substr($c, 0, $j) . $blk . substr($c, $j)], ['ID' => 24278]); clean_post_cache(24278); echo "kazu: added\\n";
  } else echo "kazu: SKIP anchor not a heading block\\n";
} else echo "kazu: exists\\n";
// 3. wedding posts
foreach ([24503, 24329, 23918, 23874] as $id) {
  $c = get_post_field('post_content', $id, 'raw');
  if (strpos($c, 'vecmeitu-ballites-speles') !== false) { echo "post $id: exists\\n"; continue; }
  update_post_meta($id, '_mm_backup_1512', wp_slash($c));
  $c = rtrim($c) . "\\n\\n<!-- wp:paragraph -->\\n<p>💌 <strong>Rīkojat vecmeitu ballīti?</strong> Paņemiet mūsu <a href=\\"$U\\">bezmaksas vecmeitu ballītes spēles</a> — 8 spēles PDF formātā, ko vienkārši izdrukāt.</p>\\n<!-- /wp:paragraph -->";
  $wpdb->update($wpdb->posts, ['post_content' => $c], ['ID' => $id]); clean_post_cache($id); echo "post $id: added\\n";
}
// 4. menu
$has = false; foreach (wp_get_nav_menu_items(241) as $it) if (strpos($it->url, 'vecmeitu') !== false) $has = true;
if (!$has) { $r = wp_update_nav_menu_item(241, 0, ['menu-item-title' => 'Vecmeitu ballītes spēles', 'menu-item-url' => 'https://marmarcandles.com/vecmeitu-ballites-speles/', 'menu-item-parent-id' => 28333, 'menu-item-position' => 13, 'menu-item-type' => 'custom', 'menu-item-status' => 'publish']); echo "menu: ", is_wp_error($r) ? $r->get_error_message() : "added $r", "\\n"; } else echo "menu: exists\\n";
foreach (wp_get_nav_menu_items(241) as $it) if ($it->ID == 28333 || $it->menu_item_parent == 28333) echo " M ", $it->menu_order, " ", $it->title, "\\n";
`;
const b64 = Buffer.from(php).toString('base64');
console.log(ssh(`cd ~/public_html && F=$(mktemp /tmp/mmXXXX.php) && echo ${b64} | base64 -d > $F && wp eval-file $F; rm -f $F; wp litespeed-purge all 2>&1 | tail -1`));
for (const u of ['https://marmarcandles.com/lv/kazu-sveces/', 'https://marmarcandles.com/lv/davanas-kazu-viesiem/']) {
  const h = require('child_process').execSync(`curl -s -m 60 -A "Mozilla/5.0" "${u}?nc=${Date.now()}"`).toString();
  console.log('check', u, 'links:', (h.match(/vecmeitu-ballites-speles/g) || []).length, 'len', h.length);
}
