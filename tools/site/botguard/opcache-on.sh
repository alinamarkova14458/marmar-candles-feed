#!/bin/bash
# Включает OPcache для PHP сайта (CloudLinux PHP Selector, alt-php84). 23.12.2026: модуль не был загружен, и каждая
# страница заново компилировала код плагинов. Копия настроек, проверка и автооткат внутри. Повторный запуск безопасен.
set -u
ROOT=$1; V=8.4; ALT=${ALT:-/opt/alt/php84}; BIN=$ALT/usr/bin/lsphp; SEL=${SEL:-/usr/bin/selectorctl}; ME=$(whoami)
BK=$HOME/marmar-backup-opcache; INI=$ROOT/php.ini; mkdir -p "$BK"
list() { timeout 60 $SEL --list-user-extensions --version=$V --user=$ME 2>&1 | sort; }
has() { timeout 60 $BIN -i 2>/dev/null | sed 's/<[^>]*>/ /g' | grep -qE 'opcache\.enable +(=> +)?On'; }
undo() { cp -p "$BK/php.ini.last" "$INI"; [ "$WAS" = 1 ] || timeout 60 $SEL --disable-user-extensions=opcache --version=$V --user=$ME
  list > "$BK/ext.undo"; cmp -s "$BK/ext.before" "$BK/ext.undo" || timeout 60 $SEL --replace-user-extensions=$(paste -sd, "$BK/ext.before") --version=$V --user=$ME
  list > "$BK/ext.undo"; cmp -s "$BK/ext.before" "$BK/ext.undo" && echo "extension list restored" || echo "WARNING: extension list differs, see $BK"
  touch "$HOME/.lsphp_restart.txt"; echo "ROLLED BACK: $1"; exit 6; }
[ -x "$BIN" ] && [ -x "$SEL" ] && [ -f "$INI" ] || { echo "ABORT: lsphp, selectorctl or php.ini not found"; exit 2; }
SO=$(find $ALT/usr/lib64/php -name opcache.so 2>/dev/null | head -1); [ -n "$SO" ] || { echo "ABORT: opcache.so not found"; exit 2; }
list > "$BK/ext.before"; grep -q '^mbstring' "$BK/ext.before" || { echo "ABORT: cannot read the extension list, nothing changed"; head -5 "$BK/ext.before"; exit 3; }
WAS=0; grep -qx 'opcache' "$BK/ext.before" && WAS=1
echo "extensions before: $(wc -l < "$BK/ext.before"), opcache before: $WAS"
[ -f "$BK/php.ini.orig" ] || { cp -p "$INI" "$BK/php.ini.orig"; cp -p "$HOME"/.cl.selector/alt_php84.cfg "$BK/" 2>/dev/null; cp "$BK/ext.before" "$BK/ext.orig"; }
cp -p "$INI" "$BK/php.ini.last"
{ sed '/^; BEGIN MarMar OPcache/,/^; END MarMar OPcache/d' "$BK/php.ini.last"; printf '\n; BEGIN MarMar OPcache\nopcache.enable=1\nopcache.memory_consumption=256\nopcache.interned_strings_buffer=16\nopcache.max_accelerated_files=30000\nopcache.validate_timestamps=1\nopcache.revalidate_freq=2\nopcache.jit=disable\n; END MarMar OPcache\n'; } > "$INI.mmnew" && cat "$INI.mmnew" > "$INI" && rm -f "$INI.mmnew" || undo "php.ini not written"
[ $WAS = 1 ] || timeout 60 $SEL --enable-user-extensions=opcache --version=$V --user=$ME || undo "selectorctl refused"
list > "$BK/ext.after"
lost=$(comm -23 "$BK/ext.before" "$BK/ext.after" | tr '\n' ' '); [ -z "$lost" ] || undo "extensions lost: $lost"
ok=0; for i in 1 2 3; do has && { ok=1; break; }; sleep 5; done; [ $ok = 1 ] || undo "lsphp does not report opcache"
timeout 60 $BIN -i 2>/dev/null | grep -qE 'mysqli' || undo "mysqli missing"
touch "$HOME/.lsphp_restart.txt"
echo "OPCACHE ENABLED (extensions now: $(wc -l < "$BK/ext.after"))"
sleep ${WAIT:-60}
for p in $(pgrep -u $ME lsphp | head -12); do echo "worker $p age $(ps -o etimes= -p $p)s opcache_so=$(grep -c 'opcache.*\.so' /proc/$p/maps 2>/dev/null)"; done
cat /proc/loadavg
