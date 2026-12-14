// Read-only SSH check: WP version, disk usage, error_log size, DB table engines. Changes nothing.
const ssh = require('../ssh');
const cmd = `set +e
echo "== whoami"; whoami; hostname
echo "== home"; ls -la ~ | head -40
W=$(dirname "$(ls -d ~/public_html/wp-config.php ~/*/wp-config.php 2>/dev/null | head -1)"); echo "== wp dir: $W"
echo "== wp-cli"; (command -v wp && cd "$W" && wp core version && wp plugin list --status=active --field=name | wc -l && wp plugin list --status=inactive --field=name | wc -l) 2>&1 | head
echo "== disk quota"; quota -s 2>/dev/null | head
echo "== du"; du -sh ~ 2>/dev/null; du -sh "$W"/wp-content/uploads "$W"/wp-content/updraft "$W"/wp-content/cache "$W"/wp-content/litespeed ~/mail ~/tmp ~/logs 2>/dev/null
echo "== biggest dirs in home"; du -xh --max-depth=2 ~ 2>/dev/null | sort -rh | head -15
echo "== error_log files"; find ~ -name error_log -size +1M -exec ls -lh {} \; 2>/dev/null | head
echo "== db engines"; (cd "$W" && wp db query "SELECT ENGINE, COUNT(*), ROUND(SUM(DATA_LENGTH+INDEX_LENGTH)/1048576,1) AS MB FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() GROUP BY ENGINE" ) 2>&1 | head
echo "== db biggest tables"; (cd "$W" && wp db query "SELECT TABLE_NAME, ENGINE, ROUND((DATA_LENGTH+INDEX_LENGTH)/1048576,1) AS MB FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() ORDER BY DATA_LENGTH+INDEX_LENGTH DESC LIMIT 12") 2>&1 | head -15
echo "== autoload"; (cd "$W" && wp db query "SELECT ROUND(SUM(LENGTH(option_value))/1024) AS KB FROM $(wp db prefix)options WHERE autoload IN ('yes','on','auto-on','auto')") 2>&1 | head
echo "== php"; php -v 2>&1 | head -1
`;
try { console.log(ssh(cmd, 300000)); } catch (e) { console.log('SSH ERROR', e.message, e.status, (e.stderr || '').toString().slice(0, 800), (e.stdout || '').toString().slice(0, 3000)); process.exit(1); }
