package et.tenapay.shop.config;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class SocialLinkRuleTest {

	@Test
	void acceptsSimpleUsernames() {
		assertThat(Features.isSocialUsername("sodogebeya")).isTrue();
		assertThat(Features.isSocialUsername("Sodo_Gebeya.2026")).isTrue();
		assertThat(Features.isSocialUsername("a")).isTrue();
	}

	@Test
	void rejectsEmptyWrongOrUnsafeUsernames() {
		assertThat(Features.isSocialUsername("")).isFalse();
		assertThat(Features.isSocialUsername(null)).isFalse();
		assertThat(Features.isSocialUsername("sodo gebeya")).isFalse();
		assertThat(Features.isSocialUsername("https://facebook.com/x")).isFalse();
		assertThat(Features.isSocialUsername("javascript:alert(1)")).isFalse();
		assertThat(Features.isSocialUsername("a".repeat(31))).isFalse();
		assertThat(Features.isSocialUsername("@sodogebeya")).isFalse();
	}
}
