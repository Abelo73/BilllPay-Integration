package et.tenapay.shop.traffic;

import java.net.URI;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;

/**
 * Where a visit came from and on what device, worked out on the server from what the browser sends (the tracked link's
 * ?src=, the page that linked here, the browser's user agent). Pure functions, so they are easy to test.
 */
public final class TrafficSource {

	private TrafficSource() {
	}

	/** Names a tracked link can carry in ?src= (or utm_source), and the label shown to the team. */
	static final Map<String, String> TAGS = Map.ofEntries(Map.entry("telegram", "Telegram"), Map.entry("tg", "Telegram"),
			Map.entry("facebook", "Facebook"), Map.entry("fb", "Facebook"), Map.entry("instagram", "Instagram"),
			Map.entry("tiktok", "TikTok"), Map.entry("whatsapp", "WhatsApp"), Map.entry("youtube", "YouTube"),
			Map.entry("qr", "QR code"), Map.entry("poster", "QR code"), Map.entry("sms", "SMS"),
			Map.entry("google", "Google"), Map.entry("x", "X (Twitter)"), Map.entry("twitter", "X (Twitter)"),
			Map.entry("linkedin", "LinkedIn"), Map.entry("email", "Email"), Map.entry("radio", "Radio"),
			Map.entry("flyer", "Flyer"), Map.entry("other", "Other"));

	/** In-app browsers say which app they belong to in the user agent (Facebook, Instagram, TikTok, some Telegram). */
	private static final Map<Pattern, String> APPS = Map.of(
			Pattern.compile("FBAN|FBAV|FB_IAB|FBIOS"), "Facebook",
			Pattern.compile("Instagram"), "Instagram",
			Pattern.compile("musical_ly|BytedanceWebview|TikTok", Pattern.CASE_INSENSITIVE), "TikTok",
			Pattern.compile("Telegram", Pattern.CASE_INSENSITIVE), "Telegram");

	private static final Pattern BOT = Pattern.compile(
			"bot|crawl|spider|slurp|facebookexternalhit|preview|headless|lighthouse|pingdom|monitor|curl|wget|python|java/",
			Pattern.CASE_INSENSITIVE);

	static boolean isBot(String ua) {
		return ua == null || ua.isBlank() || BOT.matcher(ua).find();
	}

	/**
	 * The source, in this order: a tag on our own link (?src=telegram), the app the link was opened in, the site that
	 * linked here, else Direct (typed in, a bookmark, or an app that hides where the link was).
	 */
	static String source(String tag, String ua, String referrerHost) {
		if (tag != null && !tag.isBlank()) {
			String t = tag.trim().toLowerCase(Locale.ROOT);
			return TAGS.getOrDefault(t, cap(t));
		}
		String app = app(ua);
		if (app != null) {
			return app;
		}
		if (referrerHost != null) {
			String h = referrerHost;
			if (h.contains("telegram") || h.equals("t.me")) return "Telegram";
			if (h.contains("facebook") || h.equals("fb.com") || h.equals("fb.me") || h.contains("messenger")) return "Facebook";
			if (h.contains("instagram")) return "Instagram";
			if (h.contains("tiktok")) return "TikTok";
			if (h.contains("whatsapp") || h.equals("wa.me")) return "WhatsApp";
			if (h.contains("youtube") || h.equals("youtu.be")) return "YouTube";
			if (h.equals("t.co") || h.equals("x.com") || h.contains("twitter")) return "X (Twitter)";
			if (h.contains("linkedin") || h.equals("lnkd.in")) return "LinkedIn";
			if (h.matches("(.+\\.)?google(\\.[a-z]+)+|com\\.google\\..*")) return "Google";
			if (h.contains("bing.") || h.contains("duckduckgo") || h.contains("yandex") || h.contains("yahoo")) return "Other search";
			if (h.contains("mail.") || h.contains("gmail")) return "Email";
			return "Other site";
		}
		return "Direct";
	}

	static String app(String ua) {
		if (ua == null) return null;
		for (var e : APPS.entrySet()) {
			if (e.getKey().matcher(ua).find()) return e.getValue();
		}
		return null;
	}

