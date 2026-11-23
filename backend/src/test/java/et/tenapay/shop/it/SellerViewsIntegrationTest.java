package et.tenapay.shop.it;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

import tools.jackson.databind.JsonNode;

/** Free posting (no approval) when the switch is off, and the seller's views: shop page, each product, not their own. */
class SellerViewsIntegrationTest extends IntegrationTest {

	static final String PHONE_UA = "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36";

	@Autowired
	JdbcTemplate jdbc;

	private void visit(String path, UUID visitor, String token, String src) {
		Map<String, Object> body = new HashMap<>(Map.of("visitId", UUID.randomUUID(), "visitorId", visitor, "newVisitor", true, "kind", "PAGE", "path", path));
		if (src != null) body.put("src", src);
		Map<String, String> headers = new HashMap<>(Map.of("User-Agent", PHONE_UA, "X-Forwarded-For", "196.188.1.1"));
		if (token != null) headers.put("Authorization", "Bearer " + token);
		assertThat(postRaw("/api/visit", toJson(body), headers).status()).isEqualTo(204);
	}

	@Test
	void withApprovalOffAShopOpensAtOnceAndTheSellerSeesWhoLooked() {
		assertThat(put("/api/admin/features/shop_approval", Map.of("value", "false"), adminToken()).status()).isEqualTo(200);
		try {
			String seller = post("/api/auth/register", Map.of("fullName", "Views Seller", "email", unique("v") + "@it.test", "phone", "0911223344",
					"password", "Views-pass-2026")).body().path("token").asString();
			Res shop = post("/api/seller/shop", Map.of("kind", "SHOP", "name", unique("Views Shop"), "phone", "0912345678", "area", "Arada"), seller);
			assertThat(shop.status()).as(shop.raw()).isEqualTo(200);
			assertThat(shop.body().path("status").asString()).as("open at once, no approval").isEqualTo("APPROVED");
			String slug = shop.body().path("slug").asString();

			long categoryId = jdbc.queryForObject("select id from categories where parent_id is null order by id limit 1", Long.class);
			Map<String, Object> req = new LinkedHashMap<>();
			req.put("name", unique("Viewed basket"));
			req.put("categoryId", categoryId);
			req.put("price", new BigDecimal("450"));
			req.put("stock", 3);
			req.put("lowStockThreshold", 1);
			req.put("active", true);
			Res made = post("/api/seller/products", req, seller);
			assertThat(made.status()).as(made.raw()).isEqualTo(200);
			String productSlug = made.body().path("product").path("slug").asString();
			assertThat(get("/api/products/" + productSlug).status()).as("shown in the store straight away").isEqualTo(200);

			UUID a = UUID.randomUUID();
			UUID b = UUID.randomUUID();
			visit("/shops/" + slug, a, null, "telegram");
			visit("/product/" + productSlug, a, null, "telegram");
			visit("/product/" + productSlug, b, null, "qr");
			visit("/product/" + productSlug, UUID.randomUUID(), seller, null); // the seller's own look doesn't count

			Res views = get("/api/seller/stats/views?days=7", seller);
			assertThat(views.status()).as(views.raw()).isEqualTo(200);
			JsonNode t = views.body().path("totals");
			assertThat(t.path("views").asLong()).isEqualTo(3);
			assertThat(t.path("people").asLong()).isEqualTo(2);
			assertThat(t.path("shop_views").asLong()).isEqualTo(1);
			assertThat(t.path("product_views").asLong()).isEqualTo(2);
			JsonNode p = views.body().path("products").get(0);
			assertThat(p.path("slug").asString()).isEqualTo(productSlug);
			assertThat(p.path("views").asLong()).isEqualTo(2);
			assertThat(views.body().path("sources").toString()).contains("Telegram").contains("QR code");
		} finally {
			put("/api/admin/features/shop_approval", Map.of("value", "true"), adminToken());
		}
	}
}
