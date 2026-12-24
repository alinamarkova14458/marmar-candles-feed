// Read-only: why crontab refused the line.
const ssh = require('../ssh');
const cmd = `echo '--- crontab -l'; crontab -l 2>&1 | cat -A | cut -c1-200; echo '--- crontab.last'; cat -A ~/marmar-backup-botguard/crontab.last | cut -c1-200; echo '--- wp-config'; grep -n DISABLE_WP_CRON ~/public_html/wp-config.php; which crontab; ls -la $(which crontab)`;
for (let i = 0; i < 3; i++) { try { console.log(ssh(cmd, 60000)); break; } catch (e) { console.log('retry', e.message.slice(0, 40)); } }
