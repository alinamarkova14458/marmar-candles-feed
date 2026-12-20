// Read-only: dump raw content of 4 wedding posts (public content; for backup + merge).
const ssh = require('../ssh');
const php = `<?php foreach ([24503,24329,23874,23918] as $id){ $p=get_post($id); echo "=====POST $id | ".$p->post_name." | thumb ".get_post_thumbnail_id($id)." | excerpt: ".$p->post_excerpt."\\n".$p->post_content."\\n"; }`;
const b64 = Buffer.from(php).toString('base64');
console.log(ssh(`cd ~/public_html && F=$(mktemp /tmp/mmXXXX.php) && echo ${b64} | base64 -d > $F && wp eval-file $F 2>&1; rm -f $F`));
