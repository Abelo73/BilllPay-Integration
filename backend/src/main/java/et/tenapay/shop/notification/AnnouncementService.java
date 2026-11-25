package et.tenapay.shop.notification;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Service;

import et.tenapay.shop.common.ApiException;
import et.tenapay.shop.config.AppProperties;
import jakarta.annotation.PreDestroy;
import lombok.extern.slf4j.Slf4j;

/**
 * "What's new" emails to members. An admin writes one in Admin -> Announcements, sends a test to themself, then sends
 * it to every customer account with an email that has not turned these emails off. Emails go one by one in the
 * background (a short pause between them, so the mail provider is not flooded); each member gets it at most once
 * (dedupe key ANNOUNCEMENT:id:user). Every email carries a signed link that turns these emails off.
 */
@Slf4j
@Service
public class AnnouncementService {

	/** Pause between two emails (Brevo's free plan allows 300 a day; this keeps a send steady and polite). */
	public static long pauseMillis = 1200;

	private final JdbcTemplate jdbc;
	private final NotificationService notifications;
	private final AppProperties app;
	private final ExecutorService worker = Executors.newSingleThreadExecutor(r -> {
		Thread t = new Thread(r, "announcements");
		t.setDaemon(true);
		return t;
	});

	public AnnouncementService(JdbcTemplate jdbc, NotificationService notifications, AppProperties app) {
		this.jdbc = jdbc;
		this.notifications = notifications;
		this.app = app;
	}

	@PreDestroy
	void stop() {
		worker.shutdownNow();
	}

	public record Draft(String subject, String headline, String body, String headlineAm, String bodyAm, String ctaLabel, String ctaUrl, String imageUrl) {

		Draft clean() {
			if (blank(subject) || blank(headline) || blank(body)) {
				throw new ApiException(HttpStatus.BAD_REQUEST, "ANNOUNCEMENT_INCOMPLETE", "Write a subject, a headline and the message.");
			}
			if (subject.length() > 200 || headline.length() > 200 || body.length() > 6000 || (bodyAm != null && bodyAm.length() > 6000)) {
				throw new ApiException(HttpStatus.BAD_REQUEST, "ANNOUNCEMENT_TOO_LONG", "The message is too long.");
			}
			if (!blank(imageUrl) && !imageUrl.strip().matches("(?i)^(https://|/)[^\\s<>\"]*$")) {
				throw new ApiException(HttpStatus.BAD_REQUEST, "ANNOUNCEMENT_BAD_IMAGE", "The picture link must start with https:// or /.");
			}
			if (!blank(ctaUrl) && !ctaUrl.strip().matches("(?i)^(https://|/)[^\\s<>\"]*$")) {
				throw new ApiException(HttpStatus.BAD_REQUEST, "ANNOUNCEMENT_BAD_LINK", "The button link must start with https:// or /.");
			}
			return new Draft(subject.strip(), headline.strip(), body.strip(), trim(headlineAm), trim(bodyAm), trim(ctaLabel), trim(ctaUrl), trim(imageUrl));
		}
	}

	public record Audience(int members, int withEmail, int optedOut, int willGet) {
	}

	public record Sent(long id, String subject, String headline, int audience, int sent, int failed, int skipped, String status,
			String createdBy, Instant createdAt, Instant finishedAt) {
	}

	public Audience audience() {
		Map<String, Object> r = jdbc.queryForMap("""
				select count(*) as members,
				  count(*) filter (where email is not null and email <> '') as with_email,
				  count(*) filter (where email is not null and email <> '' and not news_emails) as opted_out,
				  count(*) filter (where email is not null and email <> '' and news_emails) as will_get
				from users where role = 'CUSTOMER'""");
		return new Audience(n(r.get("members")), n(r.get("with_email")), n(r.get("opted_out")), n(r.get("will_get")));
	}

	public List<Sent> history() {
		return jdbc.query("""
				select id, subject, headline, audience, sent, failed, skipped, status, created_by, created_at, finished_at
				from announcements order by id desc limit 30""",
				(rs, i) -> new Sent(rs.getLong("id"), rs.getString("subject"), rs.getString("headline"), rs.getInt("audience"),
						rs.getInt("sent"), rs.getInt("failed"), rs.getInt("skipped"), rs.getString("status"), rs.getString("created_by"),
						rs.getTimestamp("created_at").toInstant(),
						rs.getTimestamp("finished_at") == null ? null : rs.getTimestamp("finished_at").toInstant()));
	}

	/** The email as a member would see it (the admin's preview). */
	public String previewHtml(Draft d) {
		Draft c = d.clean();
		return email(c, "Abel Adisu", base() + "/unsubscribe").html();
	}

	/** Sends the draft to one address only (the admin's own), so they can check it in their inbox first. */
	public Notification.Status test(Draft d, String to, String name) {
		Draft c = d.clean();
		String key = "ANNOUNCEMENT_TEST:" + UUID.randomUUID();
		return notifications.sendAnnouncement(key, to, email(c, name, base() + "/unsubscribe"), null);
	}

