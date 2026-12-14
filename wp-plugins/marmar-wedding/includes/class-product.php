<?php
defined( 'ABSPATH' ) || exit;

/**
 * Конструктор на странице товара.
 */
class MarMar_Wedding_Product {

	public static function init() {
		add_action( 'woocommerce_before_add_to_cart_button', array( __CLASS__, 'render' ), 5 );
		add_filter( 'woocommerce_quantity_input_args', array( __CLASS__, 'quantity_args' ), 20, 2 );
		add_filter( 'woocommerce_get_price_html', array( __CLASS__, 'price_html' ), 20, 2 );
		add_filter( 'woocommerce_product_add_to_cart_text', array( __CLASS__, 'loop_button_text' ), 20, 2 );
		add_filter( 'woocommerce_product_add_to_cart_url', array( __CLASS__, 'loop_button_url' ), 20, 2 );
		add_filter( 'woocommerce_loop_add_to_cart_args', array( __CLASS__, 'loop_button_args' ), 20, 2 );
		add_action( 'wp_enqueue_scripts', array( __CLASS__, 'assets' ) );
		add_filter( 'body_class', array( __CLASS__, 'body_class' ) );
		add_action( 'woocommerce_after_add_to_cart_button', array( __CLASS__, 'after_button' ), 20 );
		add_action( 'woocommerce_after_add_to_cart_form', array( __CLASS__, 'reviews' ), 20 );
		add_filter( 'woocommerce_product_tabs', array( __CLASS__, 'tabs' ), 99 );
		add_action( 'woocommerce_after_single_product_summary', array( __CLASS__, 'cross' ), 12 );
	}

	private static function current() {
		if ( ! is_product() ) {
			return null;
		}
		$p = wc_get_product( get_queried_object_id() );
		if ( $p && MarMar_Wedding_Settings::is_wedding( $p ) ) {
			MarMar_Wedding_Settings::use_product( $p );
			return $p;
		}
		return null;
	}

	public static function assets() {
		if ( ! self::current() ) {
			return;
		}
		$url = plugin_dir_url( MARMAR_WEDDING_FILE );
		wp_enqueue_style( 'marmar-wedding', $url . 'assets/wedding.css', array(), MARMAR_WEDDING_VERSION );
		wp_enqueue_script( 'marmar-wedding', $url . 'assets/wedding.js', array(), MARMAR_WEDDING_VERSION, array( 'in_footer' => true, 'strategy' => 'defer' ) );
		wp_localize_script(
			'marmar-wedding',
			'MarMarWedding',
			array(
				'tiers'     => MarMar_Wedding_Settings::tiers(),
				'minQty'    => MarMar_Wedding_Settings::min_qty(),
				'nextTier'  => 'Vēl %n gab. — un cena būs %p / gab.',
				'bestTier'  => 'Zemākā cena par gabalu.',
				'upload'    => WC_AJAX::get_endpoint( 'marmar_wedding_upload' ),
				'maxFiles'  => MarMar_Wedding_Uploads::MAX_FILES,
				'maxBytes'  => MarMar_Wedding_Uploads::MAX_BYTES,
				'decimal'   => wc_get_price_decimal_separator(),
				'i18n'      => array(
					'each'      => '€ / gab.',
					'total'     => 'Kopā',
					'uploading' => 'Augšupielādē…',
					'remove'    => 'Noņemt',
					'tooBig'    => 'Fails ir lielāks par 10 MB.',
					'tooMany'   => 'Var pievienot ne vairāk kā 3 failus.',
					'failed'    => 'Neizdevās augšupielādēt failu.',
				),
			)
		);
	}

	public static function body_class( $classes ) {
		if ( self::current() ) {
			$classes[] = 'mmw-product';
		}
		return $classes;
	}

	public static function quantity_args( $args, $product ) {
		if ( MarMar_Wedding_Settings::is_wedding( $product ) ) {
			$min                 = MarMar_Wedding_Settings::min_qty();
			$args['min_value']   = $min;
			$args['input_value'] = max( $min, (int) ( $args['input_value'] ?? $min ) );
			// На странице конструктора стартуем с типичного количества гостей.
			if ( is_product() && ! isset( $_POST['quantity'] ) && (int) $args['input_value'] === $min ) { // phpcs:ignore WordPress.Security.NonceVerification
				$args['input_value'] = MarMar_Wedding_Settings::default_qty();
			}
			$args['step']        = 1;
		}
		return $args;
	}

