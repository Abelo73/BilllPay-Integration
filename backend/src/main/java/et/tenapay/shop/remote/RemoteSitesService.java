package et.tenapay.shop.remote;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import lombok.extern.slf4j.Slf4j;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

/**
 * Which Work from home guides visitors see (Admin -> Work from home). The guides themselves live in the frontend
 * (frontend/src/lib/remote-sites.ts); this keeps only the admin's choices: slug -> shown or hidden. A site with no
 * choice is shown, except the ones in {@link #HIDDEN_BY_DEFAULT} (new guides waiting to be checked and switched on).
 */
@Slf4j
@Service
public class RemoteSitesService {

	static final String KEY = "remote.visibility";

	/** New guides start hidden; keep in step with `hiddenByDefault: true` in the frontend data. */
	public static final Set<String> HIDDEN_BY_DEFAULT = Set.of("appen", "clickworker", "dribbble", "fuzu", "gotranscript", "kaggle", "metbaber", "topcoder");

	private final JdbcTemplate jdbc;
	private final ObjectMapper json;

	public RemoteSitesService(JdbcTemplate jdbc, ObjectMapper json) {
		this.jdbc = jdbc;
		this.json = json;
	}

	/** The admin's choices so far: slug -> visible. */
	public Map<String, Boolean> overrides() {
		String raw = jdbc.queryForList("select value from app_settings where key = ?", String.class, KEY).stream().findFirst().orElse(null);
		if (raw == null || raw.isBlank()) {
			return new LinkedHashMap<>();
		}
		try {
			return new LinkedHashMap<>(json.readValue(raw, new TypeReference<Map<String, Boolean>>() {
			}));
		} catch (RuntimeException e) {
			log.warn("Bad work-from-home visibility setting, ignored: {}", e.getMessage());
			return new LinkedHashMap<>();
		}
	}

	public boolean visible(String slug) {
		Boolean chosen = overrides().get(slug);
		return chosen != null ? chosen : !HIDDEN_BY_DEFAULT.contains(slug);
	}

	public Map<String, Boolean> set(String slug, boolean visible, String by) {
		Map<String, Boolean> all = overrides();
		all.put(slug, visible);
		String value = json.writeValueAsString(all);
		if (value.length() > 500) {
			// app_settings.value holds 500 characters: drop choices that equal the default to stay small
			all.entrySet().removeIf(e -> e.getValue() == !HIDDEN_BY_DEFAULT.contains(e.getKey()));
			value = json.writeValueAsString(all);
		}
		jdbc.update("""
				insert into app_settings (key, value, updated_at, updated_by) values (?, ?, now(), ?)
				on conflict (key) do update set value = excluded.value, updated_at = now(), updated_by = excluded.updated_by""", KEY, value, by);
		log.info("Work from home guide '{}' {} by {}", slug, visible ? "shown" : "hidden", by);
		return all;
	}
}
