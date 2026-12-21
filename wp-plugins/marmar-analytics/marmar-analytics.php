<?php
/**
 * Plugin Name:       MarMar Analytics
 * Description:       Дополняет GA4 (Site Kit) событиями воронки: view_item, add_to_cart со страницы товара, view_cart, begin_checkout. Покупки (purchase) отправляет с сервера после оплаты (Measurement Protocol), без тестовых заказов. Подключает Microsoft Clarity с учётом выбора в баннере cookies.
 * Version:           1.2.0
 * Author:            MarMar CANDLES
 * Requires PHP:      7.4
 * WC requires at least: 8.0
 */

defined( 'ABSPATH' ) || exit;

require_once __DIR__ . '/includes/class-purchase.php';

final class MarMar_Analytics {

	const VERSION = '1.2.0';
	const OPTION  = 'marmar_analytics_clarity_id';

	public static function init() {
		add_action( 'wp_enqueue_scripts', array( __CLASS__, 'enqueue' ), 20 );
		add_action( 'wp_head', array( __CLASS__, 'clarity' ), 5 );
		// Google Consent Mode v2 (14.11.2026, Alīnas lēmums: variants 1) — pirms Site Kit gtag.
		add_action( 'wp_head', array( __CLASS__, 'consent_mode' ), 1 );
		add_action( 'admin_menu', array( __CLASS__, 'menu' ) );
		add_action( 'admin_init', array( __CLASS__, 'register' ) );
		add_action( 'admin_post_marmar_analytics_check', array( __CLASS__, 'check' ) );
		MarMar_Analytics_Purchase::init();
	}

	/* ---------------- Данные для событий ---------------- */

	public static function item( WC_Product $p, $qty = 1, $price = null ) {
		$item = array(
			'item_id'   => (string) ( $p->get_parent_id() ? $p->get_parent_id() : $p->get_id() ),
			'item_name' => wp_strip_all_tags( $p->get_parent_id() ? wc_get_product( $p->get_parent_id() )->get_name() : $p->get_name() ),
			'price'     => round( (float) ( null !== $price ? $price : wc_get_price_to_display( $p ) ), 2 ),
			'quantity'  => (int) $qty,
		);
		if ( $p->is_type( 'variation' ) ) {
			$item['item_variant'] = wp_strip_all_tags( wc_get_formatted_variation( $p, true, false, false ) );
		}
		$cats = wp_get_post_terms( $p->get_parent_id() ? $p->get_parent_id() : $p->get_id(), 'product_cat', array( 'fields' => 'names' ) );
		$n    = 1;
		foreach ( is_array( $cats ) ? array_slice( $cats, 0, 5 ) : array() as $cat ) {
			$item[ 1 === $n ? 'item_category' : 'item_category' . $n ] = $cat;
			$n++;
		}
		return $item;
	}

	private static function cart_payload() {
		if ( ! WC()->cart || WC()->cart->is_empty() ) {
			return null;
		}
		$items = array();
		foreach ( WC()->cart->get_cart() as $line ) {
			if ( empty( $line['data'] ) ) {
				continue;
			}
			$qty     = max( 1, (int) $line['quantity'] );
			$items[] = self::item( $line['data'], $qty, ( (float) $line['line_total'] + (float) $line['line_tax'] ) / $qty );
		}
		return array(
			'currency' => get_woocommerce_currency(),
			'value'    => round( (float) WC()->cart->get_cart_contents_total() + (float) WC()->cart->get_cart_contents_tax(), 2 ),
			'items'    => $items,
		);
	}

	public static function enqueue() {
		if ( ! function_exists( 'is_product' ) ) {
			return;
		}
		$data = array( 'currency' => get_woocommerce_currency() );

		if ( is_product() ) {
			$p = wc_get_product( get_queried_object_id() );
			if ( $p ) {
				$item         = self::item( $p );
				$data['page'] = 'product';
				$data['view'] = array( 'currency' => $data['currency'], 'value' => $item['price'], 'items' => array( $item ) );
				$data['item'] = $item;
			}
		} elseif ( is_cart() ) {
			$data['page'] = 'cart';
			$data['view'] = self::cart_payload();
		} elseif ( is_checkout() && ! is_order_received_page() ) {
			$data['page'] = 'checkout';
			$data['view'] = self::cart_payload();
		} else {
			return;
		}
		if ( empty( $data['view'] ) ) {
			return;
		}
		wp_enqueue_script( 'marmar-analytics', plugin_dir_url( __FILE__ ) . 'assets/events.js', array(), self::VERSION, array( 'in_footer' => true, 'strategy' => 'defer' ) );
		wp_localize_script( 'marmar-analytics', 'MarMarGA', $data );
	}

