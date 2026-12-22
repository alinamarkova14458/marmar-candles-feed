// Read-only diagnosis of 503 on dynamic pages (22.12.2026). Changes nothing.
const ssh = require('../ssh');
const cmd = `set +e
cd ~/public_html
echo "== uptime"; uptime
echo "== my processes"; ps -u $(whoami) -o pid,etime,pcpu,pmem,rss,cmd --sort=-pcpu 2>/dev/null | head -25
echo "== lve"; (lvectl list-user 2>/dev/null || cat /proc/lve/list 2>/dev/null) | head -5
echo "== db ping"; timeout 30 wp db query "SELECT 1" 2>&1 | head -5
echo "== processlist"; timeout 30 wp db query "SHOW FULL PROCESSLIST" 2>&1 | cut -c1-250 | head -30
echo "== wp php"; timeout 60 wp eval 'echo "ok ".get_option("blogname");' 2>&1 | tail -5
echo "== error_log tail"; tail -c 4000 error_log 2>/dev/null | grep -v -i expresspasts | tail -25
echo "== debug.log tail"; tail -n 20 wp-content/debug.log 2>/dev/null | cut -c1-300
echo "== disk"; du -sh ~ 2>/dev/null; quota -s 2>/dev/null | head -4
`;
try { console.log(ssh(cmd, 280000)); } catch (e) { console.log('SSH ERROR', e.message, (e.stderr||'').toString().slice(0,800), (e.stdout||'').toString().slice(0,6000)); process.exit(1); }
