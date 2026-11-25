package et.tenapay.shop.it;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

import tools.jackson.databind.JsonNode;

/** M10: a price agreed in the buyer ↔ shop chat is what the buyer pays at checkout, and it can be used only once. */
class AgreedPriceCheckoutIntegrationTest extends IntegrationTest {

	@Autowired
	JdbcTemplate jdbc;

	private String admin;
	private long categoryId;

	@BeforeEach
	void setUp() {
		admin = adminToken();
		BillPayFake.acceptsEveryPayment(billPay);
		JsonNode cats = post("/api/admin/categories", Map.of("name", unique("Agreed Cat")), admin).body();
		categoryId = cats.get(cats.size() - 1).path("id").asLong();
	}

	private record Seller(String token, long productId) {
	}

	/** A customer with an approved shop and one 2,450 ETB product with 5 in stock. */
	private Seller seller(String shopPhone) {
		String token = customer("Abel Seller", shopPhone);
		Res shop = post("/api/seller/shop", Map.of("kind", "SHOP", "name", unique("Agreed Boutique"), "phone", shopPhone,
				"area", "Arada", "description", "Shoes"), token);
		assertThat(shop.status()).as(shop.raw()).isEqualTo(200);
		Map<String, Object> product = new LinkedHashMap<>();
		product.put("name", unique("Agreed shoes"));
		product.put("categoryId", categoryId);
		product.put("price", new BigDecimal("2450.00"));
		product.put("stock", 5);
		product.put("lowStockThreshold", 1);
		product.put("active", true);
		Res p = post("/api/seller/products", product, token);
		assertThat(p.status()).as(p.raw()).isEqualTo(200);
		long shopId = shop.body().path("id").asLong();
		assertThat(post("/api/admin/shops/" + shopId + "/decision", Map.of("status", "APPROVED"), admin).status()).isEqualTo(200);
		return new Seller(token, p.body().path("product").path("id").asLong());
	}

	private String customer(String name, String phone) {
		Res r = post("/api/auth/register", Map.of("fullName", name, "email", unique("agreed") + "@it.test", "phone", phone,
				"password", "Agreed-pass-2026"));
		assertThat(r.status()).as(r.raw()).isEqualTo(200);
		return r.text("token");
	}

	/** Buyer starts the chat, the seller offers 2,200 ETB, the buyer accepts. Returns the accepted offer id. */
	private long agreedOffer(String buyer, Seller s, long unitPrice) {
		long convId = post("/api/chats", Map.of("productId", s.productId()), buyer).body().path("id").asLong();
		long offerId = post("/api/chats/" + convId + "/offers", Map.of("unitPrice", unitPrice), s.token())
				.body().path("offer").path("id").asLong();
		Res accepted = post("/api/chats/offers/" + offerId + "/accept", Map.of(), buyer);
		assertThat(accepted.status()).as(accepted.raw()).isEqualTo(200);
		return offerId;
	}

	private static Map<String, Object> item(long productId, int quantity, Long offerId) {
		Map<String, Object> m = new LinkedHashMap<>();
		m.put("productId", productId);
		m.put("quantity", quantity);
		if (offerId != null) {
			m.put("offerId", offerId);
		}
		return m;
	}

	private static Map<String, Object> body(List<Map<String, Object>> items) {
		return Map.of(
				"items", items,
				"customer", Map.of("name", "Hana Buyer", "phone", "0922000222", "email", "hana@it.test"),
				"delivery", Map.of("address", "Arada, near the market", "city", "Sodo", "notes", "Call on arrival"));
	}

	@Test
	void buyerPaysTheAgreedPriceOnceAndNotAgain() {
		Seller s = seller("0912000222");
		String buyer = customer("Hana Buyer", "0922000222");
		long offerId = agreedOffer(buyer, s, 2200);

		// the quote uses the agreed price, not the listed 2,450
		List<Map<String, Object>> items = new ArrayList<>();
		items.add(item(s.productId(), 1, offerId));
		Res quote = post("/api/checkout/quote", Map.of("items", items), buyer);
		assertThat(quote.status()).as(quote.raw()).isEqualTo(200);
		assertThat(quote.body().path("subtotal").decimalValue()).isEqualByComparingTo("2200.00");

		// the order is placed at the agreed price, and the offer is used up in the same step
		Res placed = post("/api/checkout", body(items), buyer);
		assertThat(placed.status()).as(placed.raw()).isEqualTo(200);
		String orderNumber = placed.text("orderNumber");
		BigDecimal subtotal = jdbc.queryForObject("select subtotal from orders where order_number = ?", BigDecimal.class, orderNumber);
		assertThat(subtotal).isEqualByComparingTo("2200.00");

		String status = jdbc.queryForObject("select status from chat_offers where id = ?", String.class, offerId);
		assertThat(status).isEqualTo("USED");

		// the same agreed price cannot buy a second order
		Res again = post("/api/checkout", body(items), buyer);
		assertThat(again.status()).as(again.raw()).isEqualTo(409);
		assertThat(again.text("code")).isEqualTo("OFFER_NOT_USABLE");
	}

	@Test
	void agreedPriceNeedsTheBuyerWhoMadeTheChat() {
		Seller s = seller("0912000223");
		String buyer = customer("Hana Buyer", "0922000223");
		long offerId = agreedOffer(buyer, s, 2200);
		List<Map<String, Object>> items = List.of(item(s.productId(), 1, offerId));

		// signed out, or signed in as someone else: the agreed price is refused, nothing is bought
		Res anonymous = post("/api/checkout", body(items));
		assertThat(anonymous.status()).as(anonymous.raw()).isEqualTo(409);
		String other = customer("Someone Else", "0922000224");
		Res stranger = post("/api/checkout", body(items), other);
		assertThat(stranger.status()).as(stranger.raw()).isEqualTo(409);
		assertThat(jdbc.queryForObject("select status from chat_offers where id = ?", String.class, offerId)).isEqualTo("ACCEPTED");
	}

	@Test
	void theListedPriceStillWorksWithoutAnOffer() {
		Seller s = seller("0912000225");
		String buyer = customer("Hana Buyer", "0922000225");
		Res quote = post("/api/checkout/quote", Map.of("items", List.of(item(s.productId(), 1, null))), buyer);
		assertThat(quote.body().path("subtotal").decimalValue()).isEqualByComparingTo("2450.00");
	}
}
