package et.tenapay.shop.seo;

import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import et.tenapay.shop.media.MediaProperties;
import tools.jackson.databind.ObjectMapper;

/**
 * Search engines and link previews (Google, Telegram, Facebook, WhatsApp).
 * <ul>
 * <li>{@code /sitemap.xml} (nginx sends it here): the main pages, every category, every product and shop in the store.</li>
 * <li>Product and shop pages: nginx asks for the page here first; it is the website's own index.html with that
 * product's or shop's title, description, photo, address and Google's structured data (price, stock, condition) put in
 * the head, so crawlers that don't run the page's code still see them. If anything fails, nginx serves the plain page.</li>
 * </ul>
 */
@RestController
public class SeoController {

	private static final DateTimeFormatter DAY = DateTimeFormatter.ISO_LOCAL_DATE.withZone(ZoneOffset.UTC);
	private static final List<String> STATIC_PAGES = List.of("/", "/shop", "/categories", "/services", "/work", "/sell", "/about",
			"/help", "/invite", "/privacy");
	/** The work-from-home guides (frontend/src/lib/remote-sites.ts and lib/remote/); add new guides here too. */
	private static final List<String> WORK_FROM_HOME_PAGES = List.of(
			"/work/remote",
			"/work/remote/upwork",
			"/work/remote/fiverr",
			"/work/remote/italki",
			"/work/remote/andela",
			"/work/remote/afriwork",
			"/work/remote/freelancer",
			"/work/remote/peopleperhour",
			"/work/remote/guru",
			"/work/remote/contra",
			"/work/remote/toptal",
			"/work/remote/99designs",
			"/work/remote/turing",
			"/work/remote/arc-dev",
			"/work/remote/wellfound",
			"/work/remote/we-work-remotely",
			"/work/remote/remote-ok",
			"/work/remote/remotive",
			"/work/remote/working-nomads",
			"/work/remote/himalayas",
			"/work/remote/jobgether",
			"/work/remote/linkedin-jobs",
			"/work/remote/preply",
			"/work/remote/amazingtalker",
			"/work/remote/telus-digital-ai",
			"/work/remote/proz",
			"/work/remote/translatorscafe",
			"/work/remote/smartcat",
			"/work/remote/ethiojobs",
			"/work/remote/hahu-jobs",
			"/work/remote/geez-jobs",
			"/work/remote/effoysira",
			"/work/remote/appen", "/work/remote/clickworker", "/work/remote/dribbble", "/work/remote/fuzu", "/work/remote/gotranscript", "/work/remote/kaggle", "/work/remote/metbaber", "/work/remote/topcoder",
			"/work/remote/upwork/choose-your-lane",
			"/work/remote/upwork/profile",
			"/work/remote/upwork/find-jobs",
			"/work/remote/upwork/proposal",
			"/work/remote/upwork/first-client",
			"/work/remote/upwork/do-the-work",
			"/work/remote/upwork/reviews-and-rate");
	/** Where index.html comes from (the frontend container); blank = this feature is off (nginx serves the page). */
	private final String indexUrl;
	private final String base;
	private final JdbcTemplate jdbc;
	private final MediaProperties media;
	private final ObjectMapper json;
	private final et.tenapay.shop.remote.RemoteSitesService remoteSites;
	private final et.tenapay.shop.config.Features features;
	private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build();
	private volatile String cachedIndex;
	private volatile Instant cachedAt = Instant.EPOCH;

	public SeoController(@Value("${app.seo.index-url:}") String indexUrl, @Value("${app.public-base-url:}") String base, JdbcTemplate jdbc,
			MediaProperties media, ObjectMapper json, et.tenapay.shop.remote.RemoteSitesService remoteSites, et.tenapay.shop.config.Features features) {
		this.remoteSites = remoteSites;
		this.features = features;
		this.indexUrl = indexUrl;
		this.base = base.replaceAll("/+$", "");
		this.jdbc = jdbc;
		this.media = media;
		this.json = json;
	}

	// ------------------------------------------------------------------ sitemap

