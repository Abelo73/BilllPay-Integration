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

/** Channel posts by shop category: the posts page filters by one category, and counts show how many posts each has. */
class PostCategoryIntegrationTest extends IntegrationTest {

	@Autowired
	JdbcTemplate jdbc;

	private String admin;

	@BeforeEach
	void setUp() {
		admin = adminToken();
	}

	/** A shop category with a unique name; returns its slug. */
	private String category() {
		JsonNode cats = post("/api/admin/categories", Map.of("name", unique("Post Cat")), admin).body();
		long id = cats.get(cats.size() - 1).path("id").asLong();
		return jdbc.queryForObject("select slug from categories where id = ?", String.class, id);
	}

	private long newPost(String title, String category) {
		Map<String, Object> body = new LinkedHashMap<>();
		body.put("title", title);
		body.put("price", new BigDecimal("900.00"));
		if (category != null) {
			body.put("category", category);
		}
		Res r = post("/api/admin/posts", body, admin);
		assertThat(r.status()).as(r.raw()).isEqualTo(200);
		return r.body().path("id").asLong();
	}

	private JsonNode count(JsonNode counts, String key) {
		for (JsonNode c : counts) {
			if (key.equals(c.path("key").asString())) {
				return c;
			}
		}
		throw new AssertionError("no category " + key);
	}

	@Test
	void postsFilterByCategoryAndCountsAreRight() {
		String shoes = category();
		String clothing = category();
		long shoe = newPost("Air shoe " + unique("a"), shoes);
		newPost("Jacket " + unique("b"), clothing);
		newPost("No category " + unique("c"), null);

		JsonNode shoeList = get("/api/posts?category=" + shoes + "&size=30").body();
		assertThat(shoeList.size()).isGreaterThan(0);
		for (JsonNode p : shoeList) {
			assertThat(p.path("category").asString()).isEqualTo(shoes);
		}
		assertThat(shoeList.get(0).path("id").asLong()).isEqualTo(shoe);

		JsonNode counts = get("/api/posts/categories").body();
		assertThat(count(counts, shoes).path("count").asLong()).isGreaterThanOrEqualTo(1);
		assertThat(count(counts, clothing).path("count").asLong()).isGreaterThanOrEqualTo(1);
	}

	@Test
	void unknownCategoriesAreRefusedAndAdminCanChangeOne() {
		Map<String, Object> bad = new LinkedHashMap<>();
		bad.put("title", "Bad " + unique("d"));
		bad.put("category", "no-such-category");
		assertThat(post("/api/admin/posts", bad, admin).status()).isEqualTo(400);
		assertThat(get("/api/posts?category=no-such-category").status()).isEqualTo(400);

		String first = category();
		String second = category();
		long id = newPost("Change me " + unique("e"), first);
		assertThat(put("/api/admin/posts/" + id + "/category", Map.of("category", second), admin).body()
				.path("category").asString()).isEqualTo(second);

		String shopper = register();
		assertThat(put("/api/admin/posts/" + id + "/category", Map.of("category", first), shopper).status()).isNotEqualTo(200);
	}

	private String register() {
		Res r = post("/api/auth/register", Map.of("fullName", "Post Shopper", "email", unique("pshop") + "@it.test",
				"phone", "0977" + (100000 + (int) (Math.random() * 899999)), "password", "Post-pass-2026"));
		assertThat(r.status()).as(r.raw()).isEqualTo(200);
		return r.text("token");
	}
}
