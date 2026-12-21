<?php
/**
 * Покупки в GA4 с сервера (Measurement Protocol).
 *
 * Зачем: Site Kit отправляет `purchase` из браузера со страницы «спасибо». Событие
 * теряется, если покупатель не вернулся из интернет-банка или у него блокировщик,
 * и срабатывает на тестовых заказах. Здесь покупка уходит, когда заказ оплачен
 * (статус «Apstrādē» или «Izpildīts»), ровно один раз на заказ, без тестов.
 *
 * Дубли: при оформлении заказ получает метку Site Kit `_googlesitekit_ga_purchase_event_tracked`,
 * поэтому браузер покупку уже не отправляет. Заказы, оформленные до включения
 * (без метки `_mm_ga_capture`), сервер не трогает — их отправил Site Kit.
 */

defined( 'ABSPATH' ) || exit;

final class MarMar_Analytics_Purchase {

	const OPTION       = 'marmar_analytics_mp';
	const HOOK         = 'marmar_analytics_send_purchase';
	const HOOK_REFUND  = 'marmar_analytics_send_refund';
	const META_CAPTURE = '_mm_ga_capture';
	const META_CID     = '_mm_ga_cid';
	const META_SID     = '_mm_ga_sid';
	const META_SENT    = '_mm_ga_purchase_sent';
	const META_REFUND  = '_mm_ga_refund_sent';
	const META_TRIES   = '_mm_ga_tries';
	const SITEKIT_META = '_googlesitekit_ga_purchase_event_tracked';
	const ENDPOINT     = 'https://www.google-analytics.com/mp/collect';
	const DEBUG_URL    = 'https://www.google-analytics.com/debug/mp/collect';
	const MAX_BACKDATE = 255600; // 71 ч: GA4 принимает события не старше 72 ч.

	public static function init() {
		add_action( 'woocommerce_checkout_order_processed', array( __CLASS__, 'capture_classic' ), 10, 3 );
		add_action( 'woocommerce_store_api_checkout_order_processed', array( __CLASS__, 'capture' ), 10, 1 );
		add_action( 'woocommerce_order_status_processing', array( __CLASS__, 'queue' ), 20, 1 );
		add_action( 'woocommerce_order_status_completed', array( __CLASS__, 'queue' ), 20, 1 );
		add_action( 'woocommerce_order_status_cancelled', array( __CLASS__, 'queue_refund' ), 20, 1 );
		add_action( 'woocommerce_order_status_refunded', array( __CLASS__, 'queue_refund' ), 20, 1 );
		add_action( self::HOOK, array( __CLASS__, 'send_purchase' ), 10, 1 );
		add_action( self::HOOK_REFUND, array( __CLASS__, 'send_refund' ), 10, 1 );
	}

	/* ---------------- Настройки ---------------- */

	public static function settings() {
		$s = get_option( self::OPTION, array() );
		return wp_parse_args(
			is_array( $s ) ? $s : array(),
			array( 'enabled' => 0, 'measurement_id' => '', 'api_secret' => '', 'excluded' => '' )
		);
	}

	public static function sanitize( $in ) {
		$old = self::settings();
		$in  = is_array( $in ) ? $in : array();
		$secret = isset( $in['api_secret'] ) ? preg_replace( '/[^A-Za-z0-9_\-]/', '', (string) $in['api_secret'] ) : '';
		return array(
			'enabled'        => empty( $in['enabled'] ) ? 0 : 1,
			'measurement_id' => strtoupper( preg_replace( '/[^A-Za-z0-9\-]/', '', (string) ( $in['measurement_id'] ?? '' ) ) ),
			'api_secret'     => '' === $secret ? $old['api_secret'] : $secret, // пустое поле не стирает ключ
			'excluded'       => sanitize_textarea_field( (string) ( $in['excluded'] ?? '' ) ),
		);
	}

	public static function enabled() {
		$s = self::settings();
		return $s['enabled'] && preg_match( '/^G-[A-Z0-9]+$/', $s['measurement_id'] ) && '' !== $s['api_secret'];
	}

	/* ---------------- Оформление: запоминаем посетителя GA ---------------- */

	public static function capture_classic( $order_id, $posted = null, $order = null ) {
		self::capture( $order instanceof WC_Order ? $order : wc_get_order( $order_id ) );
	}

