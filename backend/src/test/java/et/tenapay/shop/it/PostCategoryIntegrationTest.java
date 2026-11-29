package et.tenapay.shop.it;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.LinkedHashMap;
import java.util.Map;

import org.junit.jupiter.api.Test;

import tools.jackson.databind.JsonNode;

/** Channel posts by category: the posts page filters by one category, the counts show how many posts each has. */
class PostCategoryIntegrationTest extends IntegrationTest {

	private long newPost(String admin, String title, String category) {
		Map<String, Object> body = new LinkedHashMap<>();
		body.put("title", title);
		body.put("category", category);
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
		String admin = adminToken();
		long shoe = newPost(admin, "Air shoe " + unique("a"), "shoes");
		newPost(admin, "Jacket " + unique("b"), "clothing");
		long plainOld = newPost(admin, "No category " + unique("c"), null);

		JsonNode shoes = get("/api/posts?category=shoes&size=30").body();
		assertThat(shoes.size()).isGreaterThan(0);
		for (JsonNode p : shoes) {
			assertThat(p.path("category").asString()).isEqualTo("shoes");
		}
		assertThat(shoes.get(0).path("id").asLong()).isEqualTo(shoe);

		JsonNode counts = get("/api/posts/categories").body();
		assertThat(count(counts, "shoes").path("count").asLong()).isGreaterThanOrEqualTo(1);
		assertThat(count(counts, "shoes").path("am").asString()).isEqualTo("ጫማ");
		assertThat(count(counts, "other").path("count").asLong()).isGreaterThanOrEqualTo(0);

		// a post without a category shows under "all" only
		JsonNode all = get("/api/posts?size=30").body();
		boolean found = false;
		for (JsonNode p : all) {
			if (p.path("id").asLong() == plainOld) {
				found = true;
				assertThat(p.path("category").isNull()).isTrue();
			}
		}
		assertThat(found).isTrue();
	}

	@Test
	void unknownCategoriesAreRefusedAndAdminCanChangeOne() {
		String admin = adminToken();
		Map<String, Object> bad = new LinkedHashMap<>();
		bad.put("title", "Bad " + unique("d"));
		bad.put("category", "cars");
		assertThat(post("/api/admin/posts", bad, admin).status()).isEqualTo(400);
		assertThat(get("/api/posts?category=cars").status()).isEqualTo(400);

		long id = newPost(admin, "Change me " + unique("e"), "home");
		assertThat(put("/api/admin/posts/" + id + "/category", Map.of("category", "beauty"), admin).body()
				.path("category").asString()).isEqualTo("beauty");
		assertThat(put("/api/admin/posts/" + id + "/category", Map.of("category", ""), admin).body()
				.path("category").isNull()).isTrue();

		String shopper = register();
		assertThat(put("/api/admin/posts/" + id + "/category", Map.of("category", "phones"), shopper).status()).isNotEqualTo(200);
	}

	private String register() {
		Res r = post("/api/auth/register", Map.of("fullName", "Post Shopper", "email", unique("pshop") + "@it.test",
				"phone", "0977" + (100000 + (int) (Math.random() * 899999)), "password", "Post-pass-2026"));
		assertThat(r.status()).as(r.raw()).isEqualTo(200);
		return r.text("token");
	}
}
