// Remove menu item 28480 «Vecmeitu ballītes spēles» from under «Personalizētas sveces» (Alina 15.12).
const ssh = require('../ssh');
console.log(ssh(`cd ~/public_html && wp menu item list 241 --fields=db_id,title,menu_item_parent | grep -i vecmeitu; wp menu item delete 28480 && wp menu item list 241 --fields=db_id,title,menu_item_parent | awk '$3==28333 || $1==28333'; wp litespeed-purge all 2>&1 | tail -1`));
