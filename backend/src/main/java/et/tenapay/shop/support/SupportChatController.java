package et.tenapay.shop.support;

import java.io.IOException;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.http.HttpStatus;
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

import et.tenapay.shop.common.ApiException;
import et.tenapay.shop.support.SupportService.Message;
import et.tenapay.shop.user.CurrentUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;

/** The customer's own chat with the Sodo Gebeya team (text, photos, voice). Customer accounts only. */
@RestController
@RequestMapping("/api/support")
@RequiredArgsConstructor
public class SupportChatController {

	private final SupportService support;

	public record MessageDto(long id, boolean fromTeam, String kind, String body, Integer seconds, Instant createdAt,
			String mediaUrl) {
	}

	public record ThreadDto(long id, List<MessageDto> messages) {
	}

	public record SendRequest(@NotNull @Size(max = SupportService.MAX_TEXT) String text) {
	}

	@GetMapping
	public ThreadDto thread(@RequestParam(defaultValue = "0") long after) {
		UUID me = me();
		long id = support.threadFor(me);
		support.markReadByCustomer(id, me);
		return new ThreadDto(id, support.messages(id, after).stream().map(m -> dto(m.forCustomer())).toList());
	}

	@PostMapping("/messages")
	public MessageDto send(@Valid @RequestBody SendRequest req) {
		UUID me = me();
		long id = support.threadFor(me);
		return dto(support.sendText(id, false, null, req.text()).forCustomer());
	}

	@PostMapping(path = "/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	public MessageDto image(@RequestPart("file") MultipartFile file) throws IOException {
		UUID me = me();
		long id = support.threadFor(me);
		return dto(support.sendImage(id, false, null, file.getBytes()).forCustomer());
	}

	@PostMapping(path = "/voice", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	public MessageDto voice(@RequestPart("file") MultipartFile file, @RequestParam int seconds) throws IOException {
		UUID me = me();
		long id = support.threadFor(me);
		return dto(support.sendVoice(id, false, null, file.getBytes(), file.getContentType(), seconds).forCustomer());
	}

	@GetMapping("/messages/{id}/media")
	public ResponseEntity<byte[]> media(@PathVariable long id) {
		SupportService.Media m = support.mediaForCustomer(id, me());
		return ResponseEntity.ok().contentType(MediaType.parseMediaType(m.contentType())).body(m.bytes());
	}

	@GetMapping("/unread")
	public Map<String, Long> unread() {
		return Map.of("unread", support.unreadForCustomer(me()));
	}

	static MessageDto dto(Message m) {
		String media = "TEXT".equals(m.kind()) ? null : "/api/support/messages/" + m.id() + "/media";
		return new MessageDto(m.id(), m.fromTeam(), m.kind(), m.body(), m.seconds(), m.createdAt(), media);
	}

	private static UUID me() {
		return CurrentUser.customerId().orElseThrow(() -> CurrentUser.get().isPresent()
				? new ApiException(HttpStatus.FORBIDDEN, "CUSTOMERS_ONLY", "Support chat is for customer accounts.")
				: new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "Please sign in to contact Sodo Gebeya."));
	}
}
