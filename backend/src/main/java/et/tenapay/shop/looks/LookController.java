package et.tenapay.shop.looks;

import java.io.IOException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import et.tenapay.shop.catalog.ImageProcessor;
import et.tenapay.shop.common.ApiException;
import et.tenapay.shop.media.MediaProperties;
import et.tenapay.shop.media.MediaStorage;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;

/**
 * Looks: outfit photos on /looks, grouped by style. Staff add them in Admin → Looks (ADMIN role, see SecurityConfig).
 * Anyone can read them. A look can link to one shop item.
 */
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class LookController {

	static final int MAX_IMAGES = 8;

	/** The style groups a look can belong to: key, English label, Amharic label. */
	public record Style(String key, String en, String am) {
	}

	public static final List<Style> STYLES = List.of(
			new Style("men", "Men", "ለወንዶች"),
			new Style("women", "Women", "ለሴቶች"),
			new Style("casual", "Casual", "ተራ ልብስ"),
			new Style("traditional", "Traditional", "ባህላዊ"),
			new Style("work", "Work", "የስራ ልብስ"),
			new Style("wedding", "Wedding", "ለሰርግ"));

	private final org.springframework.jdbc.core.JdbcTemplate jdbc;
	private final MediaStorage storage;
	private final ImageProcessor images;
	private final MediaProperties media;

	public record LookForm(@NotBlank @Size(max = 200) String title, @Size(max = 2000) String caption,
			@NotBlank @Size(max = 20) String style, Long productId) {
	}

	public record LookImage(long id, String url) {
	}

	public record LookView(long id, String title, String caption, String style, String styleEn, String styleAm,
			Long productId, String productName, Instant createdAt, List<LookImage> images) {
	}

	public record StyleCount(String key, String en, String am, long count) {
	}

	/** A style key the page knows. Anything else is refused. */
	static String styleOrThrow(String key) {
		String k = key == null ? "" : key.trim().toLowerCase(Locale.ROOT);
		if (STYLES.stream().noneMatch(s -> s.key().equals(k))) {
			throw new ApiException(HttpStatus.BAD_REQUEST, "BAD_STYLE", "Choose a style from the list.");
		}
		return k;
	}

	// ---------- public reading ----------

	@GetMapping("/looks")
	public List<LookView> list(@RequestParam(required = false) String style, @RequestParam(required = false) Long before,
			@RequestParam(defaultValue = "12") int size) {
		int limit = Math.max(1, Math.min(size, 30));
		List<Object> args = new ArrayList<>();
		List<String> where = new ArrayList<>();
		if (style != null && !style.isBlank()) {
			where.add("style = ?");
			args.add(styleOrThrow(style));
		}
		if (before != null) {
			where.add("id < ?");
			args.add(before);
		}
		args.add(limit);
		String sql = "select id from looks " + (where.isEmpty() ? "" : "where " + String.join(" and ", where))
				+ " order by id desc limit ?";
		List<Long> ids = jdbc.queryForList(sql, Long.class, args.toArray());
		List<LookView> out = new ArrayList<>();
		for (Long id : ids) {
			out.add(load(id));
		}
		return out;
	}

	@GetMapping("/looks/styles")
	public List<StyleCount> styles() {
		Map<String, Long> counts = new HashMap<>();
		jdbc.query("select style, count(*) as n from looks group by style", rs -> { counts.put(rs.getString("style"), rs.getLong("n")); });
		return STYLES.stream().map(s -> new StyleCount(s.key(), s.en(), s.am(), counts.getOrDefault(s.key(), 0L))).toList();
	}

	@GetMapping("/looks/{id}")
	public LookView one(@PathVariable long id) {
		return load(id);
	}

	// ---------- staff writing (ADMIN) ----------

	@PostMapping(path = "/admin/looks", consumes = MediaType.APPLICATION_JSON_VALUE)
	@Transactional
	public LookView create(@Valid @RequestBody LookForm f) {
		String style = styleOrThrow(f.style());
		checkProduct(f.productId());
		Long id = jdbc.queryForObject("insert into looks (title, caption, style, product_id) values (?, ?, ?, ?) returning id",
				Long.class, f.title().trim(), blank(f.caption()), style, f.productId());
		return load(id);
	}

	@PostMapping(path = "/admin/looks/{id}/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	@Transactional
	public LookView addImage(@PathVariable long id, @RequestPart("file") MultipartFile file) throws IOException {
		exists(id);
		if (file.isEmpty()) {
			throw new ApiException(HttpStatus.BAD_REQUEST, "EMPTY_FILE", "Choose a photo.");
		}
		Integer count = jdbc.queryForObject("select count(*) from look_images where look_id = ?", Integer.class, id);
		if (count != null && count >= MAX_IMAGES) {
			throw new ApiException(HttpStatus.CONFLICT, "LOOK_PHOTOS_FULL", "A look can have up to " + MAX_IMAGES + " photos.");
		}
		ImageProcessor.Processed img = images.process(file.getBytes());
		String key = "looks/" + id + "/" + UUID.randomUUID().toString().toLowerCase(Locale.ROOT) + ".jpg";
		storage.put(key, img.large(), "image/jpeg");
		Integer next = jdbc.queryForObject("select coalesce(max(position), -1) + 1 from look_images where look_id = ?", Integer.class, id);
		jdbc.update("insert into look_images (look_id, position, image_key) values (?, ?, ?)", id, next, key);
		return load(id);
	}

	@DeleteMapping("/admin/looks/{id}/images/{imageId}")
	@Transactional
	public LookView removeImage(@PathVariable long id, @PathVariable long imageId) {
		List<String> keys = jdbc.queryForList("select image_key from look_images where id = ? and look_id = ?", String.class, imageId, id);
		if (keys.isEmpty()) {
			throw ApiException.notFound("Photo");
		}
		jdbc.update("delete from look_images where id = ? and look_id = ?", imageId, id);
		keys.forEach(storage::delete);
		return load(id);
	}

	@DeleteMapping("/admin/looks/{id}")
	@Transactional
	public Map<String, Object> remove(@PathVariable long id) {
		exists(id);
		List<String> keys = jdbc.queryForList("select image_key from look_images where look_id = ?", String.class, id);
		jdbc.update("delete from looks where id = ?", id);
		keys.forEach(storage::delete);
		return Map.of("deleted", true);
	}

	// ---------- helpers ----------

	private LookView load(long id) {
		try {
			return jdbc.queryForObject("""
					select l.id, l.title, l.caption, l.style, l.product_id, p.name as product_name, l.created_at
					from looks l left join products p on p.id = l.product_id where l.id = ?
					""", (rs, n) -> {
				String style = rs.getString("style");
				Style s = STYLES.stream().filter(x -> x.key().equals(style)).findFirst().orElse(STYLES.get(0));
				return new LookView(rs.getLong("id"), rs.getString("title"), rs.getString("caption"), style, s.en(), s.am(),
						rs.getObject("product_id") == null ? null : rs.getLong("product_id"), rs.getString("product_name"),
						rs.getTimestamp("created_at").toInstant(), images(id));
			}, id);
		} catch (EmptyResultDataAccessException e) {
			throw ApiException.notFound("Look");
		}
	}

	private List<LookImage> images(long lookId) {
		return jdbc.query("select id, image_key from look_images where look_id = ? order by position, id",
				(rs, n) -> new LookImage(rs.getLong("id"), media.urlFor(rs.getString("image_key"))), lookId);
	}

	private void exists(long id) {
		Integer n = jdbc.queryForObject("select count(*) from looks where id = ?", Integer.class, id);
		if (n == null || n == 0) {
			throw ApiException.notFound("Look");
		}
	}

	private void checkProduct(Long productId) {
		if (productId == null) {
			return;
		}
		Integer n = jdbc.queryForObject("select count(*) from products where id = ?", Integer.class, productId);
		if (n == null || n == 0) {
			throw new ApiException(HttpStatus.BAD_REQUEST, "BAD_PRODUCT", "That shop item does not exist.");
		}
	}

	private static String blank(String s) {
		return s == null || s.isBlank() ? null : s.trim();
	}
}
