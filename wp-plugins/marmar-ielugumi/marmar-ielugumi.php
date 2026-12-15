<?php
/**
 * Plugin Name:       MarMar Ielūgumi
 * Description:       Bezmaksas ielūgumu konstruktors uz dzimšanas dienu: šorkods [marmar_ielugumi]. Viss notiek pārlūkā (SVG → PNG 1080×1350), serveris netiek noslogots. GA4 notikums invitation_download. Avots: products/ielugumi/ (build_plugin.py).
 * Version:           1.0.2
 * Author:            MarMar Candles
 * Requires PHP:      7.4
 */
defined( 'ABSPATH' ) || exit;

final class MarMar_Ielugumi {
	const VERSION = '1.0.2';

	public static function init() {
		add_shortcode( 'marmar_ielugumi', array( __CLASS__, 'shortcode' ) );
		add_action( 'wp_enqueue_scripts', array( __CLASS__, 'early_css' ) );
	}

	/** CSS galvenē, ja lapā ir šorkods (bez «lēcieniem» ielādējot). */
	public static function early_css() {
		$post = is_singular() ? get_post() : null;
		if ( $post && has_shortcode( $post->post_content, 'marmar_ielugumi' ) ) {
			wp_enqueue_style( 'marmar-ielugumi', plugin_dir_url( __FILE__ ) . 'assets/ielugumi.css', array(), self::VERSION );
		}
	}

	public static function shortcode() {
		$dir = plugin_dir_path( __FILE__ ) . 'assets/';
		$url = plugin_dir_url( __FILE__ ) . 'assets/';
		wp_enqueue_style( 'marmar-ielugumi', $url . 'ielugumi.css', array(), self::VERSION );
		wp_enqueue_script( 'marmar-ielugumi', $url . 'ielugumi.js', array(), self::VERSION, true );
		wp_add_inline_script( 'marmar-ielugumi', 'window.MMI=' . wp_json_encode( array( 'fonts' => plugins_url( 'marmar-design/assets/fonts/' ) ) ) . ';', 'before' );
		$html = (string) file_get_contents( $dir . 'markup.html' ); // phpcs:ignore WordPress.WP.AlternativeFunctions
		return $html;
	}
}
MarMar_Ielugumi::init();
