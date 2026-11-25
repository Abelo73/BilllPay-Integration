package et.tenapay.shop.notification;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.DayOfWeek;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import et.tenapay.shop.catalog.CatalogController;
import et.tenapay.shop.common.ApiException;
import et.tenapay.shop.config.AppProperties;
import et.tenapay.shop.media.MediaProperties;
import jakarta.annotation.PreDestroy;
import lombok.extern.slf4j.Slf4j;

/**
 * The automatic "New on Sodo Gebeya" email: new shops and the newest items since the last one, sent daily or weekly
 * (Fridays) at 09:00 Addis Ababa time, as chosen in Admin -> Announcements. Off until an admin turns it on. Nothing is
 * sent when nothing is new. At most {@link #dailyCap} emails a day (the mail plan's limit); a bigger list continues the
 * next morning. Each member gets each digest once (dedupe key DIGEST:period:user), and never after "Stop these emails".
 */
@Slf4j
@Service
public class DigestService {

	public enum Mode {
		OFF, DAILY, WEEKLY
	}

	static final String MODE_KEY = "news.digest";
	static final String LAST_KEY = "news.digest.last";
	static final String PENDING_KEY = "news.digest.pending";
	static final ZoneId ADDIS = ZoneId.of("Africa/Addis_Ababa");
	/** Emails sent per day at most (Brevo's free plan allows 300 a day; leave room for order and code emails). */
	public static int dailyCap = 250;

	private final JdbcTemplate jdbc;
	private final NotificationService notifications;
	private final AnnouncementService announcements;
	private final MediaProperties media;
	private final AppProperties app;
	private final AtomicBoolean running = new AtomicBoolean();
	private final ExecutorService worker = Executors.newSingleThreadExecutor(r -> {
		Thread t = new Thread(r, "digest");
		t.setDaemon(true);
		return t;
	});

	public DigestService(JdbcTemplate jdbc, NotificationService notifications, AnnouncementService announcements, MediaProperties media,
			AppProperties app) {
		this.jdbc = jdbc;
		this.notifications = notifications;
		this.announcements = announcements;
		this.media = media;
		this.app = app;
	}

	@PreDestroy
	void stop() {
		worker.shutdownNow();
	}

	public record Window(Instant since, Instant until, int products, int shops) {
	}

	public record Status(Mode mode, Window next, Instant lastUntil, String schedule) {
	}

	/** What is new since the last digest, i.e. what the next one would contain. */
	public Status status() {
		Mode mode = mode();
		Instant until = Instant.now();
		Instant since = since(mode == Mode.DAILY ? Duration.ofDays(1) : Duration.ofDays(7), until);
		Content c = collect(since, until);
		String schedule = switch (mode) {
			case OFF -> "Off: no automatic emails.";
			case DAILY -> "Every day at 09:00 (Addis Ababa), when something is new.";
			case WEEKLY -> "Every Friday at 09:00 (Addis Ababa), when something is new.";
		};
		return new Status(mode, new Window(since, until, c.productCount, c.shopCount), lastUntil(), schedule);
	}

	public Mode mode() {
		return jdbc.queryForList("select value from app_settings where key = ?", String.class, MODE_KEY).stream().findFirst()
				.map(v -> {
					try {
						return Mode.valueOf(v);
					} catch (IllegalArgumentException e) {
						return Mode.OFF;
					}
				}).orElse(Mode.OFF);
	}

	public void setMode(Mode mode, String by) {
		setting(MODE_KEY, mode.name(), by);
		log.info("Automatic news email set to {} by {}", mode, by);
	}

	/** The digest as a member would see it now (the admin's preview); null when nothing is new. */
	public String previewHtml() {
		Status s = status();
		Content c = collect(s.next().since(), s.next().until());
		return c.isEmpty() ? null : email(c, period(s.mode()), "Yididia Endris", base() + "/unsubscribe").html();
	}

