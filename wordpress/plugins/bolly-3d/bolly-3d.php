<?php
/**
 * Plugin Name:       Bolly 3D Bottle
 * Description:        Interactive 3D shampoo bottle + landing-page styles for the "bolly" Elementor page. Provides the [bolly_bottle] shortcode and auto-inits any element with class ".bolly-bottle".
 * Version:           1.0.0
 * Author:            bolly assignment
 * License:           GPL-2.0-or-later
 * Text Domain:       bolly-3d
 *
 * HOW IT WORKS
 * ------------
 * 1. Copy this whole folder (bolly-3d) into wp-content/plugins/ and activate it.
 * 2. It enqueues Google Fonts, the landing-page CSS, and the 3D bottle module
 *    (Three.js + OrbitControls loaded from CDN in the browser — nothing installed
 *    on the server).
 * 3. Drop the bottle anywhere with either:
 *       - the shortcode:   [bolly_bottle]           (Elementor "Shortcode" / Text widget)
 *       - or plain markup:  <div class="bolly-bottle"></div>  (Elementor "HTML" widget)
 *    The script auto-initialises every ".bolly-bottle" element on the page.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit; // No direct access.
}

define( 'BOLLY3D_VER', '1.0.0' );
define( 'BOLLY3D_URL', plugin_dir_url( __FILE__ ) );

/**
 * Register + enqueue front-end assets.
 */
function bolly3d_enqueue_assets() {
	// Fonts (CDN, runtime).
	wp_enqueue_style(
		'bolly-fonts',
		'https://fonts.googleapis.com/css2?family=Anton&family=Archivo+Black&family=Baloo+2:wght@600;700;800&family=Playfair+Display:ital@1&family=Poppins:wght@400;500;600;700&display=swap',
		array(),
		null
	);

	// Landing-page styles.
	wp_enqueue_style(
		'bolly-css',
		BOLLY3D_URL . 'assets/bolly.css',
		array(),
		BOLLY3D_VER
	);

	// 3D bottle module (marked as type="module" via the filter below).
	wp_enqueue_script(
		'bolly-bottle',
		BOLLY3D_URL . 'assets/bottle-3d.js',
		array(),
		BOLLY3D_VER,
		true
	);
}
add_action( 'wp_enqueue_scripts', 'bolly3d_enqueue_assets' );

/**
 * Turn the bottle script into an ES module and inject the Three.js import map
 * immediately before it, so `import ... from "three"` resolves from the CDN.
 */
function bolly3d_module_tag( $tag, $handle, $src ) {
	if ( 'bolly-bottle' !== $handle ) {
		return $tag;
	}

	$importmap = '<script type="importmap">'
		. '{"imports":{'
		. '"three":"https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js",'
		. '"three/addons/":"https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/"'
		. '}}</script>' . "\n";

	return $importmap . '<script type="module" src="' . esc_url( $src ) . '" id="bolly-bottle-js"></script>' . "\n";
}
add_filter( 'script_loader_tag', 'bolly3d_module_tag', 10, 3 );

/**
 * [bolly_bottle height="520" max="460"] shortcode.
 * Renders the mount point; the enqueued module initialises it.
 */
function bolly3d_shortcode( $atts ) {
	$a = shortcode_atts(
		array(
			'height' => '520',
			'max'    => '460',
		),
		$atts,
		'bolly_bottle'
	);

	// Only cap the width; the CSS aspect-ratio (3/4) supplies the height so the
	// canvas never collapses to zero inside an Elementor column.
	$style = sprintf( 'max-width:%dpx;', absint( $a['max'] ) );

	return sprintf(
		'<div class="bolly-bottle" data-height="%s" style="%s" role="img" aria-label="Interactive 3D bolly Clarify Shampoo bottle. Drag to rotate."></div>',
		esc_attr( absint( $a['height'] ) ),
		esc_attr( $style )
	);
}
add_shortcode( 'bolly_bottle', 'bolly3d_shortcode' );
