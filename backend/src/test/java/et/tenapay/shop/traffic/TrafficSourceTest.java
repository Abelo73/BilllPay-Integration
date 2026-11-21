package et.tenapay.shop.traffic;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class TrafficSourceTest {

	@Test
	void sourcesFromTagsAppsAndReferrers() {
		assertThat(TrafficSource.source("tg", null, null)).isEqualTo("Telegram");
		assertThat(TrafficSource.source("qr", null, "facebook.com")).as("our tag wins").isEqualTo("QR code");
		assertThat(TrafficSource.source(null, "Mozilla/5.0 ... [FBAN/FB4A;FBAV/450.0]", null)).isEqualTo("Facebook");
		assertThat(TrafficSource.source(null, "Mozilla/5.0 ... Instagram 300.0", null)).isEqualTo("Instagram");
		assertThat(TrafficSource.source(null, "Mozilla", TrafficSource.referrerHost("android-app://org.telegram.messenger/", null))).isEqualTo("Telegram");
		assertThat(TrafficSource.source(null, "Mozilla", TrafficSource.referrerHost("https://www.google.com.et/", null))).isEqualTo("Google");
		assertThat(TrafficSource.source(null, "Mozilla", TrafficSource.referrerHost("https://t.me/sodogebeya", null))).isEqualTo("Telegram");
		assertThat(TrafficSource.source(null, "Mozilla", TrafficSource.referrerHost("https://lm.facebook.com/l.php", null))).isEqualTo("Facebook");
		assertThat(TrafficSource.source(null, "Mozilla", TrafficSource.referrerHost("https://sodogebeya.blinkethio.com/shop", "sodogebeya.blinkethio.com"))).isEqualTo("Direct");
		assertThat(TrafficSource.source(null, "Mozilla", TrafficSource.referrerHost("https://example.org/a", null))).isEqualTo("Other site");
		assertThat(TrafficSource.source(null, "Mozilla", null)).isEqualTo("Direct");
	}

	@Test
	void devicesAndPrivatePaths() {
		String iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
		assertThat(TrafficSource.device(iphone)).isEqualTo("Phone");
		assertThat(TrafficSource.os(iphone)).isEqualTo("iPhone/iPad");
		assertThat(TrafficSource.browser(iphone)).isEqualTo("Safari");
		assertThat(TrafficSource.device("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0 Safari/537.36")).isEqualTo("Computer");
		assertThat(TrafficSource.isBot("facebookexternalhit/1.1")).isTrue();
		assertThat(TrafficSource.cleanPath("/checkout/return?order=123&token=abc")).isEqualTo("/checkout/return");
		assertThat(TrafficSource.cleanPath("/rider/track/s3cr3t")).isEqualTo("/rider/track/…");
	}
}