	/**
	 * The host of the page that linked here, or null for none or our own site. Android apps open links with
	 * "android-app://org.telegram.messenger/" as the referrer; that becomes the app's package name.
	 */
	static String referrerHost(String referrer, String ownHost) {
		if (referrer == null || referrer.isBlank()) return null;
		try {
			URI u = URI.create(referrer.trim());
			String host = u.getHost();
			if (host == null) return null;
			host = host.toLowerCase(Locale.ROOT);
			if ("android-app".equalsIgnoreCase(u.getScheme())) {
				if (host.contains("telegram")) return "telegram (android app)";
				if (host.contains("facebook") || host.contains("katana")) return "facebook (android app)";
				if (host.contains("instagram")) return "instagram (android app)";
				if (host.contains("whatsapp")) return "whatsapp (android app)";
				if (host.startsWith("com.google")) return "com.google.android";
				return host;
			}
			if (host.startsWith("www.")) host = host.substring(4);
			if (host.startsWith("m.") || host.startsWith("l.") || host.startsWith("lm.")) host = host.substring(host.indexOf('.') + 1);
			if (ownHost != null && host.equalsIgnoreCase(ownHost.replaceFirst("^www\\.", ""))) return null;
			return host.length() > 255 ? host.substring(0, 255) : host;
		} catch (IllegalArgumentException e) {
			return null;
		}
	}

	public static String device(String ua) {
		if (ua == null) return "Other";
		if (ua.matches("(?i).*(ipad|tablet|kindle|silk|playbook).*") || (ua.contains("Android") && !ua.contains("Mobile"))) return "Tablet";
		if (ua.matches("(?i).*(mobi|iphone|ipod|android|opera mini|blackberry|windows phone).*")) return "Phone";
		return "Computer";
	}

	public static String os(String ua) {
		if (ua == null) return "Other";
		if (ua.contains("Android")) return "Android";
		if (ua.matches(".*(iPhone|iPad|iPod).*")) return "iPhone/iPad";
		if (ua.contains("Windows")) return "Windows";
		if (ua.contains("Mac OS X") || ua.contains("Macintosh")) return "Mac";
		if (ua.contains("CrOS")) return "ChromeOS";
		if (ua.contains("Linux")) return "Linux";
		return "Other";
	}

	public static String browser(String ua) {
		if (ua == null) return "Other";
		String app = app(ua);
		if (app != null) return app + " app";
		if (ua.contains("SamsungBrowser")) return "Samsung Internet";
		if (ua.contains("UCBrowser")) return "UC Browser";
		if (ua.contains("OPR/") || ua.contains("Opera")) return "Opera";
		if (ua.contains("Edg/")) return "Edge";
		if (ua.contains("Firefox/") || ua.contains("FxiOS")) return "Firefox";
		if (ua.contains("Chrome/") || ua.contains("CriOS")) return "Chrome";
		if (ua.contains("Safari/")) return "Safari";
		return "Other";
	}

	/**
	 * The page, without anything private: no query string except the category on the shop page, and the rider
	 * tracking secret hidden.
	 */
	static String cleanPath(String path) {
		if (path == null || path.isBlank()) return "/";
		String p = path.trim();
		String query = "";
		int q = p.indexOf('?');
		if (q >= 0) {
			String qs = p.substring(q + 1);
			p = p.substring(0, q);
			if (p.equals("/shop")) {
				for (String part : qs.split("&")) {
					if (part.startsWith("category=")) query = "?" + part;
				}
			}
		}
		int hash = p.indexOf('#');
		if (hash >= 0) p = p.substring(0, hash);
		if (!p.startsWith("/")) p = "/" + p;
		if (p.startsWith("/rider/track/")) p = "/rider/track/…";
		String out = p + query;
		return out.length() > 300 ? out.substring(0, 300) : out;
	}

	private static String cap(String s) {
		String t = s.replaceAll("[^a-z0-9 _-]", "");
		if (t.isEmpty()) return "Other";
		if (t.length() > 30) t = t.substring(0, 30);
		return Character.toUpperCase(t.charAt(0)) + t.substring(1);
	}
}
