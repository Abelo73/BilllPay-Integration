package et.tenapay.shop.it;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

import tools.jackson.databind.JsonNode;

/** A channel post is also a shop item: sold by Sodo Gebeya, always available, hidden (not deleted) when the post goes. */
class PostShopItemIntegrationTest extends IntegrationTest {

	@Autowired
	JdbcTemplate jdbc;

	private String admin;

	@BeforeEach
	void setUp() {
		admin = adminToken();
	}

	private String category() {
		JsonNode cats = post("/api/admin/categories", Map.of("name", unique("Shop Post Cat")), admin).body();
		long id = cats.get(cats.size() - 1).path("id").asLong();
		return jdbc.queryForObject("select slug from categories where id = ?", String.class, id);
	}

	private long newPost(String title, String category, BigDecimal price) {
		Map<String, Object> body = new LinkedHashMap<>();
		body.put("title", title);
		body.put("category", category);
		if (price != null) {
			body.put("price", price);
		}
		Res r = post("/api/admin/posts", body, admin);
		assertThat(r.status()).as(r.raw()).isEqualTo(200);
		return r.body().path("id").asLong();
	}

	@Test
	void postWithPriceBecomesAnAvailableShopItemInItsCategory() {
		String cat = category();
		String title = unique("Shop item");
		long post = newPost(title, cat, new BigDecimal("1500.00"));

		Map<String, Object> row = jdbc.queryForMap(
				"select p.shop_id, p.active, p.stock, p.price, p.specs, c.slug from products p "
						+ "join categories c on c.id = p.category_id where p.name = ?", title);
		assertThat(row.get("shop_id")).isNull();
		assertThat((Boolean) row.get("active")).isTrue();
		assertThat((Integer) row.get("stock")).isGreaterThan(0);
		assertThat(((BigDecimal) row.get("price")).compareTo(new BigDecimal("1500.00"))).isZero();
		assertThat(String.valueOf(row.get("specs"))).doesNotContain("askPrice");
		assertThat(row.get("slug")).isEqualTo(cat);

		Long linked = jdbc.queryForObject("select product_id from channel_posts where id = ?", Long.class, post);
		assertThat(linked).isNotNull();
	}

	@Test
	void postWithoutPriceIsAnAskForPriceItem() {
		String cat = category();
		String title = unique("Ask item");
		newPost(title, cat, null);
		String specs = jdbc.queryForObject("select specs from products where name = ?", String.class, title);
		assertThat(specs.replace(" ", "")).contains("\"askPrice\":true");
	}

	@Test
	void deletingThePostHidesItsShopItem() {
		String cat = category();
		String title = unique("Hide item");
		long post = newPost(title, cat, new BigDecimal("300.00"));
		assertThat(delete("/api/admin/posts/" + post, admin).status()).isEqualTo(200);
		Boolean active = jdbc.queryForObject("select active from products where name = ?", Boolean.class, title);
		assertThat(active).isFalse();
	}
}
