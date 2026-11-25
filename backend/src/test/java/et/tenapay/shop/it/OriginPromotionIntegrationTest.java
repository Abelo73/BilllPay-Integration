package et.tenapay.shop.it;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import tools.jackson.databind.JsonNode;

/** Where a shop ships from: the origin badge on its products and the home page sections (promotion). */
class OriginPromotionIntegrationTest extends IntegrationTest {

	private String admin;
	private long categoryId;

	@BeforeEach
	void setUp() {
		admin = adminToken();
		JsonNode cats = post("/api/admin/categories", Map.of("name", unique("Origin Cat")), admin).body();
		categoryId = cats.get(cats.size() - 1).path("id").asLong();
	}

	/** An approved shop that ships from abroad, with one product. Returns the product id. */
	private long abroadShop(String phone, String city) {
		Res reg = post("/api/auth/register", Map.of("fullName", "Dubai Seller", "email", unique("dubai") + "@it.test",
				"phone", phone, "password", "Origin-pass-2026"));
		assertThat(reg.status()).as(reg.raw()).isEqualTo(200);
		String token = reg.text("token");
		Map<String, Object> shop = new LinkedHashMap<>();
		shop.put("kind", "SHOP");
		shop.put("name", unique("Dubai Boutique"));
		shop.put("phone", phone);
		shop.put("area", "Arada");
		shop.put("description", "Watches");
		shop.put("origin", "ABROAD");
		shop.put("originCity", city);
		Res opened = post("/api/seller/shop", shop, token);
		assertThat(opened.status()).as(opened.raw()).isEqualTo(200);
		assertThat(opened.body().path("origin").asString()).isEqualTo("ABROAD");
		Map<String, Object> product = new LinkedHashMap<>();
		product.put("name", unique("Dubai watch"));
		product.put("categoryId", categoryId);
		product.put("price", new BigDecimal("3900.00"));
		product.put("stock", 4);
		product.put("lowStockThreshold", 1);
		product.put("active", true);
		Res p = post("/api/seller/products", product, token);
		assertThat(p.status()).as(p.raw()).isEqualTo(200);
		assertThat(post("/api/admin/shops/" + opened.body().path("id").asLong() + "/decision", Map.of("status", "APPROVED"), admin)
				.status()).isEqualTo(200);
		return p.body().path("product").path("id").asLong();
	}

	@Test
	void abroadShopShowsInItsOriginSectionWithItsCityBadge() {
		long productId = abroadShop("0912000888", "Dubai");

		Res section = get("/api/products/from/ABROAD");
		assertThat(section.status()).as(section.raw()).isEqualTo(200);
		JsonNode items = section.body();
		boolean found = false;
		for (JsonNode item : items) {
			if (item.path("id").asLong() == productId) {
				found = true;
				assertThat(item.path("seller").path("origin").asString()).isEqualTo("ABROAD");
				assertThat(item.path("seller").path("originCity").asString()).isEqualTo("Dubai");
			}
		}
		assertThat(found).as("the Dubai product is in the ABROAD section").isTrue();

		// the other sections do not show it
		for (JsonNode item : get("/api/products/from/ADDIS_ABABA").body()) {
			assertThat(item.path("id").asLong()).isNotEqualTo(productId);
		}
	}

	@Test
	void unknownOriginIsRejectedAndSodoShopsDefaultToSodo() {
		Res bad = get("/api/products/from/MARS");
		assertThat(bad.status()).isEqualTo(400);
		assertThat(bad.text("code")).isEqualTo("ORIGIN_UNKNOWN");

		Res sodo = get("/api/products/from/SODO");
		assertThat(sodo.status()).isEqualTo(200);
	}
}
