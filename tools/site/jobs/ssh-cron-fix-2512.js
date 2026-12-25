// 25.12: system cron did not run since 24.12 → return WP-Cron (remove DISABLE_WP_CRON), run due events now, diagnose cron env.
const ssh = require('../ssh');
const steps = [
  ['diag: cron daemon/env', `ls -la ~/.mm-wpcron.lock; grep -i cron /var/log/cron 2>&1 | tail -3; env -i HOME=$HOME SHELL=/bin/sh PATH=/usr/bin:/bin /bin/sh -c 'cd $HOME/public_html && timeout 60 nice /usr/local/bin/wp cron event list --format=count' 2>&1 | tail -5; echo "env-run exit $?"`],
  ['remove DISABLE_WP_CRON', `C=~/public_html/wp-config.php; cp -p $C ~/marmar-backup-botguard/wp-config.with-disable-2512.php; grep -n DISABLE_WP_CRON $C; sed -i "/define( 'DISABLE_WP_CRON', true ); \\/\\/ MarMar 23.12.2026/d" $C && php -l $C | tail -1; grep -c DISABLE_WP_CRON $C`],
  ['run due events', `cd ~/public_html && timeout 280 nice /usr/local/bin/wp cron event run --due-now 2>&1 | grep -v -i deprecated | tail -25`],
  ['check', `cd ~/public_html && wp post list --post_type=post --post_status=future,publish --orderby=date --order=DESC --posts_per_page=3 --fields=ID,post_status,post_date,post_title 2>/dev/null; wp cron event list --fields=hook,next_run_relative --format=csv 2>/dev/null | head -8`],
];
for (const [n, c] of steps) { let ok = false; for (let i = 0; i < 3 && !ok; i++) { try { console.log(`== ${n}\n` + ssh(c, 300000)); ok = true; } catch (e) { console.log(`retry ${n}:`, e.message.slice(0, 60), (e.stdout || '').toString().slice(-1500)); if (n.startsWith('remove')) break; } } }
