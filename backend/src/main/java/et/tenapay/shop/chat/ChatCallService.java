package et.tenapay.shop.chat;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import et.tenapay.shop.chat.ChatService.CallTarget;
import et.tenapay.shop.common.ApiException;
import et.tenapay.shop.config.Features;
import et.tenapay.shop.config.FeaturesController;
import et.tenapay.shop.seller.Shop;
import et.tenapay.shop.seller.ShopRepository;
import lombok.RequiredArgsConstructor;

/**
 * The "Call" button inside a chat (buyer side). Same rules as the product page: the switch "show the seller's phone"
 * must be on, the shop must have a phone, and each call counts toward the daily limit. Every press is logged in
 * contact_reveals (who, which product and shop, when). Nothing else is stored.
 */
@Service
@RequiredArgsConstructor
public class ChatCallService {

	/** What the buyer sees: the shop's name and its phone number. */
	public record SellerPhone(String name, String phone) {
	}

	private final ChatService chat;
	private final ShopRepository shops;
	private final Features features;
	private final JdbcTemplate jdbc;

	@Transactional
	public SellerPhone call(UUID me, Long conversationId) {
		features.require(Features.SHOW_SELLER_PHONE);
		CallTarget target = chat.callTarget(me, conversationId);
		Integer today = jdbc.queryForObject("select count(*) from contact_reveals where user_id = ? and created_at > ?",
				Integer.class, me, Timestamp.from(Instant.now().minusSeconds(86400)));
		if (today != null && today >= FeaturesController.MAX_REVEALS_PER_DAY) {
			throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "TOO_MANY_CONTACTS",
					"You've looked up many numbers today. Use chat, or try again tomorrow.");
		}
		Shop shop = shops.findById(target.shopId()).orElseThrow(() -> ApiException.notFound("Shop"));
		String phone = shop.getPhone();
		if (phone == null || phone.isBlank()) {
			throw new ApiException(HttpStatus.NOT_FOUND, "NO_PHONE", "This seller can only be reached by chat.");
		}
		jdbc.update("insert into contact_reveals (product_id, shop_id, user_id) values (?, ?, ?)", target.productId(),
				shop.getId(), me);
		return new SellerPhone(shop.getName(), phone);
	}
}
