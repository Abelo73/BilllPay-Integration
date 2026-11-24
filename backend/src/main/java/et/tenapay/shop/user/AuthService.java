package et.tenapay.shop.user;

import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

import et.tenapay.shop.common.ApiException;
import et.tenapay.shop.order.CheckoutService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

	public enum Portal { SHOP, ADMIN }

	public static final int MAX_FAILED_LOGINS = 5;
	public static final Duration LOCK_DURATION = Duration.ofMinutes(15);
	private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("HH:mm").withZone(ZoneId.of("Africa/Addis_Ababa"));

	private final UserRepository users;
	private final LoginEventRepository loginEvents;
	private final PasswordEncoder passwords;
	private final TokenService tokens;
	private final TransactionTemplate tx;
	private final et.tenapay.shop.notification.NotificationService notifications;
	private final et.tenapay.shop.inbox.InboxService inbox;

	/** Burned on unknown emails so a miss takes as long as a wrong password. */
	private String dummyHash;

	public record ClientInfo(String ip, String userAgent) {
	}

	/** phoneVerified: signs in with this phone; hasPassword: false for phone-only accounts (no password to change). */
	public record UserView(UUID id, String email, String fullName, String phone, Role role, boolean phoneVerified,
			boolean hasPassword, String avatarUrl, boolean profilePublic, String bio, String area) {

		/** The public media route is /api/media (see MediaProperties.publicPath). */
		public static UserView of(User u) {
			String avatar = u.getAvatarKey() == null ? null : "/api/media/" + u.getAvatarKey();
			return new UserView(u.getId(), u.getEmail(), u.getFullName(), u.getPhone(), u.getRole(), u.isPhoneVerified(),
					u.hasPassword(), avatar, u.isProfilePublic(), u.getBio(), u.getArea());
		}
	}

	public record Session(String token, Instant expiresAt, UserView user) {
	}

	private record Attempt(User user, String reason) {
	}

	public static String normalizeEmail(String email) {
		return email == null ? null : email.trim().toLowerCase(Locale.ROOT);
	}

	public Session login(String email, String password, Portal portal, ClientInfo client) {
		String normalized = normalizeEmail(email);
		Attempt attempt = tx.execute(s -> attempt(normalized, password, portal, client));
		switch (attempt.reason()) {
			case "SUCCESS" -> {
				return session(attempt.user());
			}
			case "LOCKED", "NOW_LOCKED" -> throw new ApiException(HttpStatus.LOCKED, "ACCOUNT_LOCKED",
					"Too many failed sign-in attempts. Try again after " + TIME.format(attempt.user().getLockedUntil()) + ".",
					Map.of("lockedUntil", attempt.user().getLockedUntil()));
			case "DISABLED" -> throw new ApiException(HttpStatus.FORBIDDEN, "ACCOUNT_DISABLED",
					"This account is blocked. If you think it is a mistake, ask us to check it on the Help page or call +251 914 088 572.");
			default -> throw new ApiException(HttpStatus.UNAUTHORIZED, "BAD_CREDENTIALS", "Invalid email or password.");
		}
	}

	private Attempt attempt(String email, String password, Portal portal, ClientInfo client) {
		User user = email == null ? null : users.findByEmail(email).orElse(null);
		Attempt result;
		if (user == null) {
			passwords.matches(password, dummyHash());
			result = new Attempt(null, "UNKNOWN_EMAIL");
		} else if (user.isLocked()) {
			result = new Attempt(user, "LOCKED");
		} else if (!user.hasPassword() || !passwords.matches(password, user.getPasswordHash())) {
			user.setFailedLogins(user.getFailedLogins() + 1);
			if (user.getFailedLogins() >= MAX_FAILED_LOGINS) {
				user.setFailedLogins(0);
				user.setLockedUntil(Instant.now().plus(LOCK_DURATION));
				result = new Attempt(user, "NOW_LOCKED");
			} else {
				result = new Attempt(user, "WRONG_PASSWORD");
			}
		} else if ((portal == Portal.ADMIN) != user.getRole().isStaff()) {
			// Staff sign in on /admin, customers on the store; the other door looks like a bad password.
			result = new Attempt(user, "WRONG_PORTAL");
		} else if (!user.isEnabled()) {
			result = new Attempt(user, "DISABLED");
		} else {
			user.setFailedLogins(0);
			user.setLockedUntil(null);
			user.setLastLoginAt(Instant.now());
			result = new Attempt(user, "SUCCESS");
		}
		record(user, email, portal, result.reason().equals("SUCCESS"), result.reason(), client);
		return result;
	}

	/** What sign-up would refuse, checked before a code is emailed: a weak password or an email already in use. */
	public void checkCanRegister(String email, String password) {
		PasswordPolicy.check(password);
		if (users.existsByEmail(normalizeEmail(email))) {
			throw new ApiException(HttpStatus.CONFLICT, "EMAIL_TAKEN", "An account with this email already exists. Try signing in.");
		}
	}

	/** The email was confirmed with a code (at sign-up, or at sign-in for accounts made before that check). */
	public void markEmailVerified(String email) {
		tx.executeWithoutResult(s -> users.findByEmail(normalizeEmail(email)).ifPresent(u -> {
			if (u.getEmailVerifiedAt() == null) {
				u.setEmailVerifiedAt(Instant.now());
			}
		}));
	}

	public Session register(String fullName, String email, String phone, String password, ClientInfo client) {
		PasswordPolicy.check(password);
		String normalized = normalizeEmail(email);
		User user = tx.execute(s -> {
			if (users.existsByEmail(normalized)) {
				throw new ApiException(HttpStatus.CONFLICT, "EMAIL_TAKEN",
						"An account with this email already exists. Try signing in.");
			}
			User u = new User();
			u.setEmail(normalized);
			u.setFullName(fullName.trim());
			u.setPhone(phone == null || phone.isBlank() ? null : CheckoutService.normalizePhone(phone));
			u.setRole(Role.CUSTOMER);
			u.setPasswordHash(passwords.encode(password));
			u.setLastLoginAt(Instant.now());
			users.save(u);
			record(u, normalized, Portal.SHOP, true, "REGISTERED", client);
			return u;
		});
		return session(user);
	}

	/**
	 * Signs in (or makes) the customer account for a Google identity that Google has verified. The email is the link to
	 * an existing account; a staff account is never signed in this way.
	 */
	public Session signInWithGoogle(String googleSub, String email, String name, ClientInfo client) {
		String normalized = normalizeEmail(email);
		Instant now = Instant.now();
		User user = tx.execute(s -> {
			User u = users.findByGoogleSub(googleSub).or(() -> users.findByEmail(normalized)).orElse(null);
			if (u == null) {
				User made = new User();
				made.setEmail(normalized);
				made.setFullName(name == null || name.isBlank() ? normalized.substring(0, normalized.indexOf('@')) : name.trim());
				made.setRole(Role.CUSTOMER);
				made.setGoogleSub(googleSub);
				made.setEmailVerifiedAt(now); // Google has verified the address
				made.setLastLoginAt(now);
				users.save(made);
				record(made, normalized, Portal.SHOP, true, "REGISTERED_GOOGLE", client);
				return made;
			}
			if (u.getRole().isStaff()) {
				throw new ApiException(HttpStatus.FORBIDDEN, "USE_ADMIN_PAGE", "Admin accounts sign in on the admin page.");
			}
			if (!u.isEnabled()) {
				throw new ApiException(HttpStatus.FORBIDDEN, "ACCOUNT_DISABLED", "This account is blocked. If you think it is a mistake, ask us to check it on the Help page or call +251 914 088 572.");
			}
			if (u.isLocked()) {
				throw new ApiException(HttpStatus.LOCKED, "ACCOUNT_LOCKED", "Too many failed sign-in attempts. Try again later.");
			}
			if (u.getGoogleSub() != null && !u.getGoogleSub().equals(googleSub)) {
				throw new ApiException(HttpStatus.CONFLICT, "GOOGLE_ACCOUNT_MISMATCH", "This email is linked to a different Google account.");
			}
			u.setGoogleSub(googleSub);
			if (u.getEmailVerifiedAt() == null) {
				u.setEmailVerifiedAt(now);
			}
			u.setLastLoginAt(now);
			record(u, normalized, Portal.SHOP, true, "SUCCESS_GOOGLE", client);
			return u;
		});
		return session(user);
	}

	/** Changes the password, signs out every other session, and returns a fresh token for this one. */
	/** After a reset code was checked: sets the new password and ends every other session. */
	public void setPasswordAfterReset(UUID userId, String newPassword) {
		PasswordPolicy.check(newPassword);
		User user = tx.execute(s -> {
			User u = users.findById(userId).orElseThrow(() -> ApiException.notFound("User"));
			u.setPasswordHash(passwords.encode(newPassword));
			u.revokeSessions();
			// the emailed code proved it is their account: a reset also ends a lock from too many wrong passwords
			u.setFailedLogins(0);
			u.setLockedUntil(null);
			return u;
		});
		java.util.concurrent.CompletableFuture.runAsync(() -> notifications.onPasswordChanged(user.getId(),
				user.getTokenVersion(), user.getEmail(), user.getFullName()));
	}

	public Session changePassword(UUID userId, String currentPassword, String newPassword) {
		PasswordPolicy.check(newPassword);
		User user = tx.execute(s -> {
			User u = users.findById(userId).orElseThrow(() -> ApiException.notFound("User"));
			if (!u.hasPassword()) {
				throw new ApiException(HttpStatus.BAD_REQUEST, "NO_PASSWORD",
						"You sign in with your phone, so this account has no password to change.");
			}
			if (!passwords.matches(currentPassword, u.getPasswordHash())) {
				throw new ApiException(HttpStatus.BAD_REQUEST, "WRONG_PASSWORD", "Your current password is not correct.");
			}
			u.setPasswordHash(passwords.encode(newPassword));
			u.revokeSessions();
			return u;
		});
		// security email; sent in the background so a slow mail server doesn't hold up the response
		java.util.concurrent.CompletableFuture.runAsync(() -> notifications.onPasswordChanged(user.getId(),
				user.getTokenVersion(), user.getEmail(), user.getFullName()));
		return session(user);
	}

	public void logoutEverywhere(UUID userId) {
		tx.executeWithoutResult(s -> users.findById(userId).ifPresent(User::revokeSessions));
	}

	public Session session(User user) {
		welcome(user);
		TokenService.IssuedToken t = tokens.issue(user);
		return new Session(t.token(), t.expiresAt(), UserView.of(user));
	}

	/** A new account is this young or younger when it first signs in; older accounts never get the welcome. */
	static final java.time.Duration WELCOME_WINDOW = java.time.Duration.ofDays(2);

	/**
	 * The welcome note for a new customer, in their language, once (the inbox ignores a second one with the same key).
	 * It links to /welcome: who made Sodo Gebeya, and how to reach the team.
	 */
	private void welcome(User user) {
		if (user.getRole() != Role.CUSTOMER || user.getCreatedAt() == null
				|| user.getCreatedAt().isBefore(Instant.now().minus(WELCOME_WINDOW))) {
			return;
		}
		String first = user.getFullName() == null || user.getFullName().isBlank() ? "" : " " + user.getFullName().trim().split("\\s+")[0];
		boolean am = "am".equals(user.getLanguage());
		String title = am ? "እንኳን ወደ ሶዶ ገበያ በደህና መጡ! 🎉" : "Welcome to Sodo Gebeya! 🎉";
		String body = am
				? "ሰላም" + first + "! ሶዶ ገበያ የወላይታ ሶዶ የመጀመሪያው የኦንላይን ገበያ ነው፣ በአቤል አዲሱ የተገነባ። ይግዙ፣ በነጻ ይሽጡ፣ ስራ ያግኙ፣ ባለሙያ ይቅጠሩ። "
						+ "ጥያቄ ወይም ሀሳብ አለዎት? የማህበራዊ ሚዲያ ኃላፊያችን ሩት እያንዳንዱን መልዕክት ታነባለች። ለማንበብና ለማነጋገር እዚህ ይንኩ።"
				: "Selam" + first + "! Sodo Gebeya is the first online market of Wolaita Sodo, built by Abel Adisu. Buy, sell for free, find work "
						+ "and hire skilled people. A question or an idea? Ruth, our social media manager, reads every message. Tap here to read our welcome and talk to us.";
		inbox.notify(user.getId(), et.tenapay.shop.inbox.InboxItem.Kind.SYSTEM, title, body, "/welcome", "welcome:" + user.getId());
	}

	/** Records a sign-in attempt; {@code who} is the email or phone the person used. */
	void record(User user, String email, Portal portal, boolean success, String reason, ClientInfo client) {
		LoginEvent e = new LoginEvent();
		e.setUserId(user == null ? null : user.getId());
		e.setEmail(email);
		e.setPortal(portal.name());
		e.setSuccess(success);
		e.setReason(reason);
		e.setIp(client == null ? null : client.ip());
		e.setUserAgent(client == null || client.userAgent() == null ? null
				: client.userAgent().substring(0, Math.min(300, client.userAgent().length())));
		loginEvents.save(e);
		if (!success) {
			log.info("Sign-in failed for {} on {}: {}", email, portal, reason);
		}
	}

	private String dummyHash() {
		if (dummyHash == null) {
			dummyHash = passwords.encode("not-a-real-password-1");
		}
		return dummyHash;
	}
}
