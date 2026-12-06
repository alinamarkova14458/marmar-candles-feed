<?php
/**
 * Plugin Name:       MarMar Jaunumi
 * Description:       Pierakstīšanās MarMar Candles jaunumiem: forma virs kājenes, paldies lapā un šorkods [marmar_jaunumi]; abonenti WooCommerce → Jaunumi (CSV eksports MailerLite); atrakstīšanās saite e-pastā. GDPR: piekrišanas atzīme, laiks, avots.
 * Version:           1.0.0
 * Author:            MarMar Candles
 * Requires PHP:      7.4
 */
defined( 'ABSPATH' ) || exit;

final class MarMar_Jaunumi {
	const VERSION = '1.0.0';
	const TABLE   = 'marmar_jaunumi';

	public static function init() {
		add_action( 'plugins_loaded', array( __CLASS__, 'maybe_install' ) );
		add_shortcode( 'marmar_jaunumi', array( __CLASS__, 'form' ) );
		add_action( 'blocksy:footer:before', array( __CLASS__, 'footer' ), 20 );
		add_action( 'woocommerce_thankyou', array( __CLASS__, 'thankyou' ), 40 );
		add_action( 'rest_api_init', array( __CLASS__, 'rest' ) );
		add_action( 'template_redirect', array( __CLASS__, 'unsubscribe' ), 1 );
		add_action( 'admin_menu', array( __CLASS__, 'menu' ), 60 );
		add_action( 'admin_post_marmar_jaunumi_csv', array( __CLASS__, 'csv' ) );
	}

	private static function table() {
		global $wpdb;
		return $wpdb->prefix . self::TABLE;
	}

	public static function maybe_install() {
		if ( get_option( 'marmar_jaunumi_db' ) === self::VERSION ) {
			return;
		}
		global $wpdb;
		require_once ABSPATH . 'wp-admin/includes/upgrade.php';
		$c = $wpdb->get_charset_collate();
		dbDelta( 'CREATE TABLE ' . self::table() . " (
			id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
			email varchar(190) NOT NULL,
			status varchar(20) NOT NULL DEFAULT 'active',
			source varchar(40) NOT NULL DEFAULT '',
			consent_text varchar(255) NOT NULL DEFAULT '',
			created datetime NOT NULL,
			unsubscribed datetime NULL,
			ip varchar(64) NOT NULL DEFAULT '',
			token varchar(40) NOT NULL DEFAULT '',
			PRIMARY KEY  (id),
			UNIQUE KEY email (email)
		) $c;" );
		update_option( 'marmar_jaunumi_db', self::VERSION, false );
	}

	const CONSENT = 'Piekrītu saņemt MarMar Candles jaunumus e-pastā. Atrakstīties var jebkurā brīdī.';

