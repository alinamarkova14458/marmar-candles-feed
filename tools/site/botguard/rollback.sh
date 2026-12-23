#!/bin/bash
set -u
R=$1; BK=$HOME/marmar-backup-botguard
cp -p "$R/.htaccess" "$BK/htaccess.beforerollback" && sed '/^# BEGIN MarMar Bot Guard/,/^# END MarMar Bot Guard/d' "$BK/htaccess.beforerollback" > "$R/.htaccess" || exit 1
[ -d "$BK/marmar-filters" ] && cp -rp "$BK/marmar-filters/." "$R/wp-content/plugins/marmar-filters/"
if grep -q 'DISABLE_WP_CRON.*MarMar 23.12.2026' "$R/wp-config.php"; then
  cp -p "$R/wp-config.php" "$R/wp-config.mmnew.php" && sed -i '/DISABLE_WP_CRON.*MarMar 23.12.2026/d' "$R/wp-config.mmnew.php" && mv "$R/wp-config.mmnew.php" "$R/wp-config.php"
fi
crontab -l 2>/dev/null | grep -q '# marmar-wpcron' && crontab -l | grep -v '# marmar-wpcron' | crontab -
echo "ROLLBACK OK"