	/* ---------------- Microsoft Clarity ---------------- */

	public static function clarity() {
		$id = preg_replace( '/[^a-z0-9]/i', '', (string) get_option( self::OPTION, '' ) );
		if ( '' === $id || is_admin() || current_user_can( 'manage_options' ) ) {
			return; // администраторов не записываем
		}
		?>
		<script id="marmar-clarity">
		(function (c, l, a, r, i, t, y) {
			c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
			t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
			y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
		})(window, document, 'clarity', 'script', <?php echo wp_json_encode( $id ); ?>);
		(function () {
			// Согласие из баннера Blocksy: без «Piekrītu» Clarity работает без cookies.
			function accepted() { return /(?:^|;\s*)blocksy_cookies_consent_accepted=true(?:;|$)/.test(document.cookie); }
			function signal(ok) { window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: ok ? 'granted' : 'denied' }); }
			signal(accepted());
			document.addEventListener('click', function (e) {
				if (e.target.closest && e.target.closest('.ct-cookies-accept-button')) { setTimeout(function () { signal(true); }, 50); }
				if (e.target.closest && e.target.closest('.ct-cookies-decline-button')) { setTimeout(function () { signal(false); }, 50); }
			}, true);
		})();
		</script>
		<?php
	}

	/* ---------------- Настройки ---------------- */

	/**
	 * Google Consent Mode v2.
	 * Reklāma (ad_storage, ad_user_data, ad_personalization) — tikai pēc «Piekrītu» Blocksy sīkdatņu joslā.
	 * Statistika (analytics_storage) — atļauta kā līdz šim (Alīnas izvēle, variants 1).
	 */
	public static function consent_mode() {
		?>
<script id="marmar-consent-mode">
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted', wait_for_update: 500 });
gtag('set', 'ads_data_redaction', true);
(function () {
	var ADS = { ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted' };
	var NO = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };
	if (/(?:^|;\s*)blocksy_cookies_consent_accepted=true(?:;|$)/.test(document.cookie)) gtag('consent', 'update', ADS);
	document.addEventListener('click', function (e) {
		if (!e.target.closest) return;
		if (e.target.closest('.ct-cookies-accept-button')) gtag('consent', 'update', ADS);
		if (e.target.closest('.ct-cookies-decline-button')) gtag('consent', 'update', NO);
	}, true);
})();
</script>
		<?php
	}

	public static function register() {
		register_setting( 'marmar_analytics', self::OPTION, array( 'type' => 'string', 'sanitize_callback' => function ( $v ) { return preg_replace( '/[^a-z0-9]/i', '', (string) $v ); } ) );
		register_setting( 'marmar_analytics', MarMar_Analytics_Purchase::OPTION, array( 'type' => 'array', 'sanitize_callback' => array( 'MarMar_Analytics_Purchase', 'sanitize' ) ) );
	}

	/** Кнопка «Pārbaudīt»: отладочная отправка в GA4 (данные не записываются). */
	public static function check() {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( 'Nav tiesību.' );
		}
		check_admin_referer( 'marmar_analytics_check' );
		set_transient( 'marmar_analytics_check_' . get_current_user_id(), MarMar_Analytics_Purchase::debug_check(), 300 );
		wp_safe_redirect( admin_url( 'options-general.php?page=marmar-analytics#mma-check' ) );
		exit;
	}

	public static function menu() {
		add_options_page( 'MarMar Analytics', 'MarMar Analytics', 'manage_options', 'marmar-analytics', array( __CLASS__, 'page' ) );
	}

	public static function page() {
		echo '<div class="wrap"><h1>MarMar Analytics</h1><form method="post" action="options.php">';
		settings_fields( 'marmar_analytics' );
		echo '<table class="form-table"><tr><th><label for="mma_clarity">Microsoft Clarity Project ID</label></th><td>';
		echo '<input id="mma_clarity" name="' . esc_attr( self::OPTION ) . '" value="' . esc_attr( get_option( self::OPTION, '' ) ) . '" class="regular-text" placeholder="например, abc12de3fg">';
		echo '<p class="description">clarity.microsoft.com → проект → Settings → Overview → Project ID. Пусто — Clarity выключен. Визиты администраторов не записываются.</p></td></tr></table>';
		$mp = MarMar_Analytics_Purchase::settings();
		$n  = esc_attr( MarMar_Analytics_Purchase::OPTION );
		echo '<h2>Покупки в GA4 с сервера</h2><table class="form-table">';
		echo '<tr><th>Включено</th><td><label><input type="checkbox" name="' . $n . '[enabled]" value="1"' . checked( $mp['enabled'], 1, false ) . '> Отправлять <code>purchase</code> с сервера после оплаты (статус «Apstrādē» / «Izpildīts»). Site Kit покупку из браузера тогда не отправляет.</label>';
		echo '<p class="description">Работает только для заказов, оформленных после включения. Отмена или возврат после отправки — событие <code>refund</code>. Результат — в заметках заказа.</p></td></tr>';
		echo '<tr><th><label for="mma_mid">Measurement ID</label></th><td><input id="mma_mid" name="' . $n . '[measurement_id]" value="' . esc_attr( $mp['measurement_id'] ) . '" class="regular-text" placeholder="G-XXXXXXX"></td></tr>';
		echo '<tr><th><label for="mma_sec">API secret</label></th><td><input id="mma_sec" type="password" autocomplete="off" name="' . $n . '[api_secret]" value="" class="regular-text" placeholder="' . ( '' !== $mp['api_secret'] ? 'saglabāts — atstājiet tukšu' : 'GA4 → Admin → Data streams → Measurement Protocol API secrets' ) . '"></td></tr>';
		echo '<tr><th><label for="mma_exc">Не считать заказы с e-mail</label></th><td><textarea id="mma_exc" name="' . $n . '[excluded]" rows="3" class="large-text">' . esc_textarea( $mp['excluded'] ) . '</textarea>';
		echo '<p class="description">По одному в строке. Всегда исключены: e-mail администратора и магазина, список «Никогда не писать» из MarMar Emails, заказы, созданные в админке, заказы администраторов и с именем «Test…».</p></td></tr></table>';
		submit_button( 'Сохранить' );
		echo '</form>';
		echo '<h2 id="mma-check">Проверка</h2><form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '">';
		wp_nonce_field( 'marmar_analytics_check' );
		echo '<input type="hidden" name="action" value="marmar_analytics_check"><p>Собирает событие по последнему оплаченному заказу и отправляет в отладочный адрес GA4: он только проверяет формат, в отчёты ничего не попадает.</p>';
		submit_button( 'Pārbaudīt', 'secondary', 'submit', false );
		echo '</form>';
		$res = get_transient( 'marmar_analytics_check_' . get_current_user_id() );
		if ( false !== $res ) {
			delete_transient( 'marmar_analytics_check_' . get_current_user_id() );
			echo '<pre id="mma-check-result" style="background:#fff;padding:12px;max-height:420px;overflow:auto">' . esc_html( is_wp_error( $res ) ? $res->get_error_message() : wp_json_encode( $res, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES ) ) . '</pre>';
		}
		echo '<h2>События GA4</h2><p>Через тег Site Kit: <code>view_item</code>, <code>add_to_cart</code> со страницы товара (кнопки каталога считает Site Kit), <code>view_cart</code>, <code>begin_checkout</code>. <code>purchase</code> — с сервера, если включено выше, иначе Site Kit.</p></div>';
	}
}

add_action( 'plugins_loaded', function () {
	if ( class_exists( 'WooCommerce' ) ) {
		MarMar_Analytics::init();
	}
} );

add_action( 'before_woocommerce_init', function () {
	if ( class_exists( \Automattic\WooCommerce\Utilities\FeaturesUtil::class ) ) {
		\Automattic\WooCommerce\Utilities\FeaturesUtil::declare_compatibility( 'custom_order_tables', __FILE__, true );
	}
} );
