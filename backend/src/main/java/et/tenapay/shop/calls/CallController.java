package et.tenapay.shop.calls;

import java.util.Map;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import et.tenapay.shop.common.ApiException;
import et.tenapay.shop.user.CurrentUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;

/** In-app calls: the connection settings and the signal relay. Customer accounts only. */
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class CallController {

	private final CallService calls;

	public record Signal(@NotBlank @Size(max = 16) String type, @Size(max = CallService.MAX_PAYLOAD) String payload) {
	}

	@GetMapping("/calls/config")
	public Map<String, Object> config() {
		me();
		return calls.iceConfig();
	}

	@PostMapping("/chats/{id}/call/signal")
	public ResponseEntity<Void> signal(@PathVariable Long id, @Valid @RequestBody Signal req) {
		calls.signal(me(), id, req.type(), req.payload());
		return ResponseEntity.noContent().build();
	}

	private static UUID me() {
		return CurrentUser.customerId().orElseThrow(() -> CurrentUser.get().isPresent()
				? new ApiException(HttpStatus.FORBIDDEN, "CUSTOMERS_ONLY", "Calls are for customer accounts.")
				: new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "Please sign in to call."));
	}
}