	public static function capture( $order ) {
		if ( ! $order instanceof WC_Order || ! self::enabled() ) {
			return;
		}
		list( $cid, $sid ) = self::read_cookies( self::settings()['measurement_id'] );
		$order->update_meta_data( self::META_CAPTURE, '1' );
		if ( $cid ) {
			$order->update_meta_data( self::META_CID, $cid );
		}
		if ( $sid ) {
			$order->update_meta_data( self::META_SID, $sid );
		}
		// Браузер (Site Kit) покупку не отправляет — её отправит сервер после оплаты.
		$order->update_meta_data( self::SITEKIT_META, 1 );
		$order->save();
	}

	/** @return array{0:string,1:string} client_id и session_id из cookie GA4 (или пустые строки). */
	public static function read_cookies( $measurement_id ) {
		$ga  = isset( $_COOKIE['_ga'] ) ? sanitize_text_field( wp_unslash( $_COOKIE['_ga'] ) ) : '';
		$key = '_ga_' . preg_replace( '/^G-/', '', $measurement_id );
		$gs  = isset( $_COOKIE[ $key ] ) ? sanitize_text_field( wp_unslash( $_COOKIE[ $key ] ) ) : '';
		return array( self::parse_client_id( $ga ), self::parse_session_id( $gs ) );
	}

	public static function parse_client_id( $ga ) {
		return preg_match( '/\A(?:GA1\.\d+\.)?(\d+\.\d+)\z/', (string) $ga, $m ) ? $m[1] : '';
	}

	public static function parse_session_id( $gs ) {
		$parts = array_pad( explode( '.', (string) $gs, 3 ), 3, '' );
		$sid   = '';
		if ( 'GS1' === $parts[0] ) {
			$sid = explode( '.', $parts[2] )[0];
		} elseif ( 'GS2' === $parts[0] ) {
			foreach ( explode( '$', $parts[2] ) as $entry ) {
				if ( 's' === substr( $entry, 0, 1 ) ) {
					$sid = substr( $entry, 1 );
				}
			}
		}
		return preg_match( '/\A\d+\z/', $sid ) ? $sid : '';
	}

	/* ---------------- Оплата: ставим отправку в очередь ---------------- */

	public static function queue( $order_id ) {
		$order = wc_get_order( $order_id );
		if ( ! $order || '1' !== (string) $order->get_meta( self::META_CAPTURE ) || $order->get_meta( self::META_SENT ) ) {
			return;
		}
		self::schedule( self::HOOK, $order->get_id(), 0 );
	}

	public static function queue_refund( $order_id ) {
		$order = wc_get_order( $order_id );
		if ( ! $order || ! is_numeric( $order->get_meta( self::META_SENT ) ) || $order->get_meta( self::META_REFUND ) ) {
			return;
		}
		self::schedule( self::HOOK_REFUND, $order->get_id(), 0 );
	}

	private static function schedule( $hook, $order_id, $delay ) {
		$args = array( (int) $order_id );
		if ( function_exists( 'as_schedule_single_action' ) ) {
			if ( ! as_has_scheduled_action( $hook, $args, 'marmar-analytics' ) ) {
				as_schedule_single_action( time() + $delay, $hook, $args, 'marmar-analytics' );
			}
			return;
		}
		do_action( $hook, (int) $order_id ); // запасной путь без Action Scheduler
	}

	/* ---------------- Тестовые заказы ---------------- */

	public static function excluded_emails() {
		$list = preg_split( '/[\s,;]+/', strtolower( self::settings()['excluded'] ) );
		$list[] = strtolower( (string) get_option( 'admin_email' ) );
		$list[] = strtolower( (string) get_option( 'woocommerce_email_from_address' ) );
		if ( class_exists( 'MarMar_Emails_Settings' ) && method_exists( 'MarMar_Emails_Settings', 'excluded_emails' ) ) {
			$list = array_merge( $list, (array) MarMar_Emails_Settings::excluded_emails() );
		}
		return array_values( array_unique( array_filter( array_map( 'trim', $list ) ) ) );
	}

