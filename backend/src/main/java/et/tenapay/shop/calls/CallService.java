package et.tenapay.shop.calls;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Deque;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import et.tenapay.shop.chat.ChatService;
import et.tenapay.shop.common.ApiException;
import et.tenapay.shop.config.Features;
import et.tenapay.shop.live.LiveHub;
import tools.jackson.databind.ObjectMapper;

/**
 * In-app voice calls between the two sides of a chat (switch: "In-app voice calls in chat", off by default).
 * The server only relays WebRTC signals (offer, answer, ICE candidates, hang-up) to the other side over the live
 * channel. Audio never passes through the server, except through a TURN relay when one is configured.
 * Signals are not stored and not logged: they contain network addresses.
 */
@Service
public class CallService {

	/** Largest signal the server relays. A session description is a few kilobytes. */
	public static final int MAX_PAYLOAD = 16 * 1024;
	private static final Set<String> TYPES = Set.of("offer", "answer", "ice", "hangup", "decline");
	private static final int MAX_SIGNALS_PER_MINUTE = 120;

	private final ChatService chat;
	private final Features features;
	private final LiveHub live;
	private final ObjectMapper json;
	private final String stunUrls;
	private final String turnUrl;
	private final String turnUser;
	private final String turnCredential;
	/** Recent signal times per person, for a simple per-minute limit (one server instance). */
	private final Map<UUID, Deque<Long>> recent = new ConcurrentHashMap<>();

	public CallService(ChatService chat, Features features, LiveHub live, ObjectMapper json,
			@Value("${app.calls.stun-urls:stun:stun.l.google.com:19302}") String stunUrls,
			@Value("${app.calls.turn-url:}") String turnUrl,
			@Value("${app.calls.turn-username:}") String turnUser,
			@Value("${app.calls.turn-credential:}") String turnCredential) {
		this.chat = chat;
		this.features = features;
		this.live = live;
		this.json = json;
		this.stunUrls = stunUrls;
		this.turnUrl = turnUrl;
		this.turnUser = turnUser;
		this.turnCredential = turnCredential;
	}

	/** Whether calls are on, and the servers the browser should use to connect. TURN only when configured. */
	public Map<String, Object> iceConfig() {
		List<Map<String, Object>> servers = new ArrayList<>();
		List<String> stun = Arrays.stream(stunUrls.split(",")).map(String::strip).filter(s -> !s.isEmpty()).toList();
		if (!stun.isEmpty()) {
			servers.add(Map.of("urls", stun));
		}
		if (!turnUrl.isBlank()) {
			Map<String, Object> turn = new LinkedHashMap<>();
			turn.put("urls", turnUrl.strip());
			if (!turnUser.isBlank()) {
				turn.put("username", turnUser);
				turn.put("credential", turnCredential);
			}
			servers.add(turn);
		}
		return Map.of("enabled", features.on(Features.CALLS_ENABLED), "iceServers", servers);
	}

	/** Relays one signal to the other side of the conversation. Only the two sides of the chat can send. */
	public void signal(UUID me, Long conversationId, String type, String payload) {
		features.require(Features.CALLS_ENABLED);
		if (type == null || !TYPES.contains(type)) {
			throw new ApiException(HttpStatus.BAD_REQUEST, "BAD_SIGNAL", "Unknown call signal.");
		}
		if (payload != null && payload.length() > MAX_PAYLOAD) {
			throw new ApiException(HttpStatus.BAD_REQUEST, "SIGNAL_TOO_BIG", "The call data is too large.");
		}
		if (!allow(me)) {
			throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "TOO_MANY_SIGNALS", "Slow down, then try the call again.");
		}
		UUID other = chat.otherSide(me, conversationId); // 404 unless the caller is one side of this chat
		String body = json.writeValueAsString(Map.of("conversationId", conversationId, "type", type,
				"payload", payload == null ? "" : payload));
		live.publish(other, "call", body);
	}

	private boolean allow(UUID me) {
		long now = System.currentTimeMillis();
		Deque<Long> times = recent.computeIfAbsent(me, k -> new ArrayDeque<>());
		synchronized (times) {
			while (!times.isEmpty() && now - times.peekFirst() > 60_000) {
				times.pollFirst();
			}
			if (times.size() >= MAX_SIGNALS_PER_MINUTE) {
				return false;
			}
			times.addLast(now);
			return true;
		}
	}
}
