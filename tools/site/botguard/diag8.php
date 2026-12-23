<?php
// Read-only. Plain mysqli without WordPress: option ages, overdue cron, and what PHP workers ask the database right now.
// Literals are stripped from sampled queries, credentials are never printed.
$c = file_get_contents( $argv[1] . '/wp-config.php' );
$k = function ( $n ) use ( $c ) { return preg_match( "/define\(\s*['\"]" . $n . "['\"]\s*,\s*(['\"])(.*?)\\1\s*\)/", $c, $m ) ? stripslashes( $m[2] ) : ''; };
mysqli_report( MYSQLI_REPORT_OFF );
$h = explode( ':', $k( 'DB_HOST' ) );
$db = mysqli_init(); $db->options( MYSQLI_OPT_CONNECT_TIMEOUT, 20 );
$t = microtime( true );
if ( ! @$db->real_connect( $h[0], $k( 'DB_USER' ), $k( 'DB_PASSWORD' ), $k( 'DB_NAME' ), is_numeric( $h[1] ?? '' ) ? (int) $h[1] : null, ( $h[1] ?? '' ) && ! is_numeric( $h[1] ) ? $h[1] : null ) ) { echo "DB CONNECT FAILED\n"; exit( 1 ); }
$q = function ( $s ) use ( $db ) { $t = microtime( true ); $r = $db->query( $s ); $o = $r ? $r->fetch_all() : array( array( 'ERR ' . $db->errno ) ); return array( $o, round( microtime( true ) - $t, 2 ) ); };
printf( "connect %.2fs\n", microtime( true ) - $t );
$opt = function ( $n ) use ( $q ) { return $q( "SELECT option_value FROM wp3d_options WHERE option_name='$n'" )[0][0][0] ?? null; };
$b = @unserialize( (string) $opt( 'marmar_bestsellers' ), array( 'allowed_classes' => false ) );
echo 'bestsellers: ', $b ? sprintf( 'age %.1f h, items %d (over 48 h or 0 items = recount on page views)', ( time() - $b['time'] ) / 3600, count( $b['qty'] ?? array() ) ) : 'MISSING', "\n";
echo 'last purge by schedule: ', $opt( 'mmd_last_purge' ) ?? '-', "\n";
$due = array();
foreach ( (array) @unserialize( (string) $opt( 'cron' ), array( 'allowed_classes' => false ) ) as $ts => $hooks ) { if ( is_int( $ts ) && $ts < time() ) { foreach ( (array) $hooks as $n => $x ) { $due[] = sprintf( '  %d min  %s x%d', ( time() - $ts ) / 60, $n, count( (array) $x ) ); } } }
echo 'overdue wp-cron: ', count( $due ), "\n", implode( "\n", array_slice( $due, 0, 40 ) ), "\n";
foreach ( array(
	'orders 365d' => "SELECT COUNT(*) FROM wp3d_wc_orders WHERE type='shop_order' AND date_created_gmt > NOW() - INTERVAL 365 DAY",
	'scheduler' => 'SELECT status, COUNT(*) FROM wp3d_actionscheduler_actions GROUP BY status',
	'scheduler overdue' => "SELECT hook, COUNT(*) c FROM wp3d_actionscheduler_actions WHERE status IN ('pending','in-progress') AND scheduled_date_gmt < UTC_TIMESTAMP() GROUP BY hook ORDER BY c DESC LIMIT 12",
	'autoload' => "SELECT COUNT(*), ROUND(SUM(LENGTH(option_value))/1024) FROM wp3d_options WHERE autoload IN ('yes','on','auto','auto-on')",
	'biggest autoload KB' => "SELECT option_name, ROUND(LENGTH(option_value)/1024) k FROM wp3d_options WHERE autoload IN ('yes','on','auto','auto-on') ORDER BY k DESC LIMIT 12",
) as $n => $s ) { list( $o, $sec ) = $q( $s ); echo "$n ({$sec}s): ", implode( ' | ', array_map( function ( $r ) { return implode( ' ', $r ); }, $o ) ), "\n"; }
$me = $db->thread_id; $seen = array(); $st = array(); $n = 0; $end = microtime( true ) + 40;
while ( microtime( true ) < $end ) {
	$n++;
	foreach ( $q( 'SELECT ID, COMMAND, STATE, TIME, LEFT(INFO, 1500) FROM information_schema.PROCESSLIST' )[0] as $r ) {
		if ( ( $r[0] ?? 0 ) == $me || count( $r ) < 5 ) { continue; }
		$st[ $r[1] . ' / ' . $r[2] ] = ( $st[ $r[1] . ' / ' . $r[2] ] ?? 0 ) + 1;
		if ( $r[4] ) { $i = preg_replace( array( "/'(?:[^'\\\\]|\\\\.)*('|$)/s", '/\b\d+\b/', '/(N\s*,\s*)+N/', '/\s+/' ), array( 'S', 'N', 'N..', ' ' ), $r[4] ); $i = substr( $i, 0, 230 ); $seen[ $i ] = ( $seen[ $i ] ?? 0 ) + 1; }
	}
	usleep( 250000 );
}
arsort( $st ); arsort( $seen );
echo "samples $n; connections by state:\n"; foreach ( array_slice( $st, 0, 10 ) as $a => $x ) { echo "  $x  $a\n"; }
echo "queries seen most often:\n"; foreach ( array_slice( $seen, 0, 25 ) as $a => $x ) { echo "  $x  $a\n"; }
echo "DB DONE\n";
