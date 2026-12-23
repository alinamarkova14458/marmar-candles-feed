<?php
// Where does one page view spend CPU? Builds ONE page from the command line like a visitor's request and samples the
// PHP call stack. The page itself is discarded. No WP-Cron is started. Args: site root, path, report file.
error_reporting( 0 );
list( , $root, $path, $out ) = $argv;
$u = parse_url( $path );
parse_str( $u['query'] ?? '', $_GET ); $_REQUEST = $_GET;
$_SERVER = array_merge( $_SERVER, array( 'HTTP_HOST' => 'marmarcandles.com', 'SERVER_NAME' => 'marmarcandles.com', 'HTTPS' => 'on', 'SERVER_PORT' => '443', 'REQUEST_METHOD' => 'GET',
	'REQUEST_URI' => $path, 'QUERY_STRING' => $u['query'] ?? '', 'SCRIPT_NAME' => '/index.php', 'PHP_SELF' => '/index.php', 'SCRIPT_FILENAME' => $root . '/index.php', 'DOCUMENT_ROOT' => $root,
	'REMOTE_ADDR' => '127.0.0.1', 'HTTP_USER_AGENT' => 'Mozilla/5.0 MarMarProfiler', 'HTTP_ACCEPT' => 'text/html', 'SERVER_SOFTWARE' => 'LiteSpeed', 'SERVER_PROTOCOL' => 'HTTP/1.1' ) );
define( 'DISABLE_WP_CRON', true );
ignore_user_abort( true ); set_time_limit( 0 );
final class MMP {
	public static $t0, $last, $own = array(), $fn = array(), $stack = array(), $phase = array(), $n = 0, $hook = 'start', $out, $w = 0, $done = 'NOT FINISHED';
	static function cpu() { $r = getrusage(); return $r['ru_utime.tv_sec'] + $r['ru_stime.tv_sec'] + ( $r['ru_utime.tv_usec'] + $r['ru_stime.tv_usec'] ) / 1e6; }
	static function owner( $f ) { return preg_match( '#/wp-content/(plugins|themes|mu-plugins)/([^/]+)#', $f, $m ) ? $m[2] : ( strpos( $f, '/wp-includes/' ) || strpos( $f, '/wp-admin/' ) ? 'wp-core' : basename( $f ) ); }
	static function sample() {
		$c = self::cpu(); $d = $c - self::$last; if ( $d < 0.05 ) { return; } self::$last = $c; self::$n++;
		$fr = array(); $own = '';
		foreach ( debug_backtrace( DEBUG_BACKTRACE_IGNORE_ARGS, 60 ) as $b ) {
			if ( ( $b['class'] ?? '' ) === 'MMP' ) { if ( isset( $b['file'] ) && $b['file'] !== __FILE__ ) { $fr[] = self::owner( $b['file'] ) . ':' . basename( $b['file'] ) . ':' . $b['line']; } continue; }
			$o = isset( $b['file'] ) ? self::owner( $b['file'] ) : 'php'; if ( ! $own && 'wp-core' !== $o && 'php' !== $o ) { $own = $o; }
			$fr[] = $o . '>' . ( isset( $b['class'] ) ? $b['class'] . '::' : '' ) . $b['function'] . ':' . ( $b['line'] ?? '' );
		}
		$own = $own ?: 'wp-core'; self::$own[ $own ] = ( self::$own[ $own ] ?? 0 ) + $d;
		foreach ( array_unique( array_map( function ( $x ) { return preg_replace( '/:\d*$/', '', $x ); }, $fr ) ) as $x ) { self::$fn[ $x ] = ( self::$fn[ $x ] ?? 0 ) + $d; }
		$s = implode( ' < ', array_slice( $fr, 0, 9 ) ); self::$stack[ $s ] = ( self::$stack[ $s ] ?? 0 ) + $d;
		if ( $c - self::$w > 2 ) { self::$w = $c; self::report(); }
	}
	static function hook() {
		static $mark = array( 'muplugins_loaded', 'plugins_loaded', 'after_setup_theme', 'init', 'wp_loaded', 'wp', 'template_redirect', 'wp_head', 'woocommerce_before_shop_loop', 'woocommerce_after_shop_loop', 'wp_footer', 'shutdown' );
		$h = end( $GLOBALS['wp_current_filter'] ); if ( in_array( $h, $mark, true ) && ! isset( self::$phase[ $h ] ) ) { self::$phase[ $h ] = array( self::cpu(), microtime( true ) - self::$t0 ); }
		self::sample();
	}
	static function report() {
		$r = self::$done . sprintf( "; cpu %.1f s, wall %.0f s, samples %d, mem %d MB, sql %d, http %s\n", self::cpu(), microtime( true ) - self::$t0, self::$n, memory_get_peak_usage( true ) / 1048576, $GLOBALS['wpdb']->num_queries ?? 0, http_response_code() ?: '-' );
		$r .= "phase start: cpu / wall\n"; foreach ( self::$phase as $h => $v ) { $r .= sprintf( "  %6.1f / %5.0f  %s\n", $v[0], $v[1], $h ); }
		foreach ( array( 'cpu by nearest plugin' => array( self::$own, 25 ), 'cpu inside function (with callees)' => array( self::$fn, 60 ), 'hottest stacks' => array( self::$stack, 14 ) ) as $t => $a ) {
			arsort( $a[0] ); $r .= "== $t\n"; foreach ( array_slice( $a[0], 0, $a[1] ) as $k => $v ) { $r .= sprintf( "  %6.2f  %s\n", $v, substr( $k, 0, 520 ) ); } }
		file_put_contents( self::$out, $r );
	}
}
MMP::$out = $out; MMP::$t0 = microtime( true ); MMP::$last = MMP::cpu();
register_shutdown_function( function () { register_shutdown_function( function () { $e = error_get_last(); MMP::$done = 'FINISHED' . ( $e && in_array( $e['type'], array( 1, 4, 16, 64 ), true ) ? ' WITH FATAL ' . substr( str_replace( "\n", ' ', $e['message'] ), 0, 200 ) : '' ); MMP::report(); } ); } );
if ( function_exists( 'pcntl_alarm' ) ) { pcntl_async_signals( true ); pcntl_signal( SIGALRM, function () { MMP::sample(); pcntl_alarm( 1 ); } ); pcntl_alarm( 1 ); }
$wp_filter = array( 'all' => array( 0 => array( 'mmp' => array( 'function' => array( 'MMP', 'hook' ), 'accepted_args' => 0 ) ) ) );
ob_start( function () { return ''; }, 65536 );
chdir( $root );
define( 'WP_USE_THEMES', true );
require $root . '/wp-blog-header.php';
