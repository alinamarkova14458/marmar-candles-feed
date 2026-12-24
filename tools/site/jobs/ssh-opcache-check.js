// Read-only: is opcache.so loaded in the running site workers now.
const ssh = require('../ssh');
for (let i = 0; i < 3; i++) { try { console.log(ssh(`curl -s -o /dev/null https://marmarcandles.com/lv/cart/; for p in $(pgrep -u $(whoami) lsphp | head -10); do echo "worker $p age $(ps -o etimes= -p $p)s opcache_so=$(grep -c 'opcache.*\\.so' /proc/$p/maps 2>/dev/null)"; done; grep -A9 'BEGIN MarMar OPcache' ~/public_html/php.ini | head -10; cat /proc/loadavg`, 60000)); break; } catch (e) { console.log('retry', e.message.slice(0, 40)); } }
