#!/bin/bash
# Ручной откат opcache-on.sh: убирает наш блок из php.ini и выключает модуль, если его не было.
set -u
ROOT=$1; BK=$HOME/marmar-backup-opcache; SEL=${SEL:-/usr/bin/selectorctl}; INI=$ROOT/php.ini
[ -f "$BK/ext.orig" ] || { echo "ABORT: no backup"; exit 2; }
cp -p "$INI" "$BK/php.ini.beforeoff" && sed '/^; BEGIN MarMar OPcache/,/^; END MarMar OPcache/d' "$BK/php.ini.beforeoff" > "$INI" || exit 3
grep -qx opcache "$BK/ext.orig" || timeout 60 $SEL --disable-user-extensions=opcache --version=8.4 --user=$(whoami) || exit 4
touch "$HOME/.lsphp_restart.txt"; echo "OPCACHE OFF"
