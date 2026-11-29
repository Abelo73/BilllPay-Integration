package et.tenapay.shop.it;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.LinkedHashMap;
import java.util.Map;

import org.junit.jupiter.api.Test;

import tools.jackson.databind.JsonNode;

/** Looks: staff add them, anyone reads them by style. Customers cannot add or remove looks. */
class LooksIntegrationTest extends IntegrationTest {

	private long newLook(String admin, String title, String style) {
		Map<String, Object> body = new LinkedHashMap<>();
		body.put("title", title);
		body.put("caption", "Everyday fit");
		body.put("style", style);
		Res r = post("/api/admin/looks", body, admin);
		assertThat(r.status()).as(r.raw()).isEqualTo(200);
		return r.body().path("id").asLong();
	}

	@Test
	void looksAreListedByStyleWithCounts() {
		String admin = adminToken();
		long men = newLook(admin, "Relaxed denim " + unique("m"), "men");
		newLook(admin, "Simple dress " + unique("w"), "women");

		JsonNode men2 = get("/api/looks?style=men&size=30").body();
		assertThat(men2.size()).isGreaterThan(0);
		for (JsonNode l : men2) {
			assertThat(l.path("style").asString()).isEqualTo("men");
			assertThat(l.path("styleAm").asString()).isEqualTo("ለወንዶች");
		}
		assertThat(men2.get(0).path("id").asLong()).isEqualTo(men);

		JsonNode counts = get("/api/looks/styles").body();
		boolean found = false;
		for (JsonNode c : counts) {
			if ("men".equals(c.path("key").asString())) {
				found = true;
				assertThat(c.path("count").asLong()).isGreaterThanOrEqualTo(1);
			}
		}
		assertThat(found).isTrue();

		assertThat(get("/api/looks/" + men).body().path("title").asString()).startsWith("Relaxed denim");
	}

	@Test
	void badStylesMissingItemsAndCustomersAreRefused() {
		String admin = adminToken();
		Map<String, Object> badStyle = new LinkedHashMap<>();
		badStyle.put("title", "Bad style " + unique("s"));
		badStyle.put("style", "sports");
		assertThat(post("/api/admin/looks", badStyle, admin).status()).isEqualTo(400);
		assertThat(get("/api/looks?style=sports").status()).isEqualTo(400);

		Map<String, Object> badProduct = new LinkedHashMap<>();
		badProduct.put("title", "Bad item " + unique("p"));
		badProduct.put("style", "casual");
		badProduct.put("productId", 999999999L);
		assertThat(post("/api/admin/looks", badProduct, admin).status()).isEqualTo(400);

		Res shopper = post("/api/auth/register", Map.of("fullName", "Look Shopper", "email", unique("look") + "@it.test",
				"phone", "0988" + (100000 + (int) (Math.random() * 899999)), "password", "Look-pass-2026"));
		assertThat(shopper.status()).as(shopper.raw()).isEqualTo(200);
		Map<String, Object> mine = new LinkedHashMap<>();
		mine.put("title", "Customer try " + unique("c"));
		mine.put("style", "work");
		assertThat(post("/api/admin/looks", mine, shopper.text("token")).status()).isNotEqualTo(200);
		assertThat(get("/api/looks/999999999").status()).isEqualTo(404);
	}
}
