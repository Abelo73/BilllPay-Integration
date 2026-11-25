package et.tenapay.shop.notification;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import et.tenapay.shop.common.ApiException;
import et.tenapay.shop.user.CurrentUser;

/**
 * Admin -> Announcements (reading: admin or support; test and send: admin only, see SecurityConfig), and the public
 * "stop these emails" link.
 */
@RestController
public class AnnouncementController {

	private final AnnouncementService announcements;
	private final DigestService digest;
	private final JdbcTemplate jdbc;

	public AnnouncementController(AnnouncementService announcements, DigestService digest, JdbcTemplate jdbc) {
		this.announcements = announcements;
		this.digest = digest;
		this.jdbc = jdbc;
	}

	// ---------- the automatic "New on Sodo Gebeya" email ----------

	@GetMapping("/api/admin/announcements/digest")
	public DigestService.Status digestStatus() {
		return digest.status();
	}

	@PostMapping("/api/admin/announcements/digest/mode")
	public DigestService.Status digestMode(@RequestParam DigestService.Mode mode) {
		digest.setMode(mode, CurrentUser.require().email());
		return digest.status();
	}

	@PostMapping("/api/admin/announcements/digest/preview")
	public Map<String, Object> digestPreview() {
		String html = digest.previewHtml();
		return html == null ? Map.of("empty", true) : Map.of("empty", false, "html", html);
	}

	@PostMapping("/api/admin/announcements/digest/test")
	public Map<String, String> digestTest() {
		CurrentUser me = CurrentUser.require();
		String name = jdbc.queryForList("select full_name from users where id = ?", String.class, me.id()).stream().findFirst().orElse("there");
		return Map.of("status", digest.test(me.email(), name).name(), "to", me.email());
	}

	public record Confirm(String confirm) {
	}

	@PostMapping("/api/admin/announcements/digest/send")
	public Map<String, Object> digestSend(@RequestBody Confirm req) {
		if (!"SEND".equals(req.confirm())) {
			throw new ApiException(HttpStatus.BAD_REQUEST, "CONFIRM_SEND", "Type SEND to confirm.");
		}
		return Map.of("id", digest.sendNow(CurrentUser.require().email()));
	}

	public record Overview(AnnouncementService.Audience audience, List<AnnouncementService.Sent> sent) {
	}

	@GetMapping("/api/admin/announcements")
	public Overview overview() {
		return new Overview(announcements.audience(), announcements.history());
	}

	@PostMapping("/api/admin/announcements/preview")
	public Map<String, String> preview(@RequestBody AnnouncementService.Draft draft) {
		return Map.of("html", announcements.previewHtml(draft));
	}

	/** Sends the draft only to the signed-in admin's own email. */
	@PostMapping("/api/admin/announcements/test")
	public Map<String, String> test(@RequestBody AnnouncementService.Draft draft) {
		CurrentUser me = CurrentUser.require();
		String name = jdbc.queryForList("select full_name from users where id = ?", String.class, me.id()).stream().findFirst().orElse("there");
		if (me.email() == null || me.email().isBlank()) {
			throw new ApiException(HttpStatus.BAD_REQUEST, "NO_EMAIL", "Your admin account has no email.");
		}
		return Map.of("status", announcements.test(draft, me.email(), name).name(), "to", me.email());
	}

	public record SendRequest(AnnouncementService.Draft draft, String confirm) {
	}

	/** Sends to every member who gets news emails. The admin must type SEND to confirm. */
	@PostMapping("/api/admin/announcements/send")
	public Map<String, Object> send(@RequestBody SendRequest req) {
		if (req.draft() == null || !"SEND".equals(req.confirm())) {
			throw new ApiException(HttpStatus.BAD_REQUEST, "CONFIRM_SEND", "Type SEND to confirm.");
		}
		CurrentUser me = CurrentUser.require();
		long id = announcements.send(req.draft(), me.email());
		return Map.of("id", id);
	}

	public record Unsubscribe(String u, String t) {
	}

	/** The "Stop these emails" page posts here (a POST, so mail scanners that open links do not unsubscribe people). */
	@PostMapping("/api/news/unsubscribe")
	public Map<String, Boolean> unsubscribe(@RequestBody Unsubscribe req) {
		if (!announcements.unsubscribe(req.u(), req.t())) {
			throw new ApiException(HttpStatus.BAD_REQUEST, "BAD_LINK", "This link is not valid. Turn news emails off in your account instead.");
		}
		return Map.of("done", true);
	}

	/** Whether the signed-in member gets news emails (Account page). */
	@GetMapping("/api/me/news-emails")
	public Map<String, Boolean> mine() {
		CurrentUser me = CurrentUser.require();
		Boolean on = jdbc.queryForObject("select news_emails from users where id = ?", Boolean.class, me.id());
		return Map.of("on", Boolean.TRUE.equals(on));
	}

	@PostMapping("/api/me/news-emails")
	public Map<String, Boolean> setMine(@RequestParam boolean on) {
		CurrentUser me = CurrentUser.require();
		jdbc.update("update users set news_emails = ? where id = ?", on, me.id());
		return Map.of("on", on);
	}
}
