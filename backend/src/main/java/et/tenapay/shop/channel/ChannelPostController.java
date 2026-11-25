package et.tenapay.shop.channel;

import java.io.IOException;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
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

	private final JdbcTemplate jdbc;
	private final MediaStorage storage;
	private final ImageProcessor images;
	private final MediaProperties media;

	public record PostForm(@NotBlank @Size(max = 200) String title, @Size(max = 4000) String body,
			@DecimalMin("0") BigDecimal price, @Size(max = 200) String sizes, @Size(max = 200) String phones,
			@Size(max = 100) String handle, @Size(max = 300) String link, @Size(max = 200) String footer,
			@Size(max = 300) String tags) {
	}

	public record PostView(long id, String title, String body, BigDecimal price, String sizes, String phones,
			String handle, String link, String footer, String tags, Instant createdAt, List<PostImage> images) {
	}

	public record PostImage(long id, String url) {
	}

	// ---------- public reading ----------

	/** Newest first. {@code before}: the id of the last post the page showed (for "more"). */
	@GetMapping("/api/posts")
	public List<PostView> list(@RequestParam(required = false) Long before, @RequestParam(defaultValue = "10") int size) {
		int limit = Math.max(1, Math.min(size, 30));
		String sql = "select id from channel_posts " + (before == null ? "" : "where id < ? ") + "order by id desc limit ?";
		List<Long> ids = before == null ? jdbc.queryForList(sql, Long.class, limit) : jdbc.queryForList(sql, Long.class, before, limit);
		List<PostView> out = new ArrayList<>();
		for (Long id : ids) {
			out.add(load(id));
		}
		return out;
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
				"insert into channel_posts (title, body, price, sizes, phones, handle, link, footer, tags) "
						+ "values (?, ?, ?, ?, ?, ?, ?, ?, ?) returning id",
				Long.class, f.title().trim(), blank(f.body()), f.price(), blank(f.sizes()), blank(f.phones()),
				blank(f.handle()), blank(f.link()), blank(f.footer()), blank(f.tags()));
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
					"select id, title, body, price, sizes, phones, handle, link, footer, tags, created_at from channel_posts where id = ?",
					(rs, n) -> new PostView(rs.getLong("id"), rs.getString("title"), rs.getString("body"), rs.getBigDecimal("price"),
							rs.getString("sizes"), rs.getString("phones"), rs.getString("handle"), rs.getString("link"),
							rs.getString("footer"), rs.getString("tags"), rs.getTimestamp("created_at").toInstant(), images(id)),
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