	/** Saves the announcement and starts sending it in the background. Returns its id. */
	public long send(Draft d, String createdBy) {
		Draft c = d.clean();
		Integer running = jdbc.queryForObject("select count(*) from announcements where status = 'SENDING'", Integer.class);
		if (running != null && running > 0) {
			throw new ApiException(HttpStatus.CONFLICT, "ANNOUNCEMENT_RUNNING", "Another announcement is still sending. Wait until it finishes.");
		}
		List<Map<String, Object>> people = jdbc.queryForList("""
				select id, email, full_name from users
				where role = 'CUSTOMER' and email is not null and email <> '' and news_emails
				order by created_at""");
		GeneratedKeyHolder keys = new GeneratedKeyHolder();
		jdbc.update(con -> {
			var ps = con.prepareStatement("""
					insert into announcements (subject, headline, body, headline_am, body_am, cta_label, cta_url, image_url, audience, created_by)
					values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""", new String[] { "id" });
			ps.setString(1, c.subject());
			ps.setString(2, c.headline());
			ps.setString(3, c.body());
			ps.setString(4, c.headlineAm());
			ps.setString(5, c.bodyAm());
			ps.setString(6, c.ctaLabel());
			ps.setString(7, c.ctaUrl());
			ps.setString(8, c.imageUrl());
			ps.setInt(9, people.size());
			ps.setString(10, createdBy);
			return ps;
		}, keys);
		long id = keys.getKey().longValue();
		log.info("Announcement {} '{}' to {} members, started by {}", id, c.subject(), people.size(), createdBy);
		worker.submit(() -> deliver(id, c, people));
		return id;
	}

	private void deliver(long id, Draft c, List<Map<String, Object>> people) {
		try {
			for (Map<String, Object> p : people) {
				UUID user = (UUID) p.get("id");
				Boolean still = jdbc.queryForObject("select news_emails from users where id = ?", Boolean.class, user);
				Notification.Status status;
				if (!Boolean.TRUE.equals(still)) {
					status = Notification.Status.SKIPPED;
				} else {
					String unsubscribe = unsubscribeUrl(user);
					status = notifications.sendAnnouncement("ANNOUNCEMENT:" + id + ":" + user, (String) p.get("email"),
							email(c, (String) p.get("full_name"), unsubscribe), unsubscribe);
				}
				String column = switch (status) {
					case SENT -> "sent";
					case FAILED -> "failed";
					default -> "skipped";
				};
				jdbc.update("update announcements set " + column + " = " + column + " + 1 where id = ?", id);
				if (status == Notification.Status.SENT && pauseMillis > 0) {
					Thread.sleep(pauseMillis);
				}
			}
		} catch (InterruptedException e) {
			Thread.currentThread().interrupt();
		} catch (RuntimeException e) {
			log.warn("Announcement {} stopped: {}", id, e.getMessage());
		} finally {
			jdbc.update("update announcements set status = 'DONE', finished_at = ? where id = ?", Timestamp.from(Instant.now()), id);
		}
	}

	/** Turns the emails off for the member the signed link belongs to; false when the link is not valid. */
	public boolean unsubscribe(String userId, String token) {
		UUID id;
		try {
			id = UUID.fromString(userId);
		} catch (RuntimeException e) {
			return false;
		}
		if (token == null || !MessageDigest.isEqual(sign(id).getBytes(StandardCharsets.UTF_8), token.getBytes(StandardCharsets.UTF_8))) {
			return false;
		}
		return jdbc.update("update users set news_emails = false where id = ?", id) == 1;
	}

	public String unsubscribeUrl(UUID user) {
		return base() + "/unsubscribe?u=" + user + "&t=" + sign(user);
	}

	/** A short HMAC of the member id with the server's secret: only we can make a valid link. */
	String sign(UUID user) {
		try {
			Mac mac = Mac.getInstance("HmacSHA256");
			mac.init(new SecretKeySpec(app.jwtSecret().getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
			byte[] h = mac.doFinal(("news-emails:" + user).getBytes(StandardCharsets.UTF_8));
			return HexFormat.of().formatHex(h).substring(0, 32);
		} catch (Exception e) {
			throw new IllegalStateException(e);
		}
	}

	private EmailTemplates.Email email(Draft c, String name, String unsubscribe) {
		return EmailTemplates.announcement(name, c.subject(), c.headline(), c.body(), c.headlineAm(), c.bodyAm(), c.ctaLabel(), abs(c.ctaUrl()),
				abs(c.imageUrl()), base(), unsubscribe);
	}

	private String abs(String url) {
		return url == null ? null : url.startsWith("/") ? base() + url : url;
	}

	private String base() {
		return app.publicBaseUrl().replaceAll("/+$", "");
	}

	private static boolean blank(String s) {
		return s == null || s.isBlank();
	}

	private static String trim(String s) {
		return blank(s) ? null : s.strip();
	}

	private static int n(Object o) {
		return o == null ? 0 : ((Number) o).intValue();
	}
}
