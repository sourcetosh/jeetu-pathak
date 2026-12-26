<?php
/**
 * Plugin Name: New website (Dr Jeetu Pathak)
 * Description: Shows the new website in place of the old one. It changes nothing in the old site: deactivate it and the old site is back. Switch it on for visitors under Settings, New website.
 * Version: %VERSION%
 * Requires at least: 6.0
 * Requires PHP: 7.4
 */
// Built by _build/wordpress.py. The folder name starts with "aa" so WordPress loads it before the other plugins, and a page goes out without starting them.
if (!defined('ABSPATH')) exit;

final class JP_New_Website {
	const LIVE = 'jp_new_website_live';

	static function boot() {
		register_activation_hook(__FILE__, function () { update_option(self::LIVE, '0'); });
		add_action('admin_menu', function () { add_options_page('New website', 'New website', 'manage_options', 'jp-new-website', [self::class, 'screen']); });
		add_action('admin_post_jp_new_website', [self::class, 'switch_over']);
		add_filter('plugin_action_links_' . plugin_basename(__FILE__), function ($l) { array_unshift($l, '<a href="' . esc_url(admin_url('options-general.php?page=jp-new-website')) . '">Settings</a>'); return $l; });
		if (!self::is_page_view()) return;
		if (get_option(self::LIVE) === '1') self::answer(false);
		else add_action('init', function () { if (current_user_can('manage_options')) self::answer(true); }, 0); // until it is switched on, only administrators see it
	}

	// Only ordinary page views. Admin, login, forms, the REST API, scheduled jobs and page editors stay with WordPress.
	static function is_page_view() {
		if (is_admin() || wp_doing_ajax() || wp_doing_cron() || defined('WP_CLI') || defined('XMLRPC_REQUEST')) return false;
		if (!in_array($_SERVER['REQUEST_METHOD'] ?? '', ['GET', 'HEAD'], true) || basename($_SERVER['SCRIPT_FILENAME'] ?? '') !== 'index.php') return false;
		if (isset($_GET['rest_route'])) return false;
		if (isset($_COOKIE[LOGGED_IN_COOKIE])) foreach (['jp', 'p', 'page_id', 'preview', 'preview_id', 'elementor-preview', 'elementor_library', 'customize_changeset_uuid'] as $k) if (isset($_GET[$k])) return false; // ?jp=old shows someone signed in the old site
		return true;
	}

	static function answer($preview) {
		$map = require __DIR__ . '/map.php';
		if (!$preview && ($_SERVER['HTTP_HOST'] ?? '') === 'www.' . $map['host']) self::go('https://' . $map['host'] . ($_SERVER['REQUEST_URI'] ?? '/'), false);
		$path = rawurldecode(strtok($_SERVER['REQUEST_URI'] ?? '/', '?')); $query = $_SERVER['QUERY_STRING'] ?? '';
		$key = preg_replace('#(^|/)index\.(html|php)$#', '', trim($path, '/'));
		if (isset($map['pages'][$key])) {
			$right = $key === '' ? '/' : "/$key/";
			if ($path !== $right) self::go($right . ($query === '' ? '' : "?$query"), $preview);
			self::send($map['pages'][$key], 200, 'text/html; charset=UTF-8', $preview);
		}
		if (isset($map['files'][$key])) self::send($map['files'][$key][0], 200, $map['files'][$key][1], $preview);
		if (isset($map['moved'][$key])) self::go('/' . $map['moved'][$key], $preview);
		foreach ($map['patterns'] as $re => $to) if (preg_match($re, $key)) self::go('/' . $to, $preview);
		if (preg_match('#^(wp-|xmlrpc\.php|\.well-known(/|$)|google[0-9a-z]+\.html$)#', $key)) return; // WordPress itself, certificates, Google's ownership check
		self::send($map['missing'], 404, 'text/html; charset=UTF-8', $preview);
	}

	static function clean() { while (ob_get_level()) ob_end_clean(); }

	static function go($to, $preview) {
		self::clean(); header('Cache-Control: ' . ($preview ? 'private, no-store' : 'public, max-age=3600')); header("Location: $to", true, $preview ? 302 : 301); exit;
	}

	static function send($file, $status, $type, $preview) { // $file only ever comes from map.php, never from the address
		$body = file_get_contents(__DIR__ . "/pages/$file"); if ($body === false) return;
		self::clean(); status_header($status); header("Content-Type: $type"); header('X-Content-Type-Options: nosniff');
		if ($preview) {
			header('Cache-Control: private, no-store'); header('X-Robots-Tag: noindex');
			$body = str_replace('</body>', '<div style="position:fixed;z-index:99999;left:10px;bottom:10px;padding:7px 12px;border-radius:99px;background:#8c1119;color:#fff;font:500 12px/1.3 system-ui,sans-serif">Preview: visitors still see the old site · <a style="color:#ffe2a0" href="' . esc_url(admin_url('options-general.php?page=jp-new-website')) . '">Settings</a></div></body>', $body);
		} else {
			$tag = '"' . md5($body) . '"'; header('Cache-Control: public, max-age=0, must-revalidate'); header("ETag: $tag");
			if ($status === 200 && trim(str_replace('W/', '', $_SERVER['HTTP_IF_NONE_MATCH'] ?? '')) === $tag) { status_header(304); exit; }
		}
		if ($_SERVER['REQUEST_METHOD'] !== 'HEAD') echo $body;
		exit;
	}

	static function switch_over() {
		if (!current_user_can('manage_options')) wp_die('Not allowed.', '', 403);
		check_admin_referer('jp_new_website');
		update_option(self::LIVE, ($_POST['live'] ?? '') === '1' ? '1' : '0');
		do_action('litespeed_purge_all');
		wp_safe_redirect(admin_url('options-general.php?page=jp-new-website')); exit;
	}

	static function screen() {
		$live = get_option(self::LIVE) === '1'; ?>
		<div class="wrap"><h1>New website</h1>
		<p style="font-size:15px"><strong><?php echo $live ? 'Everyone sees the new website.' : 'Visitors see the old website. Only administrators who are signed in see the new one.'; ?></strong></p>
		<p><a class="button" href="<?php echo esc_url(home_url('/')); ?>" target="_blank">Open the new website</a> <a class="button" href="<?php echo esc_url(home_url('/?jp=old')); ?>" target="_blank">Open the old website</a></p>
		<form method="post" action="<?php echo esc_url(admin_url('admin-post.php')); ?>"><input type="hidden" name="action" value="jp_new_website"><input type="hidden" name="live" value="<?php echo $live ? '0' : '1'; ?>"><?php wp_nonce_field('jp_new_website'); ?>
		<p><button class="button button-primary"><?php echo $live ? 'Go back to the old website' : 'Show the new website to everyone'; ?></button></p></form>
		<p>Nothing in the old website is changed or deleted. Deactivating this plugin also brings it back.</p></div><?php
	}
}
JP_New_Website::boot();
