package et.tenapay.shop.it;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

import tools.jackson.databind.JsonNode;

/** The team's Customers page: totals, filters (new, chatting, sellers), one person's activity, and no chat text. */
class PeopleAdminIntegrationTest extends IntegrationTest {

	@Autowired
	JdbcTemplate jdbc;

	private String signUp(String name, String email) {
		Res r = post("/api/auth/register", Map.of("fullName", name, "email", email, "phone", "0911223344", "password", "People-pass-2026"));
		assertThat(r.status()).as(r.raw()).isEqualTo(200);
		return r.body().path("token").asString();
	}

	private UUID idOf(String email) {
		return jdbc.queryForObject("select id from users where email = ?", UUID.class, email);
	}

	@Test
	void theTeamSeesWhoRegisteredWhoChatsAndWhoSellsButNotWhatTheySaid() {
		String tag = unique("p");
		String buyerEmail = tag + "-buyer@it.test";
		String sellerEmail = tag + "-seller@it.test";
		String buyer = signUp("Hana Buyer " + tag, buyerEmail);
		signUp("Selam Seller " + tag, sellerEmail);
		UUID buyerId = idOf(buyerEmail);
		UUID sellerId = idOf(sellerEmail);
		Long shopId = jdbc.queryForObject("insert into shops (owner_id, kind, name, slug, status) values (?, 'SHOP', ?, ?, 'APPROVED') returning id",
				Long.class, sellerId, "Selam Shop " + tag, "selam-" + tag);
		Long conv = jdbc.queryForObject("insert into conversations (buyer_id, shop_id) values (?, ?) returning id", Long.class, buyerId, shopId);
		jdbc.update("insert into chat_messages (conversation_id, sender_id, sender_role, kind, body) values (?, ?, 'BUYER', 'TEXT', 'secret words')", conv, buyerId);
		jdbc.update("insert into chat_messages (conversation_id, sender_id, sender_role, kind, body) values (?, ?, 'BUYER', 'TEXT', 'more words')", conv, buyerId);
		jdbc.update("insert into chat_messages (conversation_id, sender_id, sender_role, kind, body) values (?, ?, 'SELLER', 'TEXT', 'reply')", conv, sellerId);

		Res summary = get("/api/admin/people/summary?days=7", adminToken());
		assertThat(summary.status()).as(summary.raw()).isEqualTo(200);
		assertThat(summary.body().path("totals").path("new_customers").asLong()).isGreaterThanOrEqualTo(2);
		assertThat(summary.body().path("totals").path("chatting").asLong()).isGreaterThanOrEqualTo(2);
		assertThat(summary.body().path("topChatters").toString()).contains("Hana Buyer " + tag);
		assertThat(summary.body().path("mix").path("sellers").asLong()).isGreaterThanOrEqualTo(1);
		assertThat(summary.body().path("activeDaily").size()).as("the buyer and seller chatted today").isGreaterThanOrEqualTo(1);
		assertThat(summary.body().path("sources").toString()).contains("Not known");

		JsonNode chatting = get("/api/admin/people?filter=chatting&q=" + tag + "&sort=messages", adminToken()).body();
		assertThat(chatting.path("total").asLong()).isEqualTo(2);
		assertThat(chatting.path("content").get(0).path("full_name").asString()).isEqualTo("Hana Buyer " + tag);
		assertThat(chatting.path("content").get(0).path("messages_in_period").asLong()).isEqualTo(2);

		JsonNode sellers = get("/api/admin/people?filter=sellers&q=" + tag, adminToken()).body();
		assertThat(sellers.path("total").asLong()).isEqualTo(1);
		assertThat(sellers.path("content").get(0).path("shop_name").asString()).isEqualTo("Selam Shop " + tag);

		Res person = get("/api/admin/people/" + buyerId, adminToken());
		assertThat(person.status()).as(person.raw()).isEqualTo(200);
		JsonNode c = person.body().path("conversations").get(0);
		assertThat(c.path("other_party").asString()).isEqualTo("Selam Shop " + tag);
		assertThat(c.path("messages").asLong()).isEqualTo(3);
		assertThat(c.path("my_messages").asLong()).isEqualTo(2);
		assertThat(person.raw()).as("the team never sees chat text here").doesNotContain("secret words");
		assertThat(person.body().path("logins").size()).isGreaterThanOrEqualTo(1);

		assertThat(get("/api/admin/people/summary", buyer).status()).isIn(401, 403);
		assertThat(get("/api/admin/people/" + UUID.randomUUID(), adminToken()).status()).isEqualTo(404);
	}
}
