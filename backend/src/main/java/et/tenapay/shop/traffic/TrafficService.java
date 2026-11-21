package et.tenapay.shop.traffic;

import java.net.InetAddress;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Records visits to the website and answers the team's Traffic page. A visit is made by the browser (one id per visit,
 * one per phone); each page and search is an event on it. Where the visit came from, the device and the place are
 * worked out once, on its first event.
 */
@Service
public class TrafficService {

	private static final Logger log = LoggerFactory.getLogger(TrafficService.class);
	static final ZoneId SODO = ZoneId.of("Africa/Addis_Ababa");

	/** What the browser sends with each page or search. */
	public record Hit(UUID visitId, UUID visitorId, boolean newVisitor, String kind, String path, String referrer, String src,
			String campaign, String invite, String term, Integer results) {
	}

	private final JdbcTemplate jdbc;
	private final GeoIp geo;
	private final String ownHost;
	private final int fullIpDays;

	public TrafficService(JdbcTemplate jdbc, GeoIp geo, @Value("${app.public-base-url:}") String baseUrl,
			@Value("${app.traffic.full-ip-days:30}") int fullIpDays) {
		this.jdbc = jdbc;
		this.geo = geo;
		this.ownHost = hostOf(baseUrl);
		this.fullIpDays = fullIpDays;
	}

	@Transactional
	public void record(Hit h, String ip, String userAgent, UUID userId) {
		if (h.visitId() == null || h.visitorId() == null || TrafficSource.isBot(userAgent)) {
			return;
		}
		String kind = "SEARCH".equals(h.kind()) ? "SEARCH" : "PAGE";
		String path = TrafficSource.cleanPath(h.path());
		Boolean exists = jdbc.queryForObject("select exists(select 1 from traffic_visits where id = ?)", Boolean.class, h.visitId());
		if (!Boolean.TRUE.equals(exists)) {
			String refHost = TrafficSource.referrerHost(h.referrer(), ownHost);
			String source = TrafficSource.source(h.src(), userAgent, refHost);
			String validIp = validIp(ip);
			GeoIp.Place place = geo.lookup(validIp);
			jdbc.update("""
					insert into traffic_visits (id, visitor_id, new_visitor, ip, country, region, city, source, campaign,
					  referrer_host, landing_path, invite_code, user_id, device, os, browser)
					values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) on conflict (id) do nothing
					""", h.visitId(), h.visitorId(), h.newVisitor(), validIp, place == null ? null : place.country(),
					place == null ? null : place.region(), place == null ? null : place.city(), source, cut(h.campaign(), 80),
					refHost, path, inviteCode(h.invite()), userId, TrafficSource.device(userAgent), TrafficSource.os(userAgent),
					TrafficSource.browser(userAgent));
		}
		int mine = jdbc.update("""
				update traffic_visits set last_seen_at = now(), pages = pages + ?, user_id = coalesce(user_id, ?)
				where id = ? and visitor_id = ?
				""", "PAGE".equals(kind) ? 1 : 0, userId, h.visitId(), h.visitorId());
		if (mine == 0) {
			return; // a visit id from another phone: ignore
		}
		jdbc.update("insert into traffic_events (visit_id, kind, path, term, results) values (?, ?, ?, ?, ?)", h.visitId(), kind,
				path, "SEARCH".equals(kind) ? cut(h.term() == null ? null : h.term().trim().toLowerCase(), 100) : null,
				"SEARCH".equals(kind) ? h.results() : null);
	}

	// ---------------------------------------------------------------- the team's Traffic page

