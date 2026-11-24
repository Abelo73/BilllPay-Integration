package et.tenapay.shop.admin;

import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import et.tenapay.shop.common.ApiException;
import et.tenapay.shop.traffic.TrafficSource;

/**
 * The team's Customers page (ADMIN and SUPPORT): who registered, who is active, who chats, sells and buys, and one
 * person's activity in detail. Chat message text is never shown here, only who talked with whom and how much
 * (reading a chat is for reported chats only).
 */
@RestController
@RequestMapping("/api/admin/people")
public class PeopleAdminController {

	private static final ZoneId SODO = ZoneId.of("Africa/Addis_Ababa");

	/** One row per customer with their activity counts; "since" is the start of the chosen period. */
	private static final String PEOPLE = """
			with p as (
			  select u.id, u.full_name, u.phone, u.email, u.created_at, u.last_login_at, u.enabled, u.language,
			    u.avatar_key, u.avatar_live_at,
			    u.google_sub is not null as google, u.phone_verified_at is not null as phone_verified,
			    u.email_verified_at is not null as email_verified,
			    (select max(v.last_seen_at) from traffic_visits v where v.user_id = u.id) as last_visit,
			    (select count(*) from traffic_visits v where v.user_id = u.id) as visits,
			    (select count(*) from chat_messages m where m.sender_id = u.id) as messages,
			    (select count(*) from chat_messages m where m.sender_id = u.id and m.created_at >= ?) as messages_in_period,
			    (select max(m.created_at) from chat_messages m where m.sender_id = u.id) as last_message_at,
			    (select count(*) from conversations c where c.buyer_id = u.id or c.shop_id = s.id) as conversations,
			    s.name as shop_name, s.slug as shop_slug, s.status as shop_status,
			    (select count(*) from products pr where pr.shop_id = s.id and pr.active) as listings,
			    (select count(*) from orders o where o.user_id = u.id) as orders,
			    (select count(*) from orders o where o.user_id = u.id and o.paid_at is not null) as paid_orders,
			    (select count(*) from favourites f where f.user_id = u.id) as favourites,
			    (select count(*) from invite_referrals r where r.inviter_id = u.id) as invited,
			    (select iu.full_name from invite_referrals r join users iu on iu.id = r.inviter_id where r.invitee_id = u.id) as invited_by,
			    (select v.source from traffic_visits v where v.user_id = u.id order by v.started_at limit 1) as first_source,
			    exists(select 1 from telegram_links t where t.user_id = u.id) as telegram,
			    exists(select 1 from pro_profiles pp where pp.owner_id = u.id) as pro,
			    exists(select 1 from talent_profiles tp where tp.user_id = u.id) as cv
			  from users u left join shops s on s.owner_id = u.id
			  where u.role = 'CUSTOMER'
			), q as (
			  select p.*, greatest(p.last_login_at, p.last_visit, p.last_message_at) as last_seen from p
			)
			""";

	private final JdbcTemplate jdbc;

	public PeopleAdminController(JdbcTemplate jdbc) {
		this.jdbc = jdbc;
	}

