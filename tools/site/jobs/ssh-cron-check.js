// Read-only: system cron in place, overdue WP-Cron events (next_run older than 10 min).
const ssh = require('../ssh');
const cmd = `crontab -l 2>/dev/null | grep marmar-wpcron; ls -la --time-style=+%H:%M ~/.mm-wpcron.lock 2>&1; date -u +%H:%M; cd ~/public_html && timeout 120 wp cron event list --fields=hook,next_run_gmt --format=csv 2>/dev/null | awk -F, -v now=$(date -u +%s) 'NR>1{cmd="date -u -d \\""$2"\\" +%s"; cmd|getline t; close(cmd); n++; if (now-t>600) {o++; print "OVERDUE", $1, $2}} END{print "events", n, "overdue>10min", o+0}'`;
for (let i = 0; i < 3; i++) { try { console.log(ssh(cmd, 180000)); break; } catch (e) { console.log('retry', e.message.slice(0, 40)); } }
