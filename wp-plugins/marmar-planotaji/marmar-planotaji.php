<?php
/**
 * Plugin Name:       MarMar Plānotāji
 * Description:       Блок «Kāzu plānotāji» для свадебной страницы: карточки организаторов-партнёров (список в WooCommerce → Kāzu plānotāji) + приглашение для организаторов получить коробку образцов. Шорткод [marmar_planotaji].
 * Version:           1.0.0
 * Author:            MarMar CANDLES
 * Requires PHP:      7.4
 */

defined( 'ABSPATH' ) || exit;

final class MarMar_Planotaji {
	const OPT      = 'marmar_planotaji_list';
	const WHATSAPP = '37129710414';

	public static function init() {
		add_shortcode( 'marmar_planotaji', array( __CLASS__, 'render' ) );
		add_action( 'admin_menu', array( __CLASS__, 'menu' ), 60 );
		add_action( 'admin_init', array( __CLASS__, 'settings' ) );
	}

	/** Lines "Nosaukums | Pilsēta | https://site | instagram | īss apraksts" → array. */
	public static function items() {
		$out = array();
		foreach ( preg_split( '/\r?\n/', (string) get_option( self::OPT, '' ) ) as $line ) {
			$line = trim( $line );
			if ( '' === $line || '#' === $line[0] ) {
				continue;
			}
			$p = array_map( 'trim', explode( '|', $line ) );
			if ( empty( $p[0] ) ) {
				continue;
			}
			$out[] = array(
				'name' => $p[0],
				'city' => $p[1] ?? '',
				'url'  => $p[2] ?? '',
				'ig'   => ltrim( $p[3] ?? '', '@' ),
				'desc' => $p[4] ?? '',
			);
		}
		return $out;
	}

	public static function render() {
		$items = self::items();
		$msg   = rawurlencode( 'Labdien! Esmu kāzu plānotājs(-a) un gribētu saņemt MarMar Candles paraugu kastīti.' );
		ob_start();
		?>
		<div class="mm-plan">
			<?php if ( $items ) : ?>
				<h2 class="mm-plan__h">Kāzu plānotāji, ar kuriem sadarbojamies</h2>
				<p class="mm-plan__lead">Viņi pazīst mūsu sveces un palīdzēs tās iekļaut jūsu kāzu dienā.</p>
				<div class="mm-plan__grid">
					<?php foreach ( $items as $it ) : ?>
						<div class="mm-plan__card">
							<div class="mm-plan__name"><?php echo esc_html( $it['name'] ); ?></div>
							<?php if ( $it['city'] ) : ?><div class="mm-plan__city"><?php echo esc_html( $it['city'] ); ?></div><?php endif; ?>
							<?php if ( $it['desc'] ) : ?><p class="mm-plan__desc"><?php echo esc_html( $it['desc'] ); ?></p><?php endif; ?>
							<div class="mm-plan__links">
								<?php if ( $it['url'] ) : ?><a href="<?php echo esc_url( $it['url'] ); ?>" target="_blank" rel="noopener">Mājaslapa</a><?php endif; ?>
								<?php if ( $it['ig'] ) : ?><a href="<?php echo esc_url( 'https://www.instagram.com/' . $it['ig'] . '/' ); ?>" target="_blank" rel="noopener">Instagram</a><?php endif; ?>
							</div>
						</div>
					<?php endforeach; ?>
				</div>
			<?php endif; ?>
			<div class="mm-plan__invite">
				<div class="mm-plan__invite-h">Esat kāzu plānotājs, dekorators vai kāzu vieta?</div>
				<p>Uzdāvināsim jums paraugu kastīti — sveces, lentu krāsas un cenu kartīti, ko parādīt pāriem tikšanās reizē. Jūs pieminēsim šeit un dalīsimies ar bildēm no jūsu kāzām.</p>
				<a class="mm-plan__btn" href="https://wa.me/<?php echo esc_attr( self::WHATSAPP ); ?>?text=<?php echo esc_attr( $msg ); ?>" target="_blank" rel="noopener">Saņemt paraugu kastīti</a>
				<a class="mm-plan__mail" href="mailto:info@marmarcandles.lv?subject=<?php echo esc_attr( rawurlencode( 'Paraugu kastīte plānotājam' ) ); ?>">vai rakstiet uz info@marmarcandles.lv</a>
			</div>
		</div>
		<style>
		.mm-plan{max-width:960px;margin:0 auto;text-align:center}
		.mm-plan__h{font-family:Marcellus,serif;text-transform:uppercase;color:#735360}
		.mm-plan__lead{color:#504E4A;margin-bottom:24px}
		.mm-plan__grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:16px;margin-bottom:32px;text-align:left}
		.mm-plan__card{background:#fff;border:1px solid #efe2dc;border-radius:16px;padding:18px}
		.mm-plan__name{font-family:Marcellus,serif;text-transform:uppercase;color:#735360;font-size:17px}
		.mm-plan__city{font-size:13px;color:#8a7f7a;margin-top:2px}
		.mm-plan__desc{font-size:14px;color:#504E4A;margin:10px 0 0}
		.mm-plan__links{display:flex;gap:14px;margin-top:12px;font-size:14px}
		.mm-plan__links a{color:#B9605F;text-decoration:underline}
		.mm-plan__invite{background:#FAF3F0;border-radius:20px;padding:26px 22px}
		.mm-plan__invite-h{font-family:Marcellus,serif;text-transform:uppercase;color:#735360;font-size:18px;margin-bottom:8px}
		.mm-plan__invite p{color:#504E4A;max-width:620px;margin:0 auto 16px}
		.mm-plan__btn{display:inline-block;background:#B9605F;color:#fff!important;border-radius:999px;padding:12px 26px;text-decoration:none;font-weight:600}
		.mm-plan__mail{display:block;margin-top:10px;font-size:13px;color:#735360}
		</style>
		<?php
		return ob_get_clean();
	}

	public static function menu() {
		add_submenu_page( 'woocommerce', 'Kāzu plānotāji', 'Kāzu plānotāji', 'manage_woocommerce', 'marmar-planotaji', array( __CLASS__, 'page' ) );
	}

	public static function settings() {
		register_setting( 'marmar_planotaji', self::OPT, array( 'type' => 'string', 'sanitize_callback' => 'sanitize_textarea_field' ) );
	}

	public static function page() {
		?>
		<div class="wrap">
			<h1>Kāzu plānotāji</h1>
			<p>Viens plānotājs — viena rinda: <code>Nosaukums | Pilsēta | https://mājaslapa | instagram | īss apraksts</code>. Rindas ar <code>#</code> sākumā netiek rādītas. Ja saraksts tukšs, lapā redzams tikai uzaicinājums plānotājiem.</p>
			<form method="post" action="options.php">
				<?php settings_fields( 'marmar_planotaji' ); ?>
				<textarea name="<?php echo esc_attr( self::OPT ); ?>" rows="14" style="width:100%;font-family:monospace"><?php echo esc_textarea( get_option( self::OPT, '' ) ); ?></textarea>
				<?php submit_button( 'Saglabāt' ); ?>
			</form>
			<p>Shortcode: <code>[marmar_planotaji]</code> (stāv lapā «Kāzu sveces» pirms BUJ).</p>
		</div>
		<?php
	}
}
MarMar_Planotaji::init();
