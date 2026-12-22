// Read-only diagnosis of 503 (22.12.2026, v3). Changes nothing.
const ssh = require('../ssh');
const cmd = `set +e
cd ~/public_html
echo "== error_log line heads (last 40)"; tail -c 3000000 error_log | grep -a -o -E '^\\[[^]]*\\] PHP [A-Za-z ]+: .{0,160}' | tail -40
echo "== counts by msg (last 3MB)"; tail -c 3000000 error_log | grep -a -o -E '^\\[[^]]*\\] PHP [A-Za-z ]+: .{0,70}' | sed -E 's/^\\[[^]]*\\] //' | sort | uniq -c | sort -rn | head -15
echo "== core skip-plugins"; time (timeout 60 wp option get blogname --skip-plugins --skip-themes 2>&1 | tail -2)
echo "== active plugins"; timeout 60 wp plugin list --status=active --field=name --skip-plugins --skip-themes 2>&1 | tr '\\n' ' '
echo; echo "== big/expired transients"; timeout 60 wp db query "SELECT option_name, LENGTH(option_value) l FROM wp3d_options WHERE option_name LIKE '%transient%' ORDER BY l DESC LIMIT 12" --skip-plugins --skip-themes 2>&1
echo "== cron overdue"; timeout 60 wp cron event list --fields=hook,next_run_relative --skip-themes 2>&1 | head -25
echo "== lsphp count"; ps -u $(whoami) -o cmd= | grep -c lsphp; uptime
`;
try { console.log(ssh(cmd, 280000)); } catch (e) { console.log('SSH ERROR', e.message, (e.stderr||'').toString().slice(0,800), (e.stdout||'').toString().slice(0,9000)); process.exit(1); }
