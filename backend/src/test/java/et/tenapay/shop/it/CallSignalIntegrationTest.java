package et.tenapay.shop.it;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import tools.jackson.databind.JsonNode;

/** In-app calls: the signal relay is for the two sides of a chat only, and only while the switch is on. */
class CallSignalIntegrationTest extends IntegrationTest {

	private String admin;
	private long categoryId;

	@BeforeEach
	void setUp() {
		admin = adminToken();
		JsonNode cats = post("/api/admin/categories", Map.of("name", unique("Call Sig Cat")), admin).body();
		categoryId = cats.get(cats.size() - 1).path("id").asLong();
	}

	private String customer(String name) {
		Res r = post("/api/auth/register", Map.of("fullName", name, "email", unique("sig") + "@it.test",
				"phone", "0966" + (100000 + (int) (Math.random() * 899999)), "password", "Call-pass-2026"));
		assertThat(r.status()).as(r.raw()).isEqualTo(200);
		return r.text("token");
	}

	private record Thread(String sellerToken, long conversationId) {
	}

	/** An approved shop with one product, and a buyer's chat about it. */
	private Thread chatAboutAProduct(String buyerToken) {
		String seller = customer("Kebede Seller");
		Res shop = post("/api/seller/shop", Map.of("kind", "SHOP", "name", unique("Kebede Shop"), "phone", "0912000555",
				"area", "Arada", "description", "Bags"), seller);
		assertThat(shop.status()).as(shop.raw()).isEqualTo(200);
		long shopId = shop.body().path("id").asLong();
		Map<String, Object> product = new LinkedHashMap<>();
		product.put("name", unique("Bag"));
		product.put("categoryId", categoryId);
		product.put("price", new BigDecimal("500.00"));
		product.put("stock", 3);
		product.put("lowStockThreshold", 1);
		product.put("active", true);
		Res p = post("/api/seller/products", product, seller);
		assertThat(p.status()).as(p.raw()).isEqualTo(200);
		assertThat(post("/api/admin/shops/" + shopId + "/decision", Map.of("status", "APPROVED"), admin).status()).isEqualTo(200);
		Res chat = post("/api/chats", Map.of("productId", p.body().path("product").path("id").asLong(), "text", "Hi"), buyerToken);
		assertThat(chat.status()).as(chat.raw()).isEqualTo(200);
		return new Thread(seller, chat.body().path("id").asLong());
	}

	private void calls(boolean on) {
		assertThat(put("/api/admin/features/calls_enabled", Map.of("value", on ? "true" : "false"), admin).status()).isEqualTo(200);
	}

	@Test
	void relayIsOffUntilTheSwitchIsOnAndOnlyForTheTwoSides() {
		String buyer = customer("Lemma Buyer");
		Thread t = chatAboutAProduct(buyer);
		String outsider = customer("Outside Person");
		try {
			calls(false);
			assertThat(post("/api/chats/" + t.conversationId() + "/call/signal", Map.of("type", "offer", "payload", "v=0"), buyer).status())
					.isNotEqualTo(204);

			calls(true);
			JsonNode config = get("/api/calls/config", buyer).body();
			assertThat(config.path("enabled").asBoolean()).isTrue();
			assertThat(config.path("iceServers").size()).isGreaterThan(0);

			// both sides of the chat may send
			assertThat(post("/api/chats/" + t.conversationId() + "/call/signal", Map.of("type", "offer", "payload", "v=0"), buyer).status())
					.isEqualTo(204);
			assertThat(post("/api/chats/" + t.conversationId() + "/call/signal", Map.of("type", "answer", "payload", "v=0"), t.sellerToken()).status())
					.isEqualTo(204);
			// a person outside the chat cannot relay into it
			assertThat(post("/api/chats/" + t.conversationId() + "/call/signal", Map.of("type", "ice", "payload", "{}"), outsider).status())
					.isEqualTo(404);
		} finally {
			calls(false);
		}
	}

	@Test
	void unknownTypesAndOversizedPayloadsAreRefused() {
		String buyer = customer("Mulu Buyer");
		Thread t = chatAboutAProduct(buyer);
		try {
			calls(true);
			assertThat(post("/api/chats/" + t.conversationId() + "/call/signal", Map.of("type", "video-bomb", "payload", ""), buyer).status())
					.isEqualTo(400);
			String huge = "x".repeat(17 * 1024);
			assertThat(post("/api/chats/" + t.conversationId() + "/call/signal", Map.of("type", "offer", "payload", huge), buyer).status())
					.isEqualTo(400);
			assertThat(post("/api/chats/" + t.conversationId() + "/call/signal", Map.of("type", "offer", "payload", "v=0"), "").status())
					.isNotEqualTo(204);
		} finally {
			calls(false);
		}
	}
}
