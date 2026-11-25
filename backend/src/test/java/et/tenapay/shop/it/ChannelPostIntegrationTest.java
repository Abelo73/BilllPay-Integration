package et.tenapay.shop.it;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.Map;

import org.junit.jupiter.api.Test;

import tools.jackson.databind.JsonNode;

/** Sodo Gebeya's channel on the website: admins write posts, everyone reads them, only admins write. */
class ChannelPostIntegrationTest extends IntegrationTest {

	private Map<String, Object> form(String title) {
		Map<String, Object> m = new LinkedHashMap<>();
		m.put("title", title);
		m.put("body", "Price: 8,500 ETB\nSize: 38, 39, 40");
		m.put("price", new BigDecimal("8500"));
		m.put("sizes", "38, 39, 40");
		m.put("phones", "+251911368274");
		m.put("handle", "@sodo_shop");
		m.put("link", "https://t.me/sodogebeya");
		m.put("footer", "Buy and sell in Wolaita Sodo");
		m.put("tags", "#Nike #Unisex");
		return m;
	}

	@Test
	void adminPublishesAndEveryoneReadsNewestFirst() {
		String admin = adminToken();
		Res first = post("/api/admin/posts", form(unique("Nike Dunk")), admin);
		assertThat(first.status()).as(first.raw()).isEqualTo(200);
		long firstId = first.body().path("id").asLong();
		assertThat(first.body().path("price").decimalValue()).isEqualByComparingTo("8500");
		assertThat(first.body().path("images").size()).isZero();

		Res second = post("/api/admin/posts", form(unique("Air Jordan 1")), admin);
		long secondId = second.body().path("id").asLong();

		// public: no login needed, newest first
		JsonNode feed = get("/api/posts?size=2").body();
		assertThat(feed.get(0).path("id").asLong()).isEqualTo(secondId);
		assertThat(feed.get(1).path("id").asLong()).isEqualTo(firstId);
		JsonNode older = get("/api/posts?before=" + secondId + "&size=5").body();
		assertThat(older.get(0).path("id").asLong()).isEqualTo(firstId);

		JsonNode one = get("/api/posts/" + firstId).body();
		assertThat(one.path("handle").asString()).isEqualTo("@sodo_shop");
		assertThat(get("/api/posts/999999").status()).isEqualTo(404);
	}

	@Test
	void onlyAdminsWriteAndDeletingRemovesThePost() {
		String admin = adminToken();
		String buyer = register("Plain Visitor", "0922000777");
		assertThat(post("/api/admin/posts", form("Nope"), buyer).status()).isIn(401, 403);

		long id = post("/api/admin/posts", form(unique("Temporary")), admin).body().path("id").asLong();
		assertThat(delete("/api/admin/posts/" + id, admin).status()).isEqualTo(200);
		assertThat(get("/api/posts/" + id).status()).isEqualTo(404);
	}

	private String register(String name, String phone) {
		Res r = post("/api/auth/register", Map.of("fullName", name, "email", unique("visitor") + "@it.test", "phone", phone,
				"password", "Visitor-pass-2026"));
		assertThat(r.status()).as(r.raw()).isEqualTo(200);
		return r.text("token");
	}
}