	private static function money( $v ) {
		return wc_price( $v, array( 'decimals' => 2 ) );
	}

	public static function price_html( $html, $product ) {
		if ( ! MarMar_Wedding_Settings::is_wedding( $product ) ) {
			return $html;
		}
		MarMar_Wedding_Settings::use_product( $product );
		$tiers = MarMar_Wedding_Settings::tiers();
		if ( ! $tiers ) {
			return $html;
		}
		$min = min( $tiers );
		$max = max( $tiers );
		if ( $max > $min ) {
			// Честный диапазон: нижняя цена действует только для больших заказов.
			return self::money( $min ) . ' – ' . self::money( $max ) . ' <span class="mmw-unit">/ gab.</span>';
		}
		return self::money( $min ) . ' <span class="mmw-unit">/ gab.</span>';
	}

	/* В каталоге кнопка ведёт на страницу конструктора, а не кладёт товар в корзину. */
	public static function loop_button_text( $text, $product ) {
		return MarMar_Wedding_Settings::is_wedding( $product ) ? 'Izveidot' : $text;
	}

	public static function loop_button_url( $url, $product ) {
		return MarMar_Wedding_Settings::is_wedding( $product ) ? $product->get_permalink() : $url;
	}

	public static function loop_button_args( $args, $product ) {
		if ( MarMar_Wedding_Settings::is_wedding( $product ) && isset( $args['class'] ) ) {
			$args['class'] = trim( str_replace( array( 'ajax_add_to_cart', 'add_to_cart_button' ), '', $args['class'] ) );
		}
		return $args;
	}