	/** Everything on the Traffic page for the last {@code days} days (1 = today, from midnight in Sodo). */
	public Map<String, Object> summary(int days) {
		Timestamp from = Timestamp.from(since(days));
		Map<String, Object> out = new LinkedHashMap<>();
		out.put("days", days);
		out.put("totals", jdbc.queryForMap("""
				select count(distinct visitor_id) as visitors, count(*) as visits, coalesce(sum(pages), 0) as pageviews,
				  count(distinct visitor_id) filter (where new_visitor) as new_visitors,
				  coalesce(round(avg(extract(epoch from last_seen_at - started_at))), 0) as avg_seconds,
				  (select count(*) from users where role = 'CUSTOMER' and created_at >= ?) as signups,
				  (select count(distinct visitor_id) from traffic_visits where last_seen_at >= now() - interval '5 minutes') as live_now
				from traffic_visits where started_at >= ?
				""", from, from));
		String bucket = days <= 1 ? "hour" : "day";
		out.put("series", jdbc.queryForList("""
				select to_char(date_trunc('%s', started_at at time zone 'Africa/Addis_Ababa'), 'YYYY-MM-DD"T"HH24:MI') as at,
				  count(distinct visitor_id) as visitors, count(*) as visits, coalesce(sum(pages), 0) as pageviews
				from traffic_visits where started_at >= ? group by 1 order by 1
				""".formatted(bucket), from));
		out.put("sources", jdbc.queryForList("""
				select v.source, count(distinct v.visitor_id) as visitors, count(*) as visits, coalesce(sum(v.pages), 0) as pageviews,
				  count(distinct u.id) as signups
				from traffic_visits v
				left join users u on u.id = v.user_id and u.created_at between v.started_at - interval '5 minutes' and v.last_seen_at + interval '30 minutes'
				where v.started_at >= ? group by v.source order by visitors desc
				""", from));
		out.put("campaigns", jdbc.queryForList("""
				select source, campaign, count(distinct visitor_id) as visitors, count(*) as visits
				from traffic_visits where started_at >= ? and campaign is not null
				group by source, campaign order by visitors desc limit 30
				""", from));
		out.put("referrers", jdbc.queryForList("""
				select referrer_host as host, count(distinct visitor_id) as visitors from traffic_visits
				where started_at >= ? and referrer_host is not null group by 1 order by 2 desc limit 20
				""", from));
		out.put("pages", jdbc.queryForList("""
				select e.path, count(*) as views, count(distinct v.visitor_id) as visitors,
				  coalesce(p.name, s.name) as name
				from traffic_events e join traffic_visits v on v.id = e.visit_id
				left join products p on e.path like '/product/%' and p.slug = substring(e.path from 10)
				left join shops s on e.path like '/shops/%' and s.slug = substring(e.path from 8)
				where e.at >= ? and e.kind = 'PAGE'
				group by e.path, p.name, s.name order by views desc limit 25
				""", from));
		out.put("searches", jdbc.queryForList("""
				select term, count(*) as times, count(*) filter (where results = 0) as empty, max(results) as results
				from traffic_events where at >= ? and kind = 'SEARCH' and term is not null and term <> ''
				group by term order by times desc limit 25
				""", from));
		out.put("emptySearches", jdbc.queryForList("""
				select term, count(*) as times from traffic_events
				where at >= ? and kind = 'SEARCH' and results = 0 and term is not null and term <> ''
				group by term order by times desc limit 15
				""", from));
		out.put("devices", breakdown("device", from));
		out.put("os", breakdown("os", from));
		out.put("browsers", breakdown("browser", from));
		out.put("countries", breakdown("country", from));
		out.put("cities", jdbc.queryForList("""
				select city as name, country, count(distinct visitor_id) as visitors from traffic_visits
				where started_at >= ? and city is not null group by city, country order by visitors desc limit 15
				""", from));
		out.put("invites", jdbc.queryForList("""
				select v.invite_code as code, u.full_name as inviter, count(distinct v.visitor_id) as visitors, count(*) as visits,
				  (select count(*) from invite_referrals r where r.inviter_id = u.id and r.created_at >= ?) as joined
				from traffic_visits v left join users u on u.invite_code = v.invite_code
				where v.started_at >= ? and v.invite_code is not null
				group by v.invite_code, u.id, u.full_name order by visitors desc limit 25
				""", from, from));
		out.put("fullIpDays", fullIpDays);
		return out;
	}

