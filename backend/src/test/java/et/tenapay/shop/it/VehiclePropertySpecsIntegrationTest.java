package et.tenapay.shop.it;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

import et.tenapay.shop.seo.SeoController;
import tools.jackson.databind.JsonNode;

/** Cars and houses ask for their own details, and a rent shows its period after the price. */
class VehiclePropertySpecsIntegrationTest extends IntegrationTest {

	@Autowired
	JdbcTemplate jdbc;

	@Autowired
	SeoController seo;

	long category(String main, String sub) {
		return jdbc.queryForObject("""
				select c.id from categories c join categories m on m.id = c.parent_id
				where lower(m.name) = lower(?) and lower(c.name) = lower(?)""", Long.class, main, sub);
	}

	List<String> keys(long categoryId) {
		Res r = get("/api/categories/id/" + categoryId + "/fields");
		assertThat(r.status()).isEqualTo(200);
		return r.body().path("fields").valueStream().map(f -> f.path("key").asString()).toList();
	}

	@Test
	void carsAndHousesHaveTheirDetailsAndRentShowsPerMonth() {
		long cars = category("Vehicles", "Cars");
		assertThat(keys(cars)).contains("brand", "model", "year", "mileage", "fuel", "transmission", "plate", "papers");
		JsonNode model = get("/api/categories/id/" + cars + "/fields").body().path("fields").valueStream()
				.filter(f -> f.path("key").asString().equals("model")).findFirst().orElseThrow();
		assertThat(model.path("dependsOn").asString()).isEqualTo("brand");
		assertThat(model.path("options").path("Toyota").toString()).contains("Vitz");

		long rent = category("Property", "Houses for rent");
		assertThat(keys(rent)).startsWith("price_per").contains("type", "bedrooms", "bathrooms", "water", "electricity", "advance");
		assertThat(keys(category("Property", "Land & plots"))).contains("size", "papers", "use");
		assertThat(keys(category("Vehicles", "Bajaj (three-wheelers)"))).contains("fuel", "plate");

		String tag = unique("rent");
		String seller = post("/api/auth/register", Map.of("fullName", "Rent Owner", "email", tag + "@it.test", "phone", "0911223355",
				"password", "Rent-pass-2026")).body().path("token").asString();
		String shopSlug = post("/api/seller/shop", Map.of("kind", "INDIVIDUAL", "name", "Rent Owner " + tag, "phone", "0912345679", "area", "Arada"), seller)
				.body().path("slug").asString();
		jdbc.update("update shops set status = 'APPROVED' where slug = ?", shopSlug);

		Map<String, Object> specs = new LinkedHashMap<>();
		specs.put("price_per", "Per month");
		specs.put("type", "Condominium");
		specs.put("bedrooms", "2");
		specs.put("bathrooms", "Own bathroom inside");
		Map<String, Object> req = new LinkedHashMap<>();
		req.put("name", "Two bedroom condominium " + tag);
		req.put("description", "Near the university, own meter.");
		req.put("categoryId", rent);
		req.put("price", new BigDecimal("8000"));
		req.put("stock", 1);
		req.put("lowStockThreshold", 1);
		req.put("active", true);
		req.put("specs", specs);
		Res made = post("/api/seller/products", req, seller);
		assertThat(made.status()).as(made.raw()).isIn(200, 201);
		String slug = made.body().path("product").path("slug").asString();

		JsonNode page = get("/api/products?q=" + tag).body();
		JsonNode hit = page.path("content").valueStream().filter(p -> p.path("slug").asString().equals(slug)).findFirst().orElseThrow();
		assertThat(hit.path("pricePer").asString()).isEqualTo("Per month");
		assertThat(get("/api/products/" + slug).body().path("pricePer").asString()).isEqualTo("Per month");
		assertThat(seo.product(slug).title()).contains("ETB 8000 / month");

		// a required detail is still required: no "price is for" is refused
		specs.remove("price_per");
		req.put("name", "Another room " + tag);
		assertThat(post("/api/seller/products", req, seller).status()).isEqualTo(400);
	}
}
