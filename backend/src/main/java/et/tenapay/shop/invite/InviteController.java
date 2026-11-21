package et.tenapay.shop.invite;

import java.util.List;
import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import et.tenapay.shop.user.CurrentUser;
import et.tenapay.shop.user.Role;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Invite friends: your code and who joined (/api/me/invites, signed in), crediting a new account (signed in), the top
 * inviters for everyone (/api/invites/leaderboard), and the full list for the team (/api/admin/invites).
 */
@RestController
public class InviteController {

	public record ClaimRequest(@NotBlank @Size(max = 20) String code, java.util.UUID visitorId) {
	}

	private final InviteService invites;

	public InviteController(InviteService invites) {
		this.invites = invites;
	}

	@GetMapping("/api/me/invites")
	public InviteService.Mine mine() {
		return invites.mine(CurrentUser.require().id());
	}

	@PostMapping("/api/me/invites/claim")
	public InviteService.Claim claim(@Valid @RequestBody ClaimRequest req) {
		CurrentUser me = CurrentUser.require();
		if (me.role() != Role.CUSTOMER) {
			return new InviteService.Claim(false, "NOT_NEW"); // staff accounts are never credited
		}
		return invites.claim(me.id(), req.code(), req.visitorId());
	}

	@GetMapping("/api/invites/leaderboard")
	public List<InviteService.Leader> leaderboard(@RequestParam(defaultValue = "month") String period) {
		return invites.leaderboard(period, CurrentUser.get().map(CurrentUser::id).orElse(null), 10);
	}

	@GetMapping("/api/admin/invites")
	public Map<String, Object> admin() {
		return Map.of("totals", invites.totals(), "inviters", invites.adminList(100), "referrals", invites.recentReferrals(200));
	}
}
