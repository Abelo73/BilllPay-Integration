package et.tenapay.shop.channel;

import java.io.IOException;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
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
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;

/**
 * Sodo Gebeya's channel on the website: posts with photos in a Telegram-style feed. Reading is public; writing is
 * under /api/admin, so only ADMIN can change it (SecurityConfig).
 */
@RestController
@RequiredArgsConstructor
public class ChannelPostController {

	static final int MAX_IMAGES = 10;

	/** The fixed categories a post can belong to: key, English label, Amharic label. Keys are stored and used in URLs. */
	public record Category(String key, String en, String am) {
	}

	public static final List<Category> CATEGORIES = List.of(
			new Category("shoes", "Shoes", "ጫማ"),
			new Category("clothing", "Clothing", "ልብስ"),
			new Category("phones", "Phones", "ስልኮች"),
			new Category("home", "Home", "ቤት እቃ"),
			new Category("beauty", "Beauty", "ውበት"),
			new Category("other", "Other", "ሌሎች"));

	/** A category key the posts page knows, or null when blank. Anything else is refused. */
	static String categoryOrNull(String key) {
		if (key == null || key.isBlank()) {
			return null;
		}
		String k = key.trim().toLowerCase(java.util.Locale.ROOT);
		if (CATEGORIES.stream().noneMatch(c -> c.key().equals(k))) {
			throw new ApiException(HttpStatus.BAD_REQUEST, "BAD_CATEGORY", "Choose a category from the list.");
		}
		return k;
	}

	private final JdbcTemplate jdbc;
	private final MediaStorage storage;
	private final ImageProcessor images;
	private final MediaProperties media;

	public record PostForm(@NotBlank @Size(max = 200) String title, @Size(max = 4000) String body,
			@DecimalMin("0") BigDecimal price, @Size(max = 200) String sizes, @Size(max = 200) String phones,
			@Size(max = 100) String handle, @Size(max = 300) String link, @Size(max = 200) String footer,
			@Size(max = 300) String tags, @Size(max = 20) String category) {
	}

	public record PostView(long id, String title, String body, BigDecimal price, String sizes, String phones,
			String handle, String link, String footer, String tags, String category, Instant createdAt,
			List<PostImage> images) {
	}

	public record CategoryCount(String key, String en, String am, long count) {
	}

	public record CategoryForm(@Size(max = 20) String category) {
	}

	public record PostImage(long id, String url) {
	}

	// ---------- public reading ----------

	/** Newest first. {@code before}: the id of the last post the page showed (for "more"). */
	@GetMapping("/api/posts")
	public List<PostView> list(@RequestParam(required = false) Long before, @RequestParam(defaultValue = "10") int size,
			@RequestParam(required = false) String category) {
		int limit = Math.max(1, Math.min(size, 30));
		String cat = categoryOrNull(category);
		List<Object> args = new ArrayList<>();
		List<String> where = new ArrayList<>();
		if (before != null) {
			where.add("id < ?");
			args.add(before);
		}
		if (cat != null) {
			where.add("category = ?");
			args.add(cat);
		}
		args.add(limit);
		String sql = "select id from channel_posts " + (where.isEmpty() ? "" : "where " + String.join(" and ", where))
				+ " order by id desc limit ?";
		List<Long> ids = jdbc.queryForList(sql, Long.class, args.toArray());
		List<PostView> out = new ArrayList<>();
		for (Long id : ids) {
			out.add(load(id));
		}
		return out;
	}

	/** The categories a post can have, with how many posts each has (only categories with posts are counted). */
	@GetMapping("/api/posts/categories")
	public List<CategoryCount> categories() {
		Map<String, Long> counts = new java.util.HashMap<>();
		jdbc.query("select category, count(*) as n from channel_posts where category is not null group by category",
				rs -> { counts.put(rs.getString("category"), rs.getLong("n")); });
		return CATEGORIES.stream().map(c -> new CategoryCount(c.key(), c.en(), c.am(), counts.getOrDefault(c.key(), 0L))).toList();
	}

	@GetMapping("/api/posts/{id}")
	public PostView one(@PathVariable long id) {
		return load(id);
	}

	// ---------- admin writing ----------

