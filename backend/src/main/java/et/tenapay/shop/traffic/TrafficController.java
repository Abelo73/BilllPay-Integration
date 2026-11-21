package et.tenapay.shop.traffic;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import et.tenapay.shop.config.RateLimitFilter;
import et.tenapay.shop.user.CurrentUser;
import jakarta.servlet.http.HttpServletRequest;

/**
 * POST /api/visit: the website reports a page or a search (anyone, signed in or not; answers 204, never an error, so
 * a visit never breaks a page). GET /api/admin/traffic...: the team's Traffic page (ADMIN and SUPPORT).
 */
@RestController
public class TrafficController {

	private final TrafficService traffic;

	public TrafficController(TrafficService traffic) {
		this.traffic = traffic;
	}

	@PostMapping("/api/visit")
	public ResponseEntity<Void> visit(@RequestBody TrafficService.Hit hit, HttpServletRequest request,
			@RequestHeader(value = "User-Agent", required = false) String ua) {
		try {
			UUID user = CurrentUser.get().filter(u -> !u.role().isStaff()).map(CurrentUser::id).orElse(null);
			traffic.record(hit, RateLimitFilter.clientOf(request), ua, user);
		} catch (RuntimeException ignored) {
			// counting a visit must never break the website
		}
		return ResponseEntity.noContent().build();
	}

	@GetMapping("/api/admin/traffic")
	public Map<String, Object> summary(@RequestParam(defaultValue = "7") int days) {
		return traffic.summary(Math.min(Math.max(days, 1), 365));
	}

	@GetMapping("/api/admin/traffic/visits")
	public List<Map<String, Object>> visits(@RequestParam(required = false) String source,
			@RequestParam(defaultValue = "false") boolean signedIn, @RequestParam(required = false) String q,
			@RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "50") int size) {
		return traffic.visits(source, signedIn, q, page, size);
	}

	@GetMapping("/api/admin/traffic/visits/{id}")
	public List<Map<String, Object>> trail(@PathVariable UUID id) {
		return traffic.trail(id);
	}
}
