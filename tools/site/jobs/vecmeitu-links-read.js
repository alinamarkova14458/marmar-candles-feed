// Read-only: footer widget text-12, /kazu-sveces/ page, wedding posts, menu items under 28333.
const ssh = require('../ssh');
const php = `<?php
$w = get_option('widget_text'); echo "WIDGET12:\\n", $w[12]['text'] ?? '(none)', "\\n\\n";
$pg = get_page_by_path('kazu-sveces'); echo "KAZU page ", $pg ? $pg->ID : 'none', "\\n";
if ($pg) { preg_match_all('/<h2[^>]*>(.*?)<\\/h2>/s', $pg->post_content, $m); echo "H2: ", implode(' | ', array_map('strip_tags', $m[1])), "\\n"; echo "LEN ", strlen($pg->post_content), "\\n"; echo "HAS pieteikums ", substr_count($pg->post_content,'pieteikums'), "\\n"; }
$q = get_posts(['post_type'=>'post','post_status'=>'publish','numberposts'=>-1,'s'=>'kāz']);
foreach ($q as $p) echo "POST ", $p->ID, " | ", $p->post_name, " | ", $p->post_title, " | cats ", implode(',', wp_get_post_categories($p->ID)), "\\n";
foreach (wp_get_nav_menus() as $mn) { foreach (wp_get_nav_menu_items($mn->term_id) as $it) if ($it->ID == 28333 || $it->menu_item_parent == 28333) echo "MENU ", $mn->term_id, " ", $mn->name, " item ", $it->ID, " parent ", $it->menu_item_parent, " order ", $it->menu_order, " ", $it->title, " ", $it->url, "\\n"; }
`;
const b64 = Buffer.from(php).toString('base64');
console.log(ssh(`cd ~/public_html && F=$(mktemp /tmp/mmXXXX.php) && echo ${b64} | base64 -d > $F && wp eval-file $F; rm -f $F`));
