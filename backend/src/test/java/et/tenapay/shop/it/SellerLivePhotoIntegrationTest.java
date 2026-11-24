package et.tenapay.shop.it;

import static org.assertj.core.api.Assertions.assertThat;

import java.awt.Color;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.util.Map;

import javax.imageio.ImageIO;

import org.junit.jupiter.api.Test;

import tools.jackson.databind.JsonNode;

/** A new seller takes a live photo before the shop opens; it becomes the profile picture and the team sees it. */
class SellerLivePhotoIntegrationTest extends IntegrationTest {

	private static byte[] jpeg() throws Exception {
		BufferedImage img = new BufferedImage(480, 480, BufferedImage.TYPE_INT_RGB);
		var g = img.createGraphics();
		g.setColor(new Color(193, 18, 31));
		g.fillRect(0, 0, 480, 480);
		g.setColor(Color.WHITE);
		g.fillOval(140, 100, 200, 260);
		g.dispose();
		ByteArrayOutputStream out = new ByteArrayOutputStream();
		ImageIO.write(img, "jpg", out);
		return out.toByteArray();
	}

	@Test
	void aShopOpensOnlyAfterALivePhoto() throws Exception {
		assertThat(put("/api/admin/features/seller_live_photo", Map.of("value", "true"), adminToken()).status()).isEqualTo(200);
		try {
			String email = unique("live") + "@it.test";
			String seller = post("/api/auth/register", Map.of("fullName", "Live Seller", "email", email, "phone", "0911223344",
					"password", "Live-pass-2026")).body().path("token").asString();
			Map<String, Object> shop = Map.of("kind", "SHOP", "name", unique("Live Shop"), "phone", "0912345678", "area", "Arada");

			Res refused = post("/api/seller/shop", shop, seller);
			assertThat(refused.status()).isEqualTo(400);
			assertThat(refused.body().path("code").asString()).isEqualTo("LIVE_PHOTO_NEEDED");

			// a picture from the gallery is not enough
			assertThat(upload("/api/me/avatar", "photo.jpg", "image/jpeg", jpeg(), seller).status()).isEqualTo(200);
			assertThat(post("/api/seller/shop", shop, seller).body().path("code").asString()).isEqualTo("LIVE_PHOTO_NEEDED");

			Res live = upload("/api/me/avatar?live=true", "live.jpg", "image/jpeg", jpeg(), seller);
			assertThat(live.status()).as(live.raw()).isEqualTo(200);
			assertThat(live.body().path("avatarUrl").asString()).startsWith("/api/media/avatars/");
			Res opened = post("/api/seller/shop", shop, seller);
			assertThat(opened.status()).as(opened.raw()).isEqualTo(200);

			JsonNode row = get("/api/admin/people?filter=sellers&q=" + email, adminToken()).body().path("content").get(0);
			assertThat(row.path("avatar_key").asString()).startsWith("avatars/");
			assertThat(row.path("avatar_live_at").isNull()).isFalse();
		} finally {
			put("/api/admin/features/seller_live_photo", Map.of("value", "false"), adminToken());
		}
	}
}
