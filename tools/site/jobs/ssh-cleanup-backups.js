// Alina's "да" 14.12: delete old backups (Backuply 14 GB, WP Toolkit archive 13.10 12 GB) ONLY if a fresh UpdraftPlus DB backup exists.
const ssh = require('../ssh');
const cmd = `set -u
U=~/public_html/wp-content/updraft
echo "== newest UpdraftPlus backups"; ls -lt $U | grep -E 'backup_.*\\.(gz|zip)$' | head -8
fresh=$(find $U -maxdepth 1 -name 'backup_*-db.gz' -mtime -3 -size +1M | head -1)
if [ -z "$fresh" ]; then echo "STOP: no UpdraftPlus DB backup newer than 3 days — nothing deleted"; exit 2; fi
echo "fresh DB backup: $fresh"; gzip -t "$fresh" && echo "gzip OK"
echo "== before"; du -sh ~ ~/public_html/wp-content/backuply ~/wordpress-backups 2>/dev/null
B=~/public_html/wp-content/backuply/backups-mNzQuU
[ -d "$B" ] && find "$B" -mindepth 1 -maxdepth 1 \\( -name '*.tar.gz' -o -name '*.tar' -o -name '*.zip' -o -name '*.log' -o -name '*.php' -o -name '*.info' \\) -printf '%f %s\\n' | head -40
[ -d "$B" ] && find "$B" -mindepth 1 -maxdepth 1 -type f \\( -name '*.tar.gz' -o -name '*.tar' -o -name '*.zip' \\) -delete
find "$B" -mindepth 1 -type d -empty -delete 2>/dev/null
rm -f ~/wordpress-backups/marmarcandles.com__2026-10-13T22_11_21+0300.tar.gz
echo "== after"; du -sh ~ ~/public_html/wp-content/backuply ~/wordpress-backups 2>/dev/null
echo "== left in backuply"; find ~/public_html/wp-content/backuply -type f -size +1M -printf '%p %s\\n' | head
`;
try { console.log(ssh(cmd, 600000)); } catch (e) { console.log('SSH ERROR', e.message.split('\n')[0], e.status, (e.stdout || '').toString().slice(-4000)); process.exit(1); }
