#!/bin/bash
# Этап 1. Копии -> файлы плагина -> правило в .htaccess -> проверка -> автооткат. Повторный запуск безопасен.
# Args: каталог с новыми файлами, корень сайта, адрес сайта.
set -u
SRC=$1; ROOT=$2; URL=$3; P=$ROOT/wp-content/plugins/marmar-filters
BK=$HOME/marmar-backup-botguard; mkdir -p "$BK"
code() { curl -sk -o /dev/null -m 20 -w '%{http_code}' "$@"; }
static() { for i in 1 2 3 4 5; do c=$(code "$URL/wp-includes/images/w-logo-blue.png?t=$RANDOM"); [ "$c" = 200 ] && break; sleep 3; done; echo "$c"; }
[ -f "$ROOT/.htaccess" ] && [ -f "$P/marmar-filters.php" ] || { echo "ABORT: files not found"; exit 2; }
b=$(static); echo "static before: $b"; [ "$b" = 200 ] || { echo "ABORT: static file not 200, no safe check possible, nothing changed"; exit 3; }
if ! cmp -s "$SRC/marmar-filters.php" "$P/marmar-filters.php"; then
  grep -q "Version:           1.0.2" "$P/marmar-filters.php" || { echo "ABORT: unexpected plugin version on server"; exit 4; }
fi
[ -f "$BK/htaccess" ] || cp -p "$ROOT/.htaccess" "$BK/htaccess" || exit 5
[ -d "$BK/marmar-filters" ] || cp -rp "$P" "$BK/marmar-filters" || exit 5
for f in assets/filters.js marmar-filters.php; do cp "$SRC/$(basename $f)" "$P/$f.new" && mv "$P/$f.new" "$P/$f" || exit 5; done
echo "plugin files: ok"
cp -p "$ROOT/.htaccess" "$BK/htaccess.last"
N=$ROOT/.htaccess.mmnew; cp -p "$ROOT/.htaccess" "$N"
{ cat "$SRC/guard.htaccess"; echo; sed '/^# BEGIN MarMar Bot Guard/,/^# END MarMar Bot Guard/d' "$ROOT/.htaccess" | sed '/./,$!d'; } > "$N"
[ -s "$N" ] && grep -q '# END MarMar Bot Guard' "$N" && mv "$N" "$ROOT/.htaccess" || { echo "ABORT: htaccess not written"; exit 5; }
sleep 2
a=$(static); T="$URL/lv/shop-2/?min_price=3&max_price=5"
g=$(curl -sk -o /dev/null -m 20 -w '%{http_code} %{redirect_url}' "$T")
echo "static after: $a | filter without mark: $g"
if [ "$a" != 200 ] || [ "$g" != "302 $URL/lv/shop-2/" ]; then
  cp -p "$BK/htaccess.last" "$ROOT/.htaccess"; echo "ROLLED BACK .htaccess; static now: $(static)"; exit 6
fi
echo "filter with mark: $(curl -sk -o /dev/null -m 30 -b mm_f=1 -w '%{http_code} %{redirect_url}' "$T") (503/000 possible until load drops, 302 is wrong)"
echo "INSTALLED"
