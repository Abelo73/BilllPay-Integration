package et.tenapay.shop.it;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

import tools.jackson.databind.JsonNode;

import et.tenapay.shop.traffic.TrafficService;

/** The Traffic page over real HTTP: a visit from a Telegram link, a search with no results, an invite, the team's view. */
class TrafficIntegrationTest extends IntegrationTest {

	static final String ANDROID = "Mozilla/5.0 (Linux; Android 13; SM-A145F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36";

	@Autowired
	JdbcTemplate jdbc;

	@Autowired
	TrafficService traffic;

	private Res hit(Map<String, Object> body, String ip, String ua, String token) {
		Map<String, String> headers = new HashMap<>(Map.of("User-Agent", ua, "X-Forwarded-For", ip));
		if (token != null) headers.put("Authorization", "Bearer " + token);
		return postRaw("/api/visit", toJson(body), headers);
	}

	private static Map<String, Object> page(UUID visit, UUID visitor, String path) {
		Map<String, Object> m = new HashMap<>(Map.of("visitId", visit, "visitorId", visitor, "newVisitor", true, "kind", "PAGE", "path", path));
		return m;
	}

	@Test
	void aVisitFromATelegramLinkIsCountedWithItsPagesSearchesAndDevice() {
		UUID visit = UUID.randomUUID();
		UUID visitor = UUID.randomUUID();
		String campaign = unique("wsu");
		Map<String, Object> first = page(visit, visitor, "/shop?category=phones&q=secret");
		first.put("src", "telegram");
		first.put("campaign", campaign);
		assertThat(hit(first, "196.188.12.34", ANDROID, null).status()).isEqualTo(204);
		Map<String, Object> search = page(visit, visitor, "/shop");
		search.put("kind", "SEARCH");
		search.put("term", "  Wolaita Gifaata  ");
		search.put("results", 0);
		assertThat(hit(search, "196.188.12.34", ANDROID, null).status()).isEqualTo(204);
		assertThat(hit(page(visit, visitor, "/rider/track/abc123secret"), "196.188.12.34", ANDROID, null).status()).isEqualTo(204);
		// a link preview robot is not a visitor
		assertThat(hit(page(UUID.randomUUID(), UUID.randomUUID(), "/"), "1.2.3.4", "TelegramBot (like TwitterBot)", null).status()).isEqualTo(204);

		Map<String, Object> row = jdbc.queryForMap("select * from traffic_visits where id = ?", visit);
		assertThat(row.get("source")).isEqualTo("Telegram");
		assertThat(row.get("campaign")).isEqualTo(campaign);
		assertThat(row.get("ip")).isEqualTo("196.188.12.34");
		assertThat(row.get("device")).isEqualTo("Phone");
		assertThat(row.get("os")).isEqualTo("Android");
		assertThat(row.get("browser")).isEqualTo("Chrome");
		assertThat(row.get("pages")).isEqualTo(2);
		assertThat(row.get("landing_path")).as("only the category is kept from the address").isEqualTo("/shop?category=phones");

		Res summary = get("/api/admin/traffic?days=1", adminToken());
		assertThat(summary.status()).as(summary.raw()).isEqualTo(200);
		JsonNode s = summary.body();
		assertThat(s.path("totals").path("visitors").asLong()).isGreaterThanOrEqualTo(1);
		assertThat(s.path("totals").path("live_now").asLong()).isGreaterThanOrEqualTo(1);
		assertThat(s.path("sources").toString()).contains("Telegram");
		assertThat(s.path("campaigns").toString()).contains(campaign);
		assertThat(s.path("emptySearches").toString()).contains("wolaita gifaata");
		assertThat(s.path("pages").toString()).contains("/rider/track/…").doesNotContain("abc123secret");
		assertThat(s.toString()).doesNotContain("TelegramBot");

		Res visits = get("/api/admin/traffic/visits?source=Telegram&q=196.188.12", adminToken());
		assertThat(visits.body().toString()).contains(visit.toString());
		Res trail = get("/api/admin/traffic/visits/" + visit, adminToken());
		assertThat(trail.body()).hasSize(3);
		assertThat(trail.body().get(1).path("kind").asString()).isEqualTo("SEARCH");
	}

	@Test
	void anInviteLinkOpenedFromFacebookIsShownToTheInviterAndTheTeam() {
		Res reg = post("/api/auth/register", Map.of("fullName", "Selam Wolde", "email", unique("t") + "@it.test", "phone", "0911000001",
				"password", "Traffic-pass-2026"));
		String selam = reg.body().path("token").asString();
		String code = get("/api/me/invites", selam).body().path("code").asString();

		UUID visitor = UUID.randomUUID();
		Map<String, Object> open = page(UUID.randomUUID(), visitor, "/");
		open.put("invite", code);
		open.put("referrer", "https://l.facebook.com/l.php?u=x");
		hit(open, "196.189.1.1", ANDROID, null);

		String dawit = post("/api/auth/register", Map.of("fullName", "Dawit Tadesse", "email", unique("t") + "@it.test", "phone",
				"0911000002", "password", "Traffic-pass-2026")).body().path("token").asString();
		Res claim = post("/api/me/invites/claim", Map.of("code", code, "visitorId", visitor), dawit);
		assertThat(claim.body().path("credited").asBoolean()).as(claim.raw()).isTrue();

		JsonNode mine = get("/api/me/invites", selam).body();
		assertThat(mine.path("opened").asLong()).isEqualTo(1);
		assertThat(mine.path("openedFrom").get(0).path("source").asString()).isEqualTo("Facebook");

		JsonNode admin = get("/api/admin/invites", adminToken()).body();
		JsonNode first = admin.path("referrals").get(0);
		assertThat(first.path("invitee").asString()).isEqualTo("Dawit Tadesse");
		assertThat(first.path("inviter").asString()).isEqualTo("Selam Wolde");
		assertThat(first.path("source").asString()).isEqualTo("Facebook");
	}

	@Test
	void fullAddressesAreShortenedAfterThirtyDaysAndOnlyTheTeamSeesTraffic() {
		UUID old = UUID.randomUUID();
		jdbc.update("insert into traffic_visits (id, visitor_id, ip, source, started_at) values (?, ?, '196.188.77.201', 'Direct', now() - interval '40 days')",
				old, UUID.randomUUID());
		traffic.tidy();
		assertThat(jdbc.queryForObject("select ip from traffic_visits where id = ?", String.class, old)).isEqualTo("196.188.77.0");

		assertThat(get("/api/admin/traffic", shopperToken()).status()).isIn(401, 403);
		assertThat(get("/api/admin/traffic").status()).isEqualTo(401);
	}
}
