package et.tenapay.shop.it;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Map;

import org.junit.jupiter.api.Test;

import tools.jackson.databind.JsonNode;

/** Support chat: the customer and the Sodo Gebeya team. Each side sees only its own thread; staff emails stay hidden. */
class SupportChatIntegrationTest extends IntegrationTest {

	private static String phone() {
		return "0933" + (100000 + (int) (Math.random() * 899999));
	}

	private String register(String name, String email) {
		Res r = post("/api/auth/register", Map.of("fullName", name, "email", email, "phone", phone(), "password", "Support-pass-2026"));
		assertThat(r.status()).as(r.raw()).isEqualTo(200);
		return r.text("token");
	}

	@Test
	void teamWritesToTheRightCustomerAndStaffEmailStaysHidden() {
		String admin = adminToken();
		String writer = register("Mekdes Writer", unique("writer") + "@it.test");
		String target = register("Yared Target", unique("target") + "@it.test");
		String targetEmail = get("/api/me", target).body().path("email").asString();

		// the first customer writes in their own thread
		Res first = post("/api/support/messages", Map.of("text", "Hello, I need help with my order"), writer);
		assertThat(first.status()).as(first.raw()).isEqualTo(200);
		assertThat(first.body().path("fromTeam").asBoolean()).isFalse();

		// staff open the chat of the second customer by email and reply
		Res opened = post("/api/admin/support/threads", Map.of("email", targetEmail), admin);
		assertThat(opened.status()).as(opened.raw()).isEqualTo(200);
		long threadId = opened.body().path("customer").path("id").asLong();
		Res sent = post("/api/admin/support/threads/" + threadId + "/messages", Map.of("text", "Thanks for writing, we are looking into it."), admin);
		assertThat(sent.status()).as(sent.raw()).isEqualTo(200);
		assertThat(sent.body().path("fromTeam").asBoolean()).isTrue();
		assertThat(sent.body().path("staffEmail").asString()).isNotBlank();

		// the target sees the team's reply, and it is unread for them
		assertThat(get("/api/support/unread", target).body().path("unread").asLong()).isEqualTo(1);
		JsonNode seen = get("/api/support", target).body();
		assertThat(seen.path("messages").size()).isEqualTo(1);
		assertThat(seen.path("messages").get(0).path("fromTeam").asBoolean()).isTrue();
		assertThat(seen.toString()).doesNotContain("staffEmail");
		assertThat(get("/api/support/unread", target).body().path("unread").asLong()).isEqualTo(0);

		// the writer sees only their own message, never the target's reply
		JsonNode mine = get("/api/support", writer).body();
		assertThat(mine.path("messages").size()).isEqualTo(1);
		assertThat(mine.path("messages").get(0).path("body").asString()).contains("Hello");
		assertThat(mine.toString()).doesNotContain("staffEmail");
	}

	@Test
	void rolesEmptyMessagesAndUnknownAccountsAreRefused() {
		String admin = adminToken();
		String buyer = register("Roles Buyer", unique("roles") + "@it.test");
		assertThat(post("/api/support/messages", Map.of("text", "   "), buyer).status()).isEqualTo(400);
		// customers cannot use the team side
		assertThat(get("/api/admin/support/threads", buyer).status()).isNotEqualTo(200);
		assertThat(post("/api/admin/support/threads", Map.of("email", "nobody-" + unique("x") + "@it.test"), admin).status())
				.isEqualTo(404);
		// not signed in
		assertThat(get("/api/support").status()).isEqualTo(401);
	}
}
