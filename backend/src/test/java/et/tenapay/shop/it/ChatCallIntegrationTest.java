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

/** The "Call" button in chat: buyer only, switch-controlled, logged in contact_reveals, shares the daily cap. */
class ChatCallIntegrationTest extends IntegrationTest {

	@Autowired
	JdbcTemplate jdbc;

	private String admin;
	private long categoryId;

	@BeforeEach
	void setUp() {
		admin = adminToken();
		JsonNode cats = post("/api/admin/categories", Map.of("name", unique("Call Cat")), admin).body();
		categoryId = cats.get(cats.size() - 1).path("id").asLong();
	}

	private String customer(String name, String phone) {
		Res r = post("/api/auth/register", Map.of("fullName", name, "email", unique("call") + "@it.test", "phone", phone,
				"password", "Call-pass-2026"));
		assertThat(r.status()).as(r.raw()).isEqualTo(200);
		return r.text("token");
	}

	private record Seller(String token, long productId, String shopName) {
	}

	private Seller seller(String shopPhone) {
		String token = customer("Abebe Seller", "0911000100");
		String name = unique("Abebe Shop");
		Res shop = post("/api/seller/shop", Map.of("kind", "SHOP", "name", name, "phone", shopPhone, "area", "Arada",
				"description", "Phones"), token);
		assertThat(shop.status()).as(shop.raw()).isEqualTo(200);
		long shopId = shop.body().path("id").asLong();
		Map<String, Object> product = new LinkedHashMap<>();
		product.put("name", unique("Phone case"));
		product.put("categoryId", categoryId);
		product.put("price", new BigDecimal("300.00"));
		product.put("stock", 5);
		product.put("lowStockThreshold", 1);
		product.put("active", true);
		Res p = post("/api/seller/products", product, token);
		assertThat(p.status()).as(p.raw()).isEqualTo(200);
		assertThat(post("/api/admin/shops/" + shopId + "/decision", Map.of("status", "APPROVED"), admin).status()).isEqualTo(200);
		return new Seller(token, p.body().path("product").path("id").asLong(), name);
	}

	private long start(String buyer, long productId) {
		Res r = post("/api/chats", Map.of("productId", productId, "text", "Is this still available?"), buyer);
		assertThat(r.status()).as(r.raw()).isEqualTo(200);
		return r.body().path("id").asLong();
	}

	@Test
	void buyerGetsTheNumberAndThePressIsLogged() {
		Seller s = seller("0912000777");
		String buyer = customer("Liya Buyer", "0922000777");
		long id = start(buyer, s.productId());
		Long before = jdbc.queryForObject("select count(*) from contact_reveals", Long.class);

		Res r = post("/api/chats/" + id + "/call", Map.of(), buyer);
		assertThat(r.status()).as(r.raw()).isEqualTo(200);
		assertThat(r.body().path("name").asString()).isEqualTo(s.shopName());
		assertThat(r.body().path("phone").asString()).isEqualTo("+251912000777");

		Long after = jdbc.queryForObject("select count(*) from contact_reveals", Long.class);
		assertThat(after).isEqualTo(before + 1);
	}

	@Test
	void sellerCannotUseTheBuyerCallButton() {
		Seller s = seller("0912000778");
		String buyer = customer("Selam Buyer", "0922000778");
		long id = start(buyer, s.productId());
		Res r = post("/api/chats/" + id + "/call", Map.of(), s.token());
		assertThat(r.status()).as(r.raw()).isEqualTo(403);
	}

	@Test
	void callIsRefusedWhenTheSwitchIsOff() {
		Seller s = seller("0912000779");
		String buyer = customer("Tsion Buyer", "0922000779");
		long id = start(buyer, s.productId());
		try {
			assertThat(put("/api/admin/features/show_seller_phone", Map.of("value", "false"), admin).status()).isEqualTo(200);
			Res r = post("/api/chats/" + id + "/call", Map.of(), buyer);
			assertThat(r.status()).as(r.raw()).isNotEqualTo(200);
		} finally {
			put("/api/admin/features/show_seller_phone", Map.of("value", "true"), admin);
		}
	}
}
