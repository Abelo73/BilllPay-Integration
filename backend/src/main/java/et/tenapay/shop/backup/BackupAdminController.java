package et.tenapay.shop.backup;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import et.tenapay.shop.common.ApiException;
import lombok.RequiredArgsConstructor;

/**
 * Admin → Backups: last backups, "Backup now", and CSV exports of users, sellers and listings.
 * ADMIN only (SecurityConfig). The exports contain personal data (names, emails, phones): never list them in logs.
 * Passwords, tokens and lock fields are deliberately NOT exported.
 */
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class BackupAdminController {

	private final JdbcTemplate jdbc;

	public record BackupRun(long id, String kind, String status, String fileName, long bytes, String sha256,
			String message, Instant finishedAt) {
	}

	public record BackupStatus(List<BackupRun> runs, boolean requestPending, Instant lastRequestedAt) {
	}

	@GetMapping("/backups")
	@Transactional(readOnly = true)
	public BackupStatus status() {
		List<BackupRun> runs = jdbc.query("""
				select id, kind, status, file_name, bytes, sha256, message, finished_at
				from backup_runs order by finished_at desc limit 30
				""", (rs, n) -> new BackupRun(rs.getLong("id"), rs.getString("kind"), rs.getString("status"),
				rs.getString("file_name"), rs.getLong("bytes"), rs.getString("sha256"), rs.getString("message"),
				rs.getTimestamp("finished_at").toInstant()));
		Boolean pending = jdbc.queryForObject(
				"select exists (select 1 from backup_requests where status in ('PENDING','RUNNING'))", Boolean.class);
		Instant last = jdbc.query("select max(requested_at) from backup_requests", rs -> {
			return rs.next() && rs.getTimestamp(1) != null ? rs.getTimestamp(1).toInstant() : null;
		});
		return new BackupStatus(runs, Boolean.TRUE.equals(pending), last);
	}

	/** Queues one database backup. The host runner does the work; this only records the request. */
	@PostMapping("/backups/now")
	@Transactional
	public ResponseEntity<Map<String, Object>> backupNow() {
		String who = currentStaff();
		int inserted = jdbc.update("""
				insert into backup_requests (kind, status, requested_by)
				select 'DB', 'PENDING', ?
				where not exists (select 1 from backup_requests where status in ('PENDING','RUNNING'))
				""", who);
		if (inserted == 0) {
			throw new ApiException(HttpStatus.CONFLICT, "BACKUP_ALREADY_QUEUED", "A backup is already waiting or running.");
		}
		return ResponseEntity.accepted().body(Map.of("queued", true));
	}

	@GetMapping("/exports/{name}.csv")
	@Transactional(readOnly = true)
	public ResponseEntity<String> export(@PathVariable String name) {
		String sql;
		List<String> headers;
		switch (name) {
			case "users" -> {
				// No password_hash, token_version, failed_logins, locked_until or google_sub: never exported.
				headers = List.of("id", "role", "full_name", "email", "phone", "enabled", "created_at", "last_login_at");
				sql = "select id, role, full_name, email, phone, enabled, created_at, last_login_at from users order by created_at";
			}
			case "shops" -> {
				headers = List.of("id", "owner_id", "kind", "name", "slug", "phone", "area", "status", "created_at");
				sql = "select id, owner_id, kind, name, slug, phone, area, status, created_at from shops order by id";
			}
			case "products" -> {
				headers = List.of("id", "shop_id", "name", "price", "currency", "stock", "active", "area", "created_at");
				sql = "select id, shop_id, name, price, currency, stock, active, area, created_at from products order by id";
			}
			default -> throw new ApiException(HttpStatus.NOT_FOUND, "UNKNOWN_EXPORT", "There is no export called " + name + ".");
		}
		List<List<Object>> rows = new ArrayList<>();
		jdbc.query(sql, rs -> {
			int cols = rs.getMetaData().getColumnCount();
			List<Object> row = new ArrayList<>(cols);
			for (int i = 1; i <= cols; i++) {
				Object v = rs.getObject(i);
				row.add(v instanceof java.sql.Timestamp ts ? ts.toInstant().toString() : v);
			}
			rows.add(row);
		});
		String body = CsvExport.build(headers, rows);
		String file = name + "-" + LocalDate.now() + ".csv";
		return ResponseEntity.ok()
				.header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + file + "\"")
				.contentType(new MediaType("text", "csv", java.nio.charset.StandardCharsets.UTF_8))
				.body(body);
	}

	private static String currentStaff() {
		Authentication auth = SecurityContextHolder.getContext().getAuthentication();
		return auth == null ? "unknown" : auth.getName();
	}
}
