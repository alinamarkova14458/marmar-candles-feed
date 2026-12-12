<?php
/**
 * Plugin Name: MarMar Kartiņa
 * Description: Ziemassvētku svecēm — iespēja pievienot ar roku rakstītu kartiņu ar pircēja tekstu (+1 € par pozīciju). Teksts redzams grozā, pasūtījumā un e-pastos.
 * Version: 1.0.1
 * Author: MarMar Candles
 */

defined( 'ABSPATH' ) || exit;

class MarMar_Kartina {
	const CAT   = 'ziemassvetku-sveces';
	const PRICE = 1.0;
	const MAX   = 200;

	public static function init() {
		add_action( 'woocommerce_before_add_to_cart_button', array( __CLASS__, 'field' ), 25 );
		add_filter( 'woocommerce_add_to_cart_validation', array( __CLASS__, 'validate' ), 10, 2 );
		add_filter( 'woocommerce_add_cart_item_data', array( __CLASS__, 'add_data' ), 10, 2 );
		add_filter( 'woocommerce_get_item_data', array( __CLASS__, 'show_in_cart' ), 10, 2 );
		add_action( 'woocommerce_cart_calculate_fees', array( __CLASS__, 'fee' ), 15 );
		add_action( 'woocommerce_checkout_create_order_line_item', array( __CLASS__, 'to_order' ), 10, 3 );
	}

	/** Vai prece ir Ziemassvētku kategorijā (arī apakškategorijās). */
	private static function eligible( $product_id ) {
		$product_id = (int) $product_id;
		$parent     = wp_get_post_parent_id( $product_id );
		if ( $parent && 'product_variation' === get_post_type( $product_id ) ) {
			$product_id = $parent;
		}
		$term = get_term_by( 'slug', self::CAT, 'product_cat' );
		if ( ! $term ) {
			return false;
		}
		$ids = array_merge( array( (int) $term->term_id ), array_map( 'intval', (array) get_term_children( $term->term_id, 'product_cat' ) ) );
		return has_term( $ids, 'product_cat', $product_id );
	}

	public static function field() {
		global $product;
		if ( ! $product instanceof WC_Product || ! self::eligible( $product->get_id() ) ) {
			return;
		}
		echo '<div class="mmk">';
		echo '<label class="mmd-fast mmk-l"><input type="checkbox" name="marmar_kartina" value="1"><span><strong>💌 Kartiņa ar jūsu tekstu +1 €</strong><small>Uzrakstīsim ar roku jūsu vārdā un pieliksim dāvanai.</small></span></label>';
		echo '<div class="mmk-t" hidden><textarea name="marmar_kartina_teksts" maxlength="' . (int) self::MAX . '" rows="3" placeholder="Piemēram: Priecīgus Ziemassvētkus! Ar mīlestību, Anna"></textarea><small>Līdz ' . (int) self::MAX . ' zīmēm.</small></div>';
		echo '</div>';
		echo '<style>.mmk{width:100%}.mmk-t{margin:-6px 0 14px}.mmk-t textarea{width:100%;border-radius:12px;padding:10px 12px;font-size:15px;border:1.5px solid #e6d9d4;min-height:76px}.mmk-t small{display:block;color:#8a7a7a;font-size:12px;margin-top:4px}</style>';
		echo '<script>document.addEventListener("change",function(e){if(e.target&&e.target.name==="marmar_kartina"){var t=e.target.closest(".mmk").querySelector(".mmk-t");t.hidden=!e.target.checked;if(e.target.checked)t.querySelector("textarea").focus();}});</script>';
	}

	private static function posted() {
		// phpcs:disable WordPress.Security.NonceVerification
		if ( empty( $_REQUEST['marmar_kartina'] ) ) {
			return null;
		}
		$t = isset( $_REQUEST['marmar_kartina_teksts'] ) ? sanitize_textarea_field( wp_unslash( $_REQUEST['marmar_kartina_teksts'] ) ) : '';
		// phpcs:enable
		return mb_substr( trim( $t ), 0, self::MAX );
	}

	public static function validate( $ok, $product_id ) {
		$t = self::posted();
		if ( null !== $t && '' === $t && self::eligible( $product_id ) ) {
			wc_add_notice( 'Lūdzu, ierakstiet kartiņas tekstu vai noņemiet atzīmi “Kartiņa ar jūsu tekstu”.', 'error' );
			return false;
		}
		return $ok;
	}

	public static function add_data( $data, $product_id ) {
		$t = self::posted();
		if ( $t && self::eligible( $product_id ) ) {
			$data['marmar_kartina'] = $t;
		}
		return $data;
	}

	public static function show_in_cart( $item_data, $cart_item ) {
		if ( ! empty( $cart_item['marmar_kartina'] ) ) {
			$item_data[] = array( 'key' => 'Kartiņa (+1 €)', 'value' => esc_html( $cart_item['marmar_kartina'] ) );
		}
		return $item_data;
	}

	public static function fee( $cart ) {
		if ( is_admin() && ! defined( 'DOING_AJAX' ) ) {
			return;
		}
		$n = 0;
		foreach ( $cart->get_cart() as $item ) {
			if ( ! empty( $item['marmar_kartina'] ) ) {
				$n++;
			}
		}
		if ( $n ) {
			$cart->add_fee( $n > 1 ? 'Kartiņa ar jūsu tekstu × ' . $n : 'Kartiņa ar jūsu tekstu', self::PRICE * $n, false );
		}
	}

	public static function to_order( $item, $key, $values ) {
		if ( ! empty( $values['marmar_kartina'] ) ) {
			$item->add_meta_data( 'Kartiņa', $values['marmar_kartina'], true );
		}
	}
}
add_action( 'plugins_loaded', array( 'MarMar_Kartina', 'init' ) );
