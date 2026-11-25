package et.tenapay.shop.it;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

import et.tenapay.shop.notification.AnnouncementService;
import et.tenapay.shop.notification.DigestService;

/** The automatic "New on Sodo Gebeya" email: off by default, shows new shops and items, sends once per member. */
class DigestIntegrationTest extends IntegrationTest {

	@Autowired
	JdbcTemplate jdbc;

	@Test
	void theDigestShowsWhatIsNewAndGoesOnceToEachMember() throws Exception {
		AnnouncementService.pauseMillis = 0;
		// other tests send many emails; the daily limit is not what this test checks
		DigestService.dailyCap = 1_000_000;
		jdbc.update("delete from app_settings where key like 'news.digest%'");
		assertThat(get("/api/admin/announcements/digest", adminToken()).body().path("mode").asString()).isEqualTo("OFF");

		String tag = unique("digest");
		String seller = post("/api/auth/register", Map.of("fullName", "Digest Seller", "email", tag + "@it.test", "phone", "0911223377",
				"password", "Digest-pass-2026")).body().path("token").asString();
		String shopSlug = post("/api/seller/shop", Map.of("kind", "SHOP", "name", "Digest Shop " + tag, "phone", "0912345670", "area", "Arada"), seller)
				.body().path("slug").asString();
		jdbc.update("update shops set status = 'APPROVED' where slug = ?", shopSlug);
		long categoryId = jdbc.queryForObject("select id from categories where parent_id is null order by id limit 1", Long.class);
		Map<String, Object> req = new LinkedHashMap<>();
		req.put("name", "Digest lamp " + tag);
		req.put("description", "A good lamp.");
		req.put("categoryId", categoryId);
		req.put("price", new BigDecimal("1200"));
		req.put("stock", 3);
		req.put("lowStockThreshold", 1);
		req.put("active", true);
		assertThat(post("/api/seller/products", req, seller).status()).isIn(200, 201);
		UUID sellerId = jdbc.queryForObject("select id from users where email = ?", UUID.class, tag + "@it.test");
		// only this test's member gets the emails (the shared test database has hundreds of accounts)
		jdbc.update("update users set news_emails = (id = ?)", sellerId);
		try {

		// customers cannot turn it on; an admin can
		assertThat(post("/api/admin/announcements/digest/mode?mode=WEEKLY", Map.of(), seller).status()).isEqualTo(403);
		Res on = post("/api/admin/announcements/digest/mode?mode=WEEKLY", Map.of(), adminToken());
		assertThat(on.body().path("mode").asString()).isEqualTo("WEEKLY");
		assertThat(on.body().path("next").path("products").asInt()).isPositive();
		assertThat(on.body().path("next").path("shops").asInt()).isPositive();

		String html = post("/api/admin/announcements/digest/preview", Map.of(), adminToken()).body().path("html").asString();
		assertThat(html).contains("Digest lamp " + tag).contains("ETB 1,200").contains("Digest Shop " + tag).contains("/shops/" + shopSlug)
				.contains("See everything new").contains("Stop these emails").contains("this week");

		assertThat(post("/api/admin/announcements/digest/send", Map.of("confirm", "no"), adminToken()).status()).isEqualTo(400);
		Res sent = post("/api/admin/announcements/digest/send", Map.of("confirm", "SEND"), adminToken());
		assertThat(sent.status()).as(sent.raw()).isEqualTo(200);
		long id = sent.body().path("id").asLong();
		for (int i = 0; i < 600 && jdbc.queryForObject("select count(*) from app_settings where key = 'news.digest.pending'", Integer.class) > 0; i++) {
			Thread.sleep(100);
		}
		assertThat(jdbc.queryForObject("select status from announcements where id = ?", String.class, id)).isEqualTo("DONE");
		assertThat(jdbc.queryForObject("select count(*) from notifications where kind = 'DIGEST' and dedupe_key like 'DIGEST:%:' || ?",
				Integer.class, sellerId.toString())).isEqualTo(1);

		// right after, nothing is new, so there is nothing to send
		assertThat(post("/api/admin/announcements/digest/send", Map.of("confirm", "SEND"), adminToken()).status()).isEqualTo(409);

		} finally {
			post("/api/admin/announcements/digest/mode?mode=OFF", Map.of(), adminToken());
			DigestService.dailyCap = 250;
			jdbc.update("update users set news_emails = true");
		}
	}
}
