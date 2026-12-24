#!/bin/bash
# Этап 2. Системный cron вместо запуска wp-cron посетителями. DISABLE_WP_CRON ставится только после успешного пробного запуска.
set -u
ROOT=$1; WP=${2:-/usr/local/bin/wp}; C=$ROOT/wp-config.php; BK=$HOME/marmar-backup-botguard; mkdir -p "$BK"
LINE="*/5 * * * * cd $ROOT && flock -n \$HOME/.mm-wpcron.lock timeout 280 nice $WP cron event run --due-now >/dev/null 2>&1 # marmar-wpcron"
command -v crontab >/dev/null && command -v flock >/dev/null || { echo "ABORT: no crontab/flock"; exit 2; }
grep -qE '^\s*define\(\s*.DISABLE_WP_CRON.\s*,\s*true' "$C" && echo "DISABLE_WP_CRON already set"
cd "$ROOT" && timeout 280 $WP cron event run --due-now > "$BK/cron-test.log" 2>&1; r=$?
tail -5 "$BK/cron-test.log" | cut -c1-200; [ $r = 0 ] || { echo "ABORT: test run failed ($r), nothing changed"; exit 3; }
crontab -l > "$BK/crontab.last" 2>/dev/null; [ -f "$BK/crontab.orig" ] || cp "$BK/crontab.last" "$BK/crontab.orig"
grep -v -e "# marmar-wpcron" -e "^Backup of " -e "^\s*$" "$BK/crontab.last" > "$BK/crontab.clean"; { cat "$BK/crontab.clean"; echo "$LINE"; } | crontab - || { echo "ABORT: crontab refused"; exit 4; }
crontab -l | grep -q '# marmar-wpcron' || { echo "ABORT: crontab not saved"; exit 4; }
if ! grep -q DISABLE_WP_CRON "$C"; then
  [ -f "$BK/wp-config.php" ] || { cp -p "$C" "$BK/wp-config.php"; chmod 600 "$BK/wp-config.php"; }
  N=$C.mmnew.php; cp -p "$C" "$N"; sed "0,/^<?php/s//<?php\ndefine( 'DISABLE_WP_CRON', true ); \/\/ MarMar 23.12.2026: system cron, see crontab/" "$C" > "$N"
  grep -q DISABLE_WP_CRON "$N" && php -l "$N" >/dev/null 2>&1 && mv "$N" "$C" || { rm -f "$N"; crontab "$BK/crontab.clean"; echo "ABORT: wp-config not changed, crontab restored"; exit 5; }
fi
echo "CRON OK"; grep -n DISABLE_WP_CRON "$C"; crontab -l | grep marmar-wpcron