	@GetMapping("/summary")
	public Map<String, Object> summary(@RequestParam(defaultValue = "7") int days) {
		Timestamp from = since(days);
		Map<String, Object> out = new LinkedHashMap<>();
		out.put("totals", jdbc.queryForMap(PEOPLE + """
				select count(*) as customers,
				  count(*) filter (where created_at >= ?) as new_customers,
				  count(*) filter (where last_seen >= ?) as active,
				  count(*) filter (where messages_in_period > 0) as chatting,
				  count(*) filter (where shop_name is not null) as sellers,
				  count(*) filter (where listings > 0) as sellers_with_listings,
				  count(*) filter (where paid_orders > 0) as buyers,
				  count(*) filter (where telegram) as telegram,
				  count(*) filter (where coalesce(last_seen, created_at) < now() - interval '30 days') as inactive
				from q
				""", from, from, from));
		out.put("signups", jdbc.queryForList("""
				select to_char(date_trunc('day', created_at at time zone 'Africa/Addis_Ababa'), 'YYYY-MM-DD') as day, count(*) as people
				from users where role = 'CUSTOMER' and created_at >= ? group by 1 order by 1
				""", from));
		out.put("methods", jdbc.queryForList("""
				select case when google_sub is not null then 'Google' when email is null then 'Phone' else 'Email' end as method, count(*) as people
				from users where role = 'CUSTOMER' and created_at >= ? group by 1 order by 2 desc
				""", from));
		out.put("topChatters", jdbc.queryForList("""
				select u.id, u.full_name, s.name as shop_name, count(*) as messages, count(distinct m.conversation_id) as conversations
				from chat_messages m join users u on u.id = m.sender_id left join shops s on s.owner_id = u.id
				where m.created_at >= ? and u.role = 'CUSTOMER'
				group by u.id, u.full_name, s.name order by messages desc limit 10
				""", from));
		// people active each day: opened the site signed in, or sent a chat message
		out.put("activeDaily", jdbc.queryForList("""
				select to_char(day, 'YYYY-MM-DD') as day, count(distinct user_id) as people from (
				  select v.user_id, date_trunc('day', v.last_seen_at at time zone 'Africa/Addis_Ababa') as day
				  from traffic_visits v join users u on u.id = v.user_id where u.role = 'CUSTOMER' and v.last_seen_at >= ?
				  union all
				  select m.sender_id, date_trunc('day', m.created_at at time zone 'Africa/Addis_Ababa')
				  from chat_messages m join users u on u.id = m.sender_id where u.role = 'CUSTOMER' and m.created_at >= ?
				) a group by 1 order by 1
				""", from, from));
		// what kind of customers: sellers (have a shop), buyers (ordered, no shop), the rest are browsing
		out.put("mix", jdbc.queryForMap("""
				select count(*) filter (where s.id is not null) as sellers,
				  count(*) filter (where s.id is null and exists(select 1 from orders o where o.user_id = u.id)) as buyers,
				  count(*) filter (where s.id is null and not exists(select 1 from orders o where o.user_id = u.id)) as browsing
				from users u left join shops s on s.owner_id = u.id where u.role = 'CUSTOMER'
				"""));
		// where the people who joined in this period first came from (their first counted visit)
		out.put("sources", jdbc.queryForList("""
				select coalesce((select v.source from traffic_visits v where v.user_id = u.id order by v.started_at limit 1), 'Not known') as source,
				  count(*) as people
				from users u where u.role = 'CUSTOMER' and u.created_at >= ? group by 1 order by 2 desc
				""", from));
		out.put("chats", jdbc.queryForMap("""
				select count(*) as messages, count(distinct conversation_id) as conversations,
				  (select count(*) from conversations where created_at >= ?) as new_conversations
				from chat_messages where created_at >= ?
				""", from, from));
		return out;
	}

	@GetMapping
	public Map<String, Object> list(@RequestParam(defaultValue = "7") int days, @RequestParam(defaultValue = "all") String filter,
			@RequestParam(required = false) String q, @RequestParam(defaultValue = "newest") String sort,
			@RequestParam(defaultValue = "0") int page) {
		Timestamp from = since(days);
		List<Object> args = new ArrayList<>(List.of(from));
		StringBuilder where = new StringBuilder(" where true");
		switch (filter) {
			case "new" -> { where.append(" and created_at >= ?"); args.add(from); }
			case "active" -> { where.append(" and last_seen >= ?"); args.add(from); }
			case "chatting" -> where.append(" and messages_in_period > 0");
			case "sellers" -> where.append(" and shop_name is not null");
			case "buyers" -> where.append(" and orders > 0");
			case "inactive" -> where.append(" and coalesce(last_seen, created_at) < now() - interval '30 days'");
			default -> { }
		}
		if (q != null && !q.isBlank()) {
			where.append(" and (full_name ilike ? or phone like ? or email ilike ? or shop_name ilike ?)");
			String like = "%" + q.trim() + "%";
			args.addAll(List.of(like, like, like, like));
		}
		String order = switch (sort) {
			case "last_seen" -> "last_seen desc nulls last";
			case "messages" -> "messages_in_period desc, messages desc";
			case "orders" -> "orders desc";
			case "visits" -> "visits desc";
			default -> "created_at desc";
		};
		long total = jdbc.queryForObject(PEOPLE + "select count(*) from q" + where, Long.class, args.toArray());
		args.add(Math.max(page, 0) * 50);
		List<Map<String, Object>> rows = jdbc.queryForList(PEOPLE + "select * from q" + where + " order by " + order + ", id limit 50 offset ?",
				args.toArray());
		return Map.of("content", rows, "total", total, "page", page);
	}