	@PostMapping(path = "/api/admin/posts", consumes = MediaType.APPLICATION_JSON_VALUE)
	@Transactional
	public PostView create(@Valid @RequestBody PostForm f) {
		Long id = jdbc.queryForObject(
				"insert into channel_posts (title, body, price, sizes, phones, handle, link, footer, tags, category) "
						+ "values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) returning id",
				Long.class, f.title().trim(), blank(f.body()), f.price(), blank(f.sizes()), blank(f.phones()),
				blank(f.handle()), blank(f.link()), blank(f.footer()), blank(f.tags()), categoryOrNull(f.category()));
		return load(id);
	}

	/** Sets or clears a post's category (null or blank clears it). */
	@PutMapping(path = "/api/admin/posts/{id}/category", consumes = MediaType.APPLICATION_JSON_VALUE)
	@Transactional
	public PostView setCategory(@PathVariable long id, @RequestBody CategoryForm f) {
		exists(id);
		jdbc.update("update channel_posts set category = ? where id = ?", categoryOrNull(f.category()), id);
		return load(id);
	}

	@PostMapping(path = "/api/admin/posts/{id}/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	@Transactional
	public PostView addImage(@PathVariable long id, @RequestPart("file") MultipartFile file) throws IOException {
		exists(id);
		if (file.isEmpty()) {
			throw new ApiException(HttpStatus.BAD_REQUEST, "EMPTY_FILE", "Choose a photo.");
		}
		Integer count = jdbc.queryForObject("select count(*) from channel_post_images where post_id = ?", Integer.class, id);
		if (count != null && count >= MAX_IMAGES) {
			throw new ApiException(HttpStatus.CONFLICT, "POST_PHOTOS_FULL", "A post can have up to " + MAX_IMAGES + " photos.");
		}
		ImageProcessor.Processed img = images.process(file.getBytes());
		String key = "posts/" + id + "/" + UUID.randomUUID().toString().toLowerCase() + ".jpg";
		storage.put(key, img.large(), "image/jpeg");
		Integer next = jdbc.queryForObject("select coalesce(max(position), -1) + 1 from channel_post_images where post_id = ?", Integer.class, id);
		jdbc.update("insert into channel_post_images (post_id, position, image_key) values (?, ?, ?)", id, next, key);
		return load(id);
	}

	@DeleteMapping("/api/admin/posts/{id}/images/{imageId}")
	@Transactional
	public PostView removeImage(@PathVariable long id, @PathVariable long imageId) {
		List<String> keys = jdbc.queryForList("select image_key from channel_post_images where id = ? and post_id = ?", String.class, imageId, id);
		if (keys.isEmpty()) {
			throw ApiException.notFound("Photo");
		}
		jdbc.update("delete from channel_post_images where id = ? and post_id = ?", imageId, id);
		keys.forEach(storage::delete);
		return load(id);
	}

	@DeleteMapping("/api/admin/posts/{id}")
	@Transactional
	public void delete(@PathVariable long id) {
		exists(id);
		List<String> keys = jdbc.queryForList("select image_key from channel_post_images where post_id = ?", String.class, id);
		jdbc.update("delete from channel_posts where id = ?", id); // photos go with it (cascade)
		keys.forEach(storage::delete);
	}

	// ---------- helpers ----------

	private void exists(long id) {
		Integer n = jdbc.queryForObject("select count(*) from channel_posts where id = ?", Integer.class, id);
		if (n == null || n == 0) {
			throw ApiException.notFound("Post");
		}
	}

	private PostView load(long id) {
		try {
			return jdbc.queryForObject(
					"select id, title, body, price, sizes, phones, handle, link, footer, tags, category, created_at from channel_posts where id = ?",
					(rs, n) -> new PostView(rs.getLong("id"), rs.getString("title"), rs.getString("body"), rs.getBigDecimal("price"),
							rs.getString("sizes"), rs.getString("phones"), rs.getString("handle"), rs.getString("link"),
							rs.getString("footer"), rs.getString("tags"), rs.getString("category"),
							rs.getTimestamp("created_at").toInstant(), images(id)),
					id);
		} catch (EmptyResultDataAccessException e) {
			throw ApiException.notFound("Post");
		}
	}

	private List<PostImage> images(long postId) {
		return jdbc.query("select id, image_key from channel_post_images where post_id = ? order by position, id",
				(rs, n) -> new PostImage(rs.getLong("id"), media.urlFor(rs.getString("image_key"))), postId);
	}

	private static String blank(String s) {
		return s == null || s.isBlank() ? null : s.trim();
	}
}
