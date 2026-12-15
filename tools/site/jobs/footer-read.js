// Read-only: Blocksy footer structure (footer_placements) + footer widget areas.
const ssh = require('../ssh');
const php = `<?php
$fp = get_theme_mod('footer_placements'); echo json_encode($fp, JSON_UNESCAPED_UNICODE|JSON_PRETTY_PRINT), "\\n";
global $wp_registered_sidebars; $sw = get_option('sidebars_widgets');
foreach ($sw as $k => $v) if (strpos($k, 'footer') !== false || strpos($k, 'ct-') === 0) echo "SIDEBAR $k: ", is_array($v) ? implode(',', $v) : $v, "\\n";
$t = get_option('widget_text'); foreach ($t as $i => $w) if (is_array($w)) echo "TEXT $i title=", $w['title'] ?? '', " | ", substr(preg_replace('/\\s+/', ' ', strip_tags($w['text'] ?? '', '<a>')), 0, 400), "\\n";
foreach (['widget_block','widget_nav_menu','widget_custom_html'] as $o) { $x = get_option($o); if ($x) foreach ($x as $i => $w) if (is_array($w)) echo strtoupper($o), " $i ", substr(json_encode($w, JSON_UNESCAPED_UNICODE), 0, 300), "\\n"; }
`;
console.log(ssh(`cd ~/public_html && F=$(mktemp /tmp/mmXXXX.php) && echo ${Buffer.from(php).toString('base64')} | base64 -d > $F && wp eval-file $F; rm -f $F`));
