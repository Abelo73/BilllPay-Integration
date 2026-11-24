package et.tenapay.shop.it;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

import et.tenapay.shop.seo.SeoController;

/** Search engines: the sitemap lists the store, and product and shop pages carry their own head and Google data. */
class SeoIntegrationTest extends IntegrationTest {

	static final String INDEX = """
			<!doctype html><html lang="en"><head>
			<meta property="og:title" content="Sodo Gebeya" />
			<meta property="og:image" content="https://example/og.jpg" />
			<meta property="og:image:width" content="1200" />
			<title>Sodo Gebeya: buy and sell in Wolaita Sodo</title>
			<meta name="description" content="The market" />
			</head><body><div id="root"></div></body></html>
			""";

	@Autowired
	JdbcTemplate jdbc;

	@Autowired
	SeoController seo;

	@Test
	void theSitemapAndAProductPageCarryWhatSearchEnginesNeed() {
		String tag = unique("seo");
		String seller = post("/api/auth/register", Map.of("fullName", "Seo Seller", "email", tag + "@it.test", "phone", "0911223344",
				"password", "Seo-pass-2026")).body().path("token").asString();
		String shopSlug = post("/api/seller/shop", Map.of("kind", "SHOP", "name", "Seo Shop " + tag, "phone", "0912345678", "area", "Arada"), seller)
				.body().path("slug").asString();
		jdbc.update("update shops set status = 'APPROVED' where slug = ?", shopSlug);
		long categoryId = jdbc.queryForObject("select id from categories where parent_id is null order by id limit 1", Long.class);
		Map<String, Object> req = new LinkedHashMap<>();
		req.put("name", "Handwoven basket <special> " + tag);
		req.put("description", "Strong basket \"handwoven\" in Wolaita.");
		req.put("categoryId", categoryId);
		req.put("price", new BigDecimal("650"));
		req.put("stock", 2);
		req.put("lowStockThreshold", 1);
		req.put("active", true);
		req.put("negotiable", true);
		String slug = post("/api/seller/products", req, seller).body().path("product").path("slug").asString();

		Res map = get("/api/seo/sitemap.xml");
		assertThat(map.status()).isEqualTo(200);
		assertThat(map.raw()).contains("<urlset").contains("/product/" + slug + "</loc>").contains("/shops/" + shopSlug + "</loc>")
				.contains("/shop?category=").contains("/about</loc>");

		SeoController.Head head = seo.product(slug);
		assertThat(head).isNotNull();
		assertThat(head.title()).startsWith("Handwoven basket <special>").contains("ETB 650").endsWith("| Sodo Gebeya");
		assertThat(head.description()).contains("ETB 650 (negotiable)").contains("Arada, Wolaita Sodo").contains("Sold by Seo Shop");
		String html = seo.inject(INDEX, head);
		assertThat(html).contains("<title>Handwoven basket &lt;special&gt;").doesNotContain("<special>")
				.contains("<meta name=\"description\" content=\"ETB 650 (negotiable)")
				.contains("<meta property=\"og:type\" content=\"product\" />")
				.contains("<link rel=\"canonical\" href=\"").contains("/product/" + slug + "\" />")
				.contains("\\u003cspecial\\u003e").contains("\"@type\":\"Product\"").contains("\"priceCurrency\":\"ETB\"").contains("\"price\":\"650\"")
				.contains("https://schema.org/InStock").contains("https://schema.org/NewCondition")
				.containsOnlyOnce("<title>");

		SeoController.Head store = seo.shop(shopSlug);
		assertThat(store.title()).isEqualTo("Seo Shop " + tag + " · Arada | Sodo Gebeya");
		assertThat(seo.inject(INDEX, store)).contains("\"@type\":\"Store\"").contains("\"addressLocality\":\"Wolaita Sodo\"");

		// hidden products and unknown pages are not described (nginx then serves the plain page)
		jdbc.update("update products set active = false where slug = ?", slug);
		assertThat(seo.product(slug)).isNull();
		assertThat(get("/api/seo/page?path=/product/nope-" + tag).status()).isEqualTo(404);
	}
}
