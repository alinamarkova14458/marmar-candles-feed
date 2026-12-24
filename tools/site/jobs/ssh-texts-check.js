// Read-only: state after ssh-texts-2412.js.
const ssh = require('../ssh');
const php = `<?php
echo "wp ok\\n"; $t = get_term(306, 'product_cat'); echo "306 new text: ", (strpos($t->description, 'Vai vēl var') !== false ? 'yes' : 'no'), " | backup: ", get_term_meta(306, '_mm_backup_2412', true) ? 'yes' : 'no', "\\n";
echo "306 rm desc: ", get_term_meta(306, 'rank_math_description', true), "\\n";
foreach (array(23143, 24278, 23191, 25142, 25060) as $id) echo "post $id omniva: ", substr_count(get_post_field('post_content', $id), 'mniva'), " backup: ", get_post_meta($id, '_mm_backup_2412', true) ? 'yes' : 'no', "\\n";`;
const cmd = `cd ~/public_html && mkdir -p ~/tmp && F=$(mktemp ~/tmp/mmchk-XXXX.php) && echo ${Buffer.from(php).toString('base64')} | base64 -d > $F && timeout 200 wp eval-file $F 2>&1 | tail -30; echo "exit $?"; rm -f $F`;
for (let i = 0; i < 3; i++) { try { console.log(ssh(cmd, 240000)); break; } catch (e) { console.log('retry', e.message.slice(0, 60), (e.stdout || '').toString().slice(-3000)); } }