	/** Причина, почему заказ не считается покупкой, или пустая строка. */
	public static function skip_reason( WC_Order $order ) {
		if ( 'admin' === $order->get_created_via() ) {
			return 'izveidots administrācijā';
		}
		$user = $order->get_customer_id() ? get_userdata( $order->get_customer_id() ) : false;
		if ( $user && ( user_can( $user, 'manage_options' ) || user_can( $user, 'manage_woocommerce' ) ) ) {
			return 'veikala administrators';
		}
		if ( in_array( strtolower( trim( $order->get_billing_email() ) ), self::excluded_emails(), true ) ) {
			return 'izslēgts e-pasts';
		}
		if ( preg_match( '/\b(test|tests|testa|testi|testam)\b/iu', $order->get_billing_first_name() . ' ' . $order->get_billing_last_name() ) ) {
			return 'testa vārds';
		}
		return '';
	}

	/* ---------------- Данные события ---------------- */

	public static function items( WC_Order $order ) {
		$items = array();
		$incl  = $order->get_prices_include_tax();
		foreach ( $order->get_items() as $line ) {
			if ( ! $line instanceof WC_Order_Item_Product ) {
				continue;
			}
			$qty   = max( 1, (int) $line->get_quantity() );
			$price = (float) $order->get_item_total( $line, $incl, false );
			$p     = $line->get_product();
			if ( $p instanceof WC_Product ) {
				$items[] = MarMar_Analytics::item( $p, $qty, $price );
			} else {
				$items[] = array(
					'item_id'   => (string) $line->get_product_id(),
					'item_name' => wp_strip_all_tags( $line->get_name() ),
					'price'     => round( $price, 2 ),
					'quantity'  => $qty,
				);
			}
		}
		return $items;
	}

	public static function client_id( WC_Order $order, $persist = true ) {
		$cid = (string) $order->get_meta( self::META_CID );
		if ( '' === $cid ) {
			// Нет cookie (блокировщик): свой стабильный id для заказа, выручка всё равно учтётся.
			$created = $order->get_date_created();
			$cid     = wp_rand( 100000000, 2147483647 ) . '.' . ( $created ? $created->getTimestamp() : time() );
			if ( $persist ) {
				$order->update_meta_data( self::META_CID, $cid );
				$order->save_meta_data();
			}
		}
		return $cid;
	}

	public static function purchase_payload( WC_Order $order, $now = null, $persist = true ) {
		$now    = $now ?? time();
		$params = array(
			'transaction_id'       => (string) $order->get_id(),
			'affiliation'          => wp_specialchars_decode( get_bloginfo( 'name' ), ENT_QUOTES ),
			'currency'             => $order->get_currency(),
			'value'                => round( (float) $order->get_total(), 2 ),
			'tax'                  => round( (float) $order->get_total_tax(), 2 ),
			'shipping'             => round( (float) $order->get_shipping_total() + (float) $order->get_shipping_tax(), 2 ),
			'payment_type'         => wp_strip_all_tags( (string) $order->get_payment_method_title() ),
			'items'                => self::items( $order ),
			'engagement_time_msec' => 1,
		);
		$sid = (string) $order->get_meta( self::META_SID );
		if ( '' !== $sid ) {
			$params['session_id'] = $sid;
		}
		$event   = array( 'name' => 'purchase', 'params' => $params );
		$created = $order->get_date_created();
		// Оплата в течение 71 ч — событие датируется временем заказа (та же сессия, тот же источник).
		if ( $created && $now - $created->getTimestamp() < self::MAX_BACKDATE && $now >= $created->getTimestamp() ) {
			$event['timestamp_micros'] = $created->getTimestamp() * 1000000;
		}
		return array( 'client_id' => self::client_id( $order, $persist ), 'events' => array( $event ) );
	}

	/* ---------------- Отправка ---------------- */

	private static function post( array $payload, $debug = false ) {
		$s   = self::settings();
		$url = add_query_arg(
			array( 'measurement_id' => rawurlencode( $s['measurement_id'] ), 'api_secret' => rawurlencode( $s['api_secret'] ) ),
			$debug ? self::DEBUG_URL : self::ENDPOINT
		);
		return wp_remote_post(
			$url,
			array(
				'timeout' => 10,
				'headers' => array( 'Content-Type' => 'application/json' ),
				'body'    => wp_json_encode( $payload ),
			)
		);
	}

