package et.tenapay.shop.it;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.HashMap;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

import tools.jackson.databind.JsonNode;

/** Help: a reset ends a lock, a blocked person can ask for help, the team sees the account and closes the request. */
class SupportIntegrationTest extends IntegrationTest {

	@Autowired
	JdbcTemplate jdbc;

	@Test
	void aBlockedPersonAsksForHelpAndTheTeamSeesTheirAccount() {
		String email = unique("blocked") + "@it.test";
		post("/api/auth/register", Map.of("fullName", "Blocked Person", "email", email, "phone", "0911223344", "password", "Blocked-pass-2026"));
		jdbc.update("update users set enabled = false where email = ?", email);

		Map<String, Object> req = new HashMap<>(Map.of("topic", "BLOCKED", "fullName", "Blocked Person", "phone", "0912 345 678", "email", email.toUpperCase(),
				"message", "Please check my account"));
		Res sent = post("/api/support", req);
		assertThat(sent.status()).as(sent.raw()).isEqualTo(200);
		assertThat(post("/api/support", Map.of("topic", "OTHER", "fullName", "X", "phone", "123")).status()).isEqualTo(400);

		JsonNode list = get("/api/admin/support", adminToken()).body();
		JsonNode mine = null;
		for (JsonNode r : list.path("requests")) if (email.equals(r.path("email").asString())) mine = r;
		assertThat(mine).isNotNull();
		assertThat(mine.path("phone").asString()).isEqualTo("+251912345678");
		assertThat(mine.path("account_name").asString()).isEqualTo("Blocked Person");
		assertThat(mine.path("account_enabled").asBoolean()).isFalse();

		assertThat(post("/api/admin/support/" + mine.path("id").asLong() + "/done", Map.of("note", "Called, unblocked"), adminToken()).status()).isEqualTo(200);
		assertThat(jdbc.queryForObject("select status from support_requests where id = ?", String.class, mine.path("id").asLong())).isEqualTo("DONE");
		assertThat(get("/api/admin/support", shopperToken()).status()).isIn(401, 403);
	}
}
