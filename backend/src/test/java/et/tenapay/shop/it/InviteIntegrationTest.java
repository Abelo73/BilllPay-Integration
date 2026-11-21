package et.tenapay.shop.it;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

/** Invite friends over real HTTP: a code, a new account credited once, the rules that stop cheating, the top inviters. */
class InviteIntegrationTest extends IntegrationTest {

	@Autowired
	JdbcTemplate jdbc;

	private String signUp(String fullName) {
		Res r = post("/api/auth/register", Map.of("fullName", fullName, "email", unique("inv") + "@it.test",
				"phone", "0911223344", "password", "Invite-pass-2026"));
		assertThat(r.status()).as(r.raw()).isEqualTo(200);
		return r.body().path("token").asString();
	}

	@Test
	void aNewAccountFromALinkIsCreditedOnceAndTheTopInvitersShowShortNames() {
		String abebe = signUp("Abebe Kebede " + unique("x"));
		Res mine = get("/api/me/invites", abebe);
		assertThat(mine.status()).as(mine.raw()).isEqualTo(200);
		String code = mine.body().path("code").asString();
		assertThat(code).hasSize(7).matches("[A-Z2-9]+");
		assertThat(get("/api/me/invites", abebe).body().path("code").asString()).as("the same code every time").isEqualTo(code);

		String hana = signUp("Hana Tesfaye");
		Res claim = post("/api/me/invites/claim", Map.of("code", code.toLowerCase()), hana);
		assertThat(claim.body().path("credited").asBoolean()).as(claim.raw()).isTrue();
		Res again = post("/api/me/invites/claim", Map.of("code", code), hana);
		assertThat(again.body().path("credited").asBoolean()).isFalse();
		assertThat(again.body().path("reason").asString()).isEqualTo("ALREADY_INVITED");

		Res after = get("/api/me/invites", abebe);
		assertThat(after.body().path("joined").asLong()).isEqualTo(1);
		assertThat(after.body().path("joinedThisMonth").asLong()).isEqualTo(1);
		assertThat(after.body().path("recent").get(0).path("name").asString()).isEqualTo("Hana T.");

		Res board = get("/api/invites/leaderboard?period=all", abebe);
		assertThat(board.status()).isEqualTo(200);
		assertThat(board.raw()).doesNotContain("Kebede").doesNotContain("@it.test").doesNotContain("0911");
		boolean meListed = false;
		for (var row : board.body()) {
			if (row.path("me").asBoolean()) {
				meListed = true;
				assertThat(row.path("name").asString()).startsWith("Abebe ").endsWith(".");
			}
		}
		assertThat(meListed).as("the inviter sees themselves on the board").isTrue();
	}

	@Test
	void noCreditForYourselfAnOldAccountOrAnUnknownCode() {
		String selam = signUp("Selam Haile");
		String code = get("/api/me/invites", selam).body().path("code").asString();
		assertThat(post("/api/me/invites/claim", Map.of("code", code), selam).body().path("reason").asString()).isEqualTo("SELF");

		String old = signUp("Old Customer");
		String oldId = get("/api/me", old).body().path("id").asString();
		jdbc.update("update users set created_at = now() - interval '30 days' where id = ?::uuid", oldId);
		assertThat(post("/api/me/invites/claim", Map.of("code", code), old).body().path("reason").asString()).isEqualTo("NOT_NEW");

		String fresh = signUp("New Person");
		assertThat(post("/api/me/invites/claim", Map.of("code", "NOPE999"), fresh).body().path("reason").asString()).isEqualTo("NOT_FOUND");
		assertThat(get("/api/me/invites", selam).body().path("joined").asLong()).isZero();
	}

	@Test
	void onlyTheTeamSeesFullNamesAndContacts() {
		String customer = signUp("Curious Customer");
		assertThat(get("/api/admin/invites", customer).status()).isEqualTo(403);
		assertThat(get("/api/me/invites").status()).as("signed out").isEqualTo(401);
		Res admin = get("/api/admin/invites", adminToken());
		assertThat(admin.status()).as(admin.raw()).isEqualTo(200);
		assertThat(admin.body().path("totals").has("joined")).isTrue();
	}
}