	public static function render() {
		global $product;
		if ( ! $product || ! MarMar_Wedding_Settings::is_wedding( $product ) ) {
			return;
		}
		MarMar_Wedding_Settings::use_product( $product );
		$s      = MarMar_Wedding_Settings::all();
		$types  = MarMar_Wedding_Settings::types();
		$tiers  = MarMar_Wedding_Settings::tiers();
		$posted = function ( $k, $d = '' ) {
			return isset( $_POST[ $k ] ) ? sanitize_text_field( wp_unslash( $_POST[ $k ] ) ) : $d; // phpcs:ignore WordPress.Security.NonceVerification
		};
		?>
		<div class="mmw" data-mmw>
			<?php if ( $s['intro'] ) : ?>
				<p class="mmw-intro"><?php echo esc_html( $s['intro'] ); ?></p>
			<?php endif; ?>

			<fieldset class="mmw-step">
				<legend><span class="mmw-n">1</span> Svece</legend>
				<div class="mmw-cards">
					<?php $timgs = MarMar_Wedding_Settings::type_images(); ?>
					<?php $tnotes = MarMar_Wedding_Settings::type_notes(); ?>
					<?php foreach ( $types as $i => $t ) : ?>
						<label class="mmw-card<?php echo ! empty( $timgs[ $t ] ) ? ' mmw-card--img' : ''; ?>">
							<?php if ( ! empty( $timgs[ $t ] ) ) : ?>
								<img src="<?php echo esc_url( $timgs[ $t ] ); ?>" alt="" loading="lazy" width="160" height="160">
							<?php endif; ?>
							<span class="mmw-card-label">
								<input type="radio" name="mmw_type" value="<?php echo esc_attr( $t ); ?>" <?php checked( $posted( 'mmw_type', $types[0] ?? '' ), $t ); ?> required>
								<span><?php echo esc_html( $t ); ?></span>
							</span>
							<?php if ( ! empty( $tnotes[ $t ] ) ) : ?>
								<small class="mmw-card-note"><?php echo esc_html( $tnotes[ $t ] ); ?></small>
							<?php endif; ?>
						</label>
					<?php endforeach; ?>
				</div>
				<?php if ( $s['facts'] ) : ?>
					<p class="mmw-help"><?php echo esc_html( $s['facts'] ); ?></p>
				<?php endif; ?>
			</fieldset>

			<fieldset class="mmw-step">
				<legend><span class="mmw-n">2</span> Daudzums</legend>
				<div class="mmw-qty">
					<button type="button" class="mmw-qty-btn" data-step="-1" aria-label="Mazāk">−</button>
					<input type="number" id="mmw_qty" inputmode="numeric" min="<?php echo (int) MarMar_Wedding_Settings::min_qty(); ?>" step="1" value="<?php echo (int) max( MarMar_Wedding_Settings::min_qty(), (int) $posted( 'quantity', MarMar_Wedding_Settings::default_qty() ) ); ?>" aria-label="Daudzums, gab.">
					<button type="button" class="mmw-qty-btn" data-step="1" aria-label="Vairāk">+</button>
					<span class="mmw-qty-unit">gab.</span>
				</div>
				<table class="mmw-tiers">
					<?php
					$froms = array_keys( $tiers );
					foreach ( $froms as $i => $from ) :
						$to = isset( $froms[ $i + 1 ] ) ? $froms[ $i + 1 ] - 1 : null;
						?>
						<tr data-from="<?php echo (int) $from; ?>">
							<td><?php echo esc_html( null === $to ? $from . '+ gab.' : $from . '–' . $to . ' gab.' ); ?></td>
							<td><?php echo wp_kses_post( self::money( $tiers[ $from ] ) ); ?> / gab.</td>
						</tr>
					<?php endforeach; ?>
				</table>
				<p class="mmw-next" aria-live="polite"></p>
				<p class="mmw-help">Minimālais daudzums — <?php echo (int) MarMar_Wedding_Settings::min_qty(); ?> gab. Lentīte, iepakojums un personalizācija ir iekļauta cenā.</p>
				<?php if ( $s['ship_note'] ) : ?>
					<p class="mmw-ship"><?php echo esc_html( $s['ship_note'] ); ?></p>
				<?php endif; ?>
			</fieldset>

			<fieldset class="mmw-step">
				<legend><span class="mmw-n">3</span> Lentes krāsa</legend>
				<div class="mmw-swatches">
					<?php foreach ( MarMar_Wedding_Settings::ribbons() as $name => $hex ) : ?>
						<label class="mmw-swatch" title="<?php echo esc_attr( $name ); ?>">
							<input type="radio" name="mmw_ribbon" value="<?php echo esc_attr( $name ); ?>" <?php checked( $posted( 'mmw_ribbon' ), $name ); ?> required>
							<span class="mmw-dot" style="background:<?php echo esc_attr( $hex ); ?>"></span>
							<span class="mmw-swatch-name"><?php echo esc_html( $name ); ?></span>
						</label>
					<?php endforeach; ?>
					<label class="mmw-swatch">
						<input type="radio" name="mmw_ribbon" value="Cita" <?php checked( $posted( 'mmw_ribbon' ), 'Cita' ); ?>>
						<span class="mmw-dot mmw-dot--other">?</span>
						<span class="mmw-swatch-name">Cita — aprakstīšu komentārā</span>
					</label>
				</div>
			</fieldset>

			<fieldset class="mmw-step">
				<legend><span class="mmw-n">4</span> Personalizācija</legend>
				<div class="mmw-options">
					<?php $pimgs = MarMar_Wedding_Settings::pers_images(); ?>
					<?php foreach ( MarMar_Wedding_Settings::personalisations() as $key => $label ) : ?>
						<label class="mmw-option">
							<input type="radio" name="mmw_pers" value="<?php echo esc_attr( $key ); ?>" <?php checked( $posted( 'mmw_pers', 'tag' ), $key ); ?>>
							<span class="mmw-option-text"><?php echo esc_html( $label ); ?></span>
							<?php if ( ! empty( $pimgs[ $key ] ) ) : ?>
								<img class="mmw-option-img" src="<?php echo esc_url( $pimgs[ $key ] ); ?>" alt="" loading="lazy" width="56" height="56">
							<?php endif; ?>
						</label>
					<?php endforeach; ?>
				</div>
				<div class="mmw-pers-fields" data-for="tag sticker">
					<p class="mmw-field">
						<label for="mmw_names"><?php echo esc_html( $s['name_label'] ); ?></label>
						<input type="text" id="mmw_names" name="mmw_names" maxlength="80" placeholder="<?php echo esc_attr( $s['name_ph'] ); ?>" value="<?php echo esc_attr( $posted( 'mmw_names' ) ); ?>">
					</p>
					<p class="mmw-field">
						<label for="mmw_text_date"><?php echo esc_html( $s['date2_label'] ); ?></label>
						<input type="text" id="mmw_text_date" name="mmw_text_date" maxlength="40" data-copy="<?php echo in_array( MarMar_Wedding_Settings::profile(), array( 'korporativs', 'dzimsanas' ), true ) ? '0' : '1'; ?>" placeholder="<?php echo esc_attr( $s['date2_ph'] ); ?>" value="<?php echo esc_attr( $posted( 'mmw_text_date' ) ); ?>">
					</p>
				</div>
				<div class="mmw-pers-fields" data-for="sticker">
					<p class="mmw-field">
						<span class="mmw-label"><?php echo esc_html( $s['upload_label'] ); ?></span>
						<span class="mmw-upload">
							<input type="file" id="mmw_file" accept=".jpg,.jpeg,.png,.webp,.heic,.pdf" multiple>
							<label for="mmw_file" class="mmw-upload-btn">＋ Pievienot failu</label>
							<small>JPG, PNG, PDF · līdz 10 MB · līdz 3 failiem</small>
						</span>
						<span class="mmw-files" aria-live="polite"></span>
						<input type="hidden" name="mmw_files" value="<?php echo esc_attr( $posted( 'mmw_files' ) ); ?>">
					</p>
				</div>
			</fieldset>

			<fieldset class="mmw-step">
				<legend><span class="mmw-n">5</span> Datumi un vēlmes</legend>
				<p class="mmw-field">
					<label for="mmw_wedding_date"><?php echo esc_html( $s['event_label'] ); ?></label>
					<input type="date" id="mmw_wedding_date" name="mmw_wedding_date" min="<?php echo esc_attr( wp_date( 'Y-m-d' ) ); ?>" value="<?php echo esc_attr( $posted( 'mmw_wedding_date' ) ); ?>" required>
				</p>
				<p class="mmw-field">
					<label for="mmw_delivery_date">Vēlamais saņemšanas datums</label>
					<input type="date" id="mmw_delivery_date" name="mmw_delivery_date" min="<?php echo esc_attr( wp_date( 'Y-m-d' ) ); ?>" value="<?php echo esc_attr( $posted( 'mmw_delivery_date' ) ); ?>">
					<small class="mmw-help"><?php echo esc_html( $s['lead_time'] ); ?></small>
				</p>
				<p class="mmw-field">
					<label for="mmw_comment">Komentārs (stils, krāsas, vēlmes)</label>
					<textarea id="mmw_comment" name="mmw_comment" rows="3" maxlength="1000"><?php echo isset( $_POST['mmw_comment'] ) ? esc_textarea( sanitize_textarea_field( wp_unslash( $_POST['mmw_comment'] ) ) ) : ''; // phpcs:ignore ?></textarea>
				</p>
			</fieldset>

			<div class="mmw-summary" aria-live="polite">
				<span class="mmw-summary-unit"></span>
				<strong class="mmw-summary-total"></strong>
			</div>
			<?php $steps = array_values( array_filter( array_map( 'trim', preg_split( '/\r?\n/', (string) $s['process'] ) ) ) ); ?>
			<?php if ( $steps ) : ?>
				<div class="mmw-process">
					<p class="mmw-process-title">Kā notiek pasūtījums</p>
					<ol>
						<?php foreach ( $steps as $step ) : ?>
							<li><?php echo esc_html( $step ); ?></li>
						<?php endforeach; ?>
					</ol>
				</div>
			<?php endif; ?>
		</div>
		<?php
	}

