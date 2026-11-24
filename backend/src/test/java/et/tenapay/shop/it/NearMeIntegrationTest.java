package et.tenapay.shop.it;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

import tools.jackson.databind.JsonNode;

/** "Near me": shop pins (or the area's point), distance filter, nearest first, and the privacy rounding. */
class NearMeIntegrationTest extends IntegrationTest {

	@Autowired
	JdbcTemplate jdbc;

	private String seller(String kind, String name, String area) {
		String token = post("/api/auth/register", Map.of("fullName", "Near " + name, "email", unique("near") + "@it.test", "phone", "0911223344",
				"password", "Near-me-pass-2026")).body().path("token").asString();
		Res shop = post("/api/seller/shop", Map.of("kind", kind, "name", name, "phone", "0912345678", "area", area), token);
		assertThat(shop.status()).as(shop.raw()).isEqualTo(200);
		jdbc.update("update shops set status = 'APPROVED' where slug = ?", shop.body().path("slug").asString());
		return token;
	}

	private void product(String token, String name) {
		long categoryId = jdbc.queryForObject("select id from categories where parent_id is null order by id limit 1", Long.class);
		Map<String, Object> req = new LinkedHashMap<>();
		req.put("name", name);
		req.put("categoryId", categoryId);
		req.put("price", new BigDecimal("600"));
		req.put("stock", 1);
		req.put("lowStockThreshold", 1);
		req.put("active", true);
		Res r = post("/api/seller/products", req, token);
		assertThat(r.status()).as(r.raw()).isEqualTo(200);
	}

	@Test
	void nearbyItemsComeFirstAndFarOnesAreFilteredOut() {
		String tag = unique("geo");
		String near = seller("SHOP", "Near Shop " + tag, "Arada");
		String far = seller("INDIVIDUAL", "Far Seller " + tag, "Arada");
		String areaOnly = seller("SHOP", "Area Shop " + tag, "Merkato area");
		product(near, "Near basket " + tag);
		product(far, "Far basket " + tag);
		product(areaOnly, "Area basket " + tag);

		// the shop without its own pin sits at its area's point
		JsonNode a = get("/api/seller/shop", areaOnly).body();
		assertThat(a.path("lat").asDouble()).isCloseTo(6.8605, within(0.0001));
		assertThat(a.path("locationPinned").asBoolean()).isFalse();

		assertThat(put("/api/seller/shop/location", Map.of("lat", 6.8562, "lng", 37.7574, "exact", false), near).status()).isEqualTo(200);
		assertThat(put("/api/seller/shop/location", Map.of("lat", 6.9300, "lng", 37.7600, "exact", false), far).status()).isEqualTo(200);
		Res outside = put("/api/seller/shop/location", Map.of("lat", 51.5, "lng", -0.12, "exact", false), near);
		assertThat(outside.status()).isEqualTo(400);

		// a buyer near Arada: within 3 km, nearest first
		JsonNode list = get("/api/products?q=" + tag + "&lat=6.85&lng=37.75&radiusKm=3&sort=nearest").body().path("content");
		assertThat(list).hasSize(2);
		assertThat(list.get(0).path("name").asString()).startsWith("Near basket");
		assertThat(list.get(1).path("name").asString()).startsWith("Area basket");

		// no radius: everything, still nearest first, the far one last
		JsonNode all = get("/api/products?q=" + tag + "&lat=6.85&lng=37.75&sort=nearest").body().path("content");
		assertThat(all).hasSize(3);
		assertThat(all.get(2).path("name").asString()).startsWith("Far basket");

		// privacy: a shop is rounded to about 150 m, a "just me" seller to about 500 m
		JsonNode nearItem = list.get(0);
		assertThat(nearItem.path("lat").asDouble()).isCloseTo(6.8565, within(0.0001)).isNotEqualTo(6.8562);
		JsonNode farItem = all.get(2);
		assertThat(Math.abs(farItem.path("lat").asDouble() / 0.005 - Math.round(farItem.path("lat").asDouble() / 0.005))).isLessThan(1e-6);

		// exact on: the precise pin
		put("/api/seller/shop/location", Map.of("lat", 6.8562, "lng", 37.7574, "exact", true), near);
		JsonNode exact = get("/api/products?q=Near%20basket%20" + tag).body().path("content").get(0);
		assertThat(exact.path("lat").asDouble()).isCloseTo(6.8562, within(0.000001));
	}
}