	private static function ok( $res ) {
		$code = is_wp_error( $res ) ? 0 : (int) wp_remote_retrieve_response_code( $res );
		return $code >= 200 && $code < 300;
	}

	private static function retry( WC_Order $order, $hook, $res ) {
		$tries = (int) $order->get_meta( self::META_TRIES ) + 1;
		$order->update_meta_data( self::META_TRIES, $tries );
		$order->save_meta_data();
		$why = is_wp_error( $res ) ? $res->get_error_message() : 'HTTP ' . wp_remote_retrieve_response_code( $res );
		if ( $tries < 4 ) {
			self::schedule( $hook, $order->get_id(), 600 * $tries );
			$order->add_order_note( 'GA4: neizdevās nosūtīt (' . $why . '), mēģināsim vēlreiz.' );
		} else {
			$order->add_order_note( 'GA4: neizdevās nosūtīt pēc 4 mēģinājumiem (' . $why . ').' );
		}
	}

	public static function send_purchase( $order_id ) {
		$order = wc_get_order( $order_id );
		if ( ! $order || ! self::enabled() || '1' !== (string) $order->get_meta( self::META_CAPTURE ) || $order->get_meta( self::META_SENT ) ) {
			return;
		}
		if ( ! $order->has_status( array( 'processing', 'completed' ) ) ) {
			return;
		}
		$reason = self::skip_reason( $order );
		if ( '' !== $reason ) {
			$order->update_meta_data( self::META_SENT, 'skipped' );
			$order->save_meta_data();
			$order->add_order_note( 'GA4: pirkums netiek skaitīts (' . $reason . ').' );
			return;
		}
		$res = self::post( self::purchase_payload( $order ) );
		if ( ! self::ok( $res ) ) {
			self::retry( $order, self::HOOK, $res );
			return;
		}
		$order->update_meta_data( self::META_SENT, (string) time() );
		$order->save_meta_data();
		$order->add_order_note( sprintf( 'GA4: pirkums nosūtīts no servera (%s %s).', wc_format_decimal( $order->get_total(), 2 ), $order->get_currency() ) );
	}

	public static function send_refund( $order_id ) {
		$order = wc_get_order( $order_id );
		if ( ! $order || ! self::enabled() || ! is_numeric( $order->get_meta( self::META_SENT ) ) || $order->get_meta( self::META_REFUND ) ) {
			return;
		}
		$payload = array(
			'client_id' => self::client_id( $order ),
			'events'    => array(
				array(
					'name'   => 'refund',
					'params' => array(
						'transaction_id'       => (string) $order->get_id(),
						'currency'             => $order->get_currency(),
						'value'                => round( (float) $order->get_total(), 2 ),
						'engagement_time_msec' => 1,
					),
				),
			),
		);
		$res = self::post( $payload );
		if ( ! self::ok( $res ) ) {
			self::retry( $order, self::HOOK_REFUND, $res );
			return;
		}
		$order->update_meta_data( self::META_REFUND, (string) time() );
		$order->save_meta_data();
		$order->add_order_note( 'GA4: pirkums atcelts (refund) GA4.' );
	}

	/**
	 * Проверка без записи данных: собирает событие по последнему оплаченному заказу
	 * и отправляет в отладочный адрес GA4, который только проверяет формат.
	 *
	 * @return array{order:int,payload:array,response:string}|WP_Error
	 */
	public static function debug_check() {
		$s = self::settings();
		if ( ! preg_match( '/^G-[A-Z0-9]+$/', $s['measurement_id'] ) || '' === $s['api_secret'] ) {
			return new WP_Error( 'mm_ga', 'Nav Measurement ID vai API secret.' );
		}
		$orders = wc_get_orders( array( 'status' => array( 'processing', 'completed' ), 'limit' => 1, 'orderby' => 'date', 'order' => 'DESC' ) );
		if ( empty( $orders ) ) {
			return new WP_Error( 'mm_ga', 'Nav apmaksātu pasūtījumu.' );
		}
		$order   = $orders[0];
		$payload = self::purchase_payload( $order, null, false ); // ничего не сохраняет в заказ
		$res = self::post( $payload, true );
		return array(
			'order'    => $order->get_id(),
			'payload'  => $payload,
			'response' => is_wp_error( $res ) ? $res->get_error_message() : (string) wp_remote_retrieve_body( $res ),
		);
	}
}