	@GetMapping(value = "/api/seo/sitemap.xml", produces = MediaType.APPLICATION_XML_VALUE)
	public ResponseEntity<String> sitemap() {
		StringBuilder x = new StringBuilder("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n");
		boolean workFromHome = features.on(et.tenapay.shop.config.Features.WORK_FROM_HOME);
		List<String> guides = WORK_FROM_HOME_PAGES.stream()
				.filter(p -> workFromHome && (p.equals("/work/remote") || remoteSites.visible(p.split("/")[3]))).toList();
		for (String p : java.util.stream.Stream.concat(STATIC_PAGES.stream(), guides.stream()).toList()) {
			url(x, p, null, p.equals("/") ? "1.0" : "0.6");
		}
		jdbc.query("select slug from categories where active = true order by sort_order, id",
				(rs) -> { url(x, "/shop?category=" + rs.getString(1), null, "0.7"); });
		jdbc.query("""
				select p.slug, p.updated_at from products p join categories c on c.id = p.category_id left join shops s on s.id = p.shop_id
				where p.active = true and c.active = true and p.blocked_reason is null and (s.id is null or s.status = 'APPROVED')
				order by p.updated_at desc limit 45000
				""", (rs) -> { url(x, "/product/" + rs.getString(1), rs.getTimestamp(2), "0.8"); });
		jdbc.query("select slug, updated_at from shops where status = 'APPROVED' order by updated_at desc limit 4000",
				(rs) -> { url(x, "/shops/" + rs.getString(1), rs.getTimestamp(2), "0.7"); });
		x.append("</urlset>\n");
		return ResponseEntity.ok().cacheControl(CacheControl.maxAge(Duration.ofHours(1)).cachePublic()).body(x.toString());
	}

	private void url(StringBuilder x, String path, Timestamp modified, String priority) {
		x.append("  <url><loc>").append(xml(base + path)).append("</loc>");
		if (modified != null) {
			x.append("<lastmod>").append(DAY.format(modified.toInstant())).append("</lastmod>");
		}
		x.append("<priority>").append(priority).append("</priority></url>\n");
	}

	// ------------------------------------------------------------------ pages with their own head

	/** The page for {@code X-Seo-Path} (from nginx) or {@code path}; 404 = not a product or shop we know (nginx falls back). */
	@GetMapping(value = "/api/seo/page", produces = MediaType.TEXT_HTML_VALUE)
	public ResponseEntity<String> page(@RequestHeader(value = "X-Seo-Path", required = false) String header,
			@RequestParam(required = false) String path) {
		String p = header != null ? header : path;
		if (p == null) {
			return ResponseEntity.notFound().build();
		}
		p = p.replaceAll("[?#].*$", "");
		Head head = null;
		Matcher m = Pattern.compile("^/product/([a-z0-9-]{1,200})/?$").matcher(p);
		if (m.matches()) {
			head = product(m.group(1));
		}
		m = Pattern.compile("^/shops/([a-z0-9-]{1,200})/?$").matcher(p);
		if (m.matches()) {
			head = shop(m.group(1));
		}
		String index = index();
		if (head == null || index == null) {
			return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
		}
		return ResponseEntity.ok().cacheControl(CacheControl.maxAge(Duration.ofMinutes(5)).cachePublic()).body(inject(index, head));
	}

	public record Head(String title, String description, String image, String path, String type, Map<String, Object> ld) {
	}

