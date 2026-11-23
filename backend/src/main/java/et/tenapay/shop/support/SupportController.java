package et.tenapay.shop.support;

import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import et.tenapay.shop.common.ApiException;
import et.tenapay.shop.config.RateLimitFilter;
import et.tenapay.shop.user.AuthService;
import et.tenapay.shop.user.CurrentUser;
import et.tenapay.shop.user.PhoneAuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * "Talk to us" from the Help page (anyone, signed in or not): forgot password without email access, a locked or
 * blocked account, or anything else. The team sees them in Admin → Help requests, with the matching account and its
 * state (blocked, locked), and marks them done.
 */
@RestController
public class SupportController {

	static final Set<String> TOPICS = Set.of("FORGOT_PASSWORD", "LOCKED", "BLOCKED", "OTHER");
	/** At most this many requests an hour from one address, so the form cannot be used to flood the team. */
	static final int PER_HOUR = 5;

	public record NewRequest(@NotBlank @Size(max = 20) String topic, @NotBlank @Size(max = 200) String fullName,
			@NotBlank @Size(max = 30) String phone, @Email @Size(max = 200) String email, @Size(max = 2000) String message) {
	}

	public record Done(@Size(max = 500) String note) {
	}

	private final JdbcTemplate jdbc;

	public SupportController(JdbcTemplate jdbc) {
		this.jdbc = jdbc;
	}

	@PostMapping("/api/support")
	public Map<String, Object> create(@Valid @RequestBody NewRequest req, HttpServletRequest http) {
		String topic = TOPICS.contains(req.topic()) ? req.topic() : "OTHER";
		String phone;
		try {
			phone = PhoneAuthService.mobile(req.phone());
		} catch (ApiException e) {
			throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_PHONE", "Enter a phone number we can call, like 0911 234 567.");
		}
		String ip = RateLimitFilter.clientOf(http);
		if (ip != null) {
			Long recent = jdbc.queryForObject("select count(*) from support_requests where ip = ? and created_at > now() - interval '1 hour'", Long.class, ip);
			if (recent != null && recent >= PER_HOUR) {
				throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "TOO_MANY", "We already have your messages. Please wait for our call, or call us.");
			}
		}
		String email = req.email() == null || req.email().isBlank() ? null : AuthService.normalizeEmail(req.email());
		Long id = jdbc.queryForObject("""
				insert into support_requests (topic, full_name, phone, email, message, user_id, ip) values (?, ?, ?, ?, ?, ?, ?) returning id
				""", Long.class, topic, req.fullName().trim(), phone, email, blank(req.message()),
				CurrentUser.get().map(CurrentUser::id).orElse(null), ip);
		return Map.of("id", id, "message", "Thank you. We'll call or message you on " + phone + " soon.");
	}

	/** For the team: requests with the account they seem to be about (same email or phone) and its state. */
	@GetMapping("/api/admin/support")
	public Map<String, Object> list(@RequestParam(defaultValue = "OPEN") String status) {
		List<Map<String, Object>> rows = jdbc.queryForList("""
				select r.*, u.id as account_id, u.full_name as account_name, u.enabled as account_enabled,
				  (u.locked_until is not null and u.locked_until > now()) as account_locked, u.role as account_role
				from support_requests r
				left join lateral (
				  select * from users x where (r.user_id is not null and x.id = r.user_id)
				    or (r.email is not null and lower(x.email) = r.email) or x.phone = r.phone
				  order by (x.id = r.user_id) desc nulls last, (lower(x.email) = r.email) desc nulls last limit 1
				) u on true
				where (? = 'ALL' or r.status = ?) order by r.created_at desc limit 200
				""", status, status);
		Long open = jdbc.queryForObject("select count(*) from support_requests where status = 'OPEN'", Long.class);
		return Map.of("requests", rows, "open", open == null ? 0 : open);
	}

	@PostMapping("/api/admin/support/{id}/done")
	public Map<String, Object> done(@PathVariable long id, @Valid @RequestBody Done req) {
		String by = CurrentUser.require().email();
		int n = jdbc.update("update support_requests set status = 'DONE', note = ?, done_by = ?, done_at = now() where id = ?", blank(req.note()), by, id);
		if (n == 0) {
			throw ApiException.notFound("Help request");
		}
		return Map.of("done", true);
	}

	private static String blank(String s) {
		return s == null || s.isBlank() ? null : s.trim();
	}
}