	/** Forma. $source — kur forma parādīta (kājene, paldies, šorkods). */
	public static function form( $atts = array() ) {
		$a      = shortcode_atts( array( 'source' => 'shortcode' ), (array) $atts );
		$id     = 'mmj' . wp_rand( 1000, 9999 );
		$policy = esc_url( home_url( '/lv/privatuma-politika/' ) );
		$h  = '<div class="mmj" id="' . $id . '"><div class="mmj-txt"><span class="mmj-ic" aria-hidden="true">✉</span>';
		$h .= '<p class="mmj-h">Jaunumi no darbnīcas</p>';
		$h .= '<p class="mmj-p">Jaunas sveces, sezonas kolekcijas un idejas svētkiem — ne biežāk kā reizi mēnesī. Bez surogātpasta.</p></div>';
		$h .= '<form class="mmj-f" method="post" action="' . esc_url( rest_url( 'marmar/v1/jaunumi' ) ) . '" novalidate>';
		$h .= '<div class="mmj-row"><label class="mmj-sr" for="' . $id . '-e">E-pasts</label><input id="' . $id . '-e" type="email" name="email" required autocomplete="email" placeholder="jūsu@e-pasts.lv">';
		$h .= '<button type="submit">Pierakstīties</button></div>';
		$h .= '<label class="mmj-c"><input type="checkbox" name="consent" value="1" required> <span>' . esc_html( self::CONSENT ) . ' <a href="' . $policy . '" target="_blank" rel="noopener">Privātuma politika</a></span></label>';
		$h .= '<input type="text" name="website" value="" tabindex="-1" autocomplete="off" class="mmj-hp" aria-hidden="true">';
		$h .= '<input type="hidden" name="source" value="' . esc_attr( $a['source'] ) . '"><input type="hidden" name="t" value="' . time() . '">';
		$h .= '<p class="mmj-msg" role="status" aria-live="polite"></p></form></div>';
		static $assets = false;
		if ( ! $assets ) {
			$assets = true;
			$h .= '<style>.mmj{display:flex;gap:24px;align-items:center;max-width:980px;margin:24px auto 40px;padding:22px;border-radius:20px;background:#fff;border:1px solid #EADCD6;box-sizing:border-box}.mmj-txt{flex:1 1 42%}.mmj-ic{color:#B9605F;font-size:24px}.mmj-h{font-family:Marcellus,serif;text-transform:uppercase;letter-spacing:.06em;font-size:20px;color:#735360;margin:4px 0 6px}.mmj-p{font-size:15px;color:#504E4A;margin:0}.mmj-f{flex:1 1 58%;margin:0}.mmj-row{display:flex;gap:8px}.mmj-row input[type=email]{flex:1;min-width:0;padding:12px 16px;border:1px solid #D9C7C0;border-radius:999px;font-size:16px;background:#FAF3F0}.mmj-row button{padding:12px 22px;border:0;border-radius:999px;background:#B9605F;color:#fff;font-weight:600;cursor:pointer;white-space:nowrap}.mmj-row button:disabled{opacity:.6}.mmj-c{display:flex;gap:8px;align-items:flex-start;margin-top:10px;font-size:13px;color:#6b6460;line-height:1.4;cursor:pointer}.mmj-c input{margin-top:3px;flex:none;width:18px;height:18px;accent-color:#B9605F}.mmj-c a{color:#735360}.mmj-hp{position:absolute!important;left:-9999px!important;width:1px;height:1px;opacity:0}.mmj-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}.mmj-msg{margin:8px 0 0;font-size:14px;font-weight:600;color:#4E7A5A;min-height:1px}.mmj-msg.err{color:#B9605F}.mmj.done .mmj-row,.mmj.done .mmj-c{display:none}@media(max-width:689px){.mmj{flex-direction:column;align-items:stretch;gap:12px;margin:16px 0 28px;padding:18px}.mmj-row{flex-direction:column}.mmj-row button{width:100%}}</style>';
			$h .= "<script>document.addEventListener('submit',function(e){var f=e.target;if(!f.classList||!f.classList.contains('mmj-f'))return;e.preventDefault();var m=f.querySelector('.mmj-msg'),b=f.querySelector('button'),em=f.querySelector('[name=email]'),c=f.querySelector('[name=consent]');m.classList.remove('err');if(!/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(em.value.trim())){m.textContent='Lūdzu, ierakstiet pareizu e-pasta adresi.';m.classList.add('err');em.focus();return}if(!c.checked){m.textContent='Lūdzu, atzīmējiet piekrišanu.';m.classList.add('err');return}b.disabled=true;m.textContent='Sūtām…';fetch(f.action,{method:'POST',body:new FormData(f),credentials:'same-origin'}).then(function(r){return r.json()}).then(function(j){m.textContent=j.message||'Paldies!';if(j.ok){f.closest('.mmj').classList.add('done')}else{m.classList.add('err');b.disabled=false}}).catch(function(){m.textContent='Neizdevās nosūtīt. Lūdzu, mēģiniet vēlreiz.';m.classList.add('err');b.disabled=false})});</script>";
		}
		return $h;
	}

	public static function footer() {
		if ( function_exists( 'is_cart' ) && ( is_cart() || is_checkout() || is_account_page() ) ) {
			return;
		}
		echo '<div style="padding:0 16px">' . self::form( array( 'source' => 'kajene' ) ) . '</div>'; // phpcs:ignore WordPress.Security.EscapeOutput
	}