	public Notification.Status test(String to, String name) {
		Status s = status();
		Content c = collect(s.next().since(), s.next().until());
		if (c.isEmpty()) {
			throw new ApiException(HttpStatus.CONFLICT, "NOTHING_NEW", "Nothing new since the last digest, so there is nothing to send.");
		}
		return notifications.sendDigest("DIGEST_TEST:" + UUID.randomUUID(), to, email(c, period(s.mode()), name, base() + "/unsubscribe"), null);
	}

	/** The admin's "Send now": what is new since the last digest, to every member, starting at once. */
	public long sendNow(String by) {
		Status s = status();
		Content c = collect(s.next().since(), s.next().until());
		if (c.isEmpty()) {
			throw new ApiException(HttpStatus.CONFLICT, "NOTHING_NEW", "Nothing new since the last digest, so there is nothing to send.");
		}
		Integer sending = jdbc.queryForObject("select count(*) from announcements where status = 'SENDING'", Integer.class);
		if (pending() != null || (sending != null && sending > 0)) {
			throw new ApiException(HttpStatus.CONFLICT, "DIGEST_RUNNING", "An email is still being sent. Wait until it finishes.");
		}
		long id = begin("N" + Instant.now().getEpochSecond(), s.next().since(), s.next().until(), c, period(s.mode()), by);
		worker.submit(this::resume);
		return id;
	}

	/** Every morning at 09:00 in Sodo: finish yesterday's list if it was too long, then send today's digest if due. */
	@Scheduled(cron = "0 0 9 * * *", zone = "Africa/Addis_Ababa")
	public void morning() {
		try {
			if (pending() != null) {
				resume();
				return;
			}
			Mode mode = mode();
			LocalDate today = LocalDate.now(ADDIS);
			if (mode == Mode.OFF || (mode == Mode.WEEKLY && today.getDayOfWeek() != DayOfWeek.FRIDAY)) {
				return;
			}
			Instant until = Instant.now();
			Instant since = since(mode == Mode.DAILY ? Duration.ofDays(1) : Duration.ofDays(7), until);
			Content c = collect(since, until);
			if (c.isEmpty()) {
				setting(LAST_KEY, String.valueOf(until.getEpochSecond()), "automatic");
				log.info("Automatic news email: nothing new since {}, nothing sent", since);
				return;
			}
			begin((mode == Mode.DAILY ? "D" : "W") + today, since, until, c, period(mode), "automatic");
			resume();
		} catch (RuntimeException e) {
			log.warn("Automatic news email failed: {}", e.getMessage());
		}
	}

	// ---------- sending ----------

	private long begin(String key, Instant since, Instant until, Content c, String period, String by) {
		int audience = jdbc.queryForObject("""
				select count(*) from users where role = 'CUSTOMER' and email is not null and email <> '' and news_emails""", Integer.class);
		GeneratedKeyHolder keys = new GeneratedKeyHolder();
		String subject = subject(c);
		jdbc.update(con -> {
			var ps = con.prepareStatement("""
					insert into announcements (subject, headline, body, cta_url, audience, created_by)
					values (?, ?, ?, '/shop', ?, ?)""", new String[] { "id" });
			ps.setString(1, subject);
			ps.setString(2, headline(c, period));
			ps.setString(3, "Automatic digest: " + c.productCount + " new items, " + c.shopCount + " new shops");
			ps.setInt(4, audience);
			ps.setString(5, by);
			return ps;
		}, keys);
		long id = keys.getKey().longValue();
		setting(PENDING_KEY, key + "|" + since.getEpochSecond() + "|" + until.getEpochSecond() + "|" + id + "|" + period, by);
		log.info("Automatic news email {} ({}): {} items, {} shops, {} members", id, key, c.productCount, c.shopCount, audience);
		return id;
	}

