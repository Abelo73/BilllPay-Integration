package et.tenapay.shop.it;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

import et.tenapay.shop.notification.AnnouncementService;

/** Admin -> Announcements: preview, send to members once each, only admins send, and the "stop these emails" link. */
class AnnouncementIntegrationTest extends IntegrationTest {

	@Autowired
	JdbcTemplate jdbc;

	@Autowired
	AnnouncementService announcements;

	Map<String, Object> draft(String tag) {
		Map<String, Object> d = new LinkedHashMap<>();
		d.put("subject", "New on Sodo Gebeya " + tag);
		d.put("headline", "Work from home <guides>");
		d.put("body", "We added guides.\n\n- Upwork\n- Fiverr");
		d.put("headlineAm", "ከቤት ሆነው ይስሩ");
		d.put("bodyAm", "አዲስ መመሪያዎች።");
		d.put("ctaLabel", "See the guides");
		d.put("ctaUrl", "/work/remote");
		return d;
	}

	long waitUntilDone(long id) throws InterruptedException {
		for (int i = 0; i < 600; i++) {
			String status = jdbc.queryForObject("select status from announcements where id = ?", String.class, id);
			if ("DONE".equals(status)) {
				return id;
			}
			Thread.sleep(100);
		}
		throw new AssertionError("announcement " + id + " did not finish");
	}

	@Test
	void adminSendsOnceToEachMemberAndMembersCanStopIt() throws Exception {
		AnnouncementService.pauseMillis = 0;
		String tag = unique("news");
		String member = post("/api/auth/register", Map.of("fullName", "News Reader", "email", tag + "@it.test", "phone", "0911223366",
				"password", "News-pass-2026")).body().path("token").asString();
		UUID memberId = jdbc.queryForObject("select id from users where email = ?", UUID.class, tag + "@it.test");
		// only this test's member gets the emails (the shared test database has hundreds of accounts)
		jdbc.update("update users set news_emails = (id = ?)", memberId);
		try {

		Res preview = post("/api/admin/announcements/preview", draft(tag), adminToken());
		assertThat(preview.status()).isEqualTo(200);
		assertThat(preview.body().path("html").asString()).contains("Work from home &lt;guides&gt;").contains(">Upwork</td>").contains(">Fiverr</td>").contains("ከቤት ሆነው ይስሩ")
				.contains("/work/remote").contains("Stop these emails");

		// a bad link in the button is refused; customers cannot send
		Map<String, Object> bad = draft(tag);
		bad.put("ctaUrl", "javascript:alert(1)");
		assertThat(post("/api/admin/announcements/preview", bad, adminToken()).status()).isEqualTo(400);
		assertThat(post("/api/admin/announcements/send", Map.of("draft", draft(tag), "confirm", "SEND"), member).status()).isEqualTo(403);
		assertThat(post("/api/admin/announcements/send", Map.of("draft", draft(tag), "confirm", "yes"), adminToken()).status()).isEqualTo(400);

		int willGet = get("/api/admin/announcements", adminToken()).body().path("audience").path("willGet").asInt();
		Res sent = post("/api/admin/announcements/send", Map.of("draft", draft(tag), "confirm", "SEND"), adminToken());
		assertThat(sent.status()).as(sent.raw()).isEqualTo(200);
		long id = waitUntilDone(sent.body().path("id").asLong());
		Map<String, Object> row = jdbc.queryForMap("select audience, sent + failed + skipped as handled from announcements where id = ?", id);
		assertThat(((Number) row.get("audience")).intValue()).isEqualTo(willGet);
		assertThat(((Number) row.get("handled")).intValue()).isEqualTo(willGet);
		assertThat(jdbc.queryForObject("select count(*) from notifications where dedupe_key = ?", Integer.class,
				"ANNOUNCEMENT:" + id + ":" + memberId)).isEqualTo(1);

		// the "stop these emails" link: a wrong token is refused, the real one works
		assertThat(post("/api/news/unsubscribe", Map.of("u", memberId.toString(), "t", "0".repeat(32))).status()).isEqualTo(400);
		String url = announcements.unsubscribeUrl(memberId);
		String token = url.substring(url.indexOf("&t=") + 3);
		assertThat(post("/api/news/unsubscribe", Map.of("u", memberId.toString(), "t", token)).status()).isEqualTo(200);
		assertThat(get("/api/me/news-emails", member).body().path("on").asBoolean()).isFalse();

		// the next announcement does not go to them
		long next = waitUntilDone(post("/api/admin/announcements/send", Map.of("draft", draft(tag + "b"), "confirm", "SEND"), adminToken())
				.body().path("id").asLong());
		assertThat(jdbc.queryForObject("select count(*) from notifications where dedupe_key = ?", Integer.class,
				"ANNOUNCEMENT:" + next + ":" + memberId)).isZero();

		// and they can turn it back on from their account
		assertThat(post("/api/me/news-emails?on=true", Map.of(), member).body().path("on").asBoolean()).isTrue();
		} finally {
			jdbc.update("update users set news_emails = true");
		}
	}
}
