package et.tenapay.shop.it;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

/** Work from home guides: new ones start hidden, admins show them, the section switch hides everything. */
class RemoteSitesIntegrationTest extends IntegrationTest {

	@Autowired
	JdbcTemplate jdbc;

	@Test
	void newGuidesStartHiddenAndAdminsDecide() {
		jdbc.update("delete from app_settings where key = 'remote.visibility'");
		Res v = get("/api/remote-sites/visibility");
		assertThat(v.status()).isEqualTo(200);
		assertThat(v.body().path("hiddenByDefault").toString()).contains("topcoder").contains("kaggle").doesNotContain("upwork");
		String map = get("/api/seo/sitemap.xml").raw();
		assertThat(map).contains("/work/remote/upwork</loc>").doesNotContain("/work/remote/topcoder<");

		// customers cannot change it; an admin shows Topcoder and hides Fiverr
		assertThat(put("/api/admin/remote-sites/visibility", Map.of("slug", "topcoder", "visible", true), shopperToken()).status()).isEqualTo(403);
		assertThat(put("/api/admin/remote-sites/visibility", Map.of("slug", "../x", "visible", true), adminToken()).status()).isEqualTo(400);
		Res shown = put("/api/admin/remote-sites/visibility", Map.of("slug", "topcoder", "visible", true), adminToken());
		assertThat(shown.status()).isEqualTo(200);
		assertThat(shown.body().path("overrides").path("topcoder").asBoolean()).isTrue();
		put("/api/admin/remote-sites/visibility", Map.of("slug", "fiverr", "visible", false), adminToken());
		map = get("/api/seo/sitemap.xml").raw();
		assertThat(map).contains("/work/remote/topcoder</loc>").doesNotContain("/work/remote/fiverr<");

		// the section switch takes every guide out
		assertThat(put("/api/admin/features/work_from_home", Map.of("value", "false"), adminToken()).status()).isEqualTo(200);
		assertThat(get("/api/features").body().path("work_from_home").asString()).isEqualTo("false");
		assertThat(get("/api/seo/sitemap.xml").raw()).doesNotContain("/work/remote");

		put("/api/admin/features/work_from_home", Map.of("value", "true"), adminToken());
		jdbc.update("delete from app_settings where key = 'remote.visibility'");
	}
}
