package et.tenapay.shop.support;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import et.tenapay.shop.catalog.ImageProcessor;
import et.tenapay.shop.common.ApiException;
import et.tenapay.shop.live.LiveHub;
import et.tenapay.shop.media.MediaStorage;
import lombok.RequiredArgsConstructor;

/**
 * Support chat between one customer and the Sodo Gebeya team. Text, photos and voice notes, like buyer chat.
 * Every read and write checks that the thread belongs to the caller (customers get 404 for someone else's thread).
 * Media is stored under private/support/ and handed out only through an authenticated endpoint.
 * The staff member who wrote a message is recorded for the team, but never shown to the customer.
 */
@Service
@RequiredArgsConstructor
public class SupportService {

	public static final int MAX_TEXT = 2000;
	public static final int MAX_MESSAGES_PER_MINUTE = 30;
	static final int MAX_VOICE_BYTES = 3 * 1024 * 1024;
	static final int MAX_VOICE_SECONDS = 120;
	private static final int PAGE = 200;
	private static final String COLS = "id, thread_id, from_staff, staff_email, kind, body, seconds, created_at";

	private final JdbcTemplate jdbc;
	private final MediaStorage storage;
	private final ImageProcessor images;
	private final LiveHub live;

	/** One message. {@code fromTeam} is true for Sodo Gebeya staff. {@code staffEmail} is null in customer views. */
	public record Message(long id, long threadId, boolean fromTeam, String staffEmail, String kind, String body,
			Integer seconds, Instant createdAt) {

		public Message forCustomer() {
			return new Message(id, threadId, fromTeam, null, kind, body, seconds, createdAt);
		}
	}

	public record Media(byte[] bytes, String contentType) {
	}

	public record ThreadRow(long id, UUID userId, String name, String email, String lastPreview, Instant lastMessageAt,
			boolean unread) {
	}

	private static Message row(java.sql.ResultSet rs) throws java.sql.SQLException {
		return new Message(rs.getLong("id"), rs.getLong("thread_id"), rs.getBoolean("from_staff"), rs.getString("staff_email"),
				rs.getString("kind"), rs.getString("body"), rs.getObject("seconds") == null ? null : rs.getInt("seconds"),
				rs.getTimestamp("created_at").toInstant());
	}

	/** The customer's thread, created the first time. */
	@Transactional
	public long threadFor(UUID userId) {
		return jdbc.queryForObject("""
				insert into support_threads (user_id) values (?)
				on conflict (user_id) do update set user_id = excluded.user_id
				returning id
				""", Long.class, userId);
	}

	/** The thread of an account with this email (staff opening a chat with a customer). */
	@Transactional
	public long threadForEmail(String email) {
		UUID id = jdbc.query("select id from users where lower(email) = lower(?)", rs -> rs.next() ? rs.getObject(1, UUID.class) : null,
				email == null ? "" : email.strip());
		if (id == null) {
			throw new ApiException(HttpStatus.NOT_FOUND, "NO_ACCOUNT", "No account has this email address.");
		}
		return threadFor(id);
	}

	/** Lets the customer see the thread; anyone else gets 404, so the thread's existence is not revealed. */
	public void checkCustomer(long threadId, UUID userId) {
		UUID owner = jdbc.query("select user_id from support_threads where id = ?",
				rs -> rs.next() ? rs.getObject(1, UUID.class) : null, threadId);
		if (owner == null || !owner.equals(userId)) {
			throw ApiException.notFound("Conversation");
		}
	}

	public List<Message> messages(long threadId, long afterId) {
		return jdbc.query("select " + COLS + " from support_messages where thread_id = ? and id > ? order by id limit " + PAGE,
				(rs, n) -> row(rs), threadId, afterId);
	}

	@Transactional
	public Message sendText(long threadId, boolean fromTeam, String staffEmail, String text) {
		String body = text == null ? "" : text.strip();
		if (body.isEmpty()) {
			throw new ApiException(HttpStatus.BAD_REQUEST, "EMPTY_MESSAGE", "Write a message first.");
		}
		if (body.length() > MAX_TEXT) {
			throw new ApiException(HttpStatus.BAD_REQUEST, "MESSAGE_TOO_LONG", "Keep a message under " + MAX_TEXT + " characters.");
		}
		return insert(threadId, fromTeam, staffEmail, "TEXT", body, null, null, body);
	}

	@Transactional
	public Message sendImage(long threadId, boolean fromTeam, String staffEmail, byte[] upload) {
		ImageProcessor.Processed img = images.process(upload);
		String key = "private/support/" + threadId + "/" + UUID.randomUUID() + "-l.jpg";
		storage.put(key, img.large(), "image/jpeg");
		return insert(threadId, fromTeam, staffEmail, "IMAGE", null, key, null, "Photo");
	}

	@Transactional
	public Message sendVoice(long threadId, boolean fromTeam, String staffEmail, byte[] audio, String contentType, int seconds) {
		if (audio == null || audio.length == 0 || audio.length > MAX_VOICE_BYTES) {
			throw new ApiException(HttpStatus.BAD_REQUEST, "BAD_VOICE", "A voice message can be up to 3 MB.");
		}
		if (seconds < 1 || seconds > MAX_VOICE_SECONDS) {
			throw new ApiException(HttpStatus.BAD_REQUEST, "BAD_VOICE", "A voice message can be up to 2 minutes.");
		}
		String type = contentType == null ? "" : contentType.split(";")[0].strip().toLowerCase(Locale.ROOT);
		String ext = switch (type) {
			case "audio/webm" -> "webm";
			case "audio/ogg" -> "ogg";
			case "audio/mp4" -> "mp4";
			case "audio/x-m4a", "audio/m4a" -> "m4a";
			default -> throw new ApiException(HttpStatus.BAD_REQUEST, "BAD_VOICE", "Send a voice message as WebM, Ogg, MP4 or M4A.");
		};
		String key = "private/support/" + threadId + "/" + UUID.randomUUID() + "-voice." + ext;
		storage.put(key, audio, type);
		return insert(threadId, fromTeam, staffEmail, "AUDIO", null, key, seconds, "Voice message");
	}