	@GetMapping("/{id}")
	public Map<String, Object> person(@PathVariable UUID id) {
		List<Map<String, Object>> rows = jdbc.queryForList(PEOPLE + "select * from q where id = ?", since(30), id);
		if (rows.isEmpty()) {
			throw ApiException.notFound("Customer");
		}
		Map<String, Object> out = new LinkedHashMap<>();
		out.put("person", rows.get(0));
		List<Map<String, Object>> logins = jdbc.queryForList("""
				select created_at, success, reason, portal, ip, user_agent from login_events where user_id = ?
				order by created_at desc limit 20
				""", id);
		for (Map<String, Object> l : logins) {
			String ua = (String) l.remove("user_agent");
			l.put("device", ua == null ? null : TrafficSource.device(ua) + " · " + TrafficSource.os(ua) + " · " + TrafficSource.browser(ua));
		}
		out.put("logins", logins);
		out.put("visits", jdbc.queryForList("""
				select id, started_at, last_seen_at, source, campaign, pages, device, os, browser, city, country, ip, ip_trimmed
				from traffic_visits where user_id = ? order by started_at desc limit 20
				""", id));
		// who they talked with and how much; never the words
		out.put("conversations", jdbc.queryForList("""
				select c.id, c.created_at, c.last_message_at,
				  case when c.buyer_id = ? then 'buyer' else 'seller' end as my_side,
				  case when c.buyer_id = ? then s.name else b.full_name end as other_party,
				  pr.name as product,
				  (select count(*) from chat_messages m where m.conversation_id = c.id) as messages,
				  (select count(*) from chat_messages m where m.conversation_id = c.id and m.sender_id = ?) as my_messages,
				  c.blocked_by is not null as blocked
				from conversations c join shops s on s.id = c.shop_id join users b on b.id = c.buyer_id
				left join products pr on pr.id = c.product_id
				where c.buyer_id = ? or s.owner_id = ?
				order by c.last_message_at desc nulls last limit 30
				""", id, id, id, id, id));
		out.put("orders", jdbc.queryForList("""
				select order_number, status, total, currency, created_at, paid_at from orders where user_id = ?
				order by created_at desc limit 20
				""", id));
		out.put("listings", jdbc.queryForList("""
				select pr.name, pr.slug, pr.price, pr.active, pr.created_at from products pr join shops s on s.id = pr.shop_id
				where s.owner_id = ? order by pr.created_at desc limit 15
				""", id));
		out.put("invited", jdbc.queryForList("""
				select u.full_name, r.source, r.created_at from invite_referrals r join users u on u.id = r.invitee_id
				where r.inviter_id = ? order by r.created_at desc limit 30
				""", id));
		out.put("jobs", jdbc.queryForMap("""
				select (select count(*) from job_applications where user_id = ?) as applications,
				  (select count(*) from job_posts where employer_id = ?) as posts
				""", id, id));
		return out;
	}

	private static Timestamp since(int days) {
		int d = Math.min(Math.max(days, 1), 365);
		return Timestamp.from(LocalDate.now(SODO).minusDays(d - 1L).atStartOfDay(SODO).toInstant());
	}
}
