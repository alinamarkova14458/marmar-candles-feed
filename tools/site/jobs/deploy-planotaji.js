// 23.12: MarMar Plānotāji 1.0.0 (Alina «Да, делай блок»): install plugin via SSH, activate, put [marmar_planotaji]
// on /kazu-sveces/ (24278) before the bachelorette plaque / FAQ. Idempotent, backup meta _mm_backup_2312.
const ssh = require('../ssh'); const fs = require('fs');
const plug = fs.readFileSync(__dirname + '/../../../wp-plugins/marmar-planotaji/marmar-planotaji.php').toString('base64');
const php = `<?php
global $wpdb; $c = get_post_field('post_content', 24278, 'raw');
if (strpos($c, 'marmar_planotaji') !== false) { echo "kazu: exists\\n"; return; }
$i = strpos($c, 'Rīkojat vecmeitu ballīti'); if ($i === false) $i = strpos($c, 'Biežāk uzdotie jautājumi');
$j = $i !== false ? strrpos(substr($c, 0, $i), '<!-- wp:') : false;
if ($j === false) { echo "kazu: SKIP no anchor\\n"; return; }
update_post_meta(24278, '_mm_backup_2312', wp_slash($c));
$blk = "<!-- wp:shortcode -->\\n[marmar_planotaji]\\n<!-- /wp:shortcode -->\\n\\n";
$wpdb->update($wpdb->posts, ['post_content' => substr($c, 0, $j) . $blk . substr($c, $j)], ['ID' => 24278]); clean_post_cache(24278); echo "kazu: added before ", substr($c, $j, 40), "\\n";
`;
const b64 = Buffer.from(php).toString('base64');
console.log(ssh(`set -e; D=~/public_html/wp-content/plugins/marmar-planotaji; mkdir -p $D; echo ${plug} | base64 -d > $D/marmar-planotaji.php; cd ~/public_html; wp plugin activate marmar-planotaji 2>&1 | tail -1; F=$(mktemp /tmp/mmXXXX.php); echo ${b64} | base64 -d > $F; wp eval-file $F; rm -f $F; wp litespeed-purge all 2>&1 | tail -1`, 240000));
const h = require('child_process').execSync(`curl -s -m 60 -A "Mozilla/5.0" "https://marmarcandles.com/lv/kazu-sveces/?nc=${Date.now()}"`).toString();
console.log('check mm-plan:', (h.match(/mm-plan__invite/g) || []).length, 'len', h.length);
