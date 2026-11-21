package et.tenapay.shop.invite;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Invite friends. Each person gets a short code ({@code /?invite=CODE}). When someone opens an account after following
 * it, the website asks to credit the inviter: only a new account (opened in the last {@link #NEW_ACCOUNT}), only once
 * per account, never yourself, and only to an active account. The top inviters are counted by people who joined.
 */
@Service
public class InviteService {

	/** An account counts as "new", and so can be credited, for this long after it was opened. */
	static final Duration NEW_ACCOUNT = Duration.ofDays(7);
	private static final String ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O, 1/I: easy to read aloud
	private static final ZoneId SODO = ZoneId.of("Africa/Addis_Ababa");
	private static final SecureRandom RANDOM = new SecureRandom();

	public record Mine(String code, long joined, long joinedThisMonth, Integer rank, List<Joined> recent, long opened,
			List<Opened> openedFrom) {
	}

	/** How many different phones opened the link, from where (Telegram, Facebook, QR code...). */
	public record Opened(String source, long people) {
	}

	/** For the team: who invited whom, and where the new person came from. */
	public record Referral(String invitee, String inviteePhone, String inviter, String inviterPhone, String source, Instant at) {
	}

	public record Joined(String name, Instant at) {
	}

	public record Leader(int rank, String name, long joined, boolean me) {
	}

	public record AdminRow(UUID userId, String fullName, String email, String phone, String code, long joined,
			long joinedThisMonth, Instant lastJoinedAt) {
	}

	/** {@code credited} false with a reason: NOT_FOUND, SELF, ALREADY_INVITED, NOT_NEW. */
	public record Claim(boolean credited, String reason) {
	}

	private final JdbcTemplate jdbc;

	public InviteService(JdbcTemplate jdbc) {
		this.jdbc = jdbc;
	}

	/** The person's invite code, made the first time it is asked for. */
	@Transactional
	public String codeFor(UUID userId) {
		String existing = jdbc.queryForObject("select invite_code from users where id = ?", String.class, userId);
		if (existing != null) {
			return existing;
		}
		for (int attempt = 0; attempt < 10; attempt++) {
			String code = randomCode();
			try {
				int n = jdbc.update("update users set invite_code = ? where id = ? and invite_code is null", code, userId);
				if (n == 1) {
					return code;
				}
				return jdbc.queryForObject("select invite_code from users where id = ?", String.class, userId);
			} catch (DuplicateKeyException taken) {
				// another person has this code already: try another
			}
		}
		throw new IllegalStateException("Could not make an invite code");
	}

	@Transactional
	public Mine mine(UUID userId) {
		String code = codeFor(userId);
		Instant month = monthStart();
		long joined = count("select count(*) from invite_referrals where inviter_id = ?", userId);
		long thisMonth = count("select count(*) from invite_referrals where inviter_id = ? and created_at >= ?", userId,
				java.sql.Timestamp.from(month));
		Integer rank = null;
		if (joined > 0) {
			// 1 + the number of people with more joins (all time)
			rank = 1 + jdbc.queryForObject("""
					select count(*) from (select inviter_id from invite_referrals group by inviter_id having count(*) > ?) t
					""", Integer.class, joined);
		}
		List<Joined> recent = jdbc.query("""
				select u.full_name, r.created_at from invite_referrals r join users u on u.id = r.invitee_id
				where r.inviter_id = ? order by r.created_at desc limit 10
				""", (rs, i) -> new Joined(shortName(rs.getString(1)), rs.getTimestamp(2).toInstant()), userId);
		List<Opened> from = jdbc.query("""
				select source, count(distinct visitor_id) from traffic_visits where invite_code = ?
				group by source order by 2 desc
				""", (rs, i) -> new Opened(rs.getString(1), rs.getLong(2)), code);
		long opened = count("select count(distinct visitor_id) from traffic_visits where invite_code = ?", code);
		return new Mine(code, joined, thisMonth, rank, recent, opened, from);
	}

	/** Credits the inviter behind {@code code} for the signed-in person's new account, if every rule allows it. */
	@Transactional
	public Claim claim(UUID inviteeId, String code, UUID visitorId) {
		String clean = code == null ? "" : code.trim().toUpperCase(Locale.ROOT);
		List<UUID> inviter = jdbc.queryForList("select id from users where invite_code = ? and enabled = true", UUID.class, clean);
		if (clean.isEmpty() || inviter.isEmpty()) {
			return new Claim(false, "NOT_FOUND");
		}
		if (inviter.get(0).equals(inviteeId)) {
			return new Claim(false, "SELF");
		}
		Instant opened = jdbc.queryForObject("select created_at from users where id = ?", java.sql.Timestamp.class, inviteeId)
				.toInstant();
		if (opened.isBefore(Instant.now().minus(NEW_ACCOUNT))) {
			return new Claim(false, "NOT_NEW");
		}
		try {
			// where this phone first came from with the invite (Telegram, Facebook, QR code...), if the visit was counted
			List<String> source = visitorId == null ? List.of() : jdbc.queryForList("""
					select source from traffic_visits where visitor_id = ? and invite_code = ? order by started_at limit 1
					""", String.class, visitorId, clean);
			jdbc.update("insert into invite_referrals (inviter_id, invitee_id, source) values (?, ?, ?)", inviter.get(0), inviteeId,
					source.isEmpty() ? null : source.get(0));
			return new Claim(true, null);
		} catch (DuplicateKeyException already) {
			return new Claim(false, "ALREADY_INVITED");
		}
	}

	/** The top inviters for everyone to see: first name and the first letter of the last name only. */
	public List<Leader> leaderboard(String period, UUID me, int limit) {
		boolean month = "month".equalsIgnoreCase(period);
		String sql = """
				select r.inviter_id, u.full_name, count(*) as joined, max(r.created_at) as last_at
				from invite_referrals r join users u on u.id = r.inviter_id
				where u.enabled = true %s
				group by r.inviter_id, u.full_name
				order by joined desc, last_at asc
				limit ?
				""".formatted(month ? "and r.created_at >= ?" : "");
		Object[] args = month ? new Object[] { java.sql.Timestamp.from(monthStart()), limit } : new Object[] { limit };
		int[] rank = { 0 };
		return jdbc.query(sql, (rs, i) -> new Leader(++rank[0], shortName(rs.getString(2)), rs.getLong(3),
				me != null && me.equals(rs.getObject(1, UUID.class))), args);
	}

	/** For the Sodo Gebeya team: full names and contacts, to thank or reward the top inviters. */
	public List<AdminRow> adminList(int limit) {
		java.sql.Timestamp month = java.sql.Timestamp.from(monthStart());
		return jdbc.query("""
				select u.id, u.full_name, u.email, u.phone, u.invite_code, count(*) as joined,
				       count(*) filter (where r.created_at >= ?) as this_month, max(r.created_at) as last_at
				from invite_referrals r join users u on u.id = r.inviter_id
				group by u.id, u.full_name, u.email, u.phone, u.invite_code
				order by joined desc, last_at asc
				limit ?
				""", (rs, i) -> new AdminRow(rs.getObject(1, UUID.class), rs.getString(2), rs.getString(3), rs.getString(4),
				rs.getString(5), rs.getLong(6), rs.getLong(7), rs.getTimestamp(8).toInstant()), month, limit);
	}

	public List<Referral> recentReferrals(int limit) {
		return jdbc.query("""
				select i.full_name, i.phone, u.full_name, u.phone, r.source, r.created_at
				from invite_referrals r join users i on i.id = r.invitee_id join users u on u.id = r.inviter_id
				order by r.created_at desc limit ?
				""", (rs, n) -> new Referral(rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4), rs.getString(5),
				rs.getTimestamp(6).toInstant()), limit);
	}

	public Map<String, Long> totals() {
		return Map.of("joined", count("select count(*) from invite_referrals"),
				"inviters", count("select count(distinct inviter_id) from invite_referrals"),
				"joinedThisMonth", count("select count(*) from invite_referrals where created_at >= ?", java.sql.Timestamp.from(monthStart())));
	}

	/** "Abebe Kebede" → "Abebe K."; no name → a neutral label. */
	static String shortName(String fullName) {
		if (fullName == null || fullName.isBlank()) {
			return "Sodo Gebeya member";
		}
		String[] parts = fullName.trim().split("\\s+");
		return parts.length == 1 ? parts[0] : parts[0] + " " + parts[parts.length - 1].charAt(0) + ".";
	}

	private static Instant monthStart() {
		return LocalDate.now(SODO).withDayOfMonth(1).atStartOfDay(SODO).toInstant();
	}

	private long count(String sql, Object... args) {
		Long n = jdbc.queryForObject(sql, Long.class, args);
		return n == null ? 0 : n;
	}

	private static String randomCode() {
		StringBuilder sb = new StringBuilder(7);
		for (int i = 0; i < 7; i++) {
			sb.append(ALPHABET.charAt(RANDOM.nextInt(ALPHABET.length())));
		}
		return sb.toString();
	}
}