	/** Под кнопкой: свадебные сроки (вместо общего «Saņemsiet…») и вопрос в WhatsApp. */
	public static function after_button() {
		global $product;
		if ( ! $product || ! MarMar_Wedding_Settings::is_wedding( $product ) ) {
			return;
		}
		MarMar_Wedding_Settings::use_product( $product );
		$terms = MarMar_Wedding_Settings::list_of( 'terms' );
		if ( $terms ) {
			echo '<ul class="mmw-terms">';
			foreach ( $terms as $t ) {
				echo '<li>' . esc_html( $t ) . '</li>';
			}
			echo '</ul>';
		}
		$wa = preg_replace( '/\D+/', '', (string) MarMar_Wedding_Settings::get( 'whatsapp' ) );
		if ( $wa ) {
			$text = (string) MarMar_Wedding_Settings::get( 'wa_text' );
			echo '<p class="mmw-ask">Neesat pārliecināti? <a href="' . esc_url( 'https://wa.me/' . $wa . '?text=' . rawurlencode( $text ) ) . '" target="_blank" rel="noopener">Uzrakstiet mums WhatsApp</a> — atsūtīsim piemērus un palīdzēsim izvēlēties.</p>';
		}
	}

	/** Отзывы невест под конструктором. */
	public static function reviews() {
		global $product;
		if ( ! $product || ! MarMar_Wedding_Settings::is_wedding( $product ) ) {
			return;
		}
		MarMar_Wedding_Settings::use_product( $product );
		$reviews = MarMar_Wedding_Settings::list_of( 'reviews' );
		if ( ! $reviews ) {
			return;
		}
		echo '<div class="mmw-reviews"><p class="mmw-reviews-title">' . esc_html( (string) MarMar_Wedding_Settings::get( 'reviews_title' ) ) . '</p>';
		foreach ( $reviews as $r ) {
			echo '<blockquote class="mmw-review">«' . esc_html( $r ) . '»</blockquote>';
		}
		echo '</div>';
	}