	public static function thankyou() {
		echo self::form( array( 'source' => 'paldies' ) ); // phpcs:ignore WordPress.Security.EscapeOutput
	}

	public static function rest() {
		register_rest_route( 'marmar/v1', '/jaunumi', array(
			'methods'             => 'POST',
			'permission_callback' => '__return_true',
			'callback'            => array( __CLASS__, 'subscribe' ),
		) );
	}

	public static function subscribe( WP_REST_Request $r ) {
		$email = sanitize_email( (string) $r->get_param( 'email' ) );
		$ip    = isset( $_SERVER['REMOTE_ADDR'] ) ? sanitize_text_field( wp_unslash( $_SERVER['REMOTE_ADDR'] ) ) : '';
		// Roboti: slēptais lauks aizpildīts vai forma iesniegta ātrāk par 2 s.
		if ( '' !== (string) $r->get_param( 'website' ) || ( time() - (int) $r->get_param( 't' ) ) < 2 ) {
			return array( 'ok' => true, 'message' => 'Paldies! 🤍' );
		}
		$rl = 'mmj_rl_' . md5( $ip );
		if ( (int) get_transient( $rl ) >= 5 ) {
			return array( 'ok' => false, 'message' => 'Pārāk daudz mēģinājumu. Lūdzu, mēģiniet vēlāk.' );
		}
		set_transient( $rl, (int) get_transient( $rl ) + 1, HOUR_IN_SECONDS );
		if ( ! is_email( $email ) ) {
			return array( 'ok' => false, 'message' => 'Lūdzu, ierakstiet pareizu e-pasta adresi.' );
		}
		if ( '1' !== (string) $r->get_param( 'consent' ) ) {
			return array( 'ok' => false, 'message' => 'Lūdzu, atzīmējiet piekrišanu.' );
		}
		global $wpdb;
		$t   = self::table();
		$row = $wpdb->get_row( $wpdb->prepare( "SELECT * FROM $t WHERE email = %s", strtolower( $email ) ) ); // phpcs:ignore
		if ( $row && 'active' === $row->status ) {
			return array( 'ok' => true, 'message' => 'Jūs jau esat pierakstījušies — paldies! 🤍' );
		}
		$token  = wp_generate_password( 32, false );
		$source = sanitize_key( (string) $r->get_param( 'source' ) );
		$data   = array( 'email' => strtolower( $email ), 'status' => 'active', 'source' => $source, 'consent_text' => self::CONSENT, 'created' => current_time( 'mysql' ), 'unsubscribed' => null, 'ip' => $ip, 'token' => $token );
		if ( $row ) {
			$wpdb->update( $t, $data, array( 'id' => $row->id ) );
		} else {
			$wpdb->insert( $t, $data );
		}
		self::welcome( strtolower( $email ), $token );
		return array( 'ok' => true, 'message' => 'Paldies! Esat pierakstījušies jaunumiem 🤍' );
	}

	private static function unsub_url( $token ) {
		return add_query_arg( 'mmj_unsub', rawurlencode( $token ), home_url( '/lv/' ) );
	}

	private static function welcome( $email, $token ) {
		$subj = 'Paldies, ka pierakstījāties MarMar Candles jaunumiem';
		$body = '<p>Sveiki!</p><p>Paldies, ka pierakstījāties mūsu jaunumiem. Ne biežāk kā reizi mēnesī atsūtīsim ziņas par jaunām svecēm, sezonas kolekcijām un idejām svētkiem.</p>'
			. '<p>Līdz tam — ielūkojieties mūsu veikalā: <a href="' . esc_url( home_url( '/lv/' ) ) . '">marmarcandles.com</a></p>'
			. '<p>Ar siltiem sveicieniem,<br>MarMar Candles</p>'
			. '<p style="font-size:12px;color:#8C807C">Ja vairs nevēlaties saņemt jaunumus, <a href="' . esc_url( self::unsub_url( $token ) ) . '">atrakstieties šeit</a>.</p>';
		if ( function_exists( 'WC' ) && WC()->mailer() ) {
			$m    = WC()->mailer();
			$html = $m->wrap_message( 'Paldies, ka esat ar mums!', $body );
			$m->send( $email, $subj, $html );
		} else {
			wp_mail( $email, $subj, $body, array( 'Content-Type: text/html; charset=UTF-8' ) );
		}
	}

