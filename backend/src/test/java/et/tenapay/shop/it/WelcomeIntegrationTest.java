package et.tenapay.shop.it;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

import tools.jackson.databind.JsonNode;

/** A new customer gets one welcome note in their inbox (linking to /welcome); older accounts never do. */
class WelcomeIntegrationTest extends IntegrationTest {

	@Autowired
	JdbcTemplate jdbc;

	private long welcomes(String token) {
		JsonNode items = get("/api/me/inbox", token).body().path("items").path("content");
		long n = 0;
		for (JsonNode i : items) if ("/welcome".equals(i.path("link").asString())) n++;
		return n;
	}

	@Test
	void aNewAccountIsWelcomedOnceAndAnOldOneNever() {
		String email = unique("welcome") + "@it.test";
		String token = post("/api/auth/register", Map.of("fullName", "Hana Welcome", "email", email, "phone", "0911223344",
				"password", "Welcome-pass-2026")).body().path("token").asString();
		assertThat(welcomes(token)).isEqualTo(1);
		JsonNode first = get("/api/me/inbox", token).body().path("items").path("content").get(0);
		assertThat(first.path("title").asString()).contains("Welcome to Sodo Gebeya");
		assertThat(first.path("body").asString()).contains("Selam Hana").contains("Abel Adisu").contains("Ruth");

		String again = post("/api/auth/login", Map.of("email", email, "password", "Welcome-pass-2026")).body().path("token").asString();
		assertThat(welcomes(again)).as("signing in again adds nothing").isEqualTo(1);

		String oldEmail = unique("old") + "@it.test";
		post("/api/auth/register", Map.of("fullName", "Old Member", "email", oldEmail, "phone", "0911223344", "password", "Old-member-2026"));
		jdbc.update("delete from inbox_items where user_id = (select id from users where email = ?)", oldEmail);
		jdbc.update("update users set created_at = now() - interval '30 days' where email = ?", oldEmail);
		String old = post("/api/auth/login", Map.of("email", oldEmail, "password", "Old-member-2026")).body().path("token").asString();
		assertThat(welcomes(old)).isZero();
	}
}