	private Message insert(long threadId, boolean fromTeam, String staffEmail, String kind, String body, String mediaKey,
			Integer seconds, String preview) {
		if (!fromTeam) {
			Long recent = jdbc.queryForObject("select count(*) from support_messages where thread_id = ? and from_staff = false "
					+ "and created_at > now() - interval '60 seconds'", Long.class, threadId);
			if (recent != null && recent >= MAX_MESSAGES_PER_MINUTE) {
				throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "SLOW_DOWN", "You are sending messages too fast. Wait a minute.");
			}
		}
		Message m = jdbc.queryForObject("insert into support_messages (thread_id, from_staff, staff_email, kind, body, media_key, seconds) "
				+ "values (?, ?, ?, ?, ?, ?, ?) returning " + COLS,
				(rs, n) -> row(rs), threadId, fromTeam, fromTeam ? staffEmail : null, kind, body, mediaKey, seconds);
		jdbc.update("update support_threads set last_message_at = now(), last_preview = ? where id = ?",
				preview.length() > 140 ? preview.substring(0, 140) : preview, threadId);
		if (fromTeam) {
			// Tells the customer's open screen at once. The event carries no message text.
			live.publish(userOf(threadId), "support", "{}");
		}
		return m;
	}

	private UUID userOf(long threadId) {
		return jdbc.queryForObject("select user_id from support_threads where id = ?", UUID.class, threadId);
	}

	/** Media for the customer. Only the owner of the thread can read it. */
	public Media mediaForCustomer(long messageId, UUID userId) {
		Message m = one(messageId);
		checkCustomer(m.threadId(), userId);
		return load(messageId);
	}

	/** Media for the team. Any staff member with access to the admin area. */
	public Media mediaForTeam(long threadId, long messageId) {
		Message m = one(messageId);
		if (m.threadId() != threadId) {
			throw ApiException.notFound("Message");
		}
		return load(messageId);
	}

	private Message one(long messageId) {
		List<Message> found = jdbc.query("select " + COLS + " from support_messages where id = ?", (rs, n) -> row(rs), messageId);
		if (found.isEmpty()) {
			throw ApiException.notFound("Message");
		}
		return found.get(0);
	}

	private Media load(long messageId) {
		String kind = jdbc.queryForObject("select kind from support_messages where id = ?", String.class, messageId);
		if ("TEXT".equals(kind)) {
			throw ApiException.notFound("Media");
		}
		String key = jdbc.queryForObject("select media_key from support_messages where id = ?", String.class, messageId);
		var obj = storage.get(key).orElseThrow(() -> ApiException.notFound("Media"));
		try (InputStream in = obj.content()) {
			return new Media(in.readAllBytes(), obj.contentType());
		} catch (IOException e) {
			throw new UncheckedIOException(e);
		}
	}

	public long unreadForCustomer(UUID userId) {
		Long n = jdbc.queryForObject("""
				select count(*) from support_messages m join support_threads t on t.id = m.thread_id
				where t.user_id = ? and m.from_staff = true
				  and m.created_at > coalesce(t.user_last_read_at, 'epoch'::timestamptz)
				""", Long.class, userId);
		return n == null ? 0 : n;
	}

	@Transactional
	public void markReadByCustomer(long threadId, UUID userId) {
		jdbc.update("update support_threads set user_last_read_at = now() where id = ? and user_id = ?", threadId, userId);
	}

	@Transactional
	public void markReadByTeam(long threadId) {
		jdbc.update("update support_threads set staff_last_read_at = now() where id = ?", threadId);
	}

	/** The team's list: newest first, with a flag when the customer wrote after the team last opened the thread. */
	public List<ThreadRow> threads(int page, int size) {
		return jdbc.query("""
				select t.id, t.user_id, u.full_name, u.email, t.last_preview, t.last_message_at,
				  exists (select 1 from support_messages m where m.thread_id = t.id and m.from_staff = false
				          and m.created_at > coalesce(t.staff_last_read_at, 'epoch'::timestamptz)) as unread
				from support_threads t join users u on u.id = t.user_id
				order by t.last_message_at desc limit ? offset ?
				""", (rs, n) -> new ThreadRow(rs.getLong("id"), rs.getObject("user_id", UUID.class), rs.getString("full_name"),
				rs.getString("email"), rs.getString("last_preview"), rs.getTimestamp("last_message_at").toInstant(),
				rs.getBoolean("unread")), size, page * size);
	}

	/** Name and email of the customer behind a thread, for the team's header. */
	public ThreadRow thread(long threadId) {
		List<ThreadRow> rows = jdbc.query("""
				select t.id, t.user_id, u.full_name, u.email, t.last_preview, t.last_message_at, false as unread
				from support_threads t join users u on u.id = t.user_id where t.id = ?
				""", (rs, n) -> new ThreadRow(rs.getLong("id"), rs.getObject("user_id", UUID.class), rs.getString("full_name"),
				rs.getString("email"), rs.getString("last_preview"), rs.getTimestamp("last_message_at").toInstant(), false), threadId);
		if (rows.isEmpty()) {
			throw ApiException.notFound("Conversation");
		}
		return rows.get(0);
	}
}