	/** Sends the pending digest to the members who have not had it yet, up to today's limit. */
	void resume() {
		if (!running.compareAndSet(false, true)) {
			return;
		}
		try {
			String pending = pending();
			if (pending == null) {
				return;
			}
			String[] p = pending.split("\\|", 5);
			String key = p[0];
			Instant since = Instant.ofEpochSecond(Long.parseLong(p[1]));
			Instant until = Instant.ofEpochSecond(Long.parseLong(p[2]));
			long id = Long.parseLong(p[3]);
			String period = p[4];
			Content c = collect(since, until);
			Integer sentToday = jdbc.queryForObject("""
					select count(*) from notifications where kind in ('DIGEST', 'ANNOUNCEMENT') and status = 'SENT' and sent_at > now() - interval '24 hours'""",
					Integer.class);
			int room = Math.max(0, dailyCap - (sentToday == null ? 0 : sentToday));
			List<Map<String, Object>> people = jdbc.queryForList("""
					select u.id, u.email, u.full_name from users u
					where u.role = 'CUSTOMER' and u.email is not null and u.email <> '' and u.news_emails
					  and not exists (select 1 from notifications n where n.dedupe_key = 'DIGEST:' || ? || ':' || u.id::text)
					order by u.created_at""", key);
			int done = 0;
			for (Map<String, Object> person : people) {
				if (done >= room) {
					log.info("Automatic news email {}: daily limit reached, {} members left for tomorrow", id, people.size() - done);
					return;
				}
				UUID user = (UUID) person.get("id");
				String unsubscribe = announcements.unsubscribeUrl(user);
				Notification.Status status = notifications.sendDigest("DIGEST:" + key + ":" + user, (String) person.get("email"),
						email(c, period, (String) person.get("full_name"), unsubscribe), unsubscribe);
				String column = switch (status) {
					case SENT -> "sent";
					case FAILED -> "failed";
					default -> "skipped";
				};
				jdbc.update("update announcements set " + column + " = " + column + " + 1 where id = ?", id);
				done++;
				if (status == Notification.Status.SENT && AnnouncementService.pauseMillis > 0) {
					Thread.sleep(AnnouncementService.pauseMillis);
				}
			}
			jdbc.update("update announcements set status = 'DONE', finished_at = ? where id = ?", Timestamp.from(Instant.now()), id);
			jdbc.update("delete from app_settings where key = ?", PENDING_KEY);
			setting(LAST_KEY, String.valueOf(until.getEpochSecond()), "automatic");
		} catch (InterruptedException e) {
			Thread.currentThread().interrupt();
		} finally {
			running.set(false);
		}
	}

	// ---------- content ----------

	record Content(List<EmailTemplates.DigestShop> shops, List<EmailTemplates.DigestProduct> products, int shopCount, int productCount) {

		boolean isEmpty() {
			return shopCount == 0 && productCount == 0;
		}
	}

	Content collect(Instant since, Instant until) {
		Timestamp a = Timestamp.from(since);
		Timestamp b = Timestamp.from(until);
		String base = base();
		List<EmailTemplates.DigestShop> shops = jdbc.query("""
				select name, slug, area, logo_key from shops
				where status = 'APPROVED' and created_at >= ? and created_at < ? order by created_at desc limit 4""",
				(rs, i) -> new EmailTemplates.DigestShop(rs.getString("name"), rs.getString("area"), base + "/shops/" + rs.getString("slug"),
						rs.getString("logo_key") == null ? null : abs(media.urlFor(rs.getString("logo_key")))),
				a, b);
		Integer shopCount = jdbc.queryForObject("select count(*) from shops where status = 'APPROVED' and created_at >= ? and created_at < ?",
				Integer.class, a, b);
		String visible = """
				from products p join categories c on c.id = p.category_id left join shops s on s.id = p.shop_id
				where p.created_at >= ? and p.created_at < ? and p.active = true and c.active = true and p.blocked_reason is null
				  and (s.id is null or s.status = 'APPROVED')""";
		List<EmailTemplates.DigestProduct> products = jdbc.query("""
				select p.name, p.slug, p.price, p.specs::text as specs, coalesce(p.area, s.area) as area, p.image_url,
				  (select i.thumb_key from product_images i where i.product_id = p.id order by i.position limit 1) as thumb
				""" + visible + " order by (select count(*) from product_images i where i.product_id = p.id) > 0 desc, p.created_at desc limit 6",
				(rs, i) -> {
					String thumb = rs.getString("thumb");
					String image = thumb != null ? abs(media.urlFor(thumb)) : rs.getString("image_url") == null ? null : abs(rs.getString("image_url"));
					return new EmailTemplates.DigestProduct(rs.getString("name"), price(rs.getBigDecimal("price"), rs.getString("specs")),
							rs.getString("area"), base + "/product/" + rs.getString("slug"), image);
				},
				a, b);
		Integer productCount = jdbc.queryForObject("select count(*) " + visible, Integer.class, a, b);
		return new Content(shops, products, shopCount == null ? 0 : shopCount, productCount == null ? 0 : productCount);
	}

