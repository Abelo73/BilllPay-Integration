package et.tenapay.shop.support;

import java.io.IOException;
import java.time.Instant;
import java.util.List;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import et.tenapay.shop.support.SupportService.Message;
import et.tenapay.shop.support.SupportService.ThreadRow;
import et.tenapay.shop.user.CurrentUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;

/**
 * Admin → Support chats: the Sodo Gebeya team talks with one customer at a time. Staff see the email of the staff
 * member who wrote each message; customers never do. Sending is ADMIN only (SecurityConfig); reading is ADMIN and SUPPORT.
 */
@RestController
@RequestMapping("/api/admin/support")
@RequiredArgsConstructor
public class SupportAdminController {

	private final SupportService support;

	public record ThreadRowDto(long id, String name, String email, String lastPreview, Instant lastMessageAt, boolean unread) {
	}

	public record StaffMessageDto(long id, boolean fromTeam, String staffEmail, String kind, String body, Integer seconds,
			Instant createdAt, String mediaUrl) {
	}

	public record ThreadDetail(ThreadRowDto customer, List<StaffMessageDto> messages) {
	}

	public record OpenRequest(@NotNull @Email @Size(max = 200) String email) {
	}

	public record SendRequest(@NotNull @Size(max = SupportService.MAX_TEXT) String text) {
	}

	@GetMapping("/threads")
	public List<ThreadRowDto> threads(@RequestParam(defaultValue = "0") int page) {
		return support.threads(Math.max(0, page), 50).stream().map(SupportAdminController::row).toList();
	}

	/** Opens (or finds) the support chat of the account with this email. */
	@PostMapping("/threads")
	public ThreadDetail open(@Valid @RequestBody OpenRequest req) {
		long id = support.threadForEmail(req.email());
		return detail(id, 0);
	}

	@GetMapping("/threads/{id}")
	public ThreadDetail get(@PathVariable long id, @RequestParam(defaultValue = "0") long after) {
		support.thread(id); // 404 for an unknown thread
		support.markReadByTeam(id);
		return detail(id, after);
	}

	@PostMapping("/threads/{id}/messages")
	public StaffMessageDto send(@PathVariable long id, @Valid @RequestBody SendRequest req) {
		return dto(support.sendText(id, true, staff(), req.text()), id);
	}

	@PostMapping(path = "/threads/{id}/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	public StaffMessageDto image(@PathVariable long id, @RequestPart("file") MultipartFile file) throws IOException {
		return dto(support.sendImage(id, true, staff(), file.getBytes()), id);
	}

	@PostMapping(path = "/threads/{id}/voice", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	public StaffMessageDto voice(@PathVariable long id, @RequestPart("file") MultipartFile file, @RequestParam int seconds)
			throws IOException {
		return dto(support.sendVoice(id, true, staff(), file.getBytes(), file.getContentType(), seconds), id);
	}

	@GetMapping("/threads/{id}/messages/{messageId}/media")
	public ResponseEntity<byte[]> media(@PathVariable long id, @PathVariable long messageId) {
		SupportService.Media m = support.mediaForTeam(id, messageId);
		return ResponseEntity.ok().contentType(MediaType.parseMediaType(m.contentType())).body(m.bytes());
	}

	private ThreadDetail detail(long id, long after) {
		ThreadRow t = support.thread(id);
		List<StaffMessageDto> msgs = support.messages(id, after).stream().map(m -> dto(m, id)).toList();
		return new ThreadDetail(new ThreadRowDto(t.id(), t.name(), t.email(), t.lastPreview(), t.lastMessageAt(), false), msgs);
	}

	private StaffMessageDto dto(Message m, long threadId) {
		String media = "TEXT".equals(m.kind()) ? null : "/api/admin/support/threads/" + threadId + "/messages/" + m.id() + "/media";
		return new StaffMessageDto(m.id(), m.fromTeam(), m.staffEmail(), m.kind(), m.body(), m.seconds(), m.createdAt(), media);
	}

	private static ThreadRowDto row(ThreadRow t) {
		return new ThreadRowDto(t.id(), t.name(), t.email(), t.lastPreview(), t.lastMessageAt(), t.unread());
	}

	private static String staff() {
		return CurrentUser.get().map(CurrentUser::email).orElse("staff");
	}
}
