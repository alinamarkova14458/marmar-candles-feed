// Alina 23–24.12: remove the Omniva logo block from the Piegāde page (23143). Backup in backups/2026-12-24/.
const ssh = require('../ssh');
const data = { rm: "\n\n<!-- wp:image {\"lightbox\":{\"enabled\":false},\"id\":23155,\"sizeSlug\":\"full\",\"linkDestination\":\"custom\",\"align\":\"center\"} -->\n<figure class=\"wp-block-image aligncenter size-full\"><a href=\"https://www.omniva.lv/\"><img src=\"https://marmarcandles.com/wp-content/uploads/2026/04/1-2.webp\" alt=\"\" class=\"wp-image-23155\"/></a></figure>\n<!-- /wp:image -->" };
const php = `<?php
$d = json_decode(<<<'MMJSON'
${JSON.stringify(data)}
MMJSON
, true); $c = get_post_field('post_content', 23143); $n = substr_count($c, $d['rm']); echo "found $n\\n";
if ($n === 1) { global $wpdb; $wpdb->update($wpdb->posts, array('post_content' => str_replace($d['rm'], '', $c)), array('ID' => 23143)); clean_post_cache(23143); do_action('litespeed_purge_post', 23143); }
echo "omniva left: ", substr_count(get_post_field('post_content', 23143), 'mniva'), "\\n";`;
const cmd = `cd ~/public_html; mkdir -p ~/tmp; F=$(mktemp ~/tmp/mmpg-XXXX.php); echo ${Buffer.from(php).toString('base64')} | base64 -d > $F; timeout 200 wp eval-file $F 2>&1 | grep -v -i deprecated | tail -20; rm -f $F`;
try { console.log(ssh(cmd, 240000)); } catch (e) { console.log('SSH ERROR', e.message.split('\n')[0]); process.exit(1); }