	private EmailTemplates.Email email(Content c, String period, String name, String unsubscribe) {
		String intro = "Here is what shops and people in Wolaita Sodo added on Sodo Gebeya " + period + ". Tap anything to see it, chat with the seller or call.";
		return EmailTemplates.digest(name, subject(c), headline(c, period), headlineAm(c, period), intro, c.shops(), c.products(),
				Math.max(0, c.productCount() - c.products().size()), base() + "/shop", base(), unsubscribe);
	}

	private static String subject(Content c) {
		return "New on Sodo Gebeya: " + counts(c);
	}

	private static String headline(Content c, String period) {
		String s = counts(c);
		return Character.toUpperCase(s.charAt(0)) + s.substring(1) + " " + period;
	}

	private static String counts(Content c) {
		String items = c.productCount() == 1 ? "1 new item" : c.productCount() + " new items";
		String shops = c.shopCount() == 1 ? "1 new shop" : c.shopCount() + " new shops";
		return c.productCount() > 0 && c.shopCount() > 0 ? items + " and " + shops : c.productCount() > 0 ? items : shops;
	}

	private static String headlineAm(Content c, String period) {
		String when = period.equals("today") ? "ዛሬ" : "በዚህ ሳምንት";
		String items = c.productCount() + " አዳዲስ እቃዎች";
		String shops = c.shopCount() + " አዳዲስ ሱቆች";
		return when + " " + (c.productCount() > 0 && c.shopCount() > 0 ? items + "ና " + shops : c.productCount() > 0 ? items : shops) + " በሶዶ ገበያ";
	}

	private static String period(Mode mode) {
		return mode == Mode.DAILY ? "today" : "this week";
	}

	private static String price(BigDecimal price, String specs) {
		String text = EmailTemplates.etb(price).replace(".00", "");
		String per = CatalogController.ProductDto.pricePerOf(specs);
		return per == null ? text : text + " / " + per.replaceFirst("(?i)^per ", "").toLowerCase(java.util.Locale.ROOT);
	}

	// ---------- settings ----------

	private Instant since(Duration fallback, Instant until) {
		Instant last = lastUntil();
		return last != null && last.isBefore(until) ? last : until.minus(fallback);
	}

	private Instant lastUntil() {
		return jdbc.queryForList("select value from app_settings where key = ?", String.class, LAST_KEY).stream().findFirst()
				.map(v -> Instant.ofEpochSecond(Long.parseLong(v))).orElse(null);
	}

	private String pending() {
		return jdbc.queryForList("select value from app_settings where key = ?", String.class, PENDING_KEY).stream().findFirst().orElse(null);
	}

	private void setting(String key, String value, String by) {
		jdbc.update("""
				insert into app_settings (key, value, updated_at, updated_by) values (?, ?, now(), ?)
				on conflict (key) do update set value = excluded.value, updated_at = now(), updated_by = excluded.updated_by""", key, value, by);
	}

	private String abs(String u) {
		return u == null ? null : u.startsWith("http") ? u : base() + (u.startsWith("/") ? u : "/" + u);
	}

	private String base() {
		return app.publicBaseUrl().replaceAll("/+$", "");
	}
}
