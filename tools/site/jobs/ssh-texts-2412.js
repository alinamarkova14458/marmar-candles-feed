// Alina 23–24.12: remove Omniva from site texts; category 306 without past holiday deadlines; SEO descriptions without 17–22.12.
// Old values are kept in meta _mm_backup_2412 and printed (base64) for backups/2026-12-24/. Targeted LiteSpeed purge only.
const ssh = require('../ssh'), fs = require('fs'), path = require('path');
const data = {
  replace: [['Omniva, DPD, Venipak un Unisend', 'Unisend, Venipak un DPD'], ['Omniva, DPD, Venipak, Unisend', 'Unisend, Venipak, DPD'],
    [', Omniva — 5,00 €', ''], [', Omniva — 5 €', ''], ['Omniva — 5,00 €, ', ''], ['Omniva — 5 €, ', '']],
  posts: [23143, 24278, 23191, 25142, 25060],
  term306: fs.readFileSync(path.join(__dirname, '../../../site-content/cat-306-ziemassvetku-sveces.html'), 'utf8').trim(),
  meta: {
    term: { 306: { rank_math_description: 'Ar rokām darinātas Ziemassvētku bumbu sveces no dabīgā vaska ar zelta dekoru, 9 €. Izgatavojam 5–7 dienās, steidzami 1–2 dienās. Piegāde uz pakomātu visā Latvijā.' } },
    post: { 28422: { rank_math_description: 'Idejas dāvanai mammai un vecmāmiņai Ziemassvētkos: Ziemassvētku bumbas, galda sveces un komplekti no dabīga vaska. Ar rokām darināts Rīgā.' },
            17: { rank_math_description: 'Rokām darinātas sveces tortēm: ciparu sveces, kūku toperi, kāzu un Ziemassvētku sveces. Piegāde visā Latvijā ar Unisend, Venipak un DPD.' } } },
};
const php = `<?php
while (ob_get_level()) ob_end_flush(); ini_set('display_errors', 'stderr'); error_reporting(E_ALL & ~E_DEPRECATED);
register_shutdown_function(function () { $e = error_get_last(); fwrite(STDERR, 'SHUTDOWN ' . ($e ? json_encode($e) : 'clean') . "\\n"); });
fwrite(STDERR, "start\\n");
$d = json_decode(<<<'MMJSON'
${JSON.stringify(data)}
MMJSON
, true); fwrite(STDERR, 'data ' . (is_array($d) ? 'ok' : 'BAD') . "\\n"); $bk = array();
foreach ($d['posts'] as $id) { $p = get_post($id); if (!$p) { echo "post $id NOT FOUND\\n"; continue; }
  $old = $p->post_content; $new = $old; foreach ($d['replace'] as $r) $new = str_replace($r[0], $r[1], $new);
  $bk["post_content_$id"] = $old;
  if ($new !== $old) { if (!get_post_meta($id, '_mm_backup_2412', true)) add_post_meta($id, '_mm_backup_2412', wp_slash($old));
    global $wpdb; $wpdb->update($wpdb->posts, array('post_content' => $new), array('ID' => $id)); clean_post_cache($id); echo "post $id updated\\n"; } else echo "post $id: no pattern matched\\n";
  preg_match_all('/.{0,120}mniva.{0,120}/su', $new, $m); foreach ($m[0] as $s) echo "   STILL: ", preg_replace('/\\s+/', ' ', $s), "\\n"; }
$t = get_term(306, 'product_cat'); $bk['term_306_description'] = $t->description;
if (!get_term_meta(306, '_mm_backup_2412', true)) add_term_meta(306, '_mm_backup_2412', wp_slash($t->description));
$r = wp_update_term(306, 'product_cat', array('description' => $d['term306'])); echo is_wp_error($r) ? 'term 306 ERROR ' . $r->get_error_message() : 'term 306 description updated', "\\n";
foreach ($d['meta']['term'] as $id => $m) foreach ($m as $k => $v) { $bk["term_{$id}_$k"] = get_term_meta($id, $k, true); update_term_meta($id, $k, $v); echo "term $id $k -> ", get_term_meta($id, $k, true), "\\n"; }
foreach ($d['meta']['post'] as $id => $m) foreach ($m as $k => $v) { $bk["post_{$id}_$k"] = get_post_meta($id, $k, true); update_post_meta($id, $k, $v); echo "post $id $k -> ", get_post_meta($id, $k, true), "\\n"; }
if (function_exists('wpcode') && isset(wpcode()->cache) && method_exists(wpcode()->cache, 'cache_all_loaded_snippets')) { wpcode()->cache->cache_all_loaded_snippets(); echo "wpcode cache rebuilt\\n"; } else echo "wpcode cache: method not found\\n";
foreach (array_merge($d['posts'], array(28422, 17)) as $id) do_action('litespeed_purge_post', $id);
foreach (array('https://marmarcandles.com/lv/product-category/ziemassvetku-sveces/', 'https://marmarcandles.com/lv/shop-2/', 'https://marmarcandles.com/lv/') as $u) do_action('litespeed_purge_url', $u);
echo "purged targeted\\n";
echo 'BACKUP_JSON ', wp_json_encode($bk), "\\n";`;
const cmd = `cd ~/public_html; mkdir -p ~/tmp; F=$(mktemp ~/tmp/mmtxt-XXXX.php) || echo 'mktemp failed'; echo ${Buffer.from(php).toString('base64')} | base64 -d > $F || echo 'write failed'; wc -c $F; df -h ~ | tail -1; quota -s 2>/dev/null | tail -2; timeout 270 wp eval-file $F 2>&1 | grep -v -E '^(Deprecated|PHP Deprecated)' | tail -60; echo "done-marker"; rm -f $F`;
try { console.log(ssh(cmd, 300000)); } catch (e) { console.log('SSH ERROR', e.message.split('\n')[0], (e.stdout || '').toString().slice(-6000)); process.exit(1); }
