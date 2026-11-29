package et.tenapay.shop.config;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class SocialLinkRuleTest {

	@Test
	void emptyMeansHiddenAndIsAllowed() {
		assertThat(Features.isSocialLink("")).isTrue();
		assertThat(Features.isSocialLink("   ")).isTrue();
		assertThat(Features.isSocialLink(null)).isTrue();
	}

	@Test
	void acceptsPlainHttpsLinks() {
		assertThat(Features.isSocialLink("https://www.facebook.com/SodoGebeya")).isTrue();
		assertThat(Features.isSocialLink("https://t.me/sodogebeya_channel")).isTrue();
		assertThat(Features.isSocialLink("https://wa.me/251900000000")).isTrue();
		assertThat(Features.isSocialLink("  https://www.tiktok.com/@sodogebeya  ")).isTrue();
	}

	@Test
	void rejectsUnsafeOrWrongLinks() {
		assertThat(Features.isSocialLink("javascript:alert(1)")).isFalse();
		assertThat(Features.isSocialLink("http://www.facebook.com/SodoGebeya")).isFalse();
		assertThat(Features.isSocialLink("data:text/html;base64,PHNjcmlwdD4=")).isFalse();
		assertThat(Features.isSocialLink("https://user:secret@example.com/x")).isFalse();
		assertThat(Features.isSocialLink("www.facebook.com/SodoGebeya")).isFalse();
		assertThat(Features.isSocialLink("https://")).isFalse();
		assertThat(Features.isSocialLink("https://example.com/with space")).isFalse();
	}
}
