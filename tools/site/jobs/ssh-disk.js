// Read-only: what takes disk space in wp-content and wordpress-backups, error_log sizes. Changes nothing.
const ssh = require('../ssh');
const cmd = `set +e
echo "== wp-content"; du -xh --max-depth=1 ~/public_html/wp-content 2>/dev/null | sort -rh | head -15
echo "== wp-content depth 2"; du -xh --max-depth=2 ~/public_html/wp-content 2>/dev/null | sort -rh | head -15
echo "== wordpress-backups"; ls -lhS ~/wordpress-backups | head -15
echo "== updraft newest/oldest"; ls -lt ~/public_html/wp-content/updraft | sed -n '2,4p;$p'; ls ~/public_html/wp-content/updraft | wc -l
echo "== error_log"; find ~/public_html -maxdepth 4 -name error_log -size +1M 2>/dev/null | xargs -r ls -lh
echo "== debug.log"; ls -lh ~/public_html/wp-content/debug.log 2>/dev/null
`;
try { console.log(ssh(cmd, 300000)); } catch (e) { console.log('SSH ERROR', e.message, (e.stdout || '').toString().slice(0, 3000)); process.exit(1); }