	/** Recent visits, newest first, optionally only one source or only signed-in people. */
	public List<Map<String, Object>> visits(String source, boolean signedIn, String q, int page, int size) {
		StringBuilder where = new StringBuilder("where true");
		List<Object> args = new java.util.ArrayList<>();
		if (source != null && !source.isBlank()) {
			where.append(" and v.source = ?");
			args.add(source);
		}
		if (signedIn) {
			where.append(" and v.user_id is not null");
		}
		if (q != null && !q.isBlank()) {
			where.append(" and (v.ip like ? or u.full_name ilike ? or u.phone like ? or v.city ilike ? or v.invite_code = upper(?))");
			String like = "%" + q.trim() + "%";
			args.addAll(List.of(q.trim() + "%", like, like, like, q.trim()));
		}
		args.add(Math.min(size, 100));
		args.add(Math.max(page, 0) * Math.min(size, 100));
		return jdbc.queryForList("""
				select v.id, v.started_at, v.last_seen_at, v.ip, v.ip_trimmed, v.country, v.region, v.city, v.source, v.campaign,
				  v.referrer_host, v.landing_path, v.invite_code, v.device, v.os, v.browser, v.pages, v.new_visitor,
				  u.full_name as user_name, u.phone as user_phone,
				  (select count(*) from traffic_visits o where o.visitor_id = v.visitor_id) as visits_by_this_phone
				from traffic_visits v left join users u on u.id = v.user_id
				%s order by v.started_at desc limit ? offset ?
				""".formatted(where), args.toArray());
	}

	/** One visit's pages and searches, in order. */
	public List<Map<String, Object>> trail(UUID visitId) {
		return jdbc.queryForList("""
				select e.at, e.kind, e.path, e.term, e.results, coalesce(p.name, s.name) as name
				from traffic_events e
				left join products p on e.path like '/product/%' and p.slug = substring(e.path from 10)
				left join shops s on e.path like '/shops/%' and s.slug = substring(e.path from 8)
				where e.visit_id = ? order by e.at, e.id limit 500
				""", visitId);
	}

	// ---------------------------------------------------------------- keeping it small and fair

	/** Daily: full IP addresses older than the limit are cut to their network; visits older than 13 months go. */
	@Scheduled(cron = "0 15 3 * * *", zone = "Africa/Addis_Ababa")
	@Transactional
	public void tidy() {
		int trimmed = jdbc.update("""
				update traffic_visits set ip_trimmed = true,
				  ip = host(network(set_masklen(ip::inet, case when family(ip::inet) = 4 then 24 else 48 end)))
				where not ip_trimmed and ip is not null and started_at < now() - make_interval(days => ?)
				""", fullIpDays);
		int gone = jdbc.update("delete from traffic_visits where started_at < now() - interval '13 months'");
		if (trimmed + gone > 0) {
			log.info("Traffic tidy: {} IP addresses shortened, {} old visits removed", trimmed, gone);
		}
	}

	// ---------------------------------------------------------------- helpers

	private List<Map<String, Object>> breakdown(String column, Timestamp from) {
		return jdbc.queryForList("""
				select coalesce(%1$s, 'Unknown') as name, count(distinct visitor_id) as visitors from traffic_visits
				where started_at >= ? group by 1 order by 2 desc limit 12
				""".formatted(column), from);
	}

	static Instant since(int days) {
		LocalDate today = LocalDate.now(SODO);
		return today.minusDays(Math.max(1, days) - 1L).atStartOfDay(SODO).toInstant();
	}

	private static String validIp(String ip) {
		if (ip == null || ip.isBlank() || ip.length() > 45 || !ip.matches("[0-9a-fA-F:.]+")) {
			return null;
		}
		try {
			return InetAddress.getByName(ip).getHostAddress();
		} catch (Exception e) {
			return null;
		}
	}

	private static String inviteCode(String code) {
		if (code == null) return null;
		String c = code.trim().toUpperCase();
		return c.matches("[A-Z0-9]{4,12}") ? c : null;
	}

	private static String cut(String s, int max) {
		if (s == null || s.isBlank()) return null;
		String t = s.trim();
		return t.length() > max ? t.substring(0, max) : t;
	}

	private static String hostOf(String url) {
		try {
			String h = java.net.URI.create(url).getHost();
			return h == null ? null : h.toLowerCase();
		} catch (Exception e) {
			return null;
		}
	}
}