	public static function unsubscribe() {
		if ( empty( $_GET['mmj_unsub'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification
			return;
		}
		do_action( 'litespeed_control_set_nocache', 'marmar jaunumi unsubscribe' );
		nocache_headers();
		global $wpdb;
		$tok = sanitize_text_field( wp_unslash( $_GET['mmj_unsub'] ) ); // phpcs:ignore WordPress.Security.NonceVerification
		$t   = self::table();
		$ok  = $tok && $wpdb->query( $wpdb->prepare( "UPDATE $t SET status='unsubscribed', unsubscribed=%s WHERE token=%s", current_time( 'mysql' ), $tok ) ); // phpcs:ignore
		wp_die( $ok !== false && $ok !== 0 ? '<h2>Jūs esat atrakstījušies</h2><p>Vairs nesūtīsim Jums jaunumus. Paldies, ka bijāt ar mums! 🤍</p><p><a href="' . esc_url( home_url( '/lv/' ) ) . '">Uz sākumlapu</a></p>' : '<h2>Saite nav derīga</h2><p>Iespējams, Jūs jau esat atrakstījušies.</p>', 'MarMar Candles', array( 'response' => 200 ) );
	}

	public static function menu() {
		add_submenu_page( 'woocommerce', 'Jaunumu abonenti', 'Jaunumi', 'manage_woocommerce', 'marmar-jaunumi', array( __CLASS__, 'page' ) );
	}

	public static function page() {
		global $wpdb;
		$t      = self::table();
		$active = (int) $wpdb->get_var( "SELECT COUNT(*) FROM $t WHERE status='active'" ); // phpcs:ignore
		$rows   = $wpdb->get_results( "SELECT email,status,source,created FROM $t ORDER BY id DESC LIMIT 300" ); // phpcs:ignore
		echo '<div class="wrap"><h1>Jaunumu abonenti</h1><p>Aktīvi: <b>' . (int) $active . '</b>. Eksportējiet CSV un importējiet MailerLite (bezmaksas līdz 1000 abonentiem).</p>';
		echo '<p><a class="button button-primary" href="' . esc_url( wp_nonce_url( admin_url( 'admin-post.php?action=marmar_jaunumi_csv' ), 'mmj_csv' ) ) . '">Lejupielādēt CSV (aktīvie)</a></p>';
		echo '<table class="widefat striped"><thead><tr><th>E-pasts</th><th>Statuss</th><th>Avots</th><th>Datums</th></tr></thead><tbody>';
		foreach ( $rows as $r ) {
			echo '<tr><td>' . esc_html( $r->email ) . '</td><td>' . esc_html( $r->status ) . '</td><td>' . esc_html( $r->source ) . '</td><td>' . esc_html( $r->created ) . '</td></tr>';
		}
		echo $rows ? '' : '<tr><td colspan="4">Vēl nav abonentu.</td></tr>';
		echo '</tbody></table></div>';
	}

	public static function csv() {
		if ( ! current_user_can( 'manage_woocommerce' ) || ! check_admin_referer( 'mmj_csv' ) ) {
			wp_die( 'Nav atļauts' );
		}
		global $wpdb;
		$t    = self::table();
		$rows = $wpdb->get_results( "SELECT email,created,source FROM $t WHERE status='active' ORDER BY id", ARRAY_A ); // phpcs:ignore
		header( 'Content-Type: text/csv; charset=utf-8' );
		header( 'Content-Disposition: attachment; filename=marmar-jaunumi-' . gmdate( 'Y-m-d' ) . '.csv' );
		$o = fopen( 'php://output', 'w' );
		fputcsv( $o, array( 'email', 'subscribed_at', 'source' ) );
		foreach ( $rows as $r ) {
			fputcsv( $o, $r );
		}
		exit;
	}
}
MarMar_Jaunumi::init();