	/** Вкладка «Piegāde un termiņi»: для свадебных заказов свои сроки, без «5–7 дней» и срочного заказа. */
	public static function tabs( $tabs ) {
		if ( self::current() && isset( $tabs['mmd_delivery'] ) ) {
			$tabs['mmd_delivery']['callback'] = array( __CLASS__, 'tab_delivery' );
		}
		return $tabs;
	}

	public static function tab_delivery() {
		echo '<ul class="mmd-list">';
		foreach ( MarMar_Wedding_Settings::list_of( 'terms' ) as $t ) {
			echo '<li>' . esc_html( $t ) . '.</li>';
		}
		echo '<li>Piegāde uz pakomātiem visā Latvijā: Unisend un Venipak — bez maksas pasūtījumiem no 50 €; DPD — 4,00 €, Omniva — 5,00 €. Parasti 1–2 darba dienās.</li>';
		echo '<li>Saņemšana Rīgā, Iļģuciemā — saskaņojot laiku.</li>';
		echo '<li>Apmaksa — uzreiz internetbankā (Paysera) vai ar pārskaitījumu pēc rēķina.</li>';
		echo '</ul>';
	}

	/** Под конструктором: свечи для свадебного торта. */
	public static function cross() {
		if ( ! self::current() ) {
			return;
		}
		$ids = array_filter( array_map( 'absint', explode( ',', (string) MarMar_Wedding_Settings::get( 'cross_ids' ) ) ) );
		if ( ! $ids ) {
			return;
		}
		$grid = do_shortcode( '[products ids="' . implode( ',', $ids ) . '" columns="4" orderby="post__in"]' );
		if ( false === strpos( $grid, 'product' ) ) {
			return;
		}
		echo '<section class="mmw-cross"><h2 class="mmw-cross-title">' . esc_html( (string) MarMar_Wedding_Settings::get( 'cross_title' ) ) . '</h2>' . $grid; // phpcs:ignore WordPress.Security.EscapeOutput
		echo '<p class="mmw-cross-more"><a href="' . esc_url( home_url( '/product-category/tortes-sveces/' ) ) . '">Visas tortes sveces →</a></p></section>';
	}
}