	public Head product(String slug) {
		List<Map<String, Object>> rows = jdbc.queryForList("""
				select p.name, p.slug, p.description, p.price, p.currency, p.stock - p.reserved as available, p.image_url,
				  p.item_condition, p.negotiable, p.specs::text as specs, c.name as category, s.name as shop_name, s.slug as shop_slug, coalesce(p.area, s.area) as area
				from products p join categories c on c.id = p.category_id left join shops s on s.id = p.shop_id
				where p.slug = ? and p.active = true and c.active = true and p.blocked_reason is null and (s.id is null or s.status = 'APPROVED')
				""", slug);
		if (rows.isEmpty()) {
			return null;
		}
		Map<String, Object> r = rows.get(0);
		String name = (String) r.get("name");
		BigDecimal price = (BigDecimal) r.get("price");
		String priceText = price.stripTrailingZeros().toPlainString();
		String per = et.tenapay.shop.catalog.CatalogController.ProductDto.pricePerOf((String) r.get("specs"));
		String perText = per == null ? "" : " / " + per.replaceFirst("(?i)^per ", "").toLowerCase(java.util.Locale.ROOT);
		String area = (String) r.get("area");
		String seller = r.get("shop_name") == null ? "Sodo Gebeya" : (String) r.get("shop_name");
		String desc = (String) r.get("description");
		String description = ("ETB " + priceText + perText + (Boolean.TRUE.equals(r.get("negotiable")) ? " (negotiable)" : "") + " · " + r.get("category")
				+ (area == null ? "" : " · " + area + ", Wolaita Sodo") + " · Sold by " + seller + ". "
				+ (desc == null ? "" : desc.replaceAll("\\s+", " ").trim())).trim();
		List<String> images = new ArrayList<>(jdbc.queryForList("""
				select i.large_key from product_images i join products p on p.id = i.product_id where p.slug = ? order by i.position limit 5
				""", String.class, slug).stream().map(k -> abs(media.urlFor(k))).toList());
		if (images.isEmpty() && r.get("image_url") != null) {
			images.add(abs((String) r.get("image_url")));
		}
		String condition = r.get("item_condition") == null ? "NEW" : (String) r.get("item_condition");
		Map<String, Object> offer = new LinkedHashMap<>();
		offer.put("@type", "Offer");
		offer.put("url", base + "/product/" + slug);
		offer.put("priceCurrency", r.get("currency") == null ? "ETB" : r.get("currency"));
		offer.put("price", priceText);
		offer.put("availability", ((Number) r.get("available")).intValue() > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock");
		offer.put("itemCondition", "USED".equals(condition) || "LIKE_NEW".equals(condition) ? "https://schema.org/UsedCondition" : "https://schema.org/NewCondition");
		offer.put("seller", Map.of("@type", "Organization", "name", seller));
		if (area != null) {
			offer.put("areaServed", area + ", Wolaita Sodo, Ethiopia");
		}
		Map<String, Object> ld = new LinkedHashMap<>();
		ld.put("@context", "https://schema.org");
		ld.put("@type", "Product");
		ld.put("name", name);
		ld.put("description", cut(description, 500));
		if (!images.isEmpty()) {
			ld.put("image", images);
		}
		ld.put("sku", slug);
		ld.put("category", r.get("category"));
		ld.put("offers", offer);
		return new Head(name + " · ETB " + priceText + perText + " | Sodo Gebeya", cut(description, 300), images.isEmpty() ? null : images.get(0),
				"/product/" + slug, "product", ld);
	}

	public Head shop(String slug) {
		List<Map<String, Object>> rows = jdbc.queryForList("""
				select s.name, s.description, s.area, s.logo_key, s.cover_key,
				  (select count(*) from products p join categories c on c.id = p.category_id
				   where p.shop_id = s.id and p.active = true and c.active = true and p.blocked_reason is null) as products
				from shops s where s.slug = ? and s.status = 'APPROVED'
				""", slug);
		if (rows.isEmpty()) {
			return null;
		}
		Map<String, Object> r = rows.get(0);
		String name = (String) r.get("name");
		String area = (String) r.get("area");
		String about = (String) r.get("description");
		long count = ((Number) r.get("products")).longValue();
		String description = (name + (area == null ? " in Wolaita Sodo" : " in " + area + ", Wolaita Sodo") + " on Sodo Gebeya: " + count
				+ (count == 1 ? " item" : " items") + " for sale. " + (about == null ? "" : about.replaceAll("\\s+", " ").trim())).trim();
		String image = r.get("cover_key") != null ? abs(media.urlFor((String) r.get("cover_key")))
				: r.get("logo_key") != null ? abs(media.urlFor((String) r.get("logo_key"))) : null;
		Map<String, Object> address = new LinkedHashMap<>();
		address.put("@type", "PostalAddress");
		if (area != null) {
			address.put("streetAddress", area);
		}
		address.put("addressLocality", "Wolaita Sodo");
		address.put("addressRegion", "South Ethiopia");
		address.put("addressCountry", "ET");
		Map<String, Object> ld = new LinkedHashMap<>();
		ld.put("@context", "https://schema.org");
		ld.put("@type", "Store");
		ld.put("name", name);
		ld.put("url", base + "/shops/" + slug);
		ld.put("description", cut(description, 500));
		if (image != null) {
			ld.put("image", image);
		}
		if (r.get("logo_key") != null) {
			ld.put("logo", abs(media.urlFor((String) r.get("logo_key"))));
		}
		ld.put("address", address);
		return new Head(name + (area == null ? "" : " · " + area) + " | Sodo Gebeya", cut(description, 300), image, "/shops/" + slug, "website", ld);
	}

	/** index.html, from the frontend, kept 5 minutes. */
	private String index() {
		if (indexUrl == null || indexUrl.isBlank()) {
			return null;
		}
		if (cachedIndex != null && cachedAt.isAfter(Instant.now().minus(Duration.ofMinutes(5)))) {
			return cachedIndex;
		}
		try {
			HttpResponse<String> res = http.send(HttpRequest.newBuilder(URI.create(indexUrl)).timeout(Duration.ofSeconds(4)).build(),
					HttpResponse.BodyHandlers.ofString());
			if (res.statusCode() == 200 && res.body().contains("</head>")) {
				cachedIndex = res.body();
				cachedAt = Instant.now();
			}
		} catch (Exception e) {
			// keep the old copy if there is one; nginx serves the plain page otherwise
		} 
		return cachedIndex;
	}

	public String inject(String html, Head h) {
		String out = html;
		String url = base + h.path();
		out = out.replaceFirst("(?s)<title>.*?</title>", Matcher.quoteReplacement("<title>" + esc(h.title()) + "</title>"));
		out = meta(out, "name", "description", h.description());
		out = meta(out, "property", "og:title", h.title());
		out = meta(out, "property", "og:description", h.description());
		out = meta(out, "property", "og:url", url);
		out = meta(out, "property", "og:type", h.type());
		if (h.image() != null) {
			out = meta(out, "property", "og:image", h.image());
			out = out.replaceAll("<meta property=\"og:image:(width|height)\"[^>]*>\\s*", "");
		}
		out = out.replaceAll("<link rel=\"canonical\"[^>]*>\\s*", "");
		String ld;
		try {
			ld = json.writeValueAsString(h.ld()).replace("<", "\\u003c").replace(">", "\\u003e").replace("&", "\\u0026");
		} catch (Exception e) {
			ld = "{}";
		}
		String extra = "    <link rel=\"canonical\" href=\"" + esc(url) + "\" />\n    <script type=\"application/ld+json\">" + ld + "</script>\n  ";
		return out.replaceFirst("</head>", Matcher.quoteReplacement(extra + "</head>"));
	}

	/** Sets a meta tag's content, or adds the tag when the page has none. */
	private static String meta(String html, String attr, String key, String value) {
		String tag = "<meta " + attr + "=\"" + key + "\" content=\"" + esc(value) + "\" />";
		Pattern p = Pattern.compile("<meta " + attr + "=\"" + Pattern.quote(key) + "\"[^>]*>");
		Matcher m = p.matcher(html);
		if (m.find()) {
			return m.replaceFirst(Matcher.quoteReplacement(tag));
		}
		return html.replaceFirst("</head>", Matcher.quoteReplacement("    " + tag + "\n  </head>"));
	}

	private String abs(String u) {
		return u == null ? null : u.startsWith("http") ? u : base + (u.startsWith("/") ? u : "/" + u);
	}

	private static String cut(String s, int n) {
		return s.length() <= n ? s : s.substring(0, n - 1).replaceAll("\\s+\\S*$", "") + "…";
	}

	private static String esc(String s) {
		return s.replace("&", "&amp;").replace("\"", "&quot;").replace("<", "&lt;").replace(">", "&gt;");
	}

	private static String xml(String s) {
		return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;");
	}
}
