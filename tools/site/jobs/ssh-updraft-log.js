// Read-only: why no UpdraftPlus backup after 12.12 — tail of latest logs.
const ssh = require('../ssh');
const cmd = `cd ~/public_html/wp-content/updraft; for f in $(ls -t log.*.txt | head -3); do echo "== $f"; head -3 $f; echo ...; tail -15 $f; done; echo "== cron"; cd ~/public_html && wp cron event list --fields=hook,next_run_relative 2>/dev/null | grep -i updraft`;
try { console.log(ssh(cmd, 300000)); } catch (e) { console.log('SSH ERROR', e.message.split('\n')[0], (e.stdout || '').toString().slice(-6000)); process.exit(1); }
